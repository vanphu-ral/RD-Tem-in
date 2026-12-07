import {
  Component,
  EventEmitter,
  HostListener,
  Inject,
  Input,
  OnInit,
  Optional,
  Output,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatTooltipModule } from "@angular/material/tooltip";
import { from } from "rxjs";
import { map, mergeMap, take, toArray } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { resolveHttpErrorMessage } from "app/entities/generate-tem-in/service/receiving-supplies.service";
import { buildVendorQrCode } from "app/entities/generate-tem-in/receiving-supplies/vendor-reel-log-import.util";
import {
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "../../services/info-tem-ncc.service";
import { VendorQrMappingConfig } from "../../shared/vendor-qr-mapping.util";
import { buildDefaultUserData4 } from "../../shared/scan-item-columns.util";
import { boxLocation } from "../../shared/box-location.util";
import { openVendorNccLabelPrint } from "../../shared/split-label-print.util";
import { isPanaSent, sendUnknownPanacim } from "../../shared/unknown-panacim";
import { openChoiceDialog } from "../../shared/choice-dialog/choice-dialog.component";
import {
  SendBoxEntry,
  VendorLabelSendService,
} from "../../services/vendor-label-send.service";
import {
  readUnknownMeta,
  UnknownMeta,
  unknownStatus,
  UnknownTone,
  writeUnknownMeta,
} from "../../shared/unknown-material.util";
import {
  SPLIT_BUSINESS_TYPE,
  SplitInventoryService,
} from "../../shared/split-inventory.service";
import {
  UnknownDeclareDialogComponent,
  UnknownDeclareDialogData,
  UnknownDeclareDialogResult,
  UnknownMaterialLine,
} from "../unknown-declare-dialog/unknown-declare-dialog.component";
import {
  UnknownRescanDialogComponent,
  UnknownRescanDialogData,
  UnknownRescanDialogResult,
} from "../unknown-rescan-dialog/unknown-rescan-dialog.component";
import {
  UnknownSplitDialogComponent,
  UnknownSplitDialogData,
  UnknownSplitDialogResult,
} from "../unknown-split-dialog/unknown-split-dialog.component";

export interface UnknownListDialogData {
  deliveryNotificationId: number;
  deliveryNotice: string;
  vendorCode: string;
  vendorName: string;
  vehicleNumber: string;
  invoiceNumber: string;
  contractCode: string;
  /** Dòng vật tư của đơn — khai báo mới + tên / kho theo mã SAP */
  lines: UnknownMaterialLine[];
  mappingConfig: VendorQrMappingConfig | null;
  isMobile: boolean;
  /** Đơn đã hoàn thành → chỉ xem (vẫn in tem / xem thùng đã quét) */
  readOnly?: boolean;
}

export interface UnknownListDialogResult {
  changed: boolean;
}

type Filter = "all" | "noLabel" | "waitScan" | "noLot";

interface Row {
  rec: VendorLabelInfoDto;
  meta: UnknownMeta;
  status: { label: string; tone: UnknownTone };
  selected: boolean;
}

/** Thùng thật đã quét bù vào tem đại diện */
interface ScannedChild {
  reelId: string;
  partNumber: string;
  quantity: number;
  lot: string;
  manufacturingDate: string;
  expirationDate: string;
  location: string;
  createdBy: string;
  createdAt: string;
}

/** Mobile: 1 vật tư → tem "có tem, chưa quét" + tem "không có tem" */
interface MaterialBlock {
  sapCode: string;
  materialName: string;
  poCodes: string;
  hidden: Row[];
  noLabel: Row[];
  noLabelQty: number;
  /** Tem đại diện chờ quét: đã quét / tổng thùng khai báo */
  scanned: number;
  declaredBoxes: number;
  noLot: number;
  /** Có tem vừa cập nhật → highlight thẻ vật tư */
  flash: boolean;
}

interface Group {
  key: string;
  sapCode: string;
  materialName: string;
  source: UnknownMeta["source"];
  poCodes: string;
  totalQty: number;
  rows: Row[];
}

@Component({
  selector: "jhi-unknown-list-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatTooltipModule,
  ],
  templateUrl: "./unknown-list-dialog.component.html",
  styleUrls: ["./unknown-list-dialog.component.scss"],
})
export class UnknownListDialogComponent implements OnInit {
  /** Nhúng làm tab trong màn Scan (không phải dialog): ẩn header/nút Khai báo, F3 do màn Scan xử lý */
  @Input() embedded = false;
  /** Dữ liệu khi nhúng; đổi object → tải lại */
  @Input() set listData(v: UnknownListDialogData) {
    this.data = v;
    if (this.inited) {
      this.load();
    }
  }
  /** Khi nhúng: báo màn cha có thay đổi để tải lại số liệu */
  @Output() changedChange = new EventEmitter<void>();

