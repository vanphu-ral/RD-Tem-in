import { Component, Inject, OnInit } from "@angular/core";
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
import { MatTooltipModule } from "@angular/material/tooltip";
import {
  MatAutocompleteModule,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import { WarehouseCacheService } from "app/entities/list-material/services/warehouse-cache.service";
import { from, Observable, of, throwError } from "rxjs";
import { mergeMap, switchMap, take, toArray } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { resolveHttpErrorMessage } from "app/entities/generate-tem-in/service/receiving-supplies.service";
import { buildVendorQrCode } from "app/entities/generate-tem-in/receiving-supplies/vendor-reel-log-import.util";
import { normalizeLocationScan } from "app/entities/list-material/services/scan-code.util";
import {
  CreateVendorLabelInfoPayload,
  InfoTemNccService,
  toText,
  VendorLabelInfoDto,
} from "../../services/info-tem-ncc.service";
import {
  parseVendorQrByMappingConfig,
  VendorQrMappingConfig,
} from "../../shared/vendor-qr-mapping.util";
import { buildDefaultUserData4 } from "../../shared/scan-item-columns.util";
import { locationFields } from "../../shared/box-location.util";
import { queueReasonCode } from "../../shared/queue-reason.util";
import { openVendorNccLabelPrint } from "../../shared/split-label-print.util";
import { markOrderScanning } from "../../shared/complete-order.flow";
import {
  AllocatedLabel,
  allocateDetailed,
  allocateRepresentative,
  buildAutoLot,
  buildUnknownReelIds,
  comparePoOrder,
  isAutoLot,
  isUnknownLabel,
  describeQtyLines,
  QtyLine,
  SplitBox,
  sumQtyLines,
  UnknownKind,
  UnknownPoLine,
  UnknownSource,
  writeUnknownMeta,
} from "../../shared/unknown-material.util";

/** 1 dòng vật tư (sapPor1R1) của đơn */
export interface UnknownMaterialLine {
  id: number;
  poCode: string;
  sapCode: string;
  partNumber: string;
  materialName: string;
  whsCode: string;
  /** SL theo PO (0 = không giới hạn) */
  orderQty: number;
  receivedQty: number;
}

export interface UnknownDeclareDialogData {
  deliveryNotificationId: number;
  deliveryNotice: string;
  vendorCode: string;
  vendorName: string;
  vehicleNumber: string;
  invoiceNumber: string;
  contractCode: string;
  lines: UnknownMaterialLine[];
  takenReelIds: string[];
  /** Kịch bản scan của đơn — tách part khi quét 1 tem để lọc vật tư */
  mappingConfig: VendorQrMappingConfig | null;
  /** Mobile: chỉ tạo, không in */
  isMobile: boolean;
  /** Mở thẳng bước khai báo cho vật tư này (bấm từ dòng vật tư), bỏ qua bước chọn */
  presetSapCode?: string;
}

export interface UnknownDeclareDialogResult {
  saved: number;
}

/** Vật tư (gom các dòng PO cùng mã SAP) */
interface MaterialGroup {
  key: string;
  sapCode: string;
  partNumbers: string[];
  materialName: string;
  lines: UnknownMaterialLine[];
  orderQty: number;
  receivedQty: number;
  /** Còn thiếu; null = có dòng không giới hạn SL */
  missing: number | null;
}

interface QtyRow {
  qtyPerBox: number | null;
  boxes: number | null;
}

@Component({
  selector: "jhi-unknown-declare-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatAutocompleteModule,
  ],
  templateUrl: "./unknown-declare-dialog.component.html",
  styleUrls: ["./unknown-declare-dialog.component.scss"],
})
export class UnknownDeclareDialogComponent implements OnInit {
  step: "pick" | "declare" = "pick";

  // ===== Bước 1: chọn vật tư =====
  materials: MaterialGroup[] = [];
  search = "";
  onlyMissing = true;

  // ===== Bước 2: khai báo =====
  selected: MaterialGroup | null = null;
  source: UnknownSource = "NO_LABEL";
  qtyRows: QtyRow[] = [{ qtyPerBox: null, boxes: 1 }];
  /** Thùng chia PO: thứ tự thùng → SL phần đầu người dùng sửa */
  splitShares = new Map<number, number>();
  /** Vị trí đã xác nhận (có trong danh sách vị trí); rỗng = chưa hợp lệ */
  location = "";
  /** Chữ đang gõ / quét ở ô vị trí */
  locationInput = "";
  locationOptions: Array<{ locationName: string; locationFullName: string }> =
    [];
  pallet = "";
  lot = "";
  /** yyyy-MM-dd (input date) */
  mfgDate = "";
  expDate = "";
  note = "";
  isSaving = false;

