import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Inject,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatTooltipModule } from "@angular/material/tooltip";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { combineLatest, of } from "rxjs";
import { catchError, take } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { resolveHttpErrorMessage } from "app/entities/generate-tem-in/service/receiving-supplies.service";
import {
  DeliveryNotificationDetailDto,
  InfoTemNccService,
  SapPor1R1Dto,
  toText,
} from "../../services/info-tem-ncc.service";
import {
  SapTokenProfile,
  SsoUserService,
} from "../../services/sso-user.service";
import { VendorLabelSendService } from "../../services/vendor-label-send.service";
import { openChoiceDialog } from "../../shared/choice-dialog/choice-dialog.component";

export type RejectFilter = "unchecked" | "all";

export interface RejectReceiveDialogData {
  deliveryNotificationId: number;
  /** Mở sẵn bộ lọc: "unchecked" = chỉ vật tư chưa scan / khai báo */
  filter: RejectFilter;
  readOnly: boolean;
}

export interface RejectReceiveDialogResult {
  rejected: number;
}

interface RejectRow {
  line: SapPor1R1Dto;
  poCode: string;
  itemCode: string;
  materialName: string;
  whsCode: string;
  orderQty: number;
  scannedQty: number;
  boxCount: number;
  /** Lý do không chọn được (đã có thùng); rỗng = chọn được */
  blockedReason: string;
}

/**
 * Từ chối nhận vật tư: chọn các dòng vật tư chưa scan / khai báo → gửi SAP (gateway, cùng body
 * gửi SAP) với SL = 0. Dòng đã có thùng không từ chối được (xoá thùng trước).
 * Mở từ nút "Từ chối nhận" hoặc thẻ "Chưa check" (lọc sẵn vật tư chưa scan).
 */
@Component({
  selector: "jhi-reject-receive-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./reject-receive-dialog.component.html",
  styleUrls: ["./reject-receive-dialog.component.scss"],
})
export class RejectReceiveDialogComponent {
  loading = true;
  loadError = "";
  rows: RejectRow[] = [];
  picked = new Set<number>();
  filter: RejectFilter;
  colFilter = { po: "", material: "", whs: "" };
  sending = false;
  errorMsg = "";
  noticeNo = "";

  private detail: DeliveryNotificationDetailDto | null = null;
  private sapUser = "";
  private login = "";