  isLoading = false;
  isBusy = false;
  filter: Filter = "all";
  /** Ẩn tem đã xử lý xong */
  pendingOnly = true;
  rows: Row[] = [];
  /** Tem vừa thay đổi sau lần tải lại gần nhất → highlight ngắn */
  flashIds = new Set<number>();
  /** Tem đại diện đang mở danh sách thùng đã quét bù */
  expandedIds = new Set<number>();
  /** Thùng đã quét bù theo id tem đại diện (null = đang tải) */
  scannedChildren = new Map<number, ScannedChild[] | null>();
  /** Mobile: vật tư đang mở (theo mã SAP) */
  expandedSaps = new Set<string>();
  /** Mobile: đang bật chọn nhiều tem (bổ sung lot hàng loạt) */
  selectMode = false;
  /** Mobile: tem đang xem chi tiết (bảng trượt dưới) */
  detailRow: Row | null = null;

  /** Bổ sung lot hàng loạt */
  showLotForm = false;
  lotValue = "";
  lotMfg = "";
  lotExp = "";

  private changed = false;
  /** Đang mở dialog con (khai báo / quét bù) → F3 không mở chồng */
  private childOpen = false;
  private allReelIds: string[] = [];
  private currentUser = "";
  private inited = false;
  private flashTimer?: ReturnType<typeof setTimeout>;
  /** Bản ghi hiện tại của đơn theo ReelID — lấy SL / lot mới nhất của thùng */
  private recordsByReel = new Map<string, VendorLabelInfoDto>();

  constructor(
    @Optional()
    private dialogRef: MatDialogRef<
      UnknownListDialogComponent,
      UnknownListDialogResult
    > | null,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: UnknownListDialogData,
    private dialog: MatDialog,
    private infoTemNccService: InfoTemNccService,
    private notificationService: NotificationService,
    private accountService: AccountService,
    private splitInventoryService: SplitInventoryService,
    private sendService: VendorLabelSendService,
  ) {}

  ngOnInit(): void {
    this.accountService
      .getAuthenticationState()
      .pipe(take(1))
      .subscribe((account) => {
        this.currentUser = account?.login ?? "";
      });
    this.inited = true;
    this.load();
  }

  /** F3 = khai báo mới (desktop) */
  @HostListener("document:keydown", ["$event"])
  onKey(event: KeyboardEvent): void {
    if (
      event.key === "F3" &&
      !this.embedded &&
      !this.data.isMobile &&
      !this.isBusy &&
      !this.childOpen
    ) {
      event.preventDefault();
      event.stopPropagation();
      this.onDeclare();
    }
  }

  // ==================== Hiển thị ====================

  get visibleRows(): Row[] {
    return this.rows.filter((r) => {
      if (this.pendingOnly && !this.isPending(r)) {
        return false;
      }
      switch (this.filter) {
        case "noLabel":
          return r.meta.source === "NO_LABEL";
        case "waitScan":
          return (
            r.meta.source === "HIDDEN" && Number(r.rec.initialQuantity ?? 0) > 0
          );
        case "noLot":
          return !toText(r.rec.lot);
        default:
          return true;
      }
    });
  }

