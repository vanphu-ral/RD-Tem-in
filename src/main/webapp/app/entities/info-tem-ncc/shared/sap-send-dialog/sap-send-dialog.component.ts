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
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { combineLatest, of } from "rxjs";
import { catchError, map, take } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { resolveHttpErrorMessage } from "app/entities/generate-tem-in/service/receiving-supplies.service";
import {
  DeliveryNotificationDetailDto,
  InfoTemNccService,
  toText,
} from "../../services/info-tem-ncc.service";
import {
  SapTokenProfile,
  SsoUserService,
} from "../../services/sso-user.service";
import {
  IQC_WHS_CODE,
  isSendFlagOn,
  SapSendStage,
  SapWarehouseSendResult,
  SendBoxEntry,
  VendorLabelSendService,
} from "../../services/vendor-label-send.service";

export interface SapSendDialogData {
  /** Tiêu đề phạm vi gửi (vd "Cả đơn IPR1226/0249" / "PO 45980") */
  scopeLabel: string;
  /** Các thùng chưa gửi SAP */
  entries: SendBoxEntry[];
  /** Số thùng đã gửi trước đó — bỏ qua */
  skippedCount: number;
}

export interface SapSendDialogResult {
  sapResult: SapWarehouseSendResult;
}

type RowKind = "own" | "iqc" | "other";
type KindFilter = "all" | RowKind;

/** Tiến độ nhập kho của 1 dòng PO (theo chi tiết đơn mới nhất) */
interface LineProgress {
  orderQty: number;
  /** SL các thùng đã gửi SAP (đã nhập kho) */
  sentQty: number;
}

/** 1 dòng = 1 vật tư của 1 dòng PO (sapPor1Id) */
interface SapRow {
  key: string;
  lineId: number | null;
  poCode: string;
  sapCode: string;
  materialName: string;
  whsCode: string;
  kind: RowKind;
  boxCount: number;
  /** SL gửi đợt này = tổng SL các thùng chưa gửi */
  sendQty: number;
  entries: SendBoxEntry[];
  /** Kho gửi SAP: kho của dòng; IQC → giữ IQC hoặc chuyển về 1 kho của người gửi */
  targetWhs: string;
  /** null = đang tải / không tải được chi tiết đơn */
  progress: LineProgress | null;
}

/**
 * Gửi SAP toàn màn hình: trái = vật tư chưa gửi (tìm, lọc kho, tích chọn), phải = danh sách
 * gửi (chỉ gửi các vật tư ở đây). Mỗi kho gửi 1 phiếu SAP; IQC được giữ IQC hoặc chuyển về kho
 * của người gửi. Cột tiến độ: SL đã nhập kho (đã gửi SAP) / SL PO, kèm phần sẽ nhập đợt này.
 */
@Component({
  selector: "jhi-sap-send-dialog",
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
  templateUrl: "./sap-send-dialog.component.html",
  styleUrls: ["./sap-send-dialog.component.scss"],
})
export class SapSendDialogComponent {
  readonly iqc = IQC_WHS_CODE;

  /** Kho người gửi quản lý (claim whsCode, bỏ IQC): null = đang tải */
  ownWhs: string[] | null = null;
  sapUser = "";
  senderLabel = "";
  /** Đang tải chi tiết đơn (tiến độ theo PO) */
  loadingProgress = true;

  rows: SapRow[] = [];
  /** Khoá các dòng ở danh sách gửi (bên phải) */
  picked = new Set<string>();

  /** Lọc theo từng cột bảng bên trái */
  colFilter = { po: "", material: "", whs: "" };
  kindFilter: KindFilter = "all";
  /** Giá trị đang hiện ở select "Kho gửi" trên header (null = chưa chọn) */
  bulkTarget: string | null = null;

  sending = false;
  stage: SapSendStage | null = null;
  errorMsg = "";

  /** Tiến độ theo id dòng PO (chi tiết đơn có thể về trước hoặc sau thông tin tài khoản) */
  private progressMap = new Map<number, LineProgress>();

  constructor(
    public dialogRef: MatDialogRef<SapSendDialogComponent, SapSendDialogResult>,
    @Inject(MAT_DIALOG_DATA) public data: SapSendDialogData,
    ssoUserService: SsoUserService,
    accountService: AccountService,
    infoTemNccService: InfoTemNccService,
    private sendService: VendorLabelSendService,
    private cdr: ChangeDetectorRef,
  ) {
    const orderId = data.entries[0]?.record.deliveryNotificationId ?? null;
    combineLatest([
      accountService.identity().pipe(take(1)),
      ssoUserService
        .getCurrentSapProfile()
        .pipe(
          catchError(() => of<SapTokenProfile>({ sapUser: "", whsCodes: [] })),
        ),
    ])
      .pipe(take(1))
      .subscribe(([account, profile]) => {
        const name = [account?.firstName, account?.lastName]
          .filter(Boolean)
          .join(" ");
        const login = account?.login ?? "";
        this.senderLabel = name ? `${login} - ${name}` : login;
        this.sapUser = profile.sapUser;
        this.ownWhs = profile.whsCodes.filter((w) => w !== IQC_WHS_CODE);
        this.rows = this.buildRows(this.ownWhs);
        // Vật tư kho của mình chọn sẵn sang danh sách gửi
        for (const r of this.rows) {
          if (r.kind === "own") {
            this.picked.add(r.key);
          }
        }
        this.cdr.markForCheck();
      });

    (orderId === null
      ? of(null)
      : infoTemNccService
          .getDeliveryNotificationDetail(orderId)
          .pipe(
            catchError(() => of(null as DeliveryNotificationDetailDto | null)),
          )
    )
      .pipe(map((detail) => this.progressByLine(detail)))
      .subscribe((byLine) => {
        this.loadingProgress = false;
        this.progressMap = byLine;
        for (const r of this.rows) {
          r.progress =
            r.lineId === null ? null : (byLine.get(r.lineId) ?? null);
        }
        this.cdr.markForCheck();
      });
  }

