import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule, formatNumber } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import {
  AppUser,
  ResolvedApprover,
} from "app/entities/approval-scenario/approval-scenario.models";
import { MrConfirmService } from "../shared/mr-confirm-dialog.component";
import {
  MaterialRequestService,
  splitParts,
  stockQty,
} from "../material-request.service";
import {
  MaterialRequest,
  MaterialRequestItem,
  STATUS_LABEL,
  SapWarehouseStock,
  ApproveCheck,
} from "../material-request.models";

export interface MaterialRequestDetailDialogData {
  request: MaterialRequest;
  /** Mở từ màn Phê duyệt */
  approveView?: boolean;
  /** Màn Phê duyệt + phiếu chờ duyệt; không có → chỉ xem */
  check?: ApproveCheck;
}

/** Xem chi tiết đề nghị; đề nghị chờ duyệt thì duyệt / từ chối ngay tại đây */
@Component({
  selector: "jhi-material-request-detail-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-detail-dialog.component.html",
  styleUrls: ["./material-request-detail-dialog.component.scss"],
})
export class MaterialRequestDetailDialogComponent implements OnInit {
  r: MaterialRequest;
  readonly check?: ApproveCheck;
  readonly approver: ResolvedApprover | null;
  busy = false;
  /** Ô tìm ở header bảng vật tư; stock: "enough" = đủ, "short" = tồn kho xuất < SL yêu cầu */
  filters = { code: "", name: "", unit: "", part: "", stock: "" };
  readonly statusLabel = STATUS_LABEL;
  readonly isMobile = window.innerWidth <= 768;
  approveView: boolean;
  private stockState: "loading" | "done" | "error" = "loading";
  private stock: SapWarehouseStock[] = [];
  private me = "";
  private meLogin = "";

  constructor(
    private dialogRef: MatDialogRef<
      MaterialRequestDetailDialogComponent,
      boolean
    >,
    @Inject(MAT_DIALOG_DATA) data: MaterialRequestDetailDialogData,
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private account: AccountService,
    private notify: NotificationService,
    private confirm: MrConfirmService,
  ) {
    this.r = data.request;
    this.approveView = !!data.approveView;
    this.check = data.check;
    this.approver = scenarios.resolveRequest(this.r.toWarehouse);
  }

  ngOnInit(): void {
    this.loadStock();
    this.account.identity().subscribe((a) => {
      if (a) {
        this.meLogin = a.login;
        this.me = `${a.login} - ${[a.lastName, a.firstName].filter(Boolean).join(" ") || a.login}`;
      }
    });
  }

  get totalQty(): number {
    return this.r.items.reduce((s, i) => s + i.qty, 0);
  }

  get canApprove(): boolean {
    return !!this.check && !this.check.blockedReason;
  }

  /** Tên người đã duyệt nếu thuộc nhóm này, "" nếu không */
  signedName(groupId: number): string {
    const signed =
      this.approver &&
      this.r.status !== "rejected" &&
      this.scenarios.signedGroup(this.approver, this.r.approvedBy);
    return signed && signed.groupId === groupId ? signed.name : "";
  }

  userNames(users: AppUser[]): string {
    return users.map((u) => `${u.code} - ${u.name}`).join("\n");
  }

  get blockedReason(): string {
    return this.check?.blockedReason ?? "";
  }

  /** Vật tư sau khi lọc ở header */
  get filteredItems(): MaterialRequestItem[] {
    const f = this.filters;
    const has = (v: string, q: string): boolean =>
      v.toLowerCase().includes(q.trim().toLowerCase());
    return this.r.items.filter(
      (i) =>
        has(i.code, f.code) &&
        has(i.name, f.name) &&
        has(i.unit, f.unit) &&
        has(i.partNumber, f.part) &&
        (!f.stock ||
          (i.stockIssue != null &&
            i.qty > i.stockIssue === (f.stock === "short"))),
    );
  }

  /** Part khai trên phiếu + part khác đang có trong kho; không có part nào vẫn trả 1 phần tử rỗng */
  partsOf(i: MaterialRequestItem): string[] {
    const parts = new Set([
      ...splitParts(i.partNumber),
      ...this.stock
        .filter((s) => s.sapCode === i.code)
        .map((s) => s.partNumber),
    ]);
    return parts.size ? [...parts] : [""];
  }

  /** Part có trong kho nhưng không khai trên phiếu */
  isStockOnly(i: MaterialRequestItem, part: string): boolean {
    return !!part && !splitParts(i.partNumber).includes(part);
  }

  /** Số tồn của 1 part của vật tư tại 1 kho; không có tồn → 0 */
  stockOf(i: MaterialRequestItem, part: string, warehouse: string): string {
    if (!warehouse) {
      return "Chưa có kho";
    }
    if (this.stockState !== "done") {
      return this.stockState === "error" ? "Lỗi tra tồn" : "Đang tra...";
    }
    return formatNumber(
      stockQty(
        this.stock.filter((s) => s.partNumber === part),
        i.code,
        warehouse,
      ),
      "vi",
    );
  }

  /** Số mã có tồn kho xuất thấp hơn SL yêu cầu */
  get lowStockCount(): number {
    return this.r.items.filter(
      (i) => i.stockIssue != null && i.qty > i.stockIssue,
    ).length;
  }

  /** Mobile: hỏi lại trước khi duyệt */
  confirmApprove(): void {
    this.confirm
      .ask({
        title: "Xác nhận phê duyệt",
        message: `Bạn có chắc chắn muốn phê duyệt đề nghị lĩnh #${this.r.code} không?`,
        confirmText: "Phê duyệt",
      })
      .subscribe((ok) => ok && this.approve());
  }

  approve(): void {
    this.decide("approved");
  }

  reject(): void {
    this.confirm
      .askReason({
        title: `Từ chối đề nghị ${this.r.code}?`,
        message: "Đề nghị bị từ chối sẽ không chuyển sang Xuất chuyển kho.",
        confirmText: "Từ chối",
        danger: true,
        reasonLabel: "Lý do từ chối",
      })
      .subscribe((reason) => reason && this.decide("rejected", reason));
  }

  close(): void {
    this.dialogRef.close(false);
  }

  /** PENDING → APPROVED / REJECTED; approver = tài khoản người thao tác */
  private decide(status: "approved" | "rejected", reason?: string): void {
    const verb = status === "approved" ? "duyệt" : "từ chối";
    this.busy = true;
    const request = {
      ...this.r,
      scenarioId: this.approver?.scenarioId ?? this.r.scenarioId,
    };
    this.service.decide(request, status, this.meLogin, reason).subscribe({
      next: () => {
        this.notify.success(`Đã ${verb} ${this.r.code}`);
        this.dialogRef.close(true);
      },
      error: () => {
        this.busy = false;
        this.notify.error(`Không ${verb} được ${this.r.code}`);
      },
    });
  }

  /** Tồn tại kho xuất / kho nhận theo mã SAP; tồn của vật tư = tổng mọi part trong kho */
  private loadStock(): void {
    const { fromWarehouse: from, toWarehouse: to } = this.r;
    if (!this.r.items.length || (!from && !to)) {
      return;
    }
    this.service
      .getStock(
        this.r.items.map((i) => i.code),
        [from, to],
      )
      .subscribe({
        next: (stock) => {
          this.stock = stock;
          this.r.items = this.r.items.map((i) => ({
            ...i,
            stockIssue: from ? stockQty(stock, i.code, from) : null,
            stockReceive: to ? stockQty(stock, i.code, to) : null,
          }));
          this.stockState = "done";
        },
        error: () => (this.stockState = "error"),
      });
  }
}