  get groups(): Group[] {
    const byKey = new Map<string, Group>();
    for (const r of this.visibleRows) {
      const sap = toText(r.rec.sapCode);
      const key = `${sap}|${r.meta.source}`;
      const g = byKey.get(key) ?? {
        key,
        sapCode: sap,
        materialName: this.materialName(sap),
        source: r.meta.source,
        poCodes: "",
        totalQty: 0,
        rows: [],
      };
      g.rows.push(r);
      g.totalQty += Number(r.rec.initialQuantity ?? 0);
      byKey.set(key, g);
    }
    const groups = [...byKey.values()];
    for (const g of groups) {
      g.poCodes = [
        ...new Set(g.rows.map((r) => toText(r.rec.userData5)).filter(Boolean)),
      ].join(", ");
    }
    return groups;
  }

  /** Mobile: gom theo vật tư → nhóm "có tem, chưa quét" / "không có tem" */
  get materialBlocks(): MaterialBlock[] {
    const bySap = new Map<string, MaterialBlock>();
    for (const r of this.visibleRows) {
      const sap = toText(r.rec.sapCode);
      const b = bySap.get(sap) ?? {
        sapCode: sap,
        materialName: this.materialName(sap),
        poCodes: "",
        hidden: [],
        noLabel: [],
        noLabelQty: 0,
        scanned: 0,
        declaredBoxes: 0,
        noLot: 0,
        flash: false,
      };
      if (r.meta.source === "HIDDEN") {
        b.hidden.push(r);
        if (r.meta.kind === "REP") {
          b.scanned += r.meta.scanned ?? 0;
          b.declaredBoxes += (r.meta.scanned ?? 0) + r.meta.boxes;
        }
      } else {
        b.noLabel.push(r);
        b.noLabelQty += Number(r.rec.initialQuantity ?? 0);
      }
      if (!toText(r.rec.lot)) {
        b.noLot++;
      }
      b.flash ||= this.flashIds.has(r.rec.id);
      bySap.set(sap, b);
    }
    const blocks = [...bySap.values()];
    for (const b of blocks) {
      b.poCodes = [
        ...new Set(
          [...b.hidden, ...b.noLabel]
            .map((r) => toText(r.rec.userData5))
            .filter(Boolean),
        ),
      ].join(", ");
    }
    return blocks;
  }

  /** Mobile: chỉ 1 vật tư thì mở sẵn */
  isMaterialOpen(b: MaterialBlock, total: number): boolean {
    return total === 1 || this.expandedSaps.has(b.sapCode);
  }

  toggleMaterial(b: MaterialBlock): void {
    if (!this.expandedSaps.delete(b.sapCode)) {
      this.expandedSaps.add(b.sapCode);
    }
  }

  trackBlock(_i: number, b: MaterialBlock): string {
    return b.sapCode;
  }

  toggleSelectMode(): void {
    this.selectMode = !this.selectMode;
    if (!this.selectMode) {
      this.rows.forEach((r) => (r.selected = false));
      this.showLotForm = false;
    }
  }

  /** Mobile: nút chính trên dòng tem (thao tác phụ ở bảng chi tiết) */
  primaryAction(r: Row): "rescan" | "split" | "lot" | null {
    if (this.data.readOnly) {
      return null;
    }
    if (this.canRescan(r)) {
      return "rescan";
    }
    if (this.canSplit(r)) {
      return "split";
    }
    return r.rec.lot ? null : "lot";
  }

  onPrimary(r: Row, event: Event): void {
    event.stopPropagation();
    switch (this.primaryAction(r)) {
      case "rescan":
        this.onRescan(r);
        break;
      case "split":
        this.onSplit(r);
        break;
      case "lot":
        this.onOpenLotForm([r]);
        break;
    }
  }

  /** Chạm dòng tem: chế độ chọn → tích / bỏ tích; không thì mở bảng chi tiết */
  onRowTap(r: Row): void {
    if (this.selectMode) {
      r.selected = !r.selected;
      return;
    }
    this.detailRow = r;
  }