  // ==================== Bên trái ====================

  get hasAccountWhs(): boolean {
    return this.ownWhs !== null && this.ownWhs.length > 0;
  }

  /** Nhãn kho của người gửi: "03, 05" */
  get ownWhsLabel(): string {
    return (this.ownWhs ?? []).join(", ");
  }

  countOf(kind: KindFilter): number {
    return kind === "all"
      ? this.rows.length
      : this.rows.filter((r) => r.kind === kind).length;
  }

  get filteredRows(): SapRow[] {
    const has = (value: string, q: string): boolean =>
      !q.trim() || value.toLowerCase().includes(q.trim().toLowerCase());
    const f = this.colFilter;
    return this.rows.filter(
      (r) =>
        (this.kindFilter === "all" || r.kind === this.kindFilter) &&
        has(r.poCode, f.po) &&
        (has(r.sapCode, f.material) || has(r.materialName, f.material)) &&
        has(r.whsCode || "(trống)", f.whs),
    );
  }

  /** Các dòng đang lọc chọn được (không phải kho khác) */
  private get selectableFiltered(): SapRow[] {
    return this.filteredRows.filter((r) => r.kind !== "other");
  }

  get allFilteredPicked(): boolean {
    const rows = this.selectableFiltered;
    return rows.length > 0 && rows.every((r) => this.picked.has(r.key));
  }

  get someFilteredPicked(): boolean {
    return (
      !this.allFilteredPicked &&
      this.selectableFiltered.some((r) => this.picked.has(r.key))
    );
  }

  toggleAllFiltered(checked: boolean): void {
    for (const r of this.selectableFiltered) {
      if (checked) {
        this.picked.add(r.key);
      } else {
        this.picked.delete(r.key);
      }
    }
  }

  isPicked(r: SapRow): boolean {
    return this.picked.has(r.key);
  }

  togglePick(r: SapRow): void {
    if (this.sending || r.kind === "other") {
      return;
    }
    if (this.picked.has(r.key)) {
      this.picked.delete(r.key);
    } else {
      this.picked.add(r.key);
    }
  }

  // ==================== Bên phải ====================

  get pickedRows(): SapRow[] {
    return this.rows.filter((r) => this.picked.has(r.key));
  }

  unpick(r: SapRow): void {
    if (!this.sending) {
      this.picked.delete(r.key);
    }
  }

  clearPicked(): void {
    if (!this.sending) {
      this.picked.clear();
    }
  }

  /** Số vật tư IQC trong danh sách gửi (đổi kho gửi được) */
  get pickedIqcCount(): number {
    return this.pickedRows.filter((r) => r.kind === "iqc").length;
  }

  /** Select trên header cột Kho gửi: áp kho cho mọi vật tư IQC trong danh sách gửi */
  applyTargetToAll(target: string | null): void {
    this.bulkTarget = target;
    if (target === null) {
      return;
    }
    for (const r of this.pickedRows) {
      if (r.kind === "iqc") {
        r.targetWhs = target;
      }
    }
  }

  get pickedBoxCount(): number {
    return this.pickedRows.reduce((s, r) => s + r.boxCount, 0);
  }

  get pickedQty(): number {
    return this.pickedRows.reduce((s, r) => s + r.sendQty, 0);
  }

  /** Vật tư IQC chuyển về kho của người gửi */
  get movingRows(): SapRow[] {
    return this.pickedRows.filter(
      (r) => r.kind === "iqc" && r.targetWhs !== IQC_WHS_CODE,
    );
  }

  /** Phiếu SAP sẽ gửi: gom vật tư theo kho gửi */
  get requestGroups(): { whsCode: string; count: number }[] {
    const byWhs = new Map<string, number>();
    for (const r of this.pickedRows) {
      byWhs.set(r.targetWhs, (byWhs.get(r.targetWhs) ?? 0) + 1);
    }
    return [...byWhs].map(([whsCode, count]) => ({ whsCode, count }));
  }

  get canSend(): boolean {
    return (
      this.hasAccountWhs &&
      !!this.sapUser &&
      !this.sending &&
      this.pickedRows.length > 0
    );
  }