  private locationSeq = 0;
  private savedCount = 0;
  private expEdited = false;
  private currentUser = "";
  private partsBySap = new Map<string, string[]>();
  /** Lot tự sinh đã dùng trong đơn theo mã SAP (lowercase) — khai báo tiếp dùng lại, không sinh mới */
  private existingLots = new Map<string, string>();

  constructor(
    private dialogRef: MatDialogRef<
      UnknownDeclareDialogComponent,
      UnknownDeclareDialogResult
    >,
    @Inject(MAT_DIALOG_DATA) public data: UnknownDeclareDialogData,
    private dialog: MatDialog,
    private infoTemNccService: InfoTemNccService,
    private notificationService: NotificationService,
    private accountService: AccountService,
    private warehouseCache: WarehouseCacheService,
  ) {}

  ngOnInit(): void {
    void this.warehouseCache.ensureSynced().catch(() => undefined);
    this.accountService
      .getAuthenticationState()
      .pipe(take(1))
      .subscribe((account) => {
        this.currentUser = account?.login ?? "";
      });
    this.materials = this.buildGroups();
    this.loadExistingLots();
    const preset = toText(this.data.presetSapCode).toLowerCase();
    const presetGroup = preset
      ? this.materials.find((m) => m.key === preset)
      : undefined;
    if (presetGroup) {
      this.onPick(presetGroup);
    }
    // Part number OITM theo mã SAP (để lọc theo part / tem quét)
    for (const m of this.materials) {
      this.infoTemNccService
        .getPartNumbersBySapCode(m.sapCode)
        .subscribe((parts) => {
          this.partsBySap.set(m.key, parts);
          m.partNumbers = this.distinct([...m.partNumbers, ...parts]);
        });
    }
  }

  // ==================== Bước 1 ====================

  get missingCount(): number {
    return this.materials.filter((m) => this.isMissing(m)).length;
  }