  onToggleScannedTap(r: Row, event: Event): void {
    event.stopPropagation();
    this.toggleScanned(r);
  }

  /** Thao tác từ bảng chi tiết → đóng bảng rồi chạy */
  fromDetail(action: "rescan" | "split" | "lot" | "scanned" | "pana"): void {
    const r = this.detailRow;
    this.detailRow = null;
    if (!r) {
      return;
    }
    switch (action) {
      case "rescan":
        this.onRescan(r);
        break;
      case "split":
        this.onSplit(r);
        break;
      case "lot":
        this.onOpenLotForm([r]);
        break;
      case "scanned":
        if (!this.expandedIds.has(r.rec.id)) {
          this.toggleScanned(r);
        }
        break;
      case "pana":
        this.onSendPana([r]);
        break;
    }
  }

  count(filter: Filter): number {
    const saved = this.filter;
    this.filter = filter;
    const n = this.visibleRows.length;
    this.filter = saved;
    return n;
  }

  get selectedRows(): Row[] {
    return this.visibleRows.filter((r) => r.selected);
  }

  get allSelected(): boolean {
    const rows = this.visibleRows;
    return rows.length > 0 && rows.every((r) => r.selected);
  }

  toggleAll(checked: boolean): void {
    this.visibleRows.forEach((r) => (r.selected = checked));
  }

  toggleGroup(g: Group, checked: boolean): void {
    g.rows.forEach((r) => (r.selected = checked));
  }

  /** groups/visibleRows là getter tạo mảng mới mỗi lần CD → phải trackBy, không thì
   *  ngFor dựng lại DOM liên tục, ngModel checkbox kích CD tiếp → treo trình duyệt */
  trackGroup(_i: number, g: Group): string {
    return g.key;
  }

  trackRow(_i: number, r: Row): number {
    return r.rec.id;
  }

  groupSelected(g: Group): boolean {
    return g.rows.every((r) => r.selected);
  }

  canRescan(r: Row): boolean {
    return (
      !this.data.readOnly &&
      r.meta.source === "HIDDEN" &&
      r.meta.kind === "REP" &&
      Number(r.rec.initialQuantity ?? 0) > 0
    );
  }

  /** Tem đại diện "không có tem" còn SL → tách thành tem thùng */
  canSplit(r: Row): boolean {
    return (
      !this.data.readOnly &&
      r.meta.source === "NO_LABEL" &&
      r.meta.kind === "REP" &&
      Number(r.rec.initialQuantity ?? 0) > 1
    );
  }

  /** Tem đại diện "có tem, chưa quét" đã quét bù ít nhất 1 thùng */
  canViewScanned(r: Row): boolean {
    return (
      r.meta.source === "HIDDEN" &&
      r.meta.kind === "REP" &&
      (r.meta.scanned ?? 0) > 0
    );
  }

  toggleScanned(r: Row): void {
    if (this.expandedIds.delete(r.rec.id)) {
      return;
    }
    this.expandedIds.add(r.rec.id);
    this.loadScanned(r.rec);
  }

  /** Gửi PanaCIM được: có lot, còn SL, chưa gửi */
  canSendPana(r: Row): boolean {
    return (
      !this.data.readOnly &&
      !!toText(r.rec.lot) &&
      Number(r.rec.initialQuantity ?? 0) > 0 &&
      !isPanaSent(r.rec)
    );
  }

  panaSent(r: Row): boolean {
    return isPanaSent(r.rec);
  }