  constructor(
    public dialogRef: MatDialogRef<
      RejectReceiveDialogComponent,
      RejectReceiveDialogResult
    >,
    @Inject(MAT_DIALOG_DATA) public data: RejectReceiveDialogData,
    private dialog: MatDialog,
    private sendService: VendorLabelSendService,
    private cdr: ChangeDetectorRef,
    infoTemNccService: InfoTemNccService,
    ssoUserService: SsoUserService,
    accountService: AccountService,
  ) {
    this.filter = data.filter;
    combineLatest([
      infoTemNccService.getDeliveryNotificationDetail(
        data.deliveryNotificationId,
      ),
      ssoUserService
        .getCurrentSapProfile()
        .pipe(
          catchError(() => of<SapTokenProfile>({ sapUser: "", whsCodes: [] })),
        ),
      accountService.identity().pipe(take(1)),
    ])
      .pipe(take(1))
      .subscribe({
        next: ([detail, profile, account]) => {
          this.detail = detail;
          this.noticeNo = toText(detail.deliveryNotificationCode);
          this.sapUser = profile.sapUser;
          this.login = toText(account?.login) || "unknown";
          this.rows = this.buildRows(detail);
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (err: unknown) => {
          this.loading = false;
          this.loadError = resolveHttpErrorMessage(
            err,
            "Không tải được chi tiết đơn.",
          );
          this.cdr.markForCheck();
        },
      });
  }

  get uncheckedCount(): number {
    return this.rows.filter((r) => r.scannedQty === 0).length;
  }

  get checkedCount(): number {
    return this.rows.length - this.uncheckedCount;
  }

  get filteredRows(): RejectRow[] {
    const po = this.colFilter.po.trim().toLowerCase();
    const mat = this.colFilter.material.trim().toLowerCase();
    const whs = this.colFilter.whs.trim().toLowerCase();
    return this.rows.filter(
      (r) =>
        (this.filter === "all" || r.scannedQty === 0) &&
        (!po || r.poCode.toLowerCase().includes(po)) &&
        (!mat ||
          r.itemCode.toLowerCase().includes(mat) ||
          r.materialName.toLowerCase().includes(mat)) &&
        (!whs || r.whsCode.toLowerCase().includes(whs)),
    );
  }

  get hasColFilter(): boolean {
    const f = this.colFilter;
    return !!(f.po.trim() || f.material.trim() || f.whs.trim());
  }

  private get selectableFiltered(): RejectRow[] {
    return this.filteredRows.filter((r) => !r.blockedReason);
  }

  get allPicked(): boolean {
    const rows = this.selectableFiltered;
    return rows.length > 0 && rows.every((r) => this.picked.has(r.line.id));
  }

  get somePicked(): boolean {
    return (
      !this.allPicked &&
      this.selectableFiltered.some((r) => this.picked.has(r.line.id))
    );
  }

  get pickedRows(): RejectRow[] {
    return this.rows.filter((r) => this.picked.has(r.line.id));
  }

  get pickedOrderQty(): number {
    return this.pickedRows.reduce((s, r) => s + r.orderQty, 0);
  }

  isPicked(r: RejectRow): boolean {
    return this.picked.has(r.line.id);
  }

  toggle(r: RejectRow): void {
    if (this.sending || this.data.readOnly || r.blockedReason) {
      return;
    }
    if (this.picked.has(r.line.id)) {
      this.picked.delete(r.line.id);
    } else {
      this.picked.add(r.line.id);
    }
  }

  toggleAll(checked: boolean): void {
    for (const r of this.selectableFiltered) {
      if (checked) {
        this.picked.add(r.line.id);
      } else {
        this.picked.delete(r.line.id);
      }
    }
  }

  trackRow(_: number, r: RejectRow): number {
    return r.line.id;
  }

  close(): void {
    if (!this.sending) {
      this.dialogRef.close();
    }
  }

  confirm(): void {
    const rows = this.pickedRows;
    if (!rows.length || !this.detail || this.sending || this.data.readOnly) {
      return;
    }
    openChoiceDialog(this.dialog, {
      title: "Xác nhận từ chối nhận",
      highlight: this.noticeNo || undefined,
      message: `Gửi SAP ${rows.length} vật tư với số lượng nhận = 0. Không hoàn tác được:`,
      items: rows
        .slice(0, 10)
        .map(
          (r) =>
            `PO ${r.poCode} · ${r.itemCode}${r.materialName ? ` (${r.materialName})` : ""}`,
        )
        .concat(
          rows.length > 10 ? [`… và ${rows.length - 10} vật tư khác`] : [],
        ),
      confirmText: "Từ chối nhận",
      cancelText: "Hủy",
      tone: "warning",
    }).subscribe((ok) => {
      if (ok) {
        this.send(rows);
      }
    });
  }

  private send(rows: RejectRow[]): void {
    if (!this.detail) {
      return;
    }
    this.sending = true;
    this.errorMsg = "";
    this.dialogRef.disableClose = true;
    this.cdr.markForCheck();
    this.sendService
      .sendRejectToSap(
        this.detail,
        rows.map((r) => r.line),
        this.sapUser,
        this.login,
      )
      .subscribe({
        next: () => {
          this.dialogRef.disableClose = false;
          this.dialogRef.close({ rejected: rows.length });
        },
        error: (err: unknown) => {
          this.sending = false;
          this.dialogRef.disableClose = false;
          this.errorMsg = resolveHttpErrorMessage(
            err,
            "Gửi từ chối nhận thất bại.",
          );
          this.cdr.markForCheck();
        },
      });
  }

  private buildRows(detail: DeliveryNotificationDetailDto): RejectRow[] {
    return (detail.sapPor1R1List ?? [])
      .map((line): RejectRow => {
        const boxes = line.vendorLabelInfoList ?? [];
        const scannedQty = boxes.reduce(
          (s, b) => s + Number(b.initialQuantity ?? 0),
          0,
        );
        const blockedReason =
          boxes.length > 0
            ? `Đã có ${boxes.length} thùng — xoá thùng trước khi từ chối`
            : "";
        return {
          line,
          poCode: toText(line.docEntry) || "—",
          itemCode: toText(line.itemCode),
          materialName: toText(line.dscription),
          whsCode: toText(line.whsCode),
          orderQty: Number(line.quantity ?? 0),
          scannedQty,
          boxCount: boxes.length,
          blockedReason,
        };
      })
      .sort(
        (a, b) =>
          Number(a.scannedQty > 0) - Number(b.scannedQty > 0) ||
          a.poCode.localeCompare(b.poCode, undefined, { numeric: true }) ||
          a.itemCode.localeCompare(b.itemCode),
      );
  }
}