  get filteredMaterials(): MaterialGroup[] {
    const q = this.search.trim().toLowerCase();
    return this.materials.filter((m) => {
      if (this.onlyMissing && !this.isMissing(m)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return [m.sapCode, m.materialName, ...m.partNumbers].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }

  isMissing(m: MaterialGroup): boolean {
    return m.missing === null || m.missing > 0;
  }

  poCodesOf(m: MaterialGroup): string {
    return this.distinct(m.lines.map((l) => l.poCode)).join(", ");
  }

  /** Enter ở ô tìm: quét tem → tách part theo kịch bản scan → chọn đúng vật tư */
  onSearchEnter(): void {
    const raw = this.search.trim();
    if (!raw) {
      return;
    }
    const fields = parseVendorQrByMappingConfig(raw, this.data.mappingConfig);
    const part = toText(fields["partNumber"]).toLowerCase();
    const sap = toText(fields["sapCode"]).toLowerCase();
    if (!part && !sap) {
      return; // gõ tay → chỉ lọc
    }
    const hits = this.materials.filter(
      (m) =>
        (!!sap && m.sapCode.toLowerCase() === sap) ||
        (!!part &&
          (m.sapCode.toLowerCase() === part ||
            m.partNumbers.some((p) => p.toLowerCase() === part))),
    );
    if (hits.length === 1) {
      this.search = "";
      this.onPick(hits[0]);
      return;
    }
    this.onlyMissing = false;
    this.search = toText(fields["partNumber"]) || toText(fields["sapCode"]);
    if (!hits.length) {
      this.notificationService.warning(
        `Không thấy vật tư ${this.search} trong thông báo giao hàng.`,
      );
    }
  }

  onPick(m: MaterialGroup): void {
    this.selected = m;
    this.step = "declare";
    this.source = "NO_LABEL";
    this.qtyRows = [{ qtyPerBox: null, boxes: 1 }];
    this.splitShares = new Map();
    this.location = "";
    this.locationInput = "";
    this.locationOptions = [];
    this.pallet = "";
    this.lot = this.autoLot;
    this.note = "";
    this.mfgDate = this.toInputDate(new Date());
    this.expEdited = false;
    this.onMfgChange();
  }

  onBack(): void {
    if (this.isSaving) {
      return;
    }
    this.step = "pick";
    this.selected = null;
  }

  // ==================== Bước 2 ====================

  /**
   * Lot tự sinh (tự điền cho cả "Có tem, chưa quét được" và "Không có tem"):
   * yyyyMM + đuôi mã TBGH + mã vật tư. Vật tư đã có tem không xác định trong đơn → dùng lại
   * lot đã sinh (mỗi mã vật tư 1 lot / TBGH). Gửi SAP theo lot này;
   * tem đại diện quét bù thùng thật thì thùng lưu lot trên tem.
   */
  get autoLot(): string {
    const sap = toText(this.selected?.sapCode);
    return (
      this.existingLots.get(sap.toLowerCase()) ??
      buildAutoLot(sap, this.data.deliveryNotice)
    );
  }

  setSource(source: UnknownSource): void {
    if (source === this.source) {
      return;
    }
    this.source = source;
    if (!this.lot.trim()) {
      this.lot = this.autoLot;
    }
  }

  get kind(): UnknownKind {
    // Có tem, chưa quét → 1 tem đại diện; không có tem → luôn tạo từng thùng
    return this.source === "HIDDEN" ? "REP" : "BOX";
  }

  get qtyLines(): QtyLine[] {
    return this.qtyRows.map((r) => ({
      qtyPerBox: Math.floor(Number(r.qtyPerBox) || 0),
      boxes: Math.floor(Number(r.boxes) || 0),
    }));
  }

  get total(): { qty: number; boxes: number } {
    return sumQtyLines(this.qtyLines);
  }

  /** Kết quả phân bổ PO (trừ đuổi) để hiện trước khi lưu */
  get allocation(): AllocatedLabel[] {
    const poLines = this.poLines;
    if (!poLines) {
      return [];
    }
    return this.kind === "REP"
      ? allocateRepresentative(poLines, this.qtyLines)
      : allocateDetailed(poLines, this.qtyLines, this.splitShares).labels;
  }

  /** Thùng chia PO (tạo từng thùng) — người dùng sửa SL phần đầu */
  get splitBoxes(): SplitBox[] {
    const poLines = this.poLines;
    if (!poLines || this.kind === "REP") {
      return [];
    }
    return allocateDetailed(poLines, this.qtyLines, this.splitShares).splits;
  }

  /** Bảng phân bổ theo PO: còn thiếu → nhận bao nhiêu, mấy thùng / tem */
  get poAllocation(): Array<{
    key: string;
    label: string;
    missing: number | null;
    qty: number;
    boxes: number;
    queued: boolean;
  }> {
    if (!this.selected || this.total.qty <= 0) {
      return [];
    }
    const alloc = this.allocation;
    const rows = [...this.selected.lines].sort(comparePoOrder).map((l) => {
      const mine = alloc.filter((a) => a.lineId === l.id);
      return {
        key: `po-${l.id}`,
        label: `PO ${l.poCode || "—"}`,
        missing:
          l.orderQty > 0 ? Math.max(0, l.orderQty - l.receivedQty) : null,
        qty: mine.reduce((sum, a) => sum + a.quantity, 0),
        boxes: mine.reduce((sum, a) => sum + a.boxes, 0),
        queued: false,
      };
    });
    const queued = alloc.filter((a) => a.lineId === null);
    if (queued.length) {
      rows.push({
        key: "queue",
        label: "Hàng chờ vật tư (thừa SL)",
        missing: null,
        qty: queued.reduce((sum, a) => sum + a.quantity, 0),
        boxes: queued.reduce((sum, a) => sum + a.boxes, 0),
        queued: true,
      });
    }
    return rows;
  }

  onSplitShareChange(box: number, value: number | null): void {
    const v = Math.floor(Number(value));
    if (value === null || isNaN(v)) {
      this.splitShares.delete(box);
    } else {
      this.splitShares.set(box, Math.max(0, v));
    }
    this.splitShares = new Map(this.splitShares);
  }

  trackSplit(_i: number, b: SplitBox): number {
    return b.box;
  }

  trackAlloc(_i: number, r: { key: string }): string {
    return r.key;
  }

  get labelCount(): number {
    return this.allocation.length;
  }

  get validationError(): string {
    if (this.total.qty <= 0) {
      return "Nhập SL/thùng và số thùng.";
    }
    if (this.qtyRows.some((r) => !!r.boxes && !(Number(r.qtyPerBox) > 0))) {
      return "Dòng có số thùng phải có SL/thùng.";
    }
    if (!this.location) {
      return "Chọn vị trí trong danh sách vị trí.";
    }
    if (this.source === "HIDDEN" && !this.lot.trim()) {
      return "Hàng có tem bắt buộc có lot (lot tự sinh hoặc lot đọc trên thùng).";
    }
    return "";
  }

  rowTotal(r: QtyRow): number {
    return (
      Math.max(0, Math.floor(Number(r.qtyPerBox) || 0)) *
      Math.max(0, Math.floor(Number(r.boxes) || 0))
    );
  }

  addRow(): void {
    this.qtyRows = [...this.qtyRows, { qtyPerBox: null, boxes: 1 }];
  }

  removeRow(i: number): void {
    if (this.qtyRows.length > 1) {
      this.qtyRows = this.qtyRows.filter((_, idx) => idx !== i);
    }
  }

  onMfgChange(): void {
    if (this.expEdited) {
      return;
    }
    const d = this.mfgDate ? new Date(this.mfgDate) : null;
    if (!d || isNaN(d.getTime())) {
      return;
    }
    d.setFullYear(d.getFullYear() + 2);
    this.expDate = this.toInputDate(d);
  }

  onExpChange(): void {
    this.expEdited = true;
  }

  /**
   * Gõ / quét ô vị trí → gợi ý từ danh sách vị trí (như màn Scan). Vị trí chỉ được nhận khi
   * chọn gợi ý hoặc khớp đúng tên trong danh sách.
   */
  onLocationInput(value: string): void {
    this.location = "";
    const typed = toText(value);
    const term = normalizeLocationScan(typed);
    if (/^LO/i.test(typed)) {
      setTimeout(() => {
        if (this.locationInput === value) {
          this.locationInput = term;
        }
      });
    }
    const seq = ++this.locationSeq;
    if (!term) {
      this.locationOptions = [];
      return;
    }
    void this.warehouseCache
      .searchByName(term)
      .then((list) => {
        if (seq === this.locationSeq) {
          this.locationOptions = list.map((w) => ({
            locationName: toText(w.locationName),
            locationFullName: toText(w.locationFullName),
          }));
        }
      })
      .catch(() => {
        this.locationOptions = [];
      });
  }

  onLocationPicked(value: string): void {
    this.location = toText(value);
    this.locationInput = this.location;
    this.locationOptions = [];
  }

  /** Enter / rời ô: đối chiếu đúng tên trong danh sách vị trí */
  onLocationCommit(trigger?: MatAutocompleteTrigger, notify = true): void {
    if (trigger?.panelOpen && trigger.activeOption) {
      return; // đang chọn gợi ý bằng phím → optionSelected xử lý
    }
    const value = normalizeLocationScan(this.locationInput);
    if (!value || this.location) {
      return;
    }
    const lower = value.toLowerCase();
    void this.warehouseCache
      .ensureSynced()
      .then(() => this.warehouseCache.searchByName(value))
      .then((list) => {
        const found = list.find(
          (w) =>
            toText(w.locationFullName).toLowerCase() === lower ||
            toText(w.locationName).toLowerCase() === lower,
        );
        if (found) {
          trigger?.closePanel();
          this.onLocationPicked(
            toText(found.locationFullName) || toText(found.locationName),
          );
        } else if (notify) {
          this.notificationService.error(
            `Vị trí "${value}" không có trong danh sách vị trí.`,
          );
        }
      })
      .catch(() =>
        this.notificationService.error("Không kiểm tra được danh sách vị trí."),
      );
  }

  onSave(print: boolean): void {
    if (this.isSaving || this.validationError || !this.selected) {
      return;
    }
    const material = this.selected;
    const allocation = this.allocation;
    const payloads = this.buildPayloads(material, allocation, print);
    const palletCode = this.pallet.trim();
    this.isSaving = true;

    const checkPallet$: Observable<unknown> = palletCode
      ? this.infoTemNccService
          .getPalletBySerial(palletCode)
          .pipe(
            switchMap((p) =>
              p
                ? of(p)
                : throwError(
                    () => new Error(`Không tìm thấy pallet ${palletCode}.`),
                  ),
            ),
          )
      : of(null);

    checkPallet$
      .pipe(switchMap(() => this.savePayloads(payloads, palletCode)))
      .subscribe({
        next: (saved) => {
          this.isSaving = false;
          this.savedCount += saved.length;
          this.data.takenReelIds.push(...saved.map((r) => toText(r.reelId)));
          this.addReceived(material, saved);
          // Khai báo cũng là thao tác nhận hàng: đơn New → SCANNING, chốt ngày nhập thực tế
          markOrderScanning(
            this.infoTemNccService,
            this.data.deliveryNotificationId,
          ).subscribe();
          const savedLot = toText(saved[0]?.lot);
          if (savedLot && isAutoLot(saved[0])) {
            this.existingLots.set(material.sapCode.toLowerCase(), savedLot);
          }
          this.notificationService.success(
            `Đã tạo ${saved.length} tem vật tư không xác định (${material.sapCode}).`,
          );
          // Không tự gửi PanaCIM: tem chỉ lưu ở đơn, gửi bằng nút "Gửi PanaCIM"
          // ở danh sách vật tư không xác định (tránh gửi SL khai báo sai)
          if (print && !this.data.isMobile) {
            openVendorNccLabelPrint(this.dialog, saved, {
              sapCode: material.sapCode,
              materialName: material.materialName,
              vendorName: this.data.vendorName,
              invoiceNumber: this.data.invoiceNumber,
              contractCode: this.data.contractCode,
              operator: this.currentUser,
            });
          }
          this.step = "pick";
          this.selected = null;
        },
        error: (err: unknown) => {
          this.isSaving = false;
          this.notificationService.error(
            err instanceof Error
              ? err.message
              : resolveHttpErrorMessage(
                  err,
                  "Lưu vật tư không xác định thất bại.",
                ),
          );
        },
      });
  }

  onClose(): void {
    if (this.isSaving) {
      return;
    }
    this.dialogRef.close({ saved: this.savedCount });
  }

  // ==================== Private ====================

  private get poLines(): UnknownPoLine[] | null {
    if (!this.selected || this.total.qty <= 0) {
      return null;
    }
    return this.selected.lines.map((l) => ({
      id: l.id,
      poCode: l.poCode,
      orderQty: l.orderQty,
      receivedQty: l.receivedQty,
    }));
  }

  private buildGroups(): MaterialGroup[] {
    const groups = new Map<string, MaterialGroup>();
    for (const l of this.data.lines) {
      const key = toText(l.sapCode).toLowerCase();
      if (!key) {
        continue;
      }
      const g = groups.get(key) ?? {
        key,
        sapCode: toText(l.sapCode),
        partNumbers: [],
        materialName: toText(l.materialName),
        lines: [],
        orderQty: 0,
        receivedQty: 0,
        missing: 0,
      };
      g.lines.push(l);
      g.partNumbers = this.distinct([
        ...g.partNumbers,
        ...toText(l.partNumber)
          .split(",")
          .map((p) => p.trim()),
      ]);
      g.orderQty += l.orderQty;
      g.receivedQty += l.receivedQty;
      groups.set(key, g);
    }
    const result = [...groups.values()];
    result.forEach((g) => this.recalcMissing(g));
    return result;
  }

  private recalcMissing(g: MaterialGroup): void {
    g.missing = g.lines.some((l) => !(l.orderQty > 0))
      ? null
      : g.lines.reduce(
          (s, l) => s + Math.max(0, l.orderQty - l.receivedQty),
          0,
        );
  }

  /** Cộng SL vừa tạo vào dòng PO (khai báo tiếp trong cùng dialog phân bổ đúng) */
  private addReceived(g: MaterialGroup, saved: VendorLabelInfoDto[]): void {
    for (const r of saved) {
      const line = g.lines.find((l) => l.id === r.sapPor1Id);
      if (line) {
        line.receivedQty += Number(r.initialQuantity ?? 0);
        g.receivedQty += Number(r.initialQuantity ?? 0);
      }
    }
    this.recalcMissing(g);
  }

  private buildPayloads(
    m: MaterialGroup,
    allocation: AllocatedLabel[],
    printed: boolean,
  ): CreateVendorLabelInfoPayload[] {
    const reelIds = buildUnknownReelIds(
      m.sapCode,
      allocation.length,
      new Date(),
      new Set(this.data.takenReelIds),
    );
    const mfg = this.mfgDate.replace(/\D/g, "");
    const exp = this.expDate.replace(/\D/g, "");
    const lot = this.lot.trim();
    const partNumber =
      this.partsBySap.get(m.key)?.[0] ?? m.partNumbers[0] ?? m.sapCode;
    const spec = describeQtyLines(this.qtyLines);
    const note = [spec, this.note.trim()].filter(Boolean).join(" · ");
    const orNull = (v: string): string | null => (v ? v : null);

    return allocation.map((a, i) => {
      const reelId = reelIds[i];
      return {
        reelId,
        partNumber,
        vendor: orNull(this.data.vendorCode),
        lot: orNull(lot),
        userData1: "NO",
        userData2: "NO",
        userData3: "NO",
        userData4:
          buildDefaultUserData4({
            sapCode: m.sapCode,
            manufacturingDate: mfg,
          }) || "NO",
        userData5: orNull(a.poCode),
        initialQuantity: a.quantity,
        msdLevel: "1",
        msdInitialFloorTime: null,
        msdBagSealDate: null,
        marketUsage: null,
        quantityOverride: null,
        shelfTime: null,
        spMaterialName: orNull(m.materialName.slice(0, 255)),
        warningLimit: null,
        maximumLimit: null,
        comments: null,
        warmupTime: null,
        ...locationFields(this.location),
        locationOverride: null,
        expirationDate: orNull(exp),
        manufacturingDate: orNull(mfg),
        partClass: null,
        sapCode: m.sapCode,
        vendorQrCode: buildVendorQrCode({
          reelId,
          partNumber,
          vendorCode: this.data.vendorCode,
          poOrContract: a.poCode,
          mfgDate: mfg,
          quantity: a.quantity,
          lotNumber: lot,
        }),
        status: a.queueReason ? queueReasonCode(a.queueReason) : null,
        createdBy: orNull(this.currentUser),
        createdAt: null,
        updatedBy: null,
        updatedAt: null,
        vendorAdditionalData: writeUnknownMeta({
          kind: this.kind,
          source: this.source,
          boxes: a.boxes,
          printed: printed && !this.data.isMobile,
          note: [a.splitBox ? `Thùng chia PO #${a.splitBox}` : "", note]
            .filter(Boolean)
            .join(" · ")
            .slice(0, 255),
        }),
        panaSendStatus: null,
        sapSendStatus: null,
        deliveryNotificationId: this.data.deliveryNotificationId,
        sapPor1Id: a.lineId,
      };
    });
  }

  /** Có pallet → 1 lần POST /pallet; không → POST từng tem (tối đa 4 request song song) */
  private savePayloads(
    payloads: CreateVendorLabelInfoPayload[],
    palletCode: string,
  ): Observable<VendorLabelInfoDto[]> {
    if (palletCode) {
      return this.infoTemNccService
        .createPalletVendorLabelInfos({
          serialPallet: palletCode,
          vendorLabelInfoList: payloads,
        })
        .pipe(
          switchMap((list) =>
            of(
              payloads.map((p): VendorLabelInfoDto => {
                const saved = list.find((r) => toText(r.reelId) === p.reelId);
                return {
                  ...p,
                  ...(saved ?? {}),
                  id: saved?.id ?? 0,
                  deliveryNotificationId: p.deliveryNotificationId,
                  sapPor1Id: p.sapPor1Id,
                };
              }),
            ),
          ),
        );
    }
    return from(payloads).pipe(
      mergeMap(
        (p) =>
          this.infoTemNccService.createVendorLabelInfo(p).pipe(
            switchMap((saved) =>
              of<VendorLabelInfoDto>({
                ...p,
                ...(saved ?? {}),
                id: saved?.id ?? 0,
              }),
            ),
          ),
        4,
      ),
      toArray(),
    );
  }

  private toInputDate(d: Date): string {
    const pad = (n: number): string => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private distinct(values: string[]): string[] {
    return [...new Set(values.map((v) => v.trim()).filter(Boolean))];
  }

  /** Lot tự sinh của các tem không xác định đã có trong đơn */
  private loadExistingLots(): void {
    this.infoTemNccService
      .getVendorLabelInfosByDelivery(this.data.deliveryNotificationId)
      .subscribe({
        next: (boxes) => {
          const before = this.autoLot;
          for (const b of boxes) {
            const sap = toText(b.sapCode).toLowerCase();
            if (
              sap &&
              !this.existingLots.has(sap) &&
              isUnknownLabel(b) &&
              isAutoLot(b)
            ) {
              this.existingLots.set(sap, toText(b.lot));
            }
          }
          // Đã mở bước khai báo với lot sinh mới (chưa sửa tay) → đổi sang lot đã có
          if (this.selected && this.lot === before) {
            this.lot = this.autoLot;
          }
        },
        error: () => undefined,
      });
  }
}