  /**
   * Gửi PanaCIM (nhập kho) các tem đã chọn — chỉ khi người dùng bấm, không tự gửi lúc khai báo.
   * Sau khi gửi, quét bù / tách tem đại diện sẽ tách trên PanaCIM.
   */
  onSendPana(rows: Row[] = this.selectedRows): void {
    const sendable = rows.filter((r) => this.canSendPana(r));
    if (!sendable.length) {
      this.notificationService.warning(
        "Không có tem nào gửi PanaCIM được (cần có lot, còn SL và chưa gửi).",
      );
      return;
    }
    const skipped = rows.length - sendable.length;
    openChoiceDialog(this.dialog, {
      title: "Gửi PanaCIM",
      message:
        `Gửi ${sendable.length} tem lên PanaCIM (nhập kho)? Kiểm tra lại SL trước khi gửi — sau khi gửi, quét bù / tách sẽ tách trên PanaCIM.` +
        (skipped ? ` Bỏ qua ${skipped} tem thiếu lot / đã gửi.` : ""),
      items: sendable
        .slice(0, 10)
        .map(
          (r) =>
            `${toText(r.rec.reelId)} · ${Number(r.rec.initialQuantity ?? 0).toLocaleString("vi-VN")}`,
        )
        .concat(
          sendable.length > 10 ? [`… và ${sendable.length - 10} tem khác`] : [],
        ),
      confirmText: "Gửi",
      cancelText: "Hủy",
    }).subscribe((ok) => {
      if (!ok) {
        return;
      }
      this.isBusy = true;
      sendUnknownPanacim(
        this.sendService,
        sendable.map((r) => this.toSendEntry(r)),
        this.data.deliveryNotice || "vtkx",
      ).subscribe({
        next: (res) => {
          this.isBusy = false;
          this.notificationService.success(
            `Đã gửi PanaCIM ${res.count} tem` +
              (res.statusSaved ? "." : " (lưu trạng thái đã gửi lỗi)."),
          );
          this.markChanged();
          this.load();
        },
        error: (err: unknown) => {
          this.isBusy = false;
          this.notificationService.error(
            err instanceof Error
              ? err.message
              : resolveHttpErrorMessage(err, "Gửi PanaCIM thất bại."),
          );
        },
      });
    });
  }

  materialNameOf(r: Row): string {
    return this.materialName(toText(r.rec.sapCode));
  }

  location(r: Row): string {
    return boxLocation(r.rec);
  }

  // ==================== Thao tác ====================

  onDeclare(): void {
    if (this.data.readOnly) {
      return;
    }
    const data: UnknownDeclareDialogData = {
      deliveryNotificationId: this.data.deliveryNotificationId,
      deliveryNotice: this.data.deliveryNotice,
      vendorCode: this.data.vendorCode,
      vendorName: this.data.vendorName,
      vehicleNumber: this.data.vehicleNumber,
      invoiceNumber: this.data.invoiceNumber,
      contractCode: this.data.contractCode,
      lines: this.data.lines.map((l) => ({ ...l })),
      takenReelIds: [...this.allReelIds],
      mappingConfig: this.data.mappingConfig,
      isMobile: this.data.isMobile,
    };
    this.childOpen = true;
    this.dialog
      .open<
        UnknownDeclareDialogComponent,
        UnknownDeclareDialogData,
        UnknownDeclareDialogResult
      >(UnknownDeclareDialogComponent, this.dialogSize({ data }))
      .afterClosed()
      .subscribe((res) => {
        this.childOpen = false;
        if (res?.saved) {
          this.markChanged();
          this.load();
        }
      });
  }

  onRescan(r: Row): void {
    const others = this.rows
      .filter((x) => x !== r && this.canRescan(x))
      .map((x) => x.rec);
    const data: UnknownRescanDialogData = {
      rep: r.rec,
      otherReps: others,
      materialNameBySap: this.bySap((l) => l.materialName),
      deliveryNotice: this.data.deliveryNotice,
      vendorCode: this.data.vendorCode,
      vendorName: this.data.vendorName,
      invoiceNumber: this.data.invoiceNumber,
      contractCode: this.data.contractCode,
      takenReelIds: [...this.allReelIds],
      mappingConfig: this.data.mappingConfig,
      isMobile: this.data.isMobile,
    };
    this.childOpen = true;
    this.dialog
      .open<
        UnknownRescanDialogComponent,
        UnknownRescanDialogData,
        UnknownRescanDialogResult
      >(UnknownRescanDialogComponent, this.dialogSize({ data, width: "900px" }))
      .afterClosed()
      .subscribe((res) => {
        this.childOpen = false;
        if (res?.changed) {
          this.markChanged();
          this.load();
        }
      });
  }

