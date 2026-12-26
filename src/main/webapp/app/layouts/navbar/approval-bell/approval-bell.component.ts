import { Component, HostListener, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { EMPTY, Subject, Subscription, merge, timer } from "rxjs";
import { catchError, filter, switchMap, tap } from "rxjs/operators";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import {
  MaterialRequestApprovalService,
  SAP_RECENT_DAYS,
} from "app/entities/material-request/material-request-approval.service";
import { MaterialRequestService } from "app/entities/material-request/material-request.service";
import { MaterialRequest } from "app/entities/material-request/material-request.models";
import { TabService } from "app/layouts/tab-bar/tab.service";

const REFRESH_MS = 3 * 60 * 1000;
/** Số phiếu hiện trong danh sách của chuông; còn lại xem ở màn Phê duyệt */
const MAX_ROWS = 50;

/** Chuông trên topnav: đề nghị lĩnh đang chờ tài khoản đăng nhập phê duyệt */
@Component({
  selector: "jhi-approval-bell",
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatIconModule],
  templateUrl: "./approval-bell.component.html",
  styleUrls: ["./approval-bell.component.scss"],
})
export class ApprovalBellComponent implements OnInit, OnDestroy {
  rows: MaterialRequest[] = [];
  isOpen = false;
  loading = false;
  failed = false;
  sapFailed = false;
  /** Phiếu đang tải chi tiết */
  opening: MaterialRequest | null = null;
  readonly sapDays = SAP_RECENT_DAYS;
  private refresh$ = new Subject<void>();
  private loadedAt = 0;
  private sub?: Subscription;

  constructor(
    private approval: MaterialRequestApprovalService,
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private dialog: MatDialog,
    private notify: NotificationService,
    private tabs: TabService,
  ) {}

  ngOnInit(): void {
    this.sub = merge(
      timer(0, REFRESH_MS).pipe(filter(() => !document.hidden)),
      this.service.decided$,
      this.refresh$,
    )
      .pipe(
        tap(() => (this.loading = true)),
        switchMap(() =>
          this.approval.pending().pipe(
            catchError(() => {
              this.loading = false;
              this.failed = true;
              return EMPTY;
            }),
          ),
        ),
      )
      .subscribe((res) => {
        this.rows = res.rows;
        this.sapFailed = res.sapFailed;
        this.failed = false;
        this.loading = false;
        this.loadedAt = Date.now();
      });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  /** Quay lại tab trình duyệt sau khi ẩn lâu → cập nhật ngay */
  @HostListener("document:visibilitychange")
  onVisible(): void {
    if (!document.hidden && Date.now() - this.loadedAt >= REFRESH_MS) {
      this.refresh$.next();
    }
  }

  @HostListener("document:keydown.escape")
  close(): void {
    this.isOpen = false;
  }

  get badge(): string {
    return this.rows.length > 99 ? "99+" : String(this.rows.length);
  }

  get shown(): MaterialRequest[] {
    return this.rows.slice(0, MAX_ROWS);
  }

  toggle(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.refresh$.next();
    }
  }

  viewAll(): void {
    this.close();
    this.tabs.openTab("Phê duyệt đề nghị lĩnh", "/material-request/approval");
  }

  /** Mở chi tiết để duyệt / từ chối ngay (dialog tải khi cần, không nằm trong gói khởi động) */
  open(r: MaterialRequest): void {
    this.opening = r;
    const full$ =
      r.id == null
        ? this.service.getSapRequest(r.docEntry!)
        : this.service.getRequest(r.id);
    full$.subscribe({
      next: (full) => {
        void this.openDialog(full).finally(() => (this.opening = null));
      },
      error: (e: { message?: string; status?: number }) => {
        this.opening = null;
        this.notify.error(
          e.status === undefined && e.message
            ? e.message
            : `Không tải được đề nghị ${r.code}`,
        );
        this.refresh$.next();
      },
    });
  }

  private async openDialog(request: MaterialRequest): Promise<void> {
    const { MaterialRequestDetailDialogComponent } = await import(
      "app/entities/material-request/detail-dialog/material-request-detail-dialog.component"
    );
    this.close();
    this.dialog.open(MaterialRequestDetailDialogComponent, {
      ...(window.innerWidth <= 768
        ? {
            width: "100vw",
            maxWidth: "100vw",
            height: "100vh",
            panelClass: "m-full-dialog",
          }
        : { width: "1200px", maxWidth: "96vw" }),
      autoFocus: false,
      data: {
        request,
        approveView: true,
        // Người khác vừa duyệt xong → chỉ xem
        choices:
          request.status === "pending"
            ? this.approval.choices(request)
            : undefined,
      },
    });
  }
}