  // ==================== Tiến độ ====================

  /** % đã nhập kho trên SL PO (null = không có SL PO / chưa tải) */
  sentPercent(r: SapRow): number | null {
    const p = r.progress;
    return p && p.orderQty > 0 ? (p.sentQty / p.orderQty) * 100 : null;
  }

  /** % sau khi gửi đợt này */
  afterPercent(r: SapRow): number | null {
    const p = r.progress;
    return p && p.orderQty > 0
      ? ((p.sentQty + r.sendQty) / p.orderQty) * 100
      : null;
  }

  /** Vượt SL PO → tô cam */
  isOver(r: SapRow, after: boolean): boolean {
    return ((after ? this.afterPercent(r) : this.sentPercent(r)) ?? 0) > 100;
  }

  barWidth(value: number | null): number {
    return Math.max(0, Math.min(100, value ?? 0));
  }

  formatPercent(value: number | null): string {
    if (value === null) {
      return "—";
    }
    const rounded =
      value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
    return `${String(rounded).replace(".", ",")}%`;
  }

  kindLabel(r: SapRow): string {
    if (r.kind === "other") {
      return `Kho ${r.whsCode || "(trống)"} — không thuộc tài khoản của bạn`;
    }
    return "";
  }

  // ==================== Gửi ====================

  confirm(): void {
    if (!this.canSend || !this.ownWhs) {
      return;
    }
    const picked = this.pickedRows;
    const entries = picked.flatMap((r) => r.entries);
    const moves = new Map<number, string>();
    for (const r of this.movingRows) {
      for (const e of r.entries) {
        const id = e.record.sapPor1Id ?? null;
        if (id !== null) {
          moves.set(id, r.targetWhs);
        }
      }
    }
    this.sending = true;
    this.stage = null;
    this.errorMsg = "";
    this.dialogRef.disableClose = true;
    this.sendService
      .sendSapToWarehouse(
        entries,
        this.ownWhs,
        this.sapUser,
        moves,
        (stage) => {
          this.stage = stage;
          this.cdr.markForCheck();
        },
      )
      .subscribe({
        next: (res) => {
          this.dialogRef.disableClose = false;
          this.dialogRef.close({ sapResult: res });
        },
        error: (err: unknown) => {
          this.sending = false;
          this.stage = null;
          this.dialogRef.disableClose = false;
          this.errorMsg = resolveHttpErrorMessage(err, "Gửi SAP thất bại.");
          this.cdr.markForCheck();
        },
      });
  }

  close(): void {
    if (!this.sending) {
      this.dialogRef.close();
    }
  }

  trackRow(_: number, r: SapRow): string {
    return r.key;
  }

  // ==================== Dựng dữ liệu ====================

  /** Gom thùng theo dòng vật tư (sapPor1Id) */
  private buildRows(ownWhs: string[]): SapRow[] {
    const byLine = new Map<string, SapRow>();
    for (const e of this.data.entries) {
      const lineId = e.record.sapPor1Id ?? null;
      const key = String(lineId ?? `${toText(e.poCode)}|${toText(e.sapCode)}`);
      const whs = toText(e.whsCode);
      const kind: RowKind = ownWhs.includes(whs)
        ? "own"
        : whs === IQC_WHS_CODE
          ? "iqc"
          : "other";
      const row = byLine.get(key) ?? {
        key,
        lineId,
        poCode: toText(e.poCode),
        sapCode: toText(e.sapCode),
        materialName: toText(e.materialName),
        whsCode: whs,
        kind,
        boxCount: 0,
        sendQty: 0,
        entries: [],
        // IQC: 1 kho của mình → mặc định chuyển về kho đó; nhiều kho → giữ IQC, người dùng chọn
        targetWhs: kind === "iqc" && ownWhs.length === 1 ? ownWhs[0] : whs,
        progress:
          lineId === null ? null : (this.progressMap.get(lineId) ?? null),
      };
      row.boxCount++;
      row.sendQty += Number(e.record.initialQuantity ?? 0);
      row.entries.push(e);
      byLine.set(key, row);
    }
    const order: Record<RowKind, number> = { own: 0, iqc: 1, other: 2 };
    return [...byLine.values()].sort(
      (a, b) =>
        order[a.kind] - order[b.kind] ||
        a.poCode.localeCompare(b.poCode, undefined, { numeric: true }) ||
        a.sapCode.localeCompare(b.sapCode),
    );
  }

  private progressByLine(
    detail: DeliveryNotificationDetailDto | null,
  ): Map<number, LineProgress> {
    const result = new Map<number, LineProgress>();
    for (const line of detail?.sapPor1R1List ?? []) {
      const sentQty = (line.vendorLabelInfoList ?? [])
        .filter((b) => isSendFlagOn(b.sapSendStatus))
        .reduce((s, b) => s + Number(b.initialQuantity ?? 0), 0);
      result.set(line.id, { orderQty: Number(line.quantity ?? 0), sentQty });
    }
    return result;
  }
}