  onSplit(r: Row): void {
    const sap = toText(r.rec.sapCode);
    const data: UnknownSplitDialogData = {
      rep: r.rec,
      materialName: this.materialName(sap),
      deliveryNotice: this.data.deliveryNotice,
      vendorCode: this.data.vendorCode,
      vendorName: this.data.vendorName,
      invoiceNumber: this.data.invoiceNumber,
      contractCode: this.data.contractCode,
      takenReelIds: [...this.allReelIds],
      isMobile: this.data.isMobile,
    };
    this.childOpen = true;
    this.dialog
      .open<
        UnknownSplitDialogComponent,
        UnknownSplitDialogData,
        UnknownSplitDialogResult
      >(UnknownSplitDialogComponent, {
        ...this.dialogSize({ data, width: "640px" }),
        height: this.data.isMobile ? "100dvh" : "auto",
      })
      .afterClosed()
      .subscribe((res) => {
        this.childOpen = false;
        if (res?.changed) {
          this.markChanged();
          this.load();
        }
      });
  }

  /** In tem đã chọn (desktop) → đánh dấu đã in */
  onPrint(rows: Row[] = this.selectedRows): void {
    if (!rows.length || this.data.isMobile) {
      return;
    }
    const sap = toText(rows[0].rec.sapCode);
    openVendorNccLabelPrint(
      this.dialog,
      rows.map((r) => r.rec),
      {
        sapCode: sap,
        materialName: this.materialName(sap),
        vendorName: this.data.vendorName,
        invoiceNumber: this.data.invoiceNumber,
        contractCode: this.data.contractCode,
        operator: this.currentUser,
      },
    );
    const notPrinted = rows.filter((r) => !r.meta.printed);
    this.updateRows(
      notPrinted,
      (r) => ({
        vendorAdditionalData: writeUnknownMeta({ ...r.meta, printed: true }),
      }),
      "",
    );
  }

  onOpenLotForm(rows: Row[] = this.selectedRows): void {
    if (this.data.readOnly) {
      return;
    }
    if (!rows.length) {
      this.notificationService.warning("Chọn tem cần bổ sung lot.");
      return;
    }
    if (rows !== this.selectedRows) {
      this.rows.forEach((r) => (r.selected = rows.includes(r)));
    }
    this.showLotForm = true;
    this.lotValue = toText(rows[0].rec.lot);
    this.lotMfg = this.toInputDate(toText(rows[0].rec.manufacturingDate));
    this.lotExp = this.toInputDate(toText(rows[0].rec.expirationDate));
  }

  /** Bổ sung lot (+ NSX / HSD nếu nhập) cho các tem đã chọn; QR tem dựng lại theo lot mới */
  onApplyLot(): void {
    const lot = this.lotValue.trim();
    const rows = this.selectedRows;
    if (!lot || !rows.length) {
      return;
    }
    const mfg = this.lotMfg.replace(/\D/g, "");
    const exp = this.lotExp.replace(/\D/g, "");
    this.updateRows(
      rows,
      (r) => {
        const manufacturingDate = mfg || toText(r.rec.manufacturingDate);
        return {
          lot,
          manufacturingDate: manufacturingDate || null,
          expirationDate: exp || toText(r.rec.expirationDate) || null,
          userData4: mfg
            ? buildDefaultUserData4({
                sapCode: toText(r.rec.sapCode),
                manufacturingDate,
              }) || r.rec.userData4
            : r.rec.userData4,
          vendorQrCode: buildVendorQrCode({
            reelId: toText(r.rec.reelId),
            partNumber: toText(r.rec.partNumber),
            vendorCode: toText(r.rec.vendor) || this.data.vendorCode,
            poOrContract: toText(r.rec.userData5),
            mfgDate: manufacturingDate,
            quantity: Number(r.rec.initialQuantity ?? 0),
            lotNumber: lot,
          }),
        };
      },
      `Đã bổ sung lot ${lot} cho ${rows.length} tem.`,
    );
    this.showLotForm = false;
  }

  onClose(): void {
    if (this.isBusy) {
      return;
    }
    if (!this.embedded) {
      this.dialogRef?.close({ changed: this.changed });
    }
  }

  // ==================== Private ====================

  private load(): void {
    this.isLoading = true;
    this.infoTemNccService
      .getVendorLabelInfosByDelivery(this.data.deliveryNotificationId)
      .subscribe({
        next: (boxes) => {
          this.isLoading = false;
          this.allReelIds = boxes.map((b) => toText(b.reelId)).filter(Boolean);
          this.recordsByReel = new Map(boxes.map((b) => [toText(b.reelId), b]));
          const selected = new Set(
            this.rows.filter((r) => r.selected).map((r) => r.rec.id),
          );
          const prevRows = this.rows;
          this.rows = boxes
            .map((rec) => ({ rec, meta: readUnknownMeta(rec) }))
            .filter((x): x is { rec: VendorLabelInfoDto; meta: UnknownMeta } =>
              Boolean(x.meta),
            )
            .map(({ rec, meta }) => ({
              rec,
              meta,
              status: unknownStatus(rec),
              selected: selected.has(rec.id),
            }))
            .sort((a, b) => a.rec.id - b.rec.id);
          this.flashChanged(prevRows);
          // Danh sách thùng đang mở → tải lại (có thể vừa quét thêm)
          for (const r of this.rows) {
            if (this.expandedIds.has(r.rec.id)) {
              this.loadScanned(r.rec);
            }
          }
        },
        error: () => {
          this.isLoading = false;
          this.notificationService.error(
            "Không tải được danh sách vật tư không xác định.",
          );
        },
      });
  }

  /** PUT các tem (tối đa 4 request song song) rồi tải lại */
  private updateRows(
    rows: Row[],
    patch: (r: Row) => Partial<VendorLabelInfoDto>,
    successMessage: string,
  ): void {
    if (!rows.length) {
      return;
    }
    this.isBusy = true;
    from(rows)
      .pipe(
        mergeMap(
          (r) =>
            this.infoTemNccService
              .updateVendorLabelInfo({
                ...r.rec,
                ...patch(r),
                updatedBy: this.currentUser || r.rec.updatedBy,
              })
              .pipe(map(() => true)),
          4,
        ),
        toArray(),
      )
      .subscribe({
        next: () => {
          this.isBusy = false;
          this.markChanged();
          if (successMessage) {
            this.notificationService.success(successMessage);
          }
          this.load();
        },
        error: (err: unknown) => {
          this.isBusy = false;
          this.notificationService.error(
            resolveHttpErrorMessage(err, "Cập nhật tem thất bại."),
          );
          this.load();
        },
      });
  }

  /** Thùng đã quét bù = lịch sử tách có tem cha là tem đại diện (cùng đơn) */
  private loadScanned(rep: VendorLabelInfoDto): void {
    const repReel = toText(rep.reelId);
    if (!this.scannedChildren.has(rep.id)) {
      this.scannedChildren.set(rep.id, null);
    }
    this.splitInventoryService
      .query({
        page: 0,
        size: 500,
        businessType: SPLIT_BUSINESS_TYPE.vendorLabel,
        businessSourceId: this.data.deliveryNotificationId,
        searchField: "parentMaterialIdentifier",
        search: repReel,
      })
      .subscribe({
        next: ({ items }) => {
          const seen = new Set<string>();
          const list = items
            .filter((h) => toText(h.parentMaterialIdentifier) === repReel)
            .filter((h) => {
              const reel = toText(h.reelId);
              return !!reel && !seen.has(reel) && !!seen.add(reel);
            })
            .map((h) => {
              const rec = this.recordsByReel.get(toText(h.reelId));
              return {
                reelId: toText(h.reelId),
                partNumber: toText(rec?.partNumber ?? h.partNumber),
                quantity: Number(
                  rec?.initialQuantity ?? h.initialQuantity ?? 0,
                ),
                lot: toText(rec?.lot ?? h.lot),
                manufacturingDate: toText(
                  rec?.manufacturingDate ?? h.manufacturingDate,
                ),
                expirationDate: toText(rec?.expirationDate ?? h.expirationDate),
                location: rec ? boxLocation(rec) : "",
                createdBy: toText(h.createdBy),
                createdAt: toText(h.createdAt),
              };
            })
            .reverse();
          this.scannedChildren.set(rep.id, list);
        },
        error: () => {
          this.scannedChildren.set(rep.id, []);
          this.notificationService.error(
            "Không tải được danh sách thùng đã quét bù.",
          );
        },
      });
  }

  /** So với lần tải trước: tem mới / đổi SL, lot, pallet, trạng thái → highlight */
  private flashChanged(prevRows: Row[]): void {
    if (!prevRows.length) {
      return;
    }
    const prev = new Map(prevRows.map((r) => [r.rec.id, r.rec]));
    const ids = this.rows
      .filter((r) => {
        const old = prev.get(r.rec.id);
        return (
          !old ||
          old.initialQuantity !== r.rec.initialQuantity ||
          old.vendorAdditionalData !== r.rec.vendorAdditionalData ||
          old.lot !== r.rec.lot ||
          old.serialPallet !== r.rec.serialPallet
        );
      })
      .map((r) => r.rec.id);
    if (!ids.length) {
      return;
    }
    clearTimeout(this.flashTimer);
    this.flashIds = new Set(ids);
    this.flashTimer = setTimeout(() => (this.flashIds = new Set()), 1200);
  }

  private markChanged(): void {
    this.changed = true;
    if (this.embedded) {
      this.changedChange.emit();
    }
  }

  private isPending(r: Row): boolean {
    return r.status.tone !== "green";
  }

  private materialName(sap: string): string {
    const lower = sap.toLowerCase();
    return (
      this.data.lines.find((l) => l.sapCode.toLowerCase() === lower)
        ?.materialName ?? ""
    );
  }

  private toSendEntry(r: Row): SendBoxEntry {
    const sap = toText(r.rec.sapCode);
    const line =
      this.data.lines.find((l) => l.id === r.rec.sapPor1Id) ??
      this.data.lines.find((l) => l.sapCode === sap);
    return {
      record: r.rec,
      sapCode: sap,
      partNumber: toText(r.rec.partNumber),
      poCode: toText(r.rec.userData5),
      vendorCode: this.data.vendorCode,
      whsCode: line?.whsCode ?? "",
      materialName: this.materialName(sap),
    };
  }

  private bySap(
    pick: (l: UnknownMaterialLine) => string,
  ): Record<string, string> {
    const out: Record<string, string> = {};
    for (const l of this.data.lines) {
      if (!out[l.sapCode]) {
        out[l.sapCode] = pick(l);
      }
    }
    return out;
  }

  private dialogSize<T>(opts: { data: T; width?: string }): {
    width: string;
    maxWidth: string;
    height: string;
    maxHeight: string;
    autoFocus: boolean;
    disableClose: boolean;
    data: T;
  } {
    const m = this.data.isMobile;
    return {
      width: m ? "100vw" : (opts.width ?? "1100px"),
      maxWidth: m ? "100vw" : "96vw",
      height: m ? "100dvh" : "90vh",
      maxHeight: m ? "100dvh" : "90vh",
      autoFocus: false,
      disableClose: true,
      data: opts.data,
    };
  }

  /** yyyyMMdd → yyyy-MM-dd (input date) */
  private toInputDate(v: string): string {
    const d = v.replace(/\D/g, "");
    return d.length === 8
      ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`
      : "";
  }
}
