import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import {
  ChoiceDialogData,
  ChoiceDialogResult,
  openChoiceDialog,
  openChoiceDialog3,
} from "../../shared/choice-dialog/choice-dialog.component";
import { PalletMngtService } from "app/entities/pallet-management/list/pallet-mngt.service";

/** Trạng thái pallet: chưa có thùng / đang chứa thùng */
type PalletStatus = "UNUSED" | "IN_USE";

/** Bản ghi pallet-mngt (payload PUT /pallet-mngts/{id}) — khai báo local tránh eslint any từ type-import */
interface PalletRecord {
  id: number;
  serialPallet: string;
  locationName: string | null;
  status: string;
  note: string | null;
  createAt: string | null;
  createBy: string | null;
  updatedAt: string;
  updatedBy: string;
}
import { MatAutocompleteTrigger } from "@angular/material/autocomplete";
import { WarehouseCacheService } from "app/entities/list-material/services/warehouse-cache.service";
import { ManagerTemNccService } from "app/entities/list-material/services/info-tem-ncc.service";
import {
  ReceivingSuppliesService,
  WarehouseLocation,
} from "app/entities/generate-tem-in/service/receiving-supplies.service";
import { firstValueFrom, forkJoin, Observable, of, take } from "rxjs";
import { catchError, map, switchMap } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { HttpErrorResponse } from "@angular/common/http";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { downloadVendorImportSampleExcel } from "../../shared/import-sample.util";
import {
  parseMauImportReelCsvContent,
  parseMauImportReelExcelArrayBuffer,
  toVendorImportedReelEntry,
  VendorReelLogImportRow,
  VendorReelLogParseResult,
} from "app/entities/generate-tem-in/receiving-supplies/vendor-reel-log-import.util";
import {
  ImportBoxPreviewData,
  ImportBoxPreviewDialogComponent,
  ImportBoxPreviewRow,
} from "../import-box-preview-dialog/import-box-preview-dialog.component";
import {
  isVendorQrFieldMapped,
  normalizeVendorDateToYyyyMmDd,
  parseVendorQrByMappingConfig,
  VendorQrMappingConfig,
} from "../../shared/vendor-qr-mapping.util";
import { boxLocation, locationFields } from "../../shared/box-location.util";
import { isBoxSentOut } from "../../services/vendor-label-send.service";
import { playScanSound } from "../../shared/scan-sound.util";
import { autoExpiryDates } from "../../shared/auto-expiry.util";
import { buildDefaultUserData4 } from "../../shared/scan-item-columns.util";
import { OrderSummaryPanelComponent } from "../order-summary-panel/order-summary-panel.component";
import { normalizeLocationScan } from "app/entities/list-material/services/scan-code.util";
import {
  clearQueueReason,
  isSplittableReason,
  QUEUE_REASON_HINTS,
  QUEUE_REASON_LABELS,
  QueueReason,
  queueReasonCode,
  queueReasonOf,
} from "../../shared/queue-reason.util";
import {
  CreateVendorLabelInfoPayload,
  PalletDetailDto,
  DeliveryNotificationDetailDto,
  SapPor1R1Dto,
  VendorLabelInfoDto,
  InfoTemNccService,
  toText,
} from "../../services/info-tem-ncc.service";
import {
  completeOrderFlow,
  markOrderScanning,
} from "../../shared/complete-order.flow";
import {
  SplitBoxDialogComponent,
  SplitBoxDialogData,
  SplitBoxDialogResult,
  SplitBoxResult,
} from "../split-box-dialog/split-box-dialog.component";
import {
  UnknownDeclareDialogComponent,
  UnknownDeclareDialogData,
  UnknownDeclareDialogResult,
} from "../unknown-declare-dialog/unknown-declare-dialog.component";
import {
  UnknownListDialogComponent,
  UnknownListDialogData,
  UnknownListDialogResult,
} from "../unknown-list-dialog/unknown-list-dialog.component";
import {
  canTakeRescanBox,
  comparePoOrder,
  isAutoLot,
  isUnknownLabel,
  isUnknownPending,
} from "../../shared/unknown-material.util";
import { isPanaSent } from "../../shared/unknown-panacim";
import { UnknownRegisterService } from "../../shared/unknown-register.service";
import {
  ScanBoxRow,
  ScanImportDialogData,
  ScanImportDialogResult,
  ScanImportMode,
  ScanListTab,
  ScanPalletRow,
} from "./scan-import.models";

/** Pallet đang quét trong phiên — khai báo local để tránh eslint any từ type-import */
interface ActivePalletSession {
  palletCode: string;
  scanningBoxCount: number;
}

/** Vị trí (location) — danh sách lấy từ IndexedDB (local, tránh type-import) */
interface ScanLocationOption {
  locationName: string;
  locationFullName: string;
}

/** 1 đoạn trong mẫu QR của kịch bản */
interface QrFormatPart {
  label: string;
  ignored: boolean;
  separator: string;
  title: string;
}

/** Màn Scan desktop: mode của ô quét duy nhất */
type WorkspaceScanMode = "pallet" | "box";

/** Thùng vừa scan — báo panel Tổng hợp chuyển PO + nhấp sáng dòng (local, tránh type-import) */
interface WorkspaceFollow {
  poCode: string;
  sapCode: string;
  lot: string;
  seq: number;
}

const WORKSPACE_LAYOUT_KEY = "scan-workspace-layout";
const DEFAULT_TOP_PCT = 46;
const DEFAULT_LEFT_PCT = 30;

/** Mobile — Chi tiết thông tin (local types — tránh eslint any từ type-import) */
type MobileInfoStep = "scan" | "pos" | "materials" | "lots";

interface MobileInfoBox {
  id: string;
  code: string;
  quantity: number;
  vendor: string;
  mfgDate: string;
  palletCode: string;
  location: string;
  missingInfo: boolean;
  /** Lý do nằm trong hàng chờ (thùng chưa có PO) — null nếu đã có PO */
  queueReason: QueueReason | null;
  /** id vendor-label-info — dùng cho PUT */
  recordId: number;
}

interface MobileInfoLot {
  id: string;
  lotNumber: string;
  boxCount: number;
  totalQty: number;
  complete: boolean;
  boxes: MobileInfoBox[];
  quantity: number | null;
  po: string;
  location: string;
  warehouseCode: string;
  mfgDate: string;
  userData4: string;
  msl: string;
  rankAp: string;
  rankQuang: string;
  rankMau: string;
  hsd: string;
  expiryMode: "month" | "year";
  expiryOffset: number | null;
}

interface MobileInfoMaterial {
  id: string;
  materialCode: string;
  reelHint: string;
  materialName: string;
  boxCount: number;
  warehouseCode: string;
  poQty: number;
  location: string;
  receivedQty: number;
  lotCount: number;
  complete: boolean;
  lots: MobileInfoLot[];
}

interface MobileInfoPo {
  id: string;
  poCode: string;
  warehouseKeeper: string;
  vendorName: string;
  vehicleNumber: string;
  materialCount: number;
  boxCount: number;
  receivedQty: number;
  totalQty: number;
  status: "waiting" | "importing" | "done";
  materials: MobileInfoMaterial[];
}

/** Dòng vật tư trong đơn (id = sapPor1Id) */
interface ParentItem {
  id: number;
  partNumber: string;
  sapCode: string;
  orderQty: number;
  materialName: string;
  poCode?: string;
}

/** Chế độ import: kết quả lưu từng thùng báo qua callback (không toast / âm thanh) */
interface BoxImportCtx {
  onResult: (ok: boolean, message?: string) => void;
}

/** 1 dòng file import đã tách trường — dòng "new" sẽ lưu qua submitBoxFields */
interface ImportBoxCandidate {
  preview: ImportBoxPreviewRow;
  fieldMap: Record<string, string>;
  rawCode: string;
  isMapped: (key: string) => boolean;
}

/** Local copy — tránh eslint any từ type-import */
interface ScenarioOption {
  id: number;
  vendorCode: string;
  vendorName: string;
  mappingConfig: string;
}

@Component({
  selector: "jhi-scan-import-dialog",
  templateUrl: "./scan-import-dialog.component.html",
  styleUrls: ["./scan-import-dialog.component.scss"],
  standalone: false,
})
export class ScanImportDialogComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  @ViewChild("palletInputRef") palletInputRef?: ElementRef<HTMLInputElement>;
  @ViewChild("wsRef") wsRef?: ElementRef<HTMLElement>;
  @ViewChild(OrderSummaryPanelComponent)
  summaryPanel?: OrderSummaryPanelComponent;
  @ViewChild("wsTopRef") wsTopRef?: ElementRef<HTMLElement>;
  @ViewChild("boxInputRef") boxInputRef?: ElementRef<HTMLInputElement>;
  @ViewChild("locationInputRef")
  locationInputRef?: ElementRef<HTMLInputElement>;
  @ViewChild("importFileInput")
  importFileInput?: ElementRef<HTMLInputElement>;
  @ViewChild("scenarioInputRef")
  scenarioInputRef?: ElementRef<HTMLInputElement>;

  readonly data: ScanImportDialogData;

  mode: ScanImportMode = "scan";

  // ===== Màn Scan desktop (3 vùng) =====
  /** Mode ô quét: Pallet / Thùng / Vị trí */
  scanMode: WorkspaceScanMode = "box";
  /**
   * Chế độ quét bù (F4 / nút "Quét bù"): bật thì thùng quét được trừ vào tem đại diện
   * "có tem, chưa quét"; tắt thì mọi thùng nhận như thường (không tự trừ nhầm thùng thường).
   */
  rescanMode = false;
  /** Chế độ Scan bỏ: quét thùng đã scan → xác nhận → xóa khỏi đơn (VD QC loại thùng không đạt) */
  removeScanMode = false;
  scanValue = "";
  /** % chiều cao vùng trên (scan + kết quả) */
  topPct = DEFAULT_TOP_PCT;
  /** % chiều rộng vùng chọn mode (bên trái) */
  leftPct = DEFAULT_LEFT_PCT;
  /** Phóng to vùng Tổng hợp (ẩn vùng scan) */
  bottomMaximized = false;
  /** Đổi → panel Tổng hợp tải lại */
  summaryRefresh = 0;
  followSignal: WorkspaceFollow | null = null;
  /** Gợi ý cho ô quét vị trí (desktop + mobile) */
  scanLocationOptions: ScanLocationOption[] = [];
  listTab: ScanListTab = "box";

  /** Kịch bản scan (editable trên mobile) — mặc định = mã vendor đơn */
  scenarioCodeValue = "";
  scenarioOptions: ScenarioOption[] = [];
  filteredScenarioOptions: ScenarioOption[] = [];
  isLoadingScenarios = false;

  palletCode = "";
  boxCode = "";
  locationCode = "";

  /** Pallet đang quét — hiện card theo thiết kế */
  activePallet: ActivePalletSession | null = null;

  boxRows: ScanBoxRow[] = [];
  palletRows: ScanPalletRow[] = [];

  selectedFileName = "";
  isDragging = false;
  /** Đang lưu các thùng từ file import (null = không import) */
  importProgress: { done: number; total: number } | null = null;

  /** Mobile — Chi tiết thông tin */
  mobileInfoStep: MobileInfoStep = "scan";
  infoPos: MobileInfoPo[] = [];
  selectedInfoPo: MobileInfoPo | null = null;
  selectedInfoMaterial: MobileInfoMaterial | null = null;
  editingLot: MobileInfoLot | null = null;
  /** Form LOT (hàng chờ): PO trong đơn có vật tư của LOT — chọn thay vì gõ tay */
  lotEditPoOptions: Array<{ poCode: string; remaining: number }> = [];
  /** Đang sửa 1 thùng (bấm vào thẻ thùng) — null khi sửa cả LOT */
  editingBoxCode: string | null = null;
  unassignedMaterialCount = 0;
  /** Số tem vật tư không xác định còn chờ xử lý (thiếu lot / chờ quét bù / chưa in) */
  unknownPendingCount = 0;
  /** Dữ liệu tab Không xác định (desktop) — gán object mới khi cần tải lại */
  unknownListData: UnknownListDialogData | null = null;
  /** Vật tư chưa xác định PO (sapPor1Id rỗng) — gom thành 1 nhóm, vào thẳng màn LOT */
  unassignedMaterial: MobileInfoMaterial | null = null;
  isLoadingInfo = false;
  isSavingLot = false;
  /** Đang kiểm tra / tạo / gỡ pallet vừa quét */
  isCheckingPallet = false;
  /** Date cho mat-datepicker của form LOT (ô nhập vẫn là chuỗi dd/MM/yyyy) */
  lotEditMfgPickerDate: Date | null = null;
  lotEditHsdPickerDate: Date | null = null;
  /** true khi đang xem LOT từ chip "Hàng chờ vật tư" */
  infoLotsFromUnassigned = false;
  readonly monthOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  readonly yearOptions = [1, 2, 3, 4, 5];

  /** LOT form — vị trí (mã kho SAP chỉ hiển thị, theo whsCode của dòng PO) */
  filteredLocationOptions: WarehouseLocation[] = [];
  lastLocationSearchTerm = "";
  locationSearchPending = false;
  locationSearchSettled = false;

  /** Đang kiểm tra / gửi hoàn thành đơn (nút Hoàn thành mobile) */
  isCompletingOrder = false;

  /** Số request lưu thùng đang chờ */
  savingCount = 0;

  private currentUser = "";
  /** Đã chuyển đơn sang SCANNING (chỉ gọi 1 lần / lần mở dialog) */
  private orderScanningMarked = false;
  /** ReelID đã có trong đơn + đã scan/đang lưu trong phiên — chặn trùng */
  private usedReelIds = new Set<string>();
  /** Bản ghi thùng đầy đủ theo id dòng — dùng cho PUT / DELETE */
  private boxRecords = new Map<string, VendorLabelInfoDto>();
  /** Tem đại diện "có tem, chưa quét" còn SL của đơn — quét thùng thật thì tự trừ */
  private hiddenReps: VendorLabelInfoDto[] = [];
  /** Trừ tem đại diện chạy tuần tự (quét nhanh liên tiếp không PUT SL tem đại diện chồng nhau) */
  private repChain: Promise<void> = Promise.resolve();
  /** Cache mẫu QR theo mappingConfig (tránh parse lại mỗi lần render) */
  private qrFormatCache = new Map<string, QrFormatPart[]>();
  /** Đang kéo thanh chia vùng */
  private dragAxis: "h" | "v" | null = null;
  private followSeq = 0;
  /** SL đã nhận theo dòng PO (sapPor1Id) — để phân bổ thùng khi nhiều PO cùng vật tư */
  private receivedByParent = new Map<number, number>();
  /** Đang mở dialog vật tư không xác định (chặn F3 mở chồng) */
  private unknownDialogOpen = false;
  /** Thùng đang POST (chưa có trong dữ liệu tải lại) — key = reelId */
  private inFlightBoxes = new Map<
    string,
    { parentId: number | null; qty: number }
  >();
  /** Việc chờ các thùng đang POST lưu xong (vd quét vị trí ngay sau khi quét thùng) */
  private afterBoxesSaved: Array<() => void> = [];
  /** Bản ghi pallet-mngt theo mã (để PUT trạng thái), key = serialPallet */
  private palletRecords = new Map<string, PalletRecord>();
  /** Bản ghi thùng cho màn Chi tiết thông tin (key = id bản ghi) */
  private infoRecords = new Map<number, VendorLabelInfoDto>();
  /** Thay đổi đã "Áp dụng" nhưng chưa gửi — key = id bản ghi, value = payload PUT đầy đủ */
  private pendingInfoEdits = new Map<number, VendorLabelInfoDto>();
  /** HSD tự điền (NSX + 2 năm, chưa lưu) cho thùng chưa có HSD — key = id bản ghi, value = yyyyMMdd */
  private autoHsd = new Map<number, string>();
  private lastInfoDetail: DeliveryNotificationDetailDto | null = null;
  private lastInfoBoxes: VendorLabelInfoDto[] = [];
  /** Part number lấy từ OITM theo mã SAP (key = sapCode) */
  private partsBySapCode = new Map<string, string[]>();
  private expandedPalletIds = new Set<string>();
  private expandedLotIds = new Set<string>();
  private readonly mobileBreakpoint = 768;
  private readonly SCENARIO_DISPLAY_LIMIT = 50;
  private locationSearchSeq = 0;
  private locationSearchTimer: ReturnType<typeof setTimeout> | null = null;
  private activeLocationTrigger: MatAutocompleteTrigger | null = null;
  private scanLocationSeq = 0;
  /** Lần gửi ngầm tổng SL thực nhận gần nhất khi ẩn / đóng tab (ms) */
  private lastUnloadSyncAt = 0;

  constructor(
    private dialogRef: MatDialogRef<
      ScanImportDialogComponent,
      ScanImportDialogResult | null
    >,
    @Inject(MAT_DIALOG_DATA) data: ScanImportDialogData,
    private managerTemNccService: ManagerTemNccService,
    private receivingService: ReceivingSuppliesService,
    private cdr: ChangeDetectorRef,
    private infoTemNccService: InfoTemNccService,
    private accountService: AccountService,
    private notificationService: NotificationService,
    private dialog: MatDialog,
    private palletMngtService: PalletMngtService,
    private warehouseCache: WarehouseCacheService,
    private unknownRegisterService: UnknownRegisterService,
  ) {
    this.data = {
      poCode: data?.poCode,
      deliveryNotice: data?.deliveryNotice,
      vendorCode: data?.vendorCode,
      vendorName: data?.vendorName,
      warehouse: data?.warehouse,
      vehicleNumber: data?.vehicleNumber,
      contractCode: data?.contractCode,
      scenarioCode: data?.scenarioCode,
      mappingConfig: data?.mappingConfig,
      parentItems: data?.parentItems,
      deliveryNotificationId: data?.deliveryNotificationId ?? null,
      arrivalDate: data?.arrivalDate ?? null,
      existingReelIds: data?.existingReelIds ?? [],
      loadOrderPos: data?.loadOrderPos,
    };
    this.restoreLayout();
    this.scenarioCodeValue = this.resolveScenario();
    for (const reelId of this.data.existingReelIds ?? []) {
      const id = toText(reelId);
      if (id) {
        this.usedReelIds.add(id);
      }
    }
  }

  ngOnInit(): void {
    this.accountService
      .getAuthenticationState()
      .pipe(take(1))
      .subscribe((account) => {
        this.currentUser = account?.login ?? "";
      });
    this.loadScenarios();
    void this.warehouseCache.ensureSynced().catch(() => undefined);
    // Kho SAP (/owhs) chỉ tải khi mở form "Điền thông tin LOT" — xem openLotEdit()
    this.loadParentPartNumbers();
    this.loadExistingBoxes();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.boxInputRef?.nativeElement?.focus(), 50);
  }

  ngOnDestroy(): void {
    if (this.locationSearchTimer) {
      clearTimeout(this.locationSearchTimer);
      this.locationSearchTimer = null;
    }
    // Đóng màn scan → báo BE gửi tổng SL thực nhận sang gateway (ngầm)
    const deliveryId = this.data.deliveryNotificationId ?? null;
    if (deliveryId !== null) {
      this.infoTemNccService.syncScanTotal(deliveryId, "FE_CLOSE");
    }
  }

  /** Đóng tab / tải lại trang / đăng xuất (chuyển trang) → gửi ngầm (keepalive) */
  @HostListener("window:pagehide")
  onPageHide(): void {
    this.syncScanTotalOnUnload("FE_PAGEHIDE");
  }

  /** Ẩn tab / chuyển app (mobile) → gửi ngầm; BE chỉ gửi khi có thay đổi */
  @HostListener("document:visibilitychange")
  onVisibilityChange(): void {
    if (document.visibilityState === "hidden") {
      this.syncScanTotalOnUnload("FE_HIDDEN");
    }
  }

  get isMobile(): boolean {
    return (
      typeof window !== "undefined" &&
      window.innerWidth <= this.mobileBreakpoint
    );
  }

  /** Tiêu đề: thông báo giao hàng của đơn */
  get headerTitle(): string {
    return `Thông báo giao hàng: ${toText(this.data.deliveryNotice) || "—"}`;
  }

  /** Phụ đề: số xe · hợp đồng của đơn */
  get headerSubtitle(): string {
    return `Số xe: ${toText(this.data.vehicleNumber) || "—"} · Hợp đồng: ${toText(this.data.contractCode) || "—"}`;
  }

  get scenarioCode(): string {
    if (this.scenarioCodeValue.length > 0) {
      return this.scenarioCodeValue;
    }
    return this.resolveScenario();
  }

  get codeCount(): number {
    let nested = 0;
    for (const pallet of this.palletRows) {
      nested += pallet.boxes.length;
    }
    return this.boxRows.length + nested;
  }

  get totalQty(): number {
    let boxQty = 0;
    for (const row of this.boxRows) {
      boxQty += Number(row.quantity ?? 0);
    }
    let palletQty = 0;
    for (const row of this.palletRows) {
      palletQty += Number(row.totalQty ?? 0);
    }
    return boxQty + palletQty;
  }

  get materialCount(): number {
    const parts: string[] = [];
    for (const row of this.boxRows) {
      parts.push(String(row.partNumber ?? ""));
    }
    for (const pallet of this.palletRows) {
      for (const box of pallet.boxes) {
        parts.push(String(box.partNumber ?? ""));
      }
    }
    return new Set(parts.filter((p) => p.length > 0)).size;
  }

  /** Số thùng đã sửa, chờ bấm "Cập nhật" */
  get pendingInfoCount(): number {
    return new Set([...this.pendingInfoEdits.keys(), ...this.autoHsd.keys()])
      .size;
  }

  /** Mobile: tab Pallet chỉ hiện pallet đang quét (và các thùng của nó); desktop: tất cả */
  get visiblePalletRows(): ScanPalletRow[] {
    if (!this.isMobile) {
      return this.palletRows;
    }
    const code = this.activePallet?.palletCode;
    return code ? this.palletRows.filter((p) => p.palletCode === code) : [];
  }

  /** Có panel Tổng hợp (đơn đã lưu) */
  get hasSummary(): boolean {
    return !!this.data.loadOrderPos;
  }

  get scanModeLabel(): string {
    if (this.scanMode === "pallet") {
      return "SCAN PALLET";
    }
    if (this.removeScanMode) {
      return "SCAN BỎ THÙNG";
    }
    return this.rescanMode ? "QUÉT BÙ TEM ĐẠI DIỆN" : "SCAN THÙNG";
  }

  /** Màu ô quét / badge: quét thùng khi đang bật quét bù / scan bỏ → màu riêng */
  get scanInputMode(): string {
    if (this.scanMode !== "box") {
      return this.scanMode;
    }
    if (this.removeScanMode) {
      return "remove";
    }
    return this.rescanMode ? "rescan" : "box";
  }

  get locationPlaceholder(): string {
    return this.activePallet ? `Quét vị trí ...` : "Quét vị trí ...";
  }

  get scanPlaceholder(): string {
    if (this.scanMode === "pallet") {
      return "Quét mã Pallet...";
    }
    if (this.removeScanMode) {
      return "Scan bỏ: quét thùng cần xóa khỏi đơn...";
    }
    if (this.rescanMode) {
      return "Quét bù: quét thùng bị khuất để trừ vào tem đại diện...";
    }
    return this.activePallet
      ? `Quét mã Thùng vào pallet ${this.activePallet.palletCode}...`
      : "Quét mã Thùng (thùng lẻ)...";
  }

  /** Mọi thùng đã scan (thùng lẻ + thùng trong pallet) */
  get allScannedBoxes(): ScanBoxRow[] {
    return [...this.boxRows, ...this.palletRows.flatMap((p) => p.boxes)];
  }

  get palletCount(): number {
    return this.palletRows.length;
  }

  setMode(mode: ScanImportMode): void {
    this.mode = mode;
    if (mode === "scan") {
      setTimeout(() => this.palletInputRef?.nativeElement?.focus(), 50);
    }
  }

  setListTab(tab: ScanListTab): void {
    if (tab === "unknown" && this.listTab !== "unknown") {
      this.unknownListData = this.unknownBaseData();
    }
    this.listTab = tab;
  }

  /** Bật / tắt quét bù tem đại diện (F4 desktop, nút "Quét bù" mobile) */
  toggleRescanMode(): void {
    if (this.data.deliveryNotificationId == null) {
      return;
    }
    this.rescanMode = !this.rescanMode;
    if (this.rescanMode) {
      this.removeScanMode = false;
      this.notificationService.info(
        "Đang QUÉT BÙ: thùng quét được trừ vào tem đại diện. Quét xong bấm F4 / Quét bù để tắt.",
      );
      this.setScanMode("box");
      if (this.isMobile) {
        this.setListTab("box");
      }
      return;
    }
    this.notificationService.info(
      "Đã tắt quét bù — thùng quét được nhận như thường.",
    );
    this.focusWorkspaceInput();
  }

  /** Bật / tắt Scan bỏ (nút "Scan bỏ" desktop + mobile) */
  toggleRemoveScanMode(): void {
    this.removeScanMode = !this.removeScanMode;
    if (this.removeScanMode) {
      this.rescanMode = false;
      this.notificationService.info(
        "Đang SCAN BỎ: quét thùng cần xóa khỏi đơn. Xong bấm Scan bỏ để tắt.",
      );
      this.setScanMode("box");
      if (this.isMobile) {
        this.setListTab("box");
      }
      return;
    }
    this.notificationService.info("Đã tắt Scan bỏ.");
    this.focusWorkspaceInput();
  }

  /** Chọn mode quét (bấm nút hoặc F1/F2/F3) → focus ô quét */
  setScanMode(mode: WorkspaceScanMode): void {
    this.scanMode = mode;
    if (mode === "pallet") {
      this.listTab = "pallet";
    }
    this.focusWorkspaceInput();
  }

  /**
   * Enter ở ô quét desktop → chuyển cho đúng xử lý theo mode (logic scan giữ nguyên).
   * Tự chuyển mode: quét pallet xong → Thùng; quét vị trí xong → Thùng.
   */
  onWorkspaceScanEnter(): void {
    const value = this.scanValue.trim();
    this.scanValue = "";
    if (!value) {
      return;
    }
    if (this.scanMode === "pallet") {
      if (this.isCheckingPallet) {
        return;
      }
      this.palletCode = value;
      this.checkScannedPallet(value);
      return;
    }
    this.submitBoxScan(value);
    this.focusWorkspaceInput();
  }

  /**
   * Enter ở ô vị trí (desktop): có pallet đang quét → áp cho các thùng của pallet đó;
   * không → các thùng lẻ chưa có vị trí. Xong quay lại ô quét chính.
   */
  onWorkspaceLocationEnter(trigger?: MatAutocompleteTrigger): void {
    // Đang chọn 1 dòng gợi ý bằng phím → để optionSelected xử lý
    if (trigger?.panelOpen && trigger.activeOption) {
      return;
    }
    trigger?.closePanel();
    this.applyScannedLocation(this.locationCode, () =>
      this.focusWorkspaceInput(),
    );
  }

  /**
   * Gõ / quét vào ô vị trí → gợi ý từ danh sách vị trí (IndexedDB).
   * Chuỗi scan có tiền tố "LO" (vd "LOT-06-01") → tự cắt còn "T-06-01" (như ô Quét kho ở Danh sách vật tư).
   */
  onScanLocationInput(value: string): void {
    const typed = toText(value);
    const term = normalizeLocationScan(typed);
    if (/^LO/i.test(typed)) {
      // Hiện lại mã đã cắt trong ô (sau nhịp ngModel hiện tại)
      setTimeout(() => {
        if (this.locationCode === value) {
          this.locationCode = term;
          this.cdr.markForCheck();
        }
      });
    }
    const seq = ++this.scanLocationSeq;
    if (!term) {
      this.scanLocationOptions = [];
      return;
    }
    void this.warehouseCache
      .searchByName(term)
      .then((list) => {
        if (seq !== this.scanLocationSeq) {
          return;
        }
        this.scanLocationOptions = list.map(
          (w): ScanLocationOption => ({
            locationName: toText(w.locationName),
            locationFullName: toText(w.locationFullName),
          }),
        );
        this.cdr.markForCheck();
      })
      .catch(() => {
        this.scanLocationOptions = [];
      });
  }

  /** Chọn vị trí từ gợi ý → áp luôn */
  onScanLocationPicked(value: string): void {
    this.applyScannedLocation(value, () =>
      this.isMobile ? this.focusMobileLocation() : this.focusWorkspaceInput(),
    );
  }

  /** Vật tư không xác định: chọn vật tư của đơn → khai báo (không tem / có tem chưa quét được) */
  openUnknownDeclare(): void {
    const base = this.unknownBaseData();
    if (!base || this.unknownDialogOpen) {
      return;
    }
    this.unknownDialogOpen = true;
    this.dialog
      .open<
        UnknownDeclareDialogComponent,
        UnknownDeclareDialogData,
        UnknownDeclareDialogResult
      >(UnknownDeclareDialogComponent, {
        ...this.unknownDialogSize("1100px"),
        data: { ...base, takenReelIds: [...this.usedReelIds] },
      })
      .afterClosed()
      .subscribe((result) => {
        this.afterUnknownDialog(!!result?.saved);
        // Khai báo xong → chuyển sang tab Không xác định (object mới → tab tải lại)
        if (result?.saved && !this.isMobile) {
          this.unknownListData = this.unknownBaseData();
          this.listTab = "unknown";
        }
      });
  }

  /** Tab Không xác định đổi dữ liệu (lot / in / quét bù / tách) → cập nhật số đếm */
  onUnknownChanged(): void {
    this.reloadScannedBoxes();
  }

  /** Danh sách vật tư không xác định của đơn — dialog (mobile) */
  openUnknownList(): void {
    const base = this.unknownBaseData();
    if (!base || this.unknownDialogOpen) {
      return;
    }
    this.unknownDialogOpen = true;
    this.dialog
      .open<
        UnknownListDialogComponent,
        UnknownListDialogData,
        UnknownListDialogResult
      >(UnknownListDialogComponent, {
        ...this.unknownDialogSize("1200px"),
        data: base,
      })
      .afterClosed()
      .subscribe((result) => this.afterUnknownDialog(!!result?.changed));
  }

  /** F1 Pallet · F2 Thùng · F3 Vật tư không xác định · F4 Quét bù (desktop) */
  @HostListener("document:keydown", ["$event"])
  onWorkspaceHotkey(event: KeyboardEvent): void {
    if (this.isMobile) {
      return;
    }
    if (event.key === "F3" && this.mode === "scan") {
      event.preventDefault();
      this.openUnknownDeclare();
      return;
    }
    if (event.key === "F4" && this.mode === "scan") {
      event.preventDefault();
      this.toggleRescanMode();
      return;
    }
    const hotkeys: Record<string, WorkspaceScanMode> = {
      F1: "pallet",
      F2: "box",
    };
    const mode = hotkeys[event.key];
    if (mode) {
      event.preventDefault();
      this.setScanMode(mode);
    }
  }

  startDrag(axis: "h" | "v", event: MouseEvent): void {
    event.preventDefault();
    this.dragAxis = axis;
    document.body.style.cursor = axis === "h" ? "row-resize" : "col-resize";
  }

  @HostListener("document:mousemove", ["$event"])
  onDragMove(event: MouseEvent): void {
    if (!this.dragAxis) {
      return;
    }
    if (this.dragAxis === "h") {
      const rect = this.wsRef?.nativeElement.getBoundingClientRect();
      if (rect?.height) {
        const pct = ((event.clientY - rect.top) / rect.height) * 100;
        this.topPct = Math.min(80, Math.max(20, pct));
      }
      return;
    }
    const rect = this.wsTopRef?.nativeElement.getBoundingClientRect();
    if (rect?.width) {
      const pct = ((event.clientX - rect.left) / rect.width) * 100;
      this.leftPct = Math.min(50, Math.max(18, pct));
    }
  }

  @HostListener("document:mouseup")
  onDragEnd(): void {
    if (!this.dragAxis) {
      return;
    }
    this.dragAxis = null;
    document.body.style.cursor = "";
    this.saveLayout();
  }

  /** Bấm đúp thanh chia → tỉ lệ mặc định */
  resetSplit(axis: "h" | "v"): void {
    if (axis === "h") {
      this.topPct = DEFAULT_TOP_PCT;
    } else {
      this.leftPct = DEFAULT_LEFT_PCT;
    }
    this.saveLayout();
  }

  toggleBottomMaximized(): void {
    this.bottomMaximized = !this.bottomMaximized;
    if (!this.bottomMaximized) {
      this.focusWorkspaceInput();
    }
  }

  /** Lưu ở panel Tổng hợp → làm mới bảng kết quả scan (vị trí, mã kho...) */
  onSummarySaved(): void {
    this.reloadScannedBoxes();
  }

  isPalletExpanded(row: ScanPalletRow): boolean {
    return this.expandedPalletIds.has(row.id);
  }

  togglePallet(row: ScanPalletRow): void {
    // Chỉ cho expand 1 pallet tại một thời điểm
    this.expandedPalletIds = this.expandedPalletIds.has(row.id)
      ? new Set<string>()
      : new Set([row.id]);
  }

  onPalletKeydown(event: KeyboardEvent): void {
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    const code = this.palletCode.trim();
    if (!code || this.isCheckingPallet) {
      return;
    }
    this.checkScannedPallet(code);
  }

  onBoxKeydown(event: KeyboardEvent): void {
    if (event.key !== "Enter") {
      return;
    }
    event.preventDefault();
    const code = this.boxCode.trim();
    if (!code) {
      return;
    }
    // Scan thùng → clear ô, giữ focus để quét thùng tiếp (không nhảy sang Vị trí)
    this.submitBoxScan(code);
    this.boxCode = "";
    setTimeout(() => {
      this.boxInputRef?.nativeElement?.focus();
    }, 0);
  }

  /** Mobile: Enter ở ô vị trí */
  onMobileLocationEnter(trigger?: MatAutocompleteTrigger): void {
    if (trigger?.panelOpen && trigger.activeOption) {
      return;
    }
    trigger?.closePanel();
    this.applyScannedLocation(this.locationCode, () =>
      this.focusMobileLocation(),
    );
  }

  /** Chuyển sang quét pallet khác */
  switchActivePallet(): void {
    // Bỏ pallet đang quét → danh sách pallet (mobile) ẩn, focus ô pallet để quét pallet khác
    this.activePallet = null;
    this.palletCode = "";
    this.boxCode = "";
    this.locationCode = "";
    this.listTab = "pallet";
    this.focusPalletInput();
  }

  /** Thùng đã gửi PanaCIM / SAP → khóa nút xóa */
  isRowSent(row: ScanBoxRow): boolean {
    return isBoxSentOut(
      this.boxRecords.get(row.id) ??
        (row.dbId ? this.infoRecords.get(row.dbId) : undefined),
    );
  }

  /** Pallet có thùng đã gửi PanaCIM / SAP → không xóa cả pallet */
  isPalletSent(row: ScanPalletRow): boolean {
    return row.boxes.some((b) => this.isRowSent(b));
  }

  /** Tem vật tư không xác định (tem đại diện) — gắn nhãn ở tab Thùng */
  isUnknownRow(row: ScanBoxRow): boolean {
    const rec = this.boxRecords.get(row.id);
    return !!rec && isUnknownLabel(rec);
  }

  isInfoBoxSent(box: MobileInfoBox): boolean {
    return isBoxSentOut(this.infoRecords.get(box.recordId));
  }

  removeBoxRow(row: ScanBoxRow): void {
    this.deleteBox(row, () => {
      this.boxRows = this.boxRows.filter((r) => r.id !== row.id);
    });
  }

  /** Xóa pallet = xóa lần lượt các thùng trong pallet (DELETE từng thùng) */
  removePalletRow(row: ScanPalletRow): void {
    const removePallet = (): void => {
      this.palletRows = this.palletRows.filter((r) => r.id !== row.id);
      this.expandedPalletIds.delete(row.id);
    };
    if (!row.boxes.length) {
      removePallet();
      return;
    }
    if (this.isPalletSent(row)) {
      this.notificationService.warning(
        `Pallet "${row.palletCode}" có thùng đã gửi PanaCIM / SAP — không xóa được.`,
      );
      return;
    }
    this.confirmAction({
      title: "Xóa pallet",
      highlight: row.palletCode,
      message: `Xóa pallet và ${row.boxes.length} thùng bên trong?`,
      confirmText: "Xóa",
      cancelText: "Hủy",
      tone: "danger",
    }).subscribe((ok) => {
      if (!ok) {
        return;
      }
      const boxes = [...row.boxes];
      forkJoin(
        boxes.map((box) =>
          this.deleteBoxRecord(box).pipe(
            map((done) => {
              if (done) {
                this.removeBoxFromPalletLocal(row, box);
              }
              return done;
            }),
          ),
        ),
      ).subscribe((results) => {
        const ok2 = results.filter(Boolean).length;
        const failed = results.length - ok2;
        if (!row.boxes.length) {
          removePallet();
          this.setPalletStatus(row.palletCode, "UNUSED");
        }
        if (!ok2) {
          this.notificationService.error(
            `Xóa pallet "${row.palletCode}" thất bại.`,
          );
        } else if (failed) {
          this.notificationService.warning(
            `Đã xóa ${ok2}/${results.length} thùng, ${failed} thùng lỗi.`,
          );
        } else {
          this.notificationService.success(
            `Đã xóa pallet "${row.palletCode}" (${ok2} thùng).`,
          );
        }
        this.cdr.markForCheck();
      });
    });
  }

  removeBoxFromPallet(pallet: ScanPalletRow, box: ScanBoxRow): void {
    this.deleteBox(box, () => {
      this.removeBoxFromPalletLocal(pallet, box);
      if (!pallet.boxes.length) {
        this.setPalletStatus(pallet.palletCode, "UNUSED");
      }
    });
  }

  onShowPalletQr(_row: ScanPalletRow): void {
    // In / xem QR sẽ nối sau
  }

  onPrintPallet(_row: ScanPalletRow): void {
    // In tem pallet sẽ nối sau
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Cho phép chọn lại cùng file
    input.value = "";
    if (file) {
      this.importFile(file);
    }
  }

  openImportFilePicker(): void {
    if (this.importProgress !== null || !this.checkScenarioForImport()) {
      return;
    }
    this.importFileInput?.nativeElement?.click();
  }

  /** Ô kịch bản scan đang trống → báo ngay dưới ô */
  get scenarioMissing(): boolean {
    return !toText(this.scenarioCodeValue);
  }

  downloadTemplate(): void {
    downloadVendorImportSampleExcel("create_label_import_template.xlsx");
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.importFile(file);
    }
  }

  onCancel(): void {
    this.confirmLeaveUnsaved(() => this.dialogRef.close(null));
  }

  onConfirm(): void {
    this.dialogRef.close({
      mode: this.mode,
      boxRows: [...this.boxRows],
      palletRows: [...this.palletRows],
    });
  }

  /**
   * Nút "Hoàn thành" (mobile): đủ điều kiện → PUT trạng thái đơn COMPLETED rồi đóng dialog;
   * chưa đủ → popup đủ lý do, không gửi.
   */
  onCompleteOrder(): void {
    if (this.isCompletingOrder) {
      return;
    }
    completeOrderFlow(
      {
        dialog: this.dialog,
        infoTemNccService: this.infoTemNccService,
        notificationService: this.notificationService,
      },
      this.data.deliveryNotificationId,
      () => this.onConfirm(),
      (busy) => {
        this.isCompletingOrder = busy;
        this.cdr.markForCheck();
      },
    );
  }

  /** Nút "Lưu" (mobile): lưu các thùng đã sửa / HSD tự điền rồi đóng màn scan */
  onSaveDraft(): void {
    this.onUpdateInfo(() =>
      this.dialogRef.close({
        mode: this.mode,
        boxRows: [...this.boxRows],
        palletRows: [...this.palletRows],
      }),
    );
  }

  onDetailInfo(): void {
    this.mobileInfoStep = "pos";
    this.selectedInfoPo = null;
    this.selectedInfoMaterial = null;
    this.editingLot = null;
    this.infoLotsFromUnassigned = false;
    this.loadInfoData();
  }

  backFromInfo(): void {
    if (this.editingLot) {
      this.editingLot = null;
      return;
    }
    if (this.mobileInfoStep === "lots") {
      if (this.infoLotsFromUnassigned) {
        this.mobileInfoStep = "pos";
        this.selectedInfoMaterial = null;
        this.infoLotsFromUnassigned = false;
        return;
      }
      this.mobileInfoStep = "materials";
      this.selectedInfoMaterial = null;
      return;
    }
    if (this.mobileInfoStep === "materials") {
      this.mobileInfoStep = "pos";
      this.selectedInfoPo = null;
      return;
    }
    if (this.mobileInfoStep === "pos") {
      this.mobileInfoStep = "scan";
    }
  }

  openInfoPo(po: MobileInfoPo): void {
    this.selectedInfoPo = po;
    this.mobileInfoStep = "materials";
    this.infoLotsFromUnassigned = false;
  }

  openInfoMaterial(mat: MobileInfoMaterial): void {
    this.selectedInfoMaterial = mat;
    this.mobileInfoStep = "lots";
    this.infoLotsFromUnassigned = false;
    this.expandedLotIds = new Set<string>();
    if (mat.lots.length) {
      this.expandedLotIds.add(mat.lots[0].id);
      this.expandedLotIds = new Set(this.expandedLotIds);
    }
  }

  /** Chip "Hàng chờ vật tư" → thẳng màn LOT */
  openUnassignedLots(): void {
    const mat = this.unassignedMaterial;
    if (!mat || !mat.lots.length) {
      this.notificationService.info("Không có vật tư nào chưa xác định PO.");
      return;
    }
    this.selectedInfoPo = null;
    this.selectedInfoMaterial = mat;
    this.infoLotsFromUnassigned = true;
    this.mobileInfoStep = "lots";
    this.expandedLotIds = new Set<string>();
    if (mat.lots.length) {
      this.expandedLotIds.add(mat.lots[0].id);
      this.expandedLotIds = new Set(this.expandedLotIds);
    }
  }

  /** Hàng chờ: thùng Cần tách tem / Thừa SL trong LOT — tách được (như desktop) */
  overflowInfoBoxes(lot: MobileInfoLot): VendorLabelInfoDto[] {
    if (!this.infoLotsFromUnassigned) {
      return [];
    }
    return lot.boxes.flatMap((b) => {
      const rec = isSplittableReason(b.queueReason)
        ? this.infoRecords.get(b.recordId)
        : undefined;
      return rec ? [rec] : [];
    });
  }

  /**
   * Tách thùng Thừa SL của LOT (hàng chờ) — dùng chung dialog tách thùng của desktop:
   * phần vừa đủ vào PO, phần dư thành thùng mới ở hàng chờ. Mỗi lần tách 1 mã vật tư.
   */
  onSplitInfoLot(lot: MobileInfoLot, event: Event): void {
    event.stopPropagation();
    const overflow = this.overflowInfoBoxes(lot);
    if (!overflow.length) {
      return;
    }
    const sapCode = toText(overflow[0].sapCode);
    const code = sapCode.toLowerCase();
    const boxes = overflow.filter(
      (b) => toText(b.sapCode).toLowerCase() === code,
    );
    const lines = (this.lastInfoDetail?.sapPor1R1List ?? []).filter(
      (l) => toText(l.itemCode).toLowerCase() === code,
    );
    const records = [...this.infoRecords.values()];
    const data: SplitBoxDialogData = {
      sapCode,
      partNumber:
        toText(boxes[0].partNumber) ||
        (this.partsBySapCode.get(sapCode) ?? [])[0] ||
        "",
      materialName: toText(lines[0]?.dscription),
      boxes,
      poLines: lines.map((l) => ({
        id: l.id,
        poCode: toText(l.docEntry),
        orderQty: Number(l.quantity ?? 0),
        receivedQty: records
          .filter((b) => b.sapPor1Id === l.id)
          .reduce((s, b) => s + Number(b.initialQuantity ?? 0), 0),
      })),
      takenReelIds: [
        ...records.map((b) => toText(b.reelId)),
        ...this.usedReelIds,
      ],
      vendorName: toText(this.lastInfoDetail?.vendorName),
      invoiceNumber: toText(this.lastInfoDetail?.invoiceNumber),
      contractCode: toText(this.lastInfoDetail?.contractCode),
    };
    this.dialog
      .open<SplitBoxDialogComponent, SplitBoxDialogData, SplitBoxDialogResult>(
        SplitBoxDialogComponent,
        {
          width: "960px",
          maxWidth: "96vw",
          maxHeight: "92vh",
          autoFocus: false,
          disableClose: true,
          data,
        },
      )
      .afterClosed()
      .subscribe((result) => {
        const results = result?.results ?? [];
        if (results.length) {
          this.onInfoBoxesSplit(results);
        }
      });
  }

  /** Xóa thùng ở lớp LOT (Chi tiết thông tin) — DELETE + bỏ khỏi danh sách scan */
  onDeleteInfoBox(box: MobileInfoBox): void {
    const recordId = box.recordId;
    if (this.isInfoBoxSent(box)) {
      this.notificationService.warning(
        `Thùng "${box.code}" đã gửi PanaCIM / SAP — không xóa được.`,
      );
      return;
    }
    this.confirmAction({
      title: "Xóa thùng",
      highlight: box.code,
      message: "Thùng sẽ bị xóa khỏi đơn. Tiếp tục?",
      confirmText: "Xóa",
      cancelText: "Hủy",
      tone: "danger",
    }).subscribe((ok) => {
      if (!ok) {
        return;
      }
      const loose = this.boxRows.find((r) => r.dbId === recordId);
      const pallet = this.palletRows.find((p) =>
        p.boxes.some((b) => b.dbId === recordId),
      );
      const inPallet = pallet?.boxes.find((b) => b.dbId === recordId);
      const row = loose ?? inPallet;
      const request: Observable<boolean> = row
        ? this.deleteBoxRecord(row)
        : this.infoTemNccService.deleteVendorLabelInfo(recordId).pipe(
            map((): boolean => {
              this.usedReelIds.delete(toText(box.code));
              return true;
            }),
            catchError(() => of(false)),
          );
      request.subscribe((done: boolean) => {
        if (!done) {
          this.notificationService.error(`Xóa thùng "${box.code}" thất bại.`);
          return;
        }
        if (loose) {
          this.boxRows = this.boxRows.filter((r) => r !== loose);
        }
        if (pallet && inPallet) {
          this.removeBoxFromPalletLocal(pallet, inPallet);
          if (!pallet.boxes.length) {
            this.setPalletStatus(pallet.palletCode, "UNUSED");
          }
        }
        this.notificationService.success(`Đã xóa thùng "${box.code}".`);
        this.bumpSummary();
        this.loadInfoData();
        this.cdr.markForCheck();
      });
    });
  }

  toggleInfoLot(lot: MobileInfoLot): void {
    if (this.expandedLotIds.has(lot.id)) {
      this.expandedLotIds.delete(lot.id);
    } else {
      this.expandedLotIds.add(lot.id);
    }
    this.expandedLotIds = new Set(this.expandedLotIds);
  }

  isInfoLotExpanded(lot: MobileInfoLot): boolean {
    return this.expandedLotIds.has(lot.id);
  }

  /**
   * Mở form LOT: tự điền từ dữ liệu thùng (giá trị chung của cả LOT).
   * Trống → default: Rank áp/màu/quang = "NO", MSL = "1", UserData4 = "<mã SAP>-<ddMMyyyy MFG>".
   * Vị trí / Mã kho không có dữ liệu thì để trống cho người dùng chọn.
   */
  openLotEdit(lot: MobileInfoLot, event?: Event): void {
    event?.stopPropagation();
    this.editingBoxCode = null;
    const sapCode = this.distinctText(
      lot.boxes.map((b) => this.infoRecords.get(b.recordId)?.sapCode),
    );
    const mfgKey = toText(lot.mfgDate).replace(/\D/g, "");
    this.editingLot = {
      ...lot,
      boxes: [...lot.boxes],
      rankAp: toText(lot.rankAp) || "NO",
      rankMau: toText(lot.rankMau) || "NO",
      rankQuang: toText(lot.rankQuang) || "NO",
      msl: toText(lot.msl) || "1",
      userData4:
        toText(lot.userData4) ||
        (sapCode && !sapCode.includes(",") && mfgKey.length === 8
          ? `${sapCode}-${mfgKey}`
          : ""),
    };
    this.lotEditPoOptions = this.infoLotsFromUnassigned
      ? this.buildLotPoOptions(lot)
      : [];
    // PO cũ (gõ tay / trên tem) không có trong đơn → bỏ trống để chọn lại
    if (
      this.infoLotsFromUnassigned &&
      !this.lotEditPoOptions.some((o) => o.poCode === this.editingLot?.po)
    ) {
      this.editingLot.po = "";
    }
    this.syncLotEditPickerDates();
  }

  /**
   * Bấm vào thẻ thùng → mở form như LOT nhưng chỉ cho thùng đó (điền theo dữ liệu của thùng);
   * "Áp dụng" ghi vào thùng, bấm "Cập nhật" mới lưu như thường.
   */
  openBoxEdit(lot: MobileInfoLot, box: MobileInfoBox): void {
    const rec = this.infoRecords.get(box.recordId);
    if (!rec) {
      return;
    }
    this.openLotEdit({
      ...lot,
      id: `${lot.id}-box-${box.recordId}`,
      boxes: [box],
      boxCount: 1,
      totalQty: box.quantity,
      quantity: box.quantity,
      po: this.infoLotsFromUnassigned ? toText(rec.userData5) : lot.po,
      location: boxLocation(rec),
      mfgDate: this.toDisplayDate(rec.manufacturingDate),
      userData4: toText(rec.userData4),
      msl: toText(rec.msdLevel),
      rankAp: toText(rec.userData1),
      rankMau: toText(rec.userData2),
      rankQuang: toText(rec.userData3),
      hsd: this.toDisplayDate(rec.expirationDate),
      expiryMode: "month",
      expiryOffset: null,
    });
    this.editingBoxCode = box.code;
  }

  closeLotEdit(): void {
    this.editingLot = null;
  }

  /** Chọn ngày trên lịch → điền dd/MM/yyyy vào ô tương ứng */
  onLotEditDatePicked(field: "mfgDate" | "hsd", value: Date | null): void {
    const elot = this.editingLot;
    if (!elot || !value) {
      return;
    }
    const pad = (n: number): string => String(n).padStart(2, "0");
    elot[field] =
      `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()}`;
    if (field === "mfgDate") {
      this.recalcLotEditExpiry();
    } else {
      // Chọn HSD tay → bỏ chọn tháng/năm để không bị tính đè
      elot.expiryOffset = null;
    }
    this.syncLotEditPickerDates();
  }

  /** Gõ tay ngày → đồng bộ lịch; đổi MFG thì tính lại HSD */
  onLotEditDateTyped(): void {
    this.recalcLotEditExpiry();
    this.syncLotEditPickerDates();
  }

  /** Form LOT: đổi Tháng/Năm → bỏ số đã chọn nếu vượt danh sách mới, rồi tính lại HSD */
  setLotEditExpiryMode(mode: "month" | "year"): void {
    const elot = this.editingLot;
    if (!elot) {
      return;
    }
    elot.expiryMode = mode;
    const options = mode === "year" ? this.yearOptions : this.monthOptions;
    if (elot.expiryOffset !== null && !options.includes(elot.expiryOffset)) {
      elot.expiryOffset = null;
    }
    this.recalcLotEditExpiry();
  }

  /** Form LOT: HSD = Ngày sản xuất + số tháng/năm đã chọn → điền vào ô Hạn sử dụng */
  recalcLotEditExpiry(): void {
    const elot = this.editingLot;
    if (!elot?.expiryOffset) {
      return;
    }
    // Lô có thùng khác MFG (ô MFG trống) → tính từ MFG sớm nhất của lô; HSD áp chung cả lô
    const boxMfgs = elot.boxes
      .map((b) =>
        this.toApiDate(this.infoRecords.get(b.recordId)?.manufacturingDate),
      )
      .filter((d) => /^\d{8}$/.test(d))
      .sort();
    const mfg = this.toApiDate(elot.mfgDate) || (boxMfgs[0] ?? "");
    if (!/^\d{8}$/.test(mfg)) {
      this.notificationService.warning(
        "Nhập Ngày sản xuất (dd/MM/yyyy) để tự tính Hạn sử dụng.",
      );
      return;
    }
    elot.hsd = this.toDisplayDate(
      this.addExpiry(mfg, elot.expiryMode, Number(elot.expiryOffset)),
    );
    this.syncLotEditPickerDates();
  }

  /**
   * "Áp dụng tất cả thùng": ghi thông tin LOT vào mọi thùng trong LOT (chưa gửi API) —
   * bấm "Cập nhật" mới PUT. Vào từ "Hàng chờ vật tư" thì chỉ các thùng chưa có PO đó.
   */
  applyLotEditToAllBoxes(): void {
    const edited = this.editingLot;
    if (!edited || this.isSavingLot) {
      return;
    }
    const location = toText(edited.location);
    if (!location) {
      this.applyLotEdit(edited);
      return;
    }
    // Vị trí phải có trong danh sách vị trí
    void this.lookupLocation(location)
      .then((found) => {
        if (this.editingLot !== edited) {
          return;
        }
        if (!found) {
          this.notificationService.error(
            `Vị trí "${location}" không có trong danh sách vị trí.`,
          );
          return;
        }
        edited.location = found;
        this.applyLotEdit(edited);
        this.cdr.markForCheck();
      })
      .catch(() => {
        this.notificationService.error("Không kiểm tra được danh sách vị trí.");
      });
  }

  /**
   * Nút "Cập nhật": PUT /vendor-label-infos/{id} cho mọi thùng đã áp dụng thay đổi.
   * `afterAllSaved`: gọi khi không còn gì chưa lưu (nút "Lưu" / "Lưu & thoát" dùng để đóng màn).
   */
  onUpdateInfo(afterAllSaved?: () => void): void {
    if (this.isSavingLot) {
      return;
    }
    // Thùng đã sửa + thùng có HSD tự điền (chưa có HSD thì lưu kèm HSD tự điền)
    const payloads: VendorLabelInfoDto[] = [];
    const ids = new Set([
      ...this.pendingInfoEdits.keys(),
      ...this.autoHsd.keys(),
    ]);
    ids.forEach((id) => {
      const base = this.pendingInfoEdits.get(id) ?? this.infoRecords.get(id);
      if (!base) {
        return;
      }
      const auto = this.autoHsd.get(id);
      payloads.push({
        ...base,
        expirationDate: toText(base.expirationDate) || (auto ?? null),
        palletBoxMapping: undefined,
      });
    });
    if (!payloads.length) {
      if (afterAllSaved) {
        afterAllSaved();
        return;
      }
      this.notificationService.info("Không có thùng nào thay đổi.");
      return;
    }
    this.isSavingLot = true;
    forkJoin(
      payloads.map((payload) =>
        this.infoTemNccService.updateVendorLabelInfo(payload).pipe(
          map(() => ({ id: payload.id, ok: true })),
          catchError(() => of({ id: payload.id, ok: false })),
        ),
      ),
    ).subscribe((results) => {
      this.isSavingLot = false;
      for (const r of results) {
        if (r.ok) {
          this.pendingInfoEdits.delete(r.id);
          this.autoHsd.delete(r.id);
        }
      }
      const ok = results.filter((r) => r.ok).length;
      const failed = results.length - ok;
      // Thùng đã lưu nhưng vẫn chưa gán được dòng PO → vẫn nằm ở "Hàng chờ vật tư"
      const okIds = new Set(results.filter((r) => r.ok).map((r) => r.id));
      const stillQueued = payloads.filter(
        (p) => okIds.has(p.id) && !p.sapPor1Id,
      ).length;
      const queuedNote = stillQueued
        ? ` ${stillQueued} thùng chưa gán được PO — vẫn ở "Hàng chờ vật tư".`
        : "";
      if (!ok) {
        this.notificationService.error(
          `Cập nhật thất bại ${failed} thùng — vui lòng thử lại.`,
        );
      } else if (failed) {
        this.notificationService.warning(
          `Cập nhật ${ok}/${results.length} thùng thành công, ${failed} thùng lỗi.${queuedNote}`,
        );
      } else if (stillQueued) {
        this.notificationService.warning(`Đã lưu ${ok} thùng.${queuedNote}`);
      } else {
        this.notificationService.success(`Cập nhật thành công ${ok} thùng.`);
      }
      if (!failed && afterAllSaved) {
        afterAllSaved();
        return;
      }
      this.loadInfoData();
    });
  }

  infoPoStatusLabel(status: MobileInfoPo["status"]): string {
    if (status === "done") {
      return "Hoàn thành";
    }
    if (status === "importing") {
      return "Đang nhập";
    }
    return "Chờ nhập";
  }

  infoPoProgress(po: MobileInfoPo): number {
    if (!po.totalQty) {
      return 0;
    }
    return Math.min(100, Math.round((po.receivedQty / po.totalQty) * 100));
  }

  boxMetaLine(row: ScanBoxRow): string {
    const date = this.formatMfg(row.mfgDate);
    return `${row.vendor} - ${row.lot} - ${date}`;
  }

  queueReasonLabel(reason: QueueReason): string {
    return QUEUE_REASON_LABELS[reason];
  }

  queueReasonHint(reason: QueueReason): string {
    return QUEUE_REASON_HINTS[reason];
  }

  /** Số thùng theo lý do hàng chờ trong 1 LOT */
  lotQueueReasons(
    lot: MobileInfoLot,
  ): Array<{ reason: QueueReason; count: number }> {
    const counts = new Map<QueueReason, number>();
    for (const b of lot.boxes) {
      if (b.queueReason) {
        counts.set(b.queueReason, (counts.get(b.queueReason) ?? 0) + 1);
      }
    }
    return [...counts.entries()].map(([reason, count]) => ({ reason, count }));
  }

  infoBoxMeta(box: MobileInfoBox): string {
    return `Số lượng: ${box.quantity} - ${box.vendor} - ${box.mfgDate} - Pallet: ${box.palletCode} - Vị trí: ${box.location || "Chưa gán"}`;
  }

  formatMfg(value: string): string {
    const raw = (value ?? "").trim();
    if (/^\d{8}$/.test(raw)) {
      return `${raw.slice(6, 8)}/${raw.slice(4, 6)}/${raw.slice(0, 4)}`;
    }
    return raw;
  }

  trackBox(_: number, row: ScanBoxRow): string {
    return String(row.id);
  }

  trackPallet(_: number, row: ScanPalletRow): string {
    return String(row.id);
  }

  trackInfoPo(_: number, row: MobileInfoPo): string {
    return String(row.id);
  }

  trackInfoMat(_: number, row: MobileInfoMaterial): string {
    return String(row.id);
  }

  trackInfoLot(_: number, row: MobileInfoLot): string {
    return String(row.id);
  }

  trackInfoBox(_: number, row: MobileInfoBox): string {
    return String(row.id);
  }

  // ==================== Scenario autocomplete ====================

  onScenarioSearch(value: string): void {
    const lower = (value ?? "").toLowerCase().trim();
    const filtered = lower
      ? this.scenarioOptions.filter(
          (s) =>
            s.vendorName.toLowerCase().includes(lower) ||
            s.vendorCode.toLowerCase().includes(lower),
        )
      : this.scenarioOptions;
    this.filteredScenarioOptions = filtered.slice(
      0,
      this.SCENARIO_DISPLAY_LIMIT,
    );
  }

  onScenarioSelected(scenario: ScenarioOption): void {
    this.scenarioCodeValue = scenario.vendorCode;
    this.data.scenarioCode = scenario.vendorCode;
    try {
      this.data.mappingConfig = JSON.parse(scenario.mappingConfig);
    } catch {
      this.data.mappingConfig = null;
    }
  }

  /**
   * Mẫu QR của kịch bản (mappingConfig): các đoạn theo position nối bằng separator,
   * vd "Real ID#Part Number#Vendor#PO#MFG Date#Quantity#LOT". Đoạn "Không lấy" hiện mờ.
   */
  qrFormat(config: unknown): QrFormatPart[] {
    const key =
      typeof config === "string" ? config : JSON.stringify(config ?? null);
    const cached = this.qrFormatCache.get(key);
    if (cached) {
      return cached;
    }
    let parsed: unknown = config;
    if (typeof config === "string") {
      try {
        parsed = JSON.parse(config);
      } catch {
        parsed = null;
      }
    }
    const cfg = (parsed ?? {}) as {
      separator?: unknown;
      fieldMappings?: Array<{
        position?: unknown;
        nccFieldDesc?: unknown;
        dataField?: unknown;
      }>;
    };
    const separator = toText(cfg.separator) || "|";
    const parts: QrFormatPart[] = (
      Array.isArray(cfg.fieldMappings) ? cfg.fieldMappings : []
    )
      .slice()
      .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0))
      .map((fm) => {
        const dataField = toText(fm.dataField);
        const label = toText(fm.nccFieldDesc) || dataField || "?";
        const ignored = !dataField || dataField === "Không lấy";
        return {
          label,
          ignored,
          separator,
          title: ignored ? `${label}: không lấy` : `${label} → ${dataField}`,
        };
      });
    this.qrFormatCache.set(key, parts);
    return parts;
  }

  /** Hiển thị kịch bản: "mã - tên" (giá trị lưu vẫn là mã) */
  displayScenario = (code: string | null): string => {
    const c = toText(code);
    if (!c) {
      return "";
    }
    const s = this.scenarioOptions.find((o) => o.vendorCode === c);
    return s && s.vendorName ? `${s.vendorCode} - ${s.vendorName}` : c;
  };

  /** Vị trí của pallet: vị trí chung của các thùng; thùng khác nhau → "Nhiều vị trí" */
  palletLocation(row: ScanPalletRow): string {
    const locs = new Set(
      row.boxes.map((b) => toText(b.location)).filter(Boolean),
    );
    if (locs.size === 1) {
      return [...locs][0];
    }
    if (locs.size > 1) {
      return "Nhiều vị trí";
    }
    const label = toText(row.locationLabel);
    return label === "Chưa gán" ? "" : label;
  }

  onScenarioSelectedByCode(code: string): void {
    const matched = this.scenarioOptions.find((s) => s.vendorCode === code);
    if (matched) {
      this.onScenarioSelected(matched);
      return;
    }
    this.scenarioCodeValue = (code ?? "").trim();
    this.data.mappingConfig = null;
  }

  // ==================== Location / warehouse autocomplete ====================

  onLotLocationSearch(
    keyword: string,
    trigger?: MatAutocompleteTrigger | null,
  ): void {
    if (this.locationSearchTimer) {
      clearTimeout(this.locationSearchTimer);
    }
    if (trigger) {
      this.activeLocationTrigger = trigger;
    }

    const term = (keyword ?? "").trim();
    if (!term) {
      this.locationSearchSeq += 1;
      this.filteredLocationOptions = [];
      this.lastLocationSearchTerm = "";
      this.locationSearchSettled = false;
      this.locationSearchPending = false;
      this.cdr.markForCheck();
      return;
    }

    this.locationSearchPending = true;
    this.locationSearchSettled = false;
    this.locationSearchTimer = setTimeout(() => {
      const seq = ++this.locationSearchSeq;
      void this.receivingService
        .searchWarehouses(term)
        .then((list) => {
          if (seq !== this.locationSearchSeq) {
            return;
          }
          this.filteredLocationOptions = list;
          this.lastLocationSearchTerm = term;
          this.locationSearchPending = false;
          this.locationSearchSettled = true;
          this.cdr.detectChanges();
          this.reopenLocationPanel();
        })
        .catch(() => {
          if (seq !== this.locationSearchSeq) {
            return;
          }
          this.filteredLocationOptions = [];
          this.lastLocationSearchTerm = term;
          this.locationSearchPending = false;
          this.locationSearchSettled = true;
          this.cdr.detectChanges();
          this.reopenLocationPanel();
        });
    }, 200);
  }

  showLocationNoResults(): boolean {
    return (
      this.locationSearchSettled &&
      !this.locationSearchPending &&
      this.lastLocationSearchTerm.length > 0 &&
      this.filteredLocationOptions.length === 0
    );
  }

  onLotLocationSelected(selected: string | WarehouseLocation): void {
    if (!this.editingLot) {
      return;
    }
    this.editingLot.location = this.resolveLocationName(selected);
  }

  /**
   * Xử lý mã thùng vừa quét — cùng logic tách chuỗi với scan-item-dialog cũ:
   * tách QR theo kịch bản → đối chiếu vật tư trong đơn → POST vendor-label-infos
   * → lưu thành công mới hiện lên bảng.
   */
  private submitBoxScan(rawCode: string): void {
    if (this.removeScanMode) {
      this.removeScannedBox(rawCode);
      return;
    }
    const mappingConfig = this.ensureMappingConfig();
    if (!mappingConfig?.fieldMappings?.length) {
      this.notificationService.warning(
        this.isLoadingScenarios
          ? "Đang tải danh sách kịch bản scan — thử lại sau giây lát."
          : "Chưa chọn kịch bản scan — không tách được mã QR.",
      );
      playScanSound(false);
      return;
    }
    const deliveryNotificationId = this.data.deliveryNotificationId ?? null;
    if (deliveryNotificationId === null) {
      this.notificationService.warning(
        "Chưa có đơn giao hàng — không thể lưu thông tin thùng.",
      );
      playScanSound(false);
      return;
    }

    const fieldMap = parseVendorQrByMappingConfig(rawCode, mappingConfig);
    this.submitBoxFields(
      fieldMap,
      rawCode,
      (key) => isVendorQrFieldMapped(mappingConfig, key),
      deliveryNotificationId,
    );
  }

  /**
   * Lưu 1 thùng từ các trường đã tách (QR theo kịch bản / cột file import):
   * đối chiếu vật tư trong đơn → phân bổ PO → POST vendor-label-infos.
   * Có importCtx → chế độ import: không toast / âm thanh từng thùng, luôn là thùng lẻ,
   * kết quả báo qua importCtx.onResult.
   */
  private submitBoxFields(
    fieldMap: Record<string, string>,
    rawCode: string,
    isMapped: (key: string) => boolean,
    deliveryNotificationId: number,
    importCtx?: BoxImportCtx,
  ): void {
    const reject = (message: string): void => {
      if (importCtx) {
        importCtx.onResult(false, message);
        return;
      }
      this.notificationService.warning(message);
      playScanSound(false);
    };
    const mapped = (key: string, ...aliases: string[]): string => {
      if (!isMapped(key)) {
        return "";
      }
      return this.firstNonEmpty(
        fieldMap[key],
        ...aliases.map((a) => fieldMap[a]),
      );
    };

    const scannedPartNumber = toText(fieldMap["partNumber"]);
    const scannedSap = toText(fieldMap["sapCode"]);
    // Mọi dòng vật tư khớp Part/SAP (có thể nhiều PO cùng mã vật tư)
    const candidates = this.findParentCandidates(scannedPartNumber, scannedSap);

    // Không khớp vật tư/PO nào trong đơn → báo lỗi, không lưu (không đưa vào hàng chờ)
    const noPoMatched =
      (this.data.parentItems ?? []).length > 0 && !candidates.length;

    const reelId = toText(fieldMap["reelId"]);
    if (!reelId) {
      reject("Không tách được ReelID từ mã vừa quét.");
      return;
    }
    if (noPoMatched) {
      reject(
        `Vật tư ${scannedSap || scannedPartNumber || "—"} không thuộc PO nào trong đơn — thùng "${reelId}" không được lưu.`,
      );
      return;
    }
    if (this.usedReelIds.has(reelId)) {
      reject(`ReelID "${reelId}" đã được scan trước đó.`);
      return;
    }
    const quantity = Number(fieldMap["initialQuantity"]) || 0;
    if (quantity <= 0) {
      reject(
        `Số lượng không hợp lệ (${quantity}) — mã "${reelId}" không được lưu.`,
      );
      return;
    }
    // Phân bổ PO + lưu
    const proceed = (): void => {
      // QR có PO → ưu tiên PO đó; không có / không khớp → PO thêm trước còn đủ chỗ cho cả thùng;
      // mọi PO cùng vật tư đều không đủ chỗ → cả thùng vào "Hàng chờ vật tư" (Cần tách tem /
      // Thừa SL), ở hàng chờ tách thùng: phần vừa đủ vào PO, phần dư thành thùng mới.
      const qrPo = this.firstNonEmpty(
        fieldMap["userData5"],
        fieldMap["poNumber"],
      );
      const samePo = (po: unknown): boolean =>
        toText(po).toLowerCase() === qrPo.toLowerCase();
      // PO trên QR không khớp PO nào của vật tư này nhưng mã SAP/Part có trong đơn → bỏ qua PO
      // trên QR, phân bổ theo vật tư như thùng không có PO (lấp dòng trước rồi sang dòng sau)
      const qrPoIgnored =
        !!qrPo &&
        candidates.length > 0 &&
        !candidates.some((c) => samePo(c.poCode));
      const matchedRow = this.pickParentForBox(
        candidates,
        qrPoIgnored ? "" : qrPo,
        quantity,
      );
      const overflowQueued = candidates.length > 0 && !matchedRow;
      // Thừa SL: PO dự kiến của thùng (PO trên tem, không có thì PO đầu tiên của vật tư)
      // — lưu vào userData5 để chọn sẵn khi tách thùng
      const overflowPo = overflowQueued
        ? (candidates.find((c) => samePo(c.poCode)) ?? candidates[0])
        : undefined;
      // Không dòng nào đủ chỗ cho cả thùng: còn dòng nhận được 1 phần → bắt buộc tách tem;
      // mọi dòng đã đủ SL → Thừa SL
      const maxRemaining = overflowQueued
        ? Math.max(0, ...candidates.map((c) => this.remainingOf(c)))
        : 0;
      let queueReason: QueueReason | null = null;
      if (!matchedRow) {
        queueReason = overflowQueued
          ? maxRemaining > 0
            ? "needSplit"
            : "overflow"
          : "noPo";
      }

      let manufacturingDate = mapped("manufacturingDate")
        ? normalizeVendorDateToYyyyMmDd(fieldMap["manufacturingDate"])
        : "";
      if (!manufacturingDate && isMapped("manufacturingDate")) {
        manufacturingDate = normalizeVendorDateToYyyyMmDd(
          this.data.arrivalDate ? this.toIsoDate(this.data.arrivalDate) : "",
        );
      }
      let expirationDate = mapped("expirationDate")
        ? normalizeVendorDateToYyyyMmDd(fieldMap["expirationDate"])
        : "";
      const lot =
        mapped("lotNumber", "lot") ||
        (scannedPartNumber && manufacturingDate
          ? `${scannedPartNumber}${manufacturingDate}`
          : "");
      const vendor = this.firstNonEmpty(
        fieldMap["vendor"],
        this.data.vendorCode,
      );
      const orNull = (v: string): string | null => (v ? v : null);

      const resolvedSap = this.firstNonEmpty(
        matchedRow?.sapCode,
        candidates[0]?.sapCode,
        scannedSap,
      );

      // Điền sẵn HSD mặc định (nếu tem chưa có): ưu tiên HSD của cùng lô đã quét, hoặc NSX + 2 năm
      if (!expirationDate) {
        const existingSameLot = [...this.boxRecords.values()].find(
          (b) =>
            toText(b.lot) === lot &&
            toText(b.sapCode) === resolvedSap &&
            toText(b.expirationDate),
        );
        if (existingSameLot) {
          expirationDate = toText(existingSameLot.expirationDate);
        } else if (manufacturingDate) {
          const digits = manufacturingDate.replace(/\D/g, "");
          if (digits.length >= 8 && Number(digits.slice(0, 4)) > 1900) {
            const d = new Date(
              Number(digits.slice(0, 4)),
              Number(digits.slice(4, 6)) - 1,
              Number(digits.slice(6, 8)),
            );
            d.setFullYear(d.getFullYear() + 2);
            const pad = (n: number): string => String(n).padStart(2, "0");
            expirationDate = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
          }
        }
      }

      // Điền sẵn mặc định UserData1-5 và MSL giống dialog Cập nhật thông tin vật tư
      const defaultUserData4 = buildDefaultUserData4({
        sapCode: resolvedSap,
        manufacturingDate,
      });
      const userData1 = (mapped("userData1") ?? "").trim() || "NO";
      const userData2 = (mapped("userData2") ?? "").trim() || "NO";
      const userData3 = (mapped("userData3") ?? "").trim() || "NO";
      const userData4 =
        (mapped("userData4") ?? "").trim() || defaultUserData4 || "NO";
      const poCodeVal = matchedRow
        ? this.firstNonEmpty(matchedRow.poCode, qrPo)
        : overflowPo
          ? this.firstNonEmpty(overflowPo.poCode, qrPo)
          : this.firstNonEmpty(qrPo, candidates.length ? "" : this.data.poCode);
      const userData5 =
        (poCodeVal ?? "").trim() || (this.data.poCode ?? "").trim();
      const msdLevel = (mapped("msl", "msdLevel") ?? "").trim() || "1";

      const payload: CreateVendorLabelInfoPayload = {
        reelId,
        partNumber: orNull(scannedPartNumber),
        vendor: orNull(vendor),
        lot: orNull(lot),
        userData1: orNull(userData1),
        userData2: orNull(userData2),
        userData3: orNull(userData3),
        userData4: orNull(userData4),
        userData5: orNull(userData5),
        initialQuantity: quantity,
        msdLevel: orNull(msdLevel),
        msdInitialFloorTime: null,
        msdBagSealDate: null,
        marketUsage: null,
        quantityOverride: Number(fieldMap["quantityOverride"]) || null,
        shelfTime: null,
        spMaterialName: orNull(mapped("spMaterialName")),
        warningLimit: null,
        maximumLimit: null,
        comments: null,
        warmupTime: null,
        // Vị trí kho = Trạm tiếp nhận của đơn (nếu đã khai), không thì để trống cho người dùng tự gán
        storageUnit: orNull(toText(this.data.receivingStation)),
        subStorageUnit: null,
        locationOverride: orNull(mapped("locationOverride")),
        expirationDate: orNull(expirationDate),
        manufacturingDate: orNull(manufacturingDate),
        partClass: null,
        sapCode: orNull(resolvedSap),
        vendorQrCode: rawCode,
        // Vào hàng chờ → ghi lý do (thừa SL / thiếu PO / sai PO) vào status để hiện badge
        status: queueReason ? queueReasonCode(queueReason) : null,
        createdBy: orNull(this.currentUser),
        createdAt: null,
        updatedBy: null,
        updatedAt: null,
        vendorAdditionalData: null,
        panaSendStatus: null,
        sapSendStatus: null,
        deliveryNotificationId,
        sapPor1Id: matchedRow?.id ?? null,
      };

      if (importCtx) {
        // Import: không toast từng thùng — tổng kết sau khi chạy hết file
      } else if (overflowQueued) {
        const code = toText(candidates[0].sapCode) || scannedPartNumber;
        this.notificationService.warning(
          maxRemaining > 0
            ? `Thùng "${reelId}" (SL ${quantity}) lớn hơn SL còn nhận của mọi dòng PO vật tư ${code} (còn nhiều nhất ${maxRemaining}) — đã đưa vào "Hàng chờ vật tư" (Cần tách tem): tách ${maxRemaining} vào PO, ${quantity - maxRemaining} thành thùng mới.`
            : `Thùng "${reelId}" (SL ${quantity}): mọi dòng PO vật tư ${code} đã đủ SL — đã đưa vào "Hàng chờ vật tư" (Thừa SL).`,
        );
      } else if (qrPoIgnored && matchedRow) {
        this.notificationService.info(
          `PO ${qrPo} trên tem không khớp PO của vật tư — thùng "${reelId}" được thêm vào PO ${toText(matchedRow.poCode)} theo mã vật tư.`,
        );
      } else if (
        matchedRow &&
        qrPo &&
        toText(matchedRow.poCode).toLowerCase() !== qrPo.toLowerCase() &&
        candidates.some(
          (c) => toText(c.poCode).toLowerCase() === qrPo.toLowerCase(),
        )
      ) {
        this.notificationService.info(
          `PO ${qrPo} đã đủ SL — thùng "${reelId}" được thêm vào PO ${toText(matchedRow.poCode)}.`,
        );
      }
      this.saveScannedBox(payload, matchedRow, reelId, quantity, importCtx);
    };

    // Đang quét bù: thùng phải trừ vào tem đại diện, không nhận như thùng thường
    if (!importCtx && this.rescanMode) {
      if (!this.hasHiddenRep(candidates)) {
        reject(
          `Đang QUÉT BÙ: vật tư ${toText(candidates[0]?.sapCode) || scannedPartNumber} không có tem đại diện nào còn chờ quét — thùng "${reelId}" không nhận. Tắt quét bù (F4) để nhận như thùng thường.`,
        );
        return;
      }
      this.usedReelIds.add(reelId);
      this.registerToHiddenRep({
        rawCode,
        reelId,
        quantity,
        candidates,
        qrPo: this.firstNonEmpty(fieldMap["userData5"], fieldMap["poNumber"]),
        reject: (message) => {
          this.usedReelIds.delete(reelId);
          reject(message);
        },
      });
      return;
    }
    this.usedReelIds.add(reelId);
    proceed();
  }

  private hasHiddenRep(candidates: ParentItem[]): boolean {
    const saps = new Set(
      candidates.map((c) => toText(c.sapCode).toLowerCase()).filter(Boolean),
    );
    // Tem đại diện đã quét đủ số thùng khai báo → thùng đi luồng thường (tab Thùng)
    return this.hiddenReps.some(
      (r) => canTakeRescanBox(r) && saps.has(toText(r.sapCode).toLowerCase()),
    );
  }

  /**
   * Thùng quét được thuộc tem đại diện "có tem, chưa quét": tạo thùng + trừ tem đại diện
   * (không cộng thêm SL vào PO; tem đại diện đã gửi PanaCIM thì tách trên PanaCIM).
   * Chọn tem: đúng PO trên QR trước, không có thì PO thêm trước (trừ đuổi).
   * Thùng lớn hơn phần còn lại mọi tem → không nhận (đang quét bù).
   * Tem đã gửi PanaCIM mà lot khác lot thùng → không nhận (PanaCIM tách giữ lot tem đại diện).
   */
  private registerToHiddenRep(args: {
    rawCode: string;
    reelId: string;
    quantity: number;
    candidates: ParentItem[];
    qrPo: string;
    reject: (message: string) => void;
  }): void {
    const { rawCode, reelId, quantity, candidates, qrPo } = args;
    const saps = new Set(
      candidates.map((c) => toText(c.sapCode).toLowerCase()).filter(Boolean),
    );
    const po = qrPo.toLowerCase();
    const task = async (): Promise<void> => {
      const config = this.ensureMappingConfig();
      const reps = this.hiddenReps
        .filter(
          (r) =>
            saps.has(toText(r.sapCode).toLowerCase()) && canTakeRescanBox(r),
        )
        .sort(
          (a, b) =>
            Number(!po || toText(a.userData5).toLowerCase() !== po) -
              Number(!po || toText(b.userData5).toLowerCase() !== po) ||
            (a.sapPor1Id ?? 0) - (b.sapPor1Id ?? 0) ||
            a.id - b.id,
        );
      const fitting = reps.filter(
        (r) => quantity <= Number(r.initialQuantity ?? 0),
      );
      if (!config) {
        args.reject("Chưa có kịch bản scan — không tách được mã QR.");
        return;
      }
      if (!fitting.length) {
        args.reject(
          reps.length
            ? `Thùng "${reelId}" (SL ${quantity}) lớn hơn phần còn lại của tem đại diện — không nhận. Thùng thường thì tắt quét bù (F4).`
            : `Không còn tem đại diện nào chờ quét cho thùng "${reelId}" — không nhận. Tắt quét bù (F4) để nhận như thùng thường.`,
        );
        return;
      }
      // Lot thùng (QR không có lot → lấy lot tem đại diện)
      const boxLotOf = (r: VendorLabelInfoDto): string =>
        toText(
          this.unknownRegisterService.parseBox(rawCode, config, r).fields.lot,
        );
      const sameLot = (r: VendorLabelInfoDto): boolean =>
        toText(r.lot) === boxLotOf(r);
      // Tem đã nhập kho PanaCIM khác lot → không trừ được (PanaCIM tách giữ lot tem đại diện);
      // lot tự sinh không phải lot thật → nhận, thùng lưu lot trên tem
      const lotOk = (r: VendorLabelInfoDto): boolean =>
        sameLot(r) ||
        !isPanaSent(r) ||
        !toText(r.lot) ||
        !boxLotOf(r) ||
        isAutoLot(r);
      const rep = fitting.find(sameLot) ?? fitting.find(lotOk);
      if (!rep) {
        args.reject(
          `Thùng "${reelId}" lot ${boxLotOf(fitting[0])} khác lot các tem đại diện đã nhập kho PanaCIM (${fitting.map((r) => toText(r.lot)).join(", ")}) — không tự trừ (PanaCIM sẽ sai lot). Kiểm tra lại thùng / tem đại diện.`,
        );
        return;
      }
      const parsed = this.unknownRegisterService.parseBox(rawCode, config, rep);
      try {
        const res = await firstValueFrom(
          this.unknownRegisterService.registerBox({
            rep,
            box: parsed.box,
            fields: parsed.fields,
            user: this.currentUser,
            materialName: toText(candidates[0]?.materialName),
            comment: `Scan nhập kho · trừ tem đại diện ${toText(rep.reelId)}`,
          }),
        );
        this.hiddenReps = this.hiddenReps.map((r) =>
          r.id === rep.id ? res.rep : r,
        );
        playScanSound(true);
        this.ensureOrderScanning(
          rep.deliveryNotificationId ?? this.data.deliveryNotificationId,
        );
        this.notificationService.success(
          `Thùng "${reelId}" thuộc tem đại diện ${toText(rep.reelId)} — đã trừ, tem đại diện còn ${Number(res.rep.initialQuantity ?? 0).toLocaleString("vi-VN")}.` +
            (res.warning ? ` ${res.warning}` : ""),
        );
        this.reloadScannedBoxes();
        // Tab Không xác định chỉ tải lại khi nhận object mới → cập nhật SL / số thùng tem đại diện
        if (this.unknownListData) {
          this.unknownListData = this.unknownBaseData();
        }
      } catch (err: unknown) {
        args.reject(
          err instanceof Error ? err.message : "Trừ tem đại diện thất bại.",
        );
      }
    };
    this.repChain = this.repChain.then(task);
  }

  /** Import cần kịch bản scan hợp lệ — trống / không khớp kịch bản nào → báo + focus ô kịch bản */
  private checkScenarioForImport(): boolean {
    if (this.isLoadingScenarios) {
      this.notificationService.warning(
        "Đang tải danh sách kịch bản scan — thử lại sau giây lát.",
      );
      return false;
    }
    let message = "";
    if (this.scenarioMissing) {
      message = "Chưa chọn kịch bản scan — chọn kịch bản trước khi import.";
    } else if (!this.ensureMappingConfig()?.fieldMappings?.length) {
      message = `Kịch bản "${toText(this.scenarioCodeValue)}" không hợp lệ — chọn lại kịch bản trong danh sách.`;
    }
    if (!message) {
      return true;
    }
    this.notificationService.warning(message);
    this.scenarioInputRef?.nativeElement?.focus();
    return false;
  }

  /**
   * Import file mẫu (xlsx / csv): dòng chỉ có cột QR code → tách theo kịch bản scan của NCC;
   * dòng có Ngày / STT thùng / Part Number → dựng thùng từ các cột. Xem trước (mới / đã có
   * trong đơn / trùng trong file / lỗi) → xác nhận mới lưu các mã mới như khi scan (thùng lẻ).
   */
  private importFile(file: File): void {
    if (this.importProgress !== null || !this.checkScenarioForImport()) {
      return;
    }
    const deliveryNotificationId = this.data.deliveryNotificationId ?? null;
    if (deliveryNotificationId === null) {
      this.notificationService.warning(
        "Chưa có đơn giao hàng — không thể import thùng.",
      );
      return;
    }
    this.selectedFileName = file.name;
    const isExcel = /\.(xlsx|xls)$/i.test(file.name);
    const poSapCodes = (this.data.parentItems ?? [])
      .map((p) => toText(p.sapCode))
      .filter(Boolean);
    const reader = new FileReader();
    reader.onload = () => {
      // PO đơn không truyền vào parser: PO trên file / QR được phân bổ như khi scan
      const parsed: VendorReelLogParseResult = isExcel
        ? parseMauImportReelExcelArrayBuffer(
            reader.result as ArrayBuffer,
            "",
            poSapCodes,
            { requireSap: false },
          )
        : parseMauImportReelCsvContent(
            String(reader.result ?? ""),
            "",
            poSapCodes,
            { requireSap: false },
          );
      if (!parsed.rows.length) {
        this.notificationService.warning(
          parsed.errors.slice(0, 2).join(" · ") ||
            "File không có dòng dữ liệu.",
        );
        this.cdr.markForCheck();
        return;
      }
      const candidates = this.buildImportCandidates(parsed.rows);
      const data: ImportBoxPreviewData = {
        fileName: file.name,
        rows: candidates.map((c) => c.preview),
        errors: parsed.errors,
      };
      this.dialog
        .open<ImportBoxPreviewDialogComponent, ImportBoxPreviewData, boolean>(
          ImportBoxPreviewDialogComponent,
          {
            width: "1100px",
            maxWidth: "96vw",
            maxHeight: "92vh",
            autoFocus: false,
            data,
          },
        )
        .afterClosed()
        .subscribe((ok) => {
          if (ok) {
            this.runImport(
              candidates.filter((c) => c.preview.status === "new"),
              deliveryNotificationId,
              data.rows.filter((r) => r.status === "existing").length,
              data.rows.filter((r) => r.status === "duplicate").length,
            );
          }
        });
    };
    reader.onerror = () => {
      this.notificationService.error(`Đọc file "${file.name}" thất bại.`);
    };
    if (isExcel) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  }

  /**
   * Tách trường từng dòng file + phân loại cho màn xem trước. Dòng có QR → tách theo kịch bản
   * (ưu tiên QR, bỏ qua các cột khác). ReelID đã có trong đơn hoặc lặp lại trong file → không nhận.
   */
  private buildImportCandidates(
    rows: VendorReelLogImportRow[],
  ): ImportBoxCandidate[] {
    const mappingConfig = this.ensureMappingConfig();
    const parsed = rows.map((row) => {
      const fromQr = !!row.sourceQrCode;
      if (fromQr) {
        const rawCode = toText(row.sourceQrCode);
        return {
          row,
          fromQr,
          rawCode,
          fieldMap: parseVendorQrByMappingConfig(rawCode, mappingConfig),
          isMapped: (key: string): boolean =>
            isVendorQrFieldMapped(mappingConfig, key),
        };
      }
      // Không có QR → QR dựng từ các cột (như import ở dialog cũ)
      return {
        row,
        fromQr,
        rawCode: toVendorImportedReelEntry(row, this.data.vendorCode ?? "")
          .qrCode,
        fieldMap: {
          reelId: row.reelId,
          partNumber: row.partNumber,
          sapCode: row.sapCode,
          initialQuantity: String(row.quantity),
          manufacturingDate: row.mfgDate,
          lotNumber: row.lotNumber,
          userData5: row.poNumber,
          spMaterialName: row.itemName,
        } as Record<string, string>,
        isMapped: (): boolean => true,
      };
    });
    // Số lần mỗi ReelID xuất hiện trong file
    const reelCount = new Map<string, number>();
    for (const p of parsed) {
      const id = toText(p.fieldMap["reelId"]);
      if (id) {
        reelCount.set(id, (reelCount.get(id) ?? 0) + 1);
      }
    }
    return parsed.map(
      ({ row, fromQr, rawCode, fieldMap, isMapped }): ImportBoxCandidate => {
        const reelId = toText(fieldMap["reelId"]);
        const quantity = Number(fieldMap["initialQuantity"]) || 0;
        const partNumber = toText(fieldMap["partNumber"]);
        const sapCode = toText(fieldMap["sapCode"]);
        let status: ImportBoxPreviewRow["status"] = "new";
        let note = "";
        if (!reelId) {
          status = "error";
          note = fromQr
            ? "QR không khớp kịch bản scan — không tách được ReelID."
            : "Thiếu ReelID.";
        } else if (this.usedReelIds.has(reelId)) {
          status = "existing";
          note = "ReelID đã có trong đơn.";
        } else if ((reelCount.get(reelId) ?? 0) > 1) {
          status = "duplicate";
          note = `ReelID lặp lại ${reelCount.get(reelId) ?? 0} lần trong file.`;
        } else if (quantity <= 0) {
          status = "error";
          note = `Số lượng không hợp lệ (${quantity}).`;
        } else if (
          (this.data.parentItems ?? []).length > 0 &&
          !this.findParentCandidates(partNumber, sapCode).length
        ) {
          note = "Không khớp vật tư trong đơn → vào Hàng chờ vật tư.";
        }
        return {
          preview: {
            lineNo: row.lineNo,
            source: fromQr ? "qr" : "columns",
            reelId,
            partNumber,
            sapCode,
            quantity,
            lot: toText(fieldMap["lotNumber"] ?? fieldMap["lot"]),
            poCode: this.firstNonEmpty(
              fieldMap["userData5"],
              fieldMap["poNumber"],
            ),
            status,
            note,
          },
          fieldMap,
          rawCode,
          isMapped,
        };
      },
    );
  }

  /** Lưu lần lượt từng thùng mới (tuần tự — phân bổ PO đúng thứ tự file, không dồn request) */
  private runImport(
    items: ImportBoxCandidate[],
    deliveryNotificationId: number,
    existingCount: number,
    duplicateCount: number,
  ): void {
    if (!items.length) {
      return;
    }
    const total = items.length;
    let saved = 0;
    const failures: string[] = [];
    this.importProgress = { done: 0, total };
    const next = (i: number): void => {
      if (i >= total) {
        this.importProgress = null;
        const skipped = [
          existingCount ? `${existingCount} mã đã có trong đơn` : "",
          duplicateCount
            ? `${duplicateCount} dòng trùng ReelID trong file`
            : "",
        ]
          .filter(Boolean)
          .join(", ");
        const skippedText = skipped ? ` · không nhận ${skipped}` : "";
        if (failures.length) {
          this.notificationService.warning(
            `Import ${saved}/${total} thùng${skippedText}. Lỗi ${failures.length}: ${failures[0]}`,
          );
        } else {
          this.notificationService.success(
            `Đã import ${saved}/${total} thùng${skippedText}.`,
          );
        }
        this.cdr.markForCheck();
        return;
      }
      const item = items[i];
      this.submitBoxFields(
        item.fieldMap,
        item.rawCode,
        item.isMapped,
        deliveryNotificationId,
        {
          onResult: (ok, message) => {
            if (ok) {
              saved++;
            } else {
              failures.push(
                `Dòng ${item.preview.lineNo}: ${message ?? "lỗi không rõ"}`,
              );
            }
            this.importProgress = { done: i + 1, total };
            this.cdr.markForCheck();
            next(i + 1);
          },
        },
      );
    };
    next(0);
  }

  /** SL dòng PO còn nhận được (dòng SL = 0 → không giới hạn) */
  private remainingOf(row: ParentItem): number {
    const orderQty = Number(row.orderQty ?? 0);
    return orderQty > 0
      ? Math.max(0, orderQty - (this.receivedByParent.get(row.id) ?? 0))
      : Number.POSITIVE_INFINITY;
  }

  /** Thêm thùng vào dòng PO thì SL đã nhận vượt SL theo PO (dòng SL = 0 coi như không giới hạn) */
  private exceedsPo(row: ParentItem, quantity: number): boolean {
    const orderQty = Number(row.orderQty ?? 0);
    return (
      orderQty > 0 &&
      (this.receivedByParent.get(row.id) ?? 0) + quantity > orderQty
    );
  }

  /** POST thùng (lẻ hoặc vào pallet đang quét) → lưu thành công mới hiện lên bảng */
  private saveScannedBox(
    payload: CreateVendorLabelInfoPayload,
    matchedRow: ParentItem | undefined,
    reelId: string,
    quantity: number,
    importCtx?: BoxImportCtx,
  ): void {
    // Đang có pallet → POST /vendor-label-infos/pallet; không có → POST /vendor-label-infos
    // Import luôn là thùng lẻ
    const palletCode = importCtx
      ? null
      : (this.activePallet?.palletCode ?? null);
    const save$: Observable<VendorLabelInfoDto | undefined> = palletCode
      ? this.infoTemNccService
          .createPalletVendorLabelInfos({
            serialPallet: palletCode,
            vendorLabelInfoList: [payload],
          })
          .pipe(
            map(
              (list): VendorLabelInfoDto | undefined =>
                list.find((r) => toText(r.reelId) === reelId) ?? list[0],
            ),
          )
      : this.infoTemNccService
          .createVendorLabelInfo(payload)
          .pipe(map((res): VendorLabelInfoDto | undefined => res ?? undefined));

    this.addReceived(matchedRow?.id ?? null, quantity);
    this.inFlightBoxes.set(reelId, {
      parentId: matchedRow?.id ?? null,
      qty: quantity,
    });
    this.savingCount++;
    save$.subscribe({
      next: (saved) => {
        this.savingCount--;
        this.inFlightBoxes.delete(reelId);
        this.flushAfterBoxesSaved();
        // Backend không trả bản ghi → giữ payload đã gửi (không có id thì không PUT/DELETE được)
        const record: VendorLabelInfoDto = {
          ...payload,
          ...(saved ?? {}),
          id: saved?.id ?? 0,
          serialPallet: palletCode,
          // Response thùng theo pallet không có id đơn / PO → giữ của payload (PUT sau cần)
          deliveryNotificationId:
            saved?.deliveryNotificationId ?? payload.deliveryNotificationId,
          sapPor1Id: saved?.sapPor1Id ?? payload.sapPor1Id,
        };
        if (!importCtx) {
          playScanSound(true);
        }
        this.ensureOrderScanning(record.deliveryNotificationId);
        const row = this.toBoxRow(record, this.nowTime());
        if (palletCode) {
          this.addBoxToPallet(palletCode, row);
          this.setPalletStatus(palletCode, "IN_USE");
        } else {
          this.boxRows = [row, ...this.boxRows];
          this.listTab = "box";
        }
        // Thùng mới chưa có HSD → tự điền NSX + 2 năm (chưa lưu)
        this.applyAutoHsd([...this.boxRecords.values()]);
        // Panel Tổng hợp: tải lại + chuyển sang PO của thùng, nhấp sáng dòng
        this.followSignal = {
          poCode: toText(row.poCode),
          sapCode: toText(record.sapCode) || toText(record.partNumber),
          lot: toText(record.lot),
          seq: ++this.followSeq,
        };
        this.bumpSummary();
        importCtx?.onResult(true);
        this.cdr.markForCheck();
      },
      error: (err: unknown) => {
        this.savingCount--;
        this.inFlightBoxes.delete(reelId);
        this.flushAfterBoxesSaved();
        this.usedReelIds.delete(reelId);
        this.addReceived(matchedRow?.id ?? null, -quantity);
        // Hiện mã HTTP + API đã gọi + nội dung lỗi gốc (chẩn đoán lỗi trên mobile, không debug được)
        const base = `Lưu thùng "${reelId}"${palletCode ? ` vào pallet ${palletCode}` : ""} thất bại`;
        console.error(`[scan-import] ${base}`, err, payload);
        if (importCtx) {
          importCtx.onResult(false, `${base} — ${this.describeSaveError(err)}`);
        } else {
          playScanSound(false);
          this.notificationService.error(
            `${base} — ${this.describeSaveError(err)}`,
          );
        }
        this.cdr.markForCheck();
      },
    });
  }

  /**
   * Mô tả lỗi lưu thùng: "HTTP <status> <API> · <nội dung lỗi gốc>".
   * status 0 = request không tới được máy chủ / bị trình duyệt chặn hoặc huỷ (CORS, mạng, ẩn trang…).
   */
  private describeSaveError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const api = (err.url ?? "").replace(/^https?:\/\/[^/]+/i, "") || "?";
      const head = `HTTP ${err.status}${err.statusText ? ` ${err.statusText}` : ""} · ${api}`;
      if (err.status === 0) {
        return `${head} · không kết nối được máy chủ (mạng / CORS / request bị huỷ)`;
      }
      const body: unknown = err.error;
      let detail = "";
      if (typeof body === "string") {
        detail = body;
      } else if (body && typeof body === "object") {
        const b = body as {
          title?: string;
          detail?: string;
          message?: string;
          fieldErrors?: Array<{ field?: string; message?: string }>;
        };
        const fields = (b.fieldErrors ?? [])
          .map((f) => `${f.field ?? "?"}: ${f.message ?? ""}`)
          .join(", ");
        detail = [b.title, b.detail, b.message, fields]
          .filter((x): x is string => !!x && !!x.trim())
          .join(" | ");
      }
      detail = (detail || err.message).replace(/\s+/g, " ").trim();
      return `${head} · ${detail.length > 300 ? `${detail.slice(0, 300)}…` : detail}`;
    }
    if (err instanceof Error) {
      return `${err.name}: ${err.message}`;
    }
    return `Lỗi không xác định: ${String(err)}`;
  }

  /** Thùng đầu tiên lưu thành công → đơn New chuyển sang SCANNING (lỗi thì lần scan sau thử lại) */
  private ensureOrderScanning(deliveryId: number | null | undefined): void {
    if (
      this.orderScanningMarked ||
      deliveryId === null ||
      deliveryId === undefined
    ) {
      return;
    }
    this.orderScanningMarked = true;
    markOrderScanning(this.infoTemNccService, deliveryId).subscribe((done) => {
      if (!done) {
        this.orderScanningMarked = false;
      }
    });
  }

  /**
   * Quét mã pallet:
   *  - chưa có trong DS quản lý → popup [Quét mã khác] / [Xác nhận tạo pallet]
   *  - đã có, chưa có thùng → dùng luôn, focus ô thùng
   *  - đã có thùng → popup [Scan tiếp vào pallet] / [Gỡ thùng khỏi pallet] / [Quét mã khác]
   */
  private checkScannedPallet(code: string): void {
    this.isCheckingPallet = true;
    this.infoTemNccService.getPalletBySerial(code).subscribe({
      next: (pallet) => {
        this.isCheckingPallet = false;
        if (!pallet) {
          playScanSound(false);
          this.askCreatePallet(code);
          return;
        }
        this.rememberPallet(code, pallet);
        const boxes = pallet.vendorLabelInfoList ?? [];
        if (!boxes.length) {
          this.setPalletStatus(code, "UNUSED");
          this.activatePallet(code);
          return;
        }
        this.setPalletStatus(code, "IN_USE");
        this.askExistingPallet(code, pallet);
      },
      error: () => {
        this.isCheckingPallet = false;
        this.notificationService.error(
          `Không kiểm tra được pallet "${code}" — vui lòng thử lại.`,
        );
        playScanSound(false);
        this.focusPalletInput(false);
      },
    });
  }

  private askCreatePallet(code: string): void {
    this.confirmAction({
      title: "Pallet chưa có trong danh sách",
      highlight: code,
      message: "Mã pallet này chưa có trong danh sách quản lý. Tạo pallet mới?",
      confirmText: "Tạo pallet",
      cancelText: "Quét mã khác",
      tone: "info",
    }).subscribe((ok) => {
      if (!ok) {
        this.focusPalletInput();
        return;
      }
      const now = new Date().toISOString();
      this.isCheckingPallet = true;
      this.palletMngtService
        .createPallet({
          serialPallet: code,
          status: "UNUSED",
          note: "",
          createAt: now,
          createBy: this.currentUser,
          updatedAt: now,
          updatedBy: this.currentUser,
        })
        .subscribe({
          next: (created) => {
            this.isCheckingPallet = false;
            if (created.id) {
              this.palletRecords.set(code, {
                id: created.id,
                serialPallet: created.serialPallet || code,
                locationName: created.locationName,
                status: created.status ?? "UNUSED",
                note: created.note,
                createAt: created.createAt,
                createBy: created.createBy,
                updatedAt: created.updatedAt ?? now,
                updatedBy: created.updatedBy ?? this.currentUser,
              });
            }
            // Đảm bảo pallet mới ở trạng thái chưa sử dụng
            this.setPalletStatus(code, "UNUSED");
            this.notificationService.success(`Đã tạo pallet "${code}".`);
            this.activatePallet(code);
          },
          error: () => {
            this.isCheckingPallet = false;
            this.notificationService.error(`Tạo pallet "${code}" thất bại.`);
            this.focusPalletInput(false);
          },
        });
    });
  }

  /**
   * Pallet đã chứa thùng → chọn: [Scan tiếp vào pallet] / [Gỡ thùng khỏi pallet] / [Quét mã khác]
   */
  private askExistingPallet(code: string, pallet: PalletDetailDto): void {
    const boxes = pallet.vendorLabelInfoList ?? [];
    openChoiceDialog3(this.dialog, {
      title: "Pallet đã có thùng",
      highlight: code,
      message: `Pallet đang chứa ${boxes.length} thùng. Chọn thao tác:`,
      confirmText: "Scan tiếp vào pallet",
      extraText: "Gỡ thùng khỏi pallet",
      cancelText: "Quét mã khác",
      tone: "warning",
    }).subscribe((choice: ChoiceDialogResult) => {
      if (choice === "confirm") {
        this.activatePallet(code, toText(pallet.locationName));
        return;
      }
      if (choice === "extra") {
        this.removeBoxesFromPallet(code, boxes);
        return;
      }
      this.focusPalletInput();
    });
  }

  /** Gỡ toàn bộ thùng khỏi pallet (DELETE pallet-box-mapping) → pallet trống, quét tiếp */
  private removeBoxesFromPallet(
    code: string,
    boxes: VendorLabelInfoDto[],
  ): void {
    // id gỡ = palletBoxMapping.id của thùng (thiếu thì dùng palletBoxMappingId)
    const mappingIds: number[] = [];
    for (const b of boxes) {
      const raw: unknown = b.palletBoxMapping?.id ?? b.palletBoxMappingId;
      const id = Number(raw);
      if (Number.isFinite(id) && id > 0) {
        mappingIds.push(id);
      }
    }
    if (!mappingIds.length) {
      this.notificationService.warning(
        "Không tìm thấy liên kết thùng–pallet để gỡ.",
      );
      this.focusPalletInput(false);
      return;
    }
    this.isCheckingPallet = true;
    const deletes: Array<Observable<boolean>> = [];
    for (const id of mappingIds) {
      const request: Observable<boolean> = this.infoTemNccService
        .deletePalletBoxMapping(id)
        .pipe(
          map((): boolean => true),
          catchError(() => of(false)),
        );
      deletes.push(request);
    }
    forkJoin(deletes).subscribe((results: boolean[]) => {
      this.isCheckingPallet = false;
      const removed = results.filter(Boolean).length;
      const failed = results.length - removed;
      // Tải lại thùng của đơn: thùng đã gỡ trở thành thùng lẻ
      this.reloadScannedBoxes();
      if (failed) {
        this.notificationService.error(
          `Gỡ được ${removed}/${results.length} thùng, ${failed} thùng lỗi — pallet chưa trống.`,
        );
        this.focusPalletInput(false);
        return;
      }
      this.notificationService.success(
        `Đã gỡ ${removed} thùng khỏi pallet "${code}".`,
      );
      this.setPalletStatus(code, "UNUSED");
      this.activatePallet(code);
    });
  }

  /** Ghi nhớ bản ghi pallet-mngt lấy từ GET serial-pallet (để PUT trạng thái) */
  private rememberPallet(code: string, pallet: PalletDetailDto): void {
    if (!pallet.id) {
      return;
    }
    this.palletRecords.set(code, {
      id: pallet.id,
      serialPallet: toText(pallet.serialPallet) || code,
      locationName: pallet.locationName ?? null,
      status: toText(pallet.status),
      note: pallet.note ?? null,
      createAt: pallet.createAt ?? null,
      createBy: pallet.createBy ?? null,
      updatedAt: toText(pallet.updatedAt),
      updatedBy: toText(pallet.updatedBy),
    });
  }

  /**
   * PUT /api/pallet-mngts/{id} đổi trạng thái pallet (UNUSED / IN_USE).
   * Đã đúng trạng thái → bỏ qua; chưa có bản ghi → GET theo mã trước.
   * Đặt trạng thái lạc quan để quét nhiều thùng liên tiếp không PUT lặp.
   */
  private setPalletStatus(code: string, status: PalletStatus): void {
    const cached = this.palletRecords.get(code);
    if (cached && toText(cached.status).toUpperCase() === status) {
      return;
    }
    const previous = cached ? cached.status : null;
    if (cached) {
      cached.status = status;
    }
    const record$: Observable<PalletRecord | null> = cached
      ? of(cached)
      : this.infoTemNccService.getPalletBySerial(code).pipe(
          map((pallet): PalletRecord | null => {
            if (!pallet) {
              return null;
            }
            this.rememberPallet(code, pallet);
            return this.palletRecords.get(code) ?? null;
          }),
        );

    record$
      .pipe(
        switchMap((rec: PalletRecord | null): Observable<boolean> => {
          if (!rec?.id) {
            return of(false);
          }
          const body: PalletRecord = {
            ...rec,
            status,
            updatedAt: new Date().toISOString(),
            updatedBy: this.currentUser,
          };
          const put$: Observable<boolean> =
            this.infoTemNccService.updatePalletMngt(body);
          return put$.pipe(
            map((): boolean => {
              this.palletRecords.set(code, body);
              return true;
            }),
          );
        }),
        catchError(() => of(false)),
      )
      .subscribe((ok: boolean) => {
        if (ok) {
          return;
        }
        const rec = this.palletRecords.get(code);
        if (rec && previous !== null) {
          rec.status = previous;
        }
        this.notificationService.warning(
          `Không cập nhật được trạng thái pallet "${code}".`,
        );
      });
  }

  /** PUT /api/pallet-mngts/{id} cập nhật vị trí pallet (locationName) */
  private setPalletLocation(code: string, location: string): void {
    const record$: Observable<PalletRecord | null> = this.palletRecords.has(
      code,
    )
      ? of(this.palletRecords.get(code) ?? null)
      : this.infoTemNccService.getPalletBySerial(code).pipe(
          map((pallet): PalletRecord | null => {
            if (!pallet) {
              return null;
            }
            this.rememberPallet(code, pallet);
            return this.palletRecords.get(code) ?? null;
          }),
        );
    record$
      .pipe(
        switchMap((rec: PalletRecord | null): Observable<boolean> => {
          if (!rec?.id) {
            return of(false);
          }
          const body: PalletRecord = {
            ...rec,
            locationName: location,
            updatedAt: new Date().toISOString(),
            updatedBy: this.currentUser,
          };
          return this.infoTemNccService.updatePalletMngt(body).pipe(
            map((): boolean => {
              this.palletRecords.set(code, body);
              return true;
            }),
          );
        }),
        catchError(() => of(false)),
      )
      .subscribe((ok: boolean) => {
        if (!ok) {
          this.notificationService.warning(
            `Không cập nhật được vị trí pallet "${code}".`,
          );
        }
      });
  }

  /** Đặt pallet đang quét, chỉ hiện pallet này ở tab Pallet, focus ô thùng */
  private activatePallet(code: string, locationName = ""): void {
    playScanSound(true);
    let row = this.palletRows.find((p) => p.palletCode === code);
    if (!row) {
      row = {
        id: `pallet-${code}`,
        time: this.nowTime(),
        palletCode: code,
        createdBy: this.currentUser,
        boxCount: 0,
        materialTypeCount: 0,
        totalQty: 0,
        note: "",
        warehouseCode: "",
        locationLabel: locationName || "Chưa gán",
        usageLabel: "",
        statusLabel: "Chưa hoàn thành",
        boxes: [],
      };
      this.palletRows = [row, ...this.palletRows];
    } else if (locationName) {
      row.locationLabel = locationName;
    }
    this.expandedPalletIds = new Set([row.id]);
    this.activePallet = {
      palletCode: code,
      scanningBoxCount: row.boxes.length,
    };
    this.palletCode = code;
    this.listTab = "pallet";
    this.boxCode = "";
    // Màn desktop: quét pallet xong → tự sang mode Thùng
    this.scanMode = "box";
    this.cdr.markForCheck();
    // Mobile: ô thùng vừa được render lại (*ngIf theo mode) → đợi 1 nhịp mới focus
    setTimeout(() => {
      this.boxInputRef?.nativeElement?.focus();
      this.boxInputRef?.nativeElement?.select();
    }, 50);
  }

  /** Focus ô pallet để quét mã khác (mặc định xóa mã đang có) */
  private focusPalletInput(clear = true): void {
    if (clear) {
      this.palletCode = "";
    }
    this.scanMode = "pallet";
    this.cdr.markForCheck();
    setTimeout(() => {
      this.palletInputRef?.nativeElement?.focus();
      this.palletInputRef?.nativeElement?.select();
    }, 50);
  }

  /**
   * Kiểm tra vị trí có trong danh sách (IndexedDB, khớp đúng tên / tên đầy đủ):
   * có → áp (pallet đang quét hoặc thùng lẻ chưa có vị trí); không → báo snackbar.
   */
  private applyScannedLocation(raw: string, after: () => void): void {
    const value = normalizeLocationScan(toText(raw));
    this.locationCode = "";
    this.scanLocationOptions = [];
    if (!value) {
      return;
    }
    void this.lookupLocation(value)
      .then((found) => {
        if (!found) {
          this.notificationService.error(
            `Vị trí "${value}" không có trong danh sách vị trí.`,
          );
          playScanSound(false);
          after();
          this.cdr.markForCheck();
          return;
        }
        // Có pallet đang quét → áp cho pallet đó; không → các thùng lẻ chưa có vị trí
        this.listTab = this.activePallet ? "pallet" : "box";
        after();
        this.cdr.markForCheck();
        // Thùng vừa quét còn đang lưu (chưa có id / chưa lên danh sách) → đợi lưu xong
        // mới gán, tránh bỏ sót thùng (hay gặp trên mobile mạng chậm)
        if (this.inFlightBoxes.size) {
          this.notificationService.info(
            `Đang lưu ${this.inFlightBoxes.size} thùng — sẽ gán vị trí "${found}" ngay khi lưu xong.`,
          );
          this.afterBoxesSaved.push(() => this.submitLocationScan(found));
          return;
        }
        this.submitLocationScan(found);
      })
      .catch(() => {
        this.notificationService.error("Không kiểm tra được danh sách vị trí.");
        playScanSound(false);
        after();
      });
  }

  private applyLotEdit(edited: MobileInfoLot): void {
    const mfg = this.toApiDate(edited.mfgDate);
    let hsd = this.toApiDate(edited.hsd);
    if (edited.expiryOffset && mfg) {
      hsd = this.addExpiry(mfg, edited.expiryMode, edited.expiryOffset);
    }
    const poCode = toText(edited.po);
    const orKeep = (value: unknown, original: unknown): unknown =>
      toText(value) ? toText(value) : original;

    // SL đã gán theo dòng PO (gồm thùng đã áp dụng chưa lưu) — để lấp dòng trước rồi sang dòng sau
    const load = new Map<number, number>();
    this.infoRecords.forEach((r) => {
      if (r.sapPor1Id) {
        load.set(
          r.sapPor1Id,
          (load.get(r.sapPor1Id) ?? 0) + Number(r.initialQuantity ?? 0),
        );
      }
    });
    const remaining = (l: ParentItem): number => {
      const orderQty = Number(l.orderQty ?? 0);
      return orderQty > 0
        ? Math.max(0, orderQty - (load.get(l.id) ?? 0))
        : Number.POSITIVE_INFINITY;
    };
    const payloads: VendorLabelInfoDto[] = [];
    const notAssigned: Record<"needSplit" | "overflow" | "noLine", number> = {
      needSplit: 0,
      overflow: 0,
      noLine: 0,
    };
    for (const box of edited.boxes) {
      const rec = this.infoRecords.get(box.recordId);
      if (!rec?.id) {
        continue;
      }
      const quantity =
        edited.quantity === null || edited.quantity === undefined
          ? rec.initialQuantity
          : Number(edited.quantity);
      // Thùng chưa có PO + đã nhập PO → gán vào dòng vật tư khớp PO + mã SAP/Part còn đủ
      // chỗ cho cả thùng; không dòng nào đủ → ở lại hàng chờ với lý do Cần tách tem / Thừa SL
      let sapPor1Id = rec.sapPor1Id;
      let queueStatus: Partial<Pick<VendorLabelInfoDto, "status">> = {};
      if (!sapPor1Id && poCode) {
        const qty = Number(quantity ?? 0);
        const lines = this.findParentLinesByPo(
          poCode,
          toText(rec.sapCode),
          toText(rec.partNumber),
        );
        sapPor1Id = lines.find((l) => remaining(l) >= qty)?.id ?? null;
        if (sapPor1Id) {
          load.set(sapPor1Id, (load.get(sapPor1Id) ?? 0) + qty);
        } else if (lines.length) {
          const reason = lines.some((l) => remaining(l) > 0)
            ? "needSplit"
            : "overflow";
          notAssigned[reason]++;
          queueStatus = { status: queueReasonCode(reason) };
        } else {
          notAssigned.noLine++;
        }
      }
      payloads.push({
        ...rec,
        initialQuantity: quantity,
        userData5: orKeep(poCode, rec.userData5) as string | null,
        ...locationFields(
          orKeep(edited.location, boxLocation(rec)) as string | null,
        ),
        manufacturingDate: orKeep(mfg, rec.manufacturingDate) as string | null,
        expirationDate: orKeep(hsd, rec.expirationDate) as string | null,
        userData4: orKeep(edited.userData4, rec.userData4) as string | null,
        msdLevel: orKeep(edited.msl, rec.msdLevel) as string | null,
        userData1: orKeep(edited.rankAp, rec.userData1) as string | null,
        userData2: orKeep(edited.rankMau, rec.userData2) as string | null,
        userData3: orKeep(edited.rankQuang, rec.userData3) as string | null,
        sapPor1Id,
        // Đã gán PO → không còn trong hàng chờ: bỏ mã lý do ở status
        ...(sapPor1Id ? clearQueueReason(rec) : queueStatus),
        palletBoxMapping: undefined,
      });
    }
    for (const payload of payloads) {
      this.pendingInfoEdits.set(payload.id, payload);
      this.infoRecords.set(payload.id, payload);
    }
    this.editingLot = null;
    if (payloads.length) {
      this.notificationService.info(
        `Đã áp dụng cho ${payloads.length} thùng — bấm "Cập nhật" để lưu.`,
      );
    }
    const notAssignedParts = [
      notAssigned.needSplit
        ? `${notAssigned.needSplit} thùng lớn hơn SL còn nhận của PO (Cần tách tem — bấm "Tách tem")`
        : "",
      notAssigned.overflow
        ? `${notAssigned.overflow} thùng do PO đã đủ SL (Thừa SL)`
        : "",
      notAssigned.noLine
        ? `${notAssigned.noLine} thùng do PO không có vật tư này`
        : "",
    ].filter(Boolean);
    if (notAssignedParts.length) {
      this.notificationService.warning(
        `Chưa gán được PO ${poCode}: ${notAssignedParts.join("; ")} — vẫn ở "Hàng chờ vật tư".`,
      );
    }
    // Dựng lại màn từ dữ liệu đã áp dụng (số thùng, tổng SL, trạng thái đủ thông tin)
    if (this.lastInfoDetail) {
      this.buildInfoData(this.lastInfoDetail, this.lastInfoBoxes);
    }
  }

  /** Vị trí có trong danh sách (IndexedDB, khớp đúng tên / tên đầy đủ) → tên đầy đủ; không → null */
  private lookupLocation(value: string): Promise<string | null> {
    const lower = value.toLowerCase();
    return this.warehouseCache
      .ensureSynced()
      .then(() => this.warehouseCache.searchByName(value))
      .then((list) => {
        const found = list.find(
          (w) =>
            toText(w.locationFullName).toLowerCase() === lower ||
            toText(w.locationName).toLowerCase() === lower,
        );
        return found
          ? toText(found.locationFullName) || toText(found.locationName)
          : null;
      });
  }

  private focusMobileLocation(): void {
    setTimeout(() => {
      this.locationInputRef?.nativeElement?.focus();
    }, 50);
  }

  /** Gửi ngầm khi trang sắp đóng / bị ẩn — tối đa 1 lần / 10 giây */
  private syncScanTotalOnUnload(trigger: string): void {
    const deliveryId = this.data.deliveryNotificationId ?? null;
    const now = Date.now();
    if (deliveryId === null || now - this.lastUnloadSyncAt < 10000) {
      return;
    }
    this.lastUnloadSyncAt = now;
    this.infoTemNccService.syncScanTotalOnUnload(deliveryId, trigger);
  }

  /**
   * Sau khi tách: thùng gốc (giảm SL, đã vào PO) cập nhật vào danh sách scan, cộng SL đã
   * nhận của dòng PO; ReelID thùng dư đánh dấu đã dùng → tải lại Chi tiết thông tin.
   */
  private onInfoBoxesSplit(results: SplitBoxResult[]): void {
    for (const r of results) {
      const rows = [
        ...this.boxRows,
        ...this.palletRows.flatMap((p) => p.boxes),
      ];
      for (const row of rows.filter((x) => x.dbId === r.original.id)) {
        this.boxRecords.set(row.id, r.original);
        row.quantity = Number(r.original.initialQuantity ?? 0);
        row.poCode =
          toText(
            (this.data.parentItems ?? []).find((p) => p.id === r.poLineId)
              ?.poCode,
          ) || row.poCode;
      }
      this.pendingInfoEdits.delete(r.original.id);
      this.addReceived(r.poLineId, r.intoPoQty);
      this.usedReelIds.add(toText(r.remainder.reelId));
    }
    this.bumpSummary();
    this.loadInfoData();
    this.cdr.markForCheck();
  }

  /** Báo panel Tổng hợp tải lại */
  private bumpSummary(): void {
    this.summaryRefresh++;
  }

  /** Focus ô quét duy nhất của màn desktop (cùng element với các ref pallet/thùng/vị trí) */
  private focusWorkspaceInput(): void {
    setTimeout(() => {
      const ref =
        this.scanMode === "pallet" ? this.palletInputRef : this.boxInputRef;
      ref?.nativeElement?.focus();
    }, 50);
  }

  /** Kích thước các vùng đã chỉnh — nhớ trên máy người dùng */
  private restoreLayout(): void {
    try {
      const raw = localStorage.getItem(WORKSPACE_LAYOUT_KEY);
      if (!raw) {
        return;
      }
      const v = JSON.parse(raw) as { topPct?: number; leftPct?: number };
      if (typeof v.topPct === "number") {
        this.topPct = Math.min(80, Math.max(20, v.topPct));
      }
      if (typeof v.leftPct === "number") {
        this.leftPct = Math.min(50, Math.max(18, v.leftPct));
      }
    } catch {
      // bỏ qua — dùng mặc định
    }
  }

  private saveLayout(): void {
    try {
      localStorage.setItem(
        WORKSPACE_LAYOUT_KEY,
        JSON.stringify({ topPct: this.topPct, leftPct: this.leftPct }),
      );
    } catch {
      // bỏ qua
    }
  }

  /** Làm mới danh sách thùng / pallet từ API (sau khi gỡ thùng khỏi pallet) */
  private reloadScannedBoxes(): void {
    this.bumpSummary();
    this.boxRows = [];
    this.palletRows = [];
    this.boxRecords.clear();
    this.loadExistingBoxes();
  }

  /** Mở dialog → load các thùng đã scan trước đó của đơn */
  private loadExistingBoxes(): void {
    const deliveryId = this.data.deliveryNotificationId ?? null;
    if (deliveryId === null) {
      return;
    }
    this.infoTemNccService.getVendorLabelInfosByDelivery(deliveryId).subscribe({
      next: (records) => {
        const standalone: ScanBoxRow[] = [];
        const pallets = new Map<string, ScanBoxRow[]>();
        this.receivedByParent.clear();
        // Thùng đang lưu dở chưa có trong records → vẫn tính vào SL đã nhận
        const loadedReels = new Set(records.map((r) => toText(r.reelId)));
        this.inFlightBoxes.forEach((box, reel) => {
          if (!loadedReels.has(reel)) {
            this.addReceived(box.parentId, box.qty);
          }
        });
        for (const rec of records) {
          const reelId = toText(rec.reelId);
          if (reelId) {
            this.usedReelIds.add(reelId);
          }
          this.addReceived(
            rec.sapPor1Id ?? null,
            Number(rec.initialQuantity ?? 0),
          );
          const row = this.toBoxRow(rec, this.formatTime(rec.createdAt));
          const serial = toText(
            rec.serialPallet ?? rec.palletBoxMapping?.serialPallet,
          );
          if (serial) {
            pallets.set(serial, [...(pallets.get(serial) ?? []), row]);
          } else {
            // Tem vật tư không xác định: hiện cả ở tab Thùng (gắn nhãn) lẫn tab Không xác định
            standalone.push(row);
          }
        }
        this.unknownPendingCount = records.filter((r) =>
          isUnknownPending(r),
        ).length;
        this.hiddenReps = records.filter((r) => canTakeRescanBox(r));
        // Giữ các thùng vừa scan trong lúc đang load (nếu có)
        const loadedIds = new Set(standalone.map((r) => r.id));
        this.boxRows = [
          ...this.boxRows.filter((r) => !loadedIds.has(r.id)),
          ...standalone,
        ];
        pallets.forEach((boxes, serial) => {
          for (const box of [...boxes].reverse()) {
            if (
              !this.palletRows.some((p) => p.boxes.some((b) => b.id === box.id))
            ) {
              this.addBoxToPallet(serial, box, false);
            }
          }
        });
        this.applyAutoHsd(records);
        this.cdr.markForCheck();
      },
      error: () => {
        this.notificationService.error(
          "Không tải được danh sách thùng đã scan.",
        );
      },
    });
  }

  /**
   * Scan vị trí → gán cho các thùng chưa có vị trí (thuộc pallet đang quét, hoặc thùng lẻ
   * nếu không quét pallet): PUT /vendor-label-infos/{id} từng thùng với storageUnit = vị trí
   * (subStorageUnit để trống).
   */
  private submitLocationScan(location: string): void {
    const onPalletTab = this.listTab === "pallet";
    const activeCode = this.activePallet?.palletCode ?? "";
    if (onPalletTab && !activeCode) {
      this.notificationService.warning("Quét mã pallet trước khi quét vị trí.");
      playScanSound(false);
      return;
    }
    if (!onPalletTab) {
      // Tab Thùng: các thùng lẻ chưa có vị trí
      const pending = this.boxRows
        .filter((b) => !toText(b.location))
        .map((row) => ({ record: this.boxRecords.get(row.id), row }));
      this.applyLocationToBoxes(location, pending, "");
      return;
    }
    // Tab Pallet: mọi thùng của pallet đang quét (không động tới pallet khác) —
    // gồm cả thùng đã có sẵn trên pallet từ trước (vendorLabelInfoList), không chỉ thùng vừa scan
    const localBoxes =
      this.palletRows.find((p) => p.palletCode === activeCode)?.boxes ?? [];
    this.savingCount++;
    this.infoTemNccService
      .getPalletBySerial(activeCode)
      .pipe(catchError(() => of(null)))
      .subscribe((pallet) => {
        this.savingCount--;
        const pending: Array<{
          record: VendorLabelInfoDto | undefined;
          row?: ScanBoxRow;
        }> = localBoxes.map((row) => ({
          record: this.boxRecords.get(row.id),
          row,
        }));
        const localIds = new Set(
          pending.map((p) => p.record?.id).filter((id) => !!id),
        );
        for (const rec of pallet?.vendorLabelInfoList ?? []) {
          if (!rec?.id || localIds.has(rec.id)) {
            continue;
          }
          localIds.add(rec.id);
          // Thùng đang hiện ở danh sách thùng lẻ → cập nhật luôn dòng đó
          const row = this.boxRows.find((r) => r.dbId === rec.id);
          // Ưu tiên bản ghi đã lưu của đơn (đủ deliveryNotificationId / sapPor1Id —
          // response pallet có thể thiếu); không dùng pendingInfoEdits để khỏi lưu luôn thay đổi chưa "Cập nhật"
          const record =
            (row ? this.boxRecords.get(row.id) : undefined) ??
            this.lastInfoBoxes.find((b) => b.id === rec.id) ??
            rec;
          pending.push({ record, row });
        }
        this.applyLocationToBoxes(location, pending, activeCode);
      });
  }

  /** PUT vị trí cho từng thùng; xong → cập nhật pallet (nếu có) + tải lại panel thông tin */
  private applyLocationToBoxes(
    location: string,
    pending: Array<{
      record: VendorLabelInfoDto | undefined;
      row?: ScanBoxRow;
    }>,
    palletCode: string,
  ): void {
    if (!pending.length) {
      this.notificationService.warning(
        palletCode
          ? `Pallet "${palletCode}" chưa có thùng nào.`
          : "Không có thùng nào chưa gán vị trí.",
      );
      playScanSound(false);
      this.cdr.markForCheck();
      return;
    }

    let ok = 0;
    let failed = 0;
    const done = (): void => {
      if (ok + failed < pending.length) {
        return;
      }
      playScanSound(failed === 0);
      if (!ok) {
        this.notificationService.error(
          `Gán vị trí "${location}" thất bại cho ${failed} thùng.`,
        );
      } else if (failed) {
        this.notificationService.warning(
          `Gán vị trí "${location}": ${ok} thùng thành công, ${failed} thùng lỗi.`,
        );
      } else {
        this.notificationService.success(
          `Đã gán vị trí "${location}" cho ${ok} thùng.`,
        );
      }
      if (palletCode && ok) {
        const pallet = this.palletRows.find((p) => p.palletCode === palletCode);
        if (pallet) {
          pallet.locationLabel = location;
        }
        this.setPalletLocation(palletCode, location);
      }
      if (ok) {
        this.bumpSummary();
        // Panel thông tin (LOT) đọc infoRecords → tải lại để không hiện / áp lại vị trí cũ
        this.loadInfoData();
      }
      this.cdr.markForCheck();
    };

    for (const { record, row: box } of pending) {
      if (!record?.id) {
        failed++;
        done();
        continue;
      }
      const body: VendorLabelInfoDto = {
        ...record,
        ...locationFields(location),
        palletBoxMapping: undefined,
      };
      this.savingCount++;
      this.infoTemNccService.updateVendorLabelInfo(body).subscribe({
        next: (saved) => {
          this.savingCount--;
          const merged: VendorLabelInfoDto = {
            ...body,
            ...(saved ?? {}),
            deliveryNotificationId:
              saved?.deliveryNotificationId ?? body.deliveryNotificationId,
            sapPor1Id: saved?.sapPor1Id ?? body.sapPor1Id,
          };
          if (box) {
            this.boxRecords.set(box.id, merged);
            box.location = location;
          }
          this.infoRecords.set(record.id, merged);
          // Thùng đang có thay đổi chờ "Cập nhật" → giữ vị trí mới, không ghi đè bằng giá trị cũ
          const pendingEdit = this.pendingInfoEdits.get(record.id);
          if (pendingEdit) {
            Object.assign(pendingEdit, locationFields(location));
          }
          ok++;
          done();
        },
        error: () => {
          this.savingCount--;
          failed++;
          done();
        },
      });
    }
  }

  /** Hết thùng đang lưu → chạy các việc đang chờ (gán vị trí) */
  private flushAfterBoxesSaved(): void {
    if (this.inFlightBoxes.size || !this.afterBoxesSaved.length) {
      return;
    }
    const jobs = this.afterBoxesSaved;
    this.afterBoxesSaved = [];
    // Sau nhịp hiện tại: dòng thùng vừa lưu đã vào boxRows / pallet
    setTimeout(() => {
      jobs.forEach((job) => job());
      this.cdr.markForCheck();
    });
  }

  private removeBoxFromPalletLocal(
    pallet: ScanPalletRow,
    box: ScanBoxRow,
  ): void {
    pallet.boxes = pallet.boxes.filter((b) => b.id !== box.id);
    pallet.boxCount = pallet.boxes.length;
    if (this.activePallet?.palletCode === pallet.palletCode) {
      this.activePallet = {
        ...this.activePallet,
        scanningBoxCount: pallet.boxCount,
      };
    }
    pallet.totalQty = pallet.boxes.reduce(
      (s: number, b: ScanBoxRow): number => s + Number(b.quantity ?? 0),
      0,
    );
    pallet.materialTypeCount = new Set(
      pallet.boxes
        .map((b) => String(b.partNumber ?? ""))
        .filter((p) => p.length > 0),
    ).size;
  }

  /** Scan bỏ: tìm thùng vừa quét trong danh sách đã scan (thùng lẻ / trong pallet) → xác nhận xóa */
  private removeScannedBox(rawCode: string): void {
    const config = this.ensureMappingConfig();
    const parsed = config?.fieldMappings?.length
      ? toText(parseVendorQrByMappingConfig(rawCode, config)["reelId"])
      : "";
    // QR NCC → ReelID theo kịch bản; tem Rạng Đông / gõ tay → chính là ReelID
    const keys = new Set(
      [toText(rawCode), parsed].filter(Boolean).map((k) => k.toLowerCase()),
    );
    const match = (b: ScanBoxRow): boolean =>
      keys.has(toText(b.reelId).toLowerCase());
    const standalone = this.boxRows.find(match);
    if (standalone) {
      this.removeBoxRow(standalone);
      return;
    }
    for (const pallet of this.palletRows) {
      const box = pallet.boxes.find(match);
      if (box) {
        this.removeBoxFromPallet(pallet, box);
        return;
      }
    }
    this.notificationService.warning(
      `Thùng "${parsed || rawCode}" không có trong danh sách đã scan của đơn.`,
    );
    playScanSound(false);
  }

  /** Hỏi xác nhận (modal) → DELETE /vendor-label-infos/{id}; thành công mới bỏ khỏi bảng */
  private deleteBox(box: ScanBoxRow, onDeleted: () => void): void {
    // Tem vật tư không xác định chưa gửi PanaCIM / SAP → xóa được như thùng thường
    const unknown = this.isUnknownRow(box);
    if (this.isRowSent(box)) {
      playScanSound(false);
      this.notificationService.warning(
        `Thùng "${box.reelId}" đã gửi PanaCIM / SAP — không xóa được.`,
      );
      return;
    }
    if (!this.boxRecords.get(box.id)?.id) {
      onDeleted();
      return;
    }
    this.confirmAction({
      title: unknown ? "Xóa tem không xác định" : "Xóa thùng",
      highlight: box.reelId,
      message: unknown
        ? "Tem vật tư không xác định sẽ bị xóa khỏi đơn (thùng đã quét bù vẫn giữ). Tiếp tục?"
        : "Thùng sẽ bị xóa khỏi đơn. Tiếp tục?",
      confirmText: "Xóa",
      cancelText: "Hủy",
      tone: "danger",
    }).subscribe((ok) => {
      if (!ok) {
        return;
      }
      this.deleteBoxRecord(box).subscribe((done) => {
        if (done) {
          onDeleted();
          this.notificationService.success(`Đã xóa thùng "${box.reelId}".`);
          this.bumpSummary();
          if (unknown) {
            // Tính lại tem đại diện cho quét bù / số đếm + tab Không xác định
            this.reloadScannedBoxes();
            if (this.unknownListData) {
              this.unknownListData = this.unknownBaseData();
            }
          }
        } else {
          this.notificationService.error(`Xóa thùng "${box.reelId}" thất bại.`);
        }
        this.cdr.markForCheck();
      });
    });
  }

  /** DELETE 1 thùng (không hỏi, không thông báo) → true nếu thành công */
  private deleteBoxRecord(box: ScanBoxRow): Observable<boolean> {
    const record = this.boxRecords.get(box.id);
    if (!record?.id) {
      return of(true);
    }
    return this.infoTemNccService.deleteVendorLabelInfo(record.id).pipe(
      map(() => {
        this.addReceived(
          record.sapPor1Id ?? null,
          -Number(record.initialQuantity ?? 0),
        );
        this.boxRecords.delete(box.id);
        this.usedReelIds.delete(toText(box.reelId));
        return true;
      }),
      catchError(() => of(false)),
    );
  }

  /** Modal xác nhận gọn (thay window.confirm) — vừa màn hình mobile */
  /** Modal lựa chọn 2 nút (thay window.confirm) — gọn, dễ bấm trên mobile */
  private confirmAction(data: ChoiceDialogData): Observable<boolean> {
    return openChoiceDialog(this.dialog, data);
  }

  /** Còn thùng sửa / HSD tự điền chưa lưu → hỏi lại trước khi đóng màn scan */
  private confirmLeaveUnsaved(leave: () => void): void {
    // Thùng sửa chưa "Cập nhật" (mobile) + HSD tự điền + ô đang sửa chưa Lưu ở bảng Tổng hợp (desktop)
    const count =
      new Set([
        ...this.pendingInfoEdits.keys(),
        ...this.autoHsd.keys(),
        ...(this.summaryPanel?.unsavedBoxIds() ?? []),
      ]).size + (this.summaryPanel?.unsavedWhsCount() ?? 0);
    if (!count) {
      leave();
      return;
    }
    // Chỉ có thay đổi lưu được bằng "Cập nhật" (mobile / HSD tự điền) → cho "Lưu & thoát"
    if (
      !this.summaryPanel?.unsavedBoxIds().length &&
      !this.summaryPanel?.unsavedWhsCount()
    ) {
      openChoiceDialog3(this.dialog, {
        title: "Có thay đổi chưa lưu",
        message: `Còn ${count} thùng thay đổi chưa lưu (HSD tự điền, PO, Rank, MSL, UserData, vị trí…).`,
        confirmText: "Lưu & thoát",
        extraText: "Thoát không lưu",
        cancelText: "Ở lại",
        tone: "warning",
      }).subscribe((choice) => {
        if (choice === "confirm") {
          this.onUpdateInfo(leave);
        } else if (choice === "extra") {
          leave();
        }
      });
      return;
    }
    this.confirmAction({
      title: "Có thay đổi chưa lưu",
      message: `Còn ${count} thay đổi chưa lưu (HSD tự điền, Rank, MSL, UserData, vị trí, mã kho…). Bạn chắc chắn muốn thoát?`,
      confirmText: "Thoát",
      cancelText: "Ở lại",
      tone: "warning",
    }).subscribe((ok) => {
      if (ok) {
        leave();
      }
    });
  }

  /**
   * Tính lại HSD tự điền từ toàn bộ thùng của đơn (thùng chưa có HSD: NSX + 2 năm,
   * theo NSX sớm nhất của lô) rồi hiện lên danh sách thùng / pallet.
   */
  private applyAutoHsd(records: VendorLabelInfoDto[]): void {
    this.autoHsd = autoExpiryDates(records);
    const rows = [...this.boxRows, ...this.palletRows.flatMap((p) => p.boxes)];
    for (const row of rows) {
      const rec = this.boxRecords.get(row.id);
      if (rec) {
        row.hsd =
          toText(rec.expirationDate) || (this.autoHsd.get(rec.id) ?? "");
      }
    }
  }

  /** Dựng dòng hiển thị từ bản ghi thùng + lưu bản ghi để PUT/DELETE */
  private toBoxRow(rec: VendorLabelInfoDto, time: string): ScanBoxRow {
    const reelId = toText(rec.reelId);
    const id = `box-${rec.id || reelId}`;
    this.boxRecords.set(id, rec);
    return {
      id,
      dbId: rec.id || undefined,
      time,
      lot: toText(rec.lot),
      reelId,
      partNumber: toText(rec.partNumber),
      vendor: toText(rec.vendor),
      quantity: Number(rec.initialQuantity ?? 0),
      mfgDate: toText(rec.manufacturingDate),
      hsd: toText(rec.expirationDate),
      location: boxLocation(rec),
      sapCode: toText(rec.sapCode),
      poCode:
        toText(
          (this.data.parentItems ?? []).find((p) => p.id === rec.sapPor1Id)
            ?.poCode,
        ) || toText(rec.userData5),
    };
  }

  private nowTime(): string {
    return new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  private formatTime(value: unknown): string {
    const d = new Date(toText(value));
    return toText(value) && !isNaN(d.getTime())
      ? d.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : "";
  }

  /** Thùng scan khi đang có pallet → gom vào dòng pallet tương ứng */
  /** fromScan = false khi dựng lại từ dữ liệu đã lưu: không mở rộng pallet, không đổi tab */
  private addBoxToPallet(
    palletCode: string,
    box: ScanBoxRow,
    fromScan = true,
  ): void {
    let pallet = this.palletRows.find((p) => p.palletCode === palletCode);
    if (!pallet) {
      pallet = {
        id: `pallet-${palletCode}`,
        time: box.time,
        palletCode,
        createdBy: this.currentUser,
        boxCount: 0,
        materialTypeCount: 0,
        totalQty: 0,
        note: "",
        warehouseCode: "",
        locationLabel: "Chưa gán",
        usageLabel: "",
        statusLabel: "Chưa hoàn thành",
        boxes: [],
      };
      this.palletRows = fromScan
        ? [pallet, ...this.palletRows]
        : [...this.palletRows, pallet];
      if (fromScan) {
        this.expandedPalletIds = new Set([pallet.id]);
      }
    }
    pallet.boxes = [box, ...pallet.boxes];
    pallet.boxCount = pallet.boxes.length;
    pallet.totalQty = pallet.boxes.reduce(
      (s: number, b: ScanBoxRow): number => s + Number(b.quantity ?? 0),
      0,
    );
    pallet.materialTypeCount = new Set(
      pallet.boxes
        .map((b: ScanBoxRow): string =>
          String(b.sapCode ? b.sapCode : (b.partNumber ?? "")),
        )
        .filter((p: string) => p.length > 0),
    ).size;
    if (this.activePallet?.palletCode === palletCode) {
      this.activePallet = {
        ...this.activePallet,
        scanningBoxCount: pallet.boxCount,
      };
    }
    if (fromScan) {
      this.listTab = "pallet";
    }
  }

  /**
   * Tìm dòng vật tư trong đơn: Part QR ↔ Part (OITM) → Part QR ↔ mã SAP → SAP QR ↔ mã SAP.
   * Giống findParentRowForImport của scan-item-dialog.
   */
  private findParentCandidates(
    partNumber: string,
    sapCode: string,
  ): ParentItem[] {
    const parents: ParentItem[] = this.data.parentItems ?? [];
    const norm = (v: unknown): string => toText(v).toLowerCase();
    const part = norm(partNumber);
    let found: ParentItem[] = [];
    if (part) {
      found = parents.filter((r) => this.partsOf(r).includes(part));
      if (!found.length) {
        found = parents.filter(
          (r) => !!norm(r.sapCode) && norm(r.sapCode) === part,
        );
      }
    }
    const sap = norm(sapCode);
    if (!found.length && sap) {
      found = parents.filter(
        (r) => !!norm(r.sapCode) && norm(r.sapCode) === sap,
      );
    }
    // Cùng mã SAP ở các PO khác (part number có thể chỉ có ở 1 dòng) cũng là ứng viên
    const sapCodes = new Set(found.map((r) => norm(r.sapCode)).filter(Boolean));
    const all = parents.filter(
      (r) => found.includes(r) || sapCodes.has(norm(r.sapCode)),
    );
    // Mã PO nhỏ trước, cùng PO thì dòng thêm vào đơn trước (trừ đuổi)
    return [...all].sort(comparePoOrder);
  }

  /**
   * Phân bổ thùng cho 1 dòng PO khi nhiều PO cùng mã vật tư — ưu tiên PO còn đủ chỗ cho cả thùng:
   *  - QR có PO, khớp 1 ứng viên và còn đủ chỗ → dùng đúng PO đó
   *  - không → PO thêm trước còn đủ chỗ (dòng có SL theo PO = 0 coi như không giới hạn)
   *  - không PO nào đủ chỗ → undefined (cả thùng vào "Hàng chờ vật tư" — Thừa SL)
   */
  private pickParentForBox(
    candidates: ParentItem[],
    qrPo: string,
    quantity: number,
  ): ParentItem | undefined {
    const fits = (c: ParentItem): boolean => !this.exceedsPo(c, quantity);
    const po = toText(qrPo).toLowerCase();
    // PO trên QR có thể có nhiều dòng cùng vật tư → dòng nào của PO đó còn đủ chỗ
    const byPo = po
      ? candidates.find((c) => toText(c.poCode).toLowerCase() === po && fits(c))
      : undefined;
    return byPo ?? candidates.find(fits);
  }

  /** Cộng / trừ SL đã nhận của 1 dòng PO */
  private addReceived(parentId: number | null, qty: number): void {
    if (parentId === null || !qty) {
      return;
    }
    this.receivedByParent.set(
      parentId,
      Math.max(0, (this.receivedByParent.get(parentId) ?? 0) + qty),
    );
  }

  /** Tất cả part number (lowercase) của 1 vật tư: từ trang cha + từ API OITM */
  private partsOf(r: ParentItem): string[] {
    const fromParent = toText(r.partNumber)
      .split(",")
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    const fromApi = (this.partsBySapCode.get(toText(r.sapCode)) ?? []).map(
      (p) => p.toLowerCase(),
    );
    return [...fromParent, ...fromApi];
  }

  /** Lấy part number OITM cho các vật tư chưa có part (service cache theo mã SAP) */
  private loadParentPartNumbers(): void {
    const codes = new Set<string>();
    for (const p of this.data.parentItems ?? []) {
      const code = toText(p.sapCode);
      if (code && !toText(p.partNumber)) {
        codes.add(code);
      }
    }
    codes.forEach((code) => {
      this.infoTemNccService
        .getPartNumbersBySapCode(code)
        .subscribe((parts) => {
          this.partsBySapCode.set(code, parts);
        });
    });
  }

  private firstNonEmpty(...values: unknown[]): string {
    for (const value of values) {
      const t = toText(value);
      if (t) {
        return t;
      }
    }
    return "";
  }

  private toIsoDate(value: string | Date): string {
    if (value instanceof Date) {
      if (isNaN(value.getTime())) {
        return "";
      }
      const pad = (n: number): string => String(n).padStart(2, "0");
      return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
    }
    return value;
  }

  private resolveScenario(): string {
    const scenario = this.data.scenarioCode;
    if (typeof scenario === "string" && scenario.trim().length > 0) {
      return scenario.trim();
    }
    const vendor = this.data.vendorCode;
    if (typeof vendor === "string" && vendor.trim().length > 0) {
      return vendor.trim();
    }
    return "";
  }

  private loadScenarios(): void {
    this.isLoadingScenarios = true;
    this.managerTemNccService.getTemIdentificationScenarios().subscribe({
      next: (data) => {
        const list: ScenarioOption[] = [];
        for (const item of data) {
          list.push({
            id: Number(item.id),
            vendorCode: String(item.vendorCode ?? ""),
            vendorName: String(item.vendorName ?? ""),
            mappingConfig: String(item.mappingConfig ?? ""),
          });
        }
        this.scenarioOptions = list;
        this.filteredScenarioOptions = list.slice(
          0,
          this.SCENARIO_DISPLAY_LIMIT,
        );
        // Chưa có mappingConfig từ trang ngoài → tự áp kịch bản khớp ô kịch bản (mã hoặc tên NCC)
        if (!this.data.mappingConfig && this.scenarioCodeValue) {
          const matched = this.findScenario(this.scenarioCodeValue);
          if (matched) {
            this.onScenarioSelected(matched);
          }
        }
        this.isLoadingScenarios = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingScenarios = false;
        this.cdr.markForCheck();
      },
    });
  }

  private resolveLocationName(selected: string | WarehouseLocation): string {
    if (selected == null) {
      return "";
    }
    if (typeof selected !== "string") {
      const name = selected.locationName ?? selected.locationFullName ?? "";
      return name.trim();
    }
    const trimmed = selected.trim();
    const matched = this.filteredLocationOptions.find(
      (w) => w.locationFullName === trimmed || w.locationName === trimmed,
    );
    return matched?.locationName ?? trimmed;
  }

  private reopenLocationPanel(): void {
    setTimeout(() => {
      const panelTrigger = this.activeLocationTrigger;
      if (panelTrigger && !panelTrigger.panelOpen) {
        panelTrigger.openPanel();
      }
    });
  }

  private syncLotEditPickerDates(): void {
    this.lotEditMfgPickerDate = this.parseAnyDate(
      toText(this.editingLot?.mfgDate),
    );
    this.lotEditHsdPickerDate = this.parseAnyDate(toText(this.editingLot?.hsd));
  }

  /** Chi tiết đơn (PO / vật tư) + toàn bộ thùng đã scan (kể cả thùng chưa có PO) */
  private loadInfoData(): void {
    const deliveryId = this.data.deliveryNotificationId ?? null;
    if (deliveryId === null) {
      this.infoPos = [];
      this.unassignedMaterial = null;
      this.unassignedMaterialCount = 0;
      return;
    }
    this.isLoadingInfo = true;
    forkJoin({
      detail: this.infoTemNccService.getDeliveryNotificationDetail(deliveryId),
      boxes: this.infoTemNccService.getVendorLabelInfosByDelivery(deliveryId),
    }).subscribe({
      next: ({ detail, boxes }) => {
        this.isLoadingInfo = false;
        this.lastInfoDetail = detail;
        this.lastInfoBoxes = boxes;
        this.applyAutoHsd(boxes);
        this.buildInfoData(detail, boxes);
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingInfo = false;
        this.notificationService.error(
          "Không tải được chi tiết thông tin đơn.",
        );
      },
    });
  }

  private buildInfoData(
    detail: DeliveryNotificationDetailDto,
    allBoxes: VendorLabelInfoDto[],
  ): void {
    this.infoRecords.clear();
    const lines = detail.sapPor1R1List ?? [];
    const lineIds = new Set(lines.map((l) => l.id));

    // Thùng theo dòng vật tư (sapPor1Id); không có / không thuộc đơn → chưa có PO
    const boxesByLine = new Map<number, VendorLabelInfoDto[]>();
    const orphans: VendorLabelInfoDto[] = [];
    const source = allBoxes.length
      ? allBoxes
      : lines.flatMap((l) => l.vendorLabelInfoList ?? []);
    for (const raw of source) {
      // Thùng đã "Áp dụng" nhưng chưa gửi → hiển thị theo giá trị đã sửa
      const edited = this.pendingInfoEdits.get(raw.id) ?? raw;
      const auto = toText(edited.expirationDate)
        ? undefined
        : this.autoHsd.get(raw.id);
      const b = auto ? { ...edited, expirationDate: auto } : edited;
      this.infoRecords.set(b.id, b);
      const lineId = b.sapPor1Id ?? null;
      if (lineId !== null && lineIds.has(lineId)) {
        boxesByLine.set(lineId, [...(boxesByLine.get(lineId) ?? []), b]);
      } else {
        orphans.push(b);
      }
    }

    // PO = docEntry
    const linesByPo = new Map<string, SapPor1R1Dto[]>();
    for (const l of lines) {
      const po = toText(l.docEntry);
      linesByPo.set(po, [...(linesByPo.get(po) ?? []), l]);
    }

    const pos: MobileInfoPo[] = [];
    linesByPo.forEach((poLines, poCode) => {
      const materials = poLines.map((l) =>
        this.buildInfoMaterial(
          `mat-${l.id}`,
          toText(l.itemCode),
          toText(l.dscription),
          toText(l.whsCode),
          Number(l.quantity ?? 0),
          boxesByLine.get(l.id) ?? [],
          poCode,
        ),
      );
      const receivedQty = materials.reduce((s, m) => s + m.receivedQty, 0);
      const totalQty = materials.reduce((s, m) => s + m.poQty, 0);
      let status: MobileInfoPo["status"] = "waiting";
      if (totalQty > 0 && receivedQty >= totalQty) {
        status = "done";
      } else if (receivedQty > 0) {
        status = "importing";
      }
      pos.push({
        id: `po-${poCode}`,
        poCode: poCode || "—",
        warehouseKeeper:
          this.distinctText(poLines.map((l) => l.whsCode)) || "—",
        vendorName: toText(detail.vendorName),
        vehicleNumber: toText(detail.contNo),
        materialCount: materials.length,
        boxCount: materials.reduce((s, m) => s + m.boxCount, 0),
        receivedQty,
        totalQty,
        status,
        materials,
      });
    });
    this.infoPos = pos;

    this.unassignedMaterial = orphans.length
      ? this.buildInfoMaterial(
          "mat-unassigned",
          this.distinctText(orphans.map((b) => b.sapCode)),
          "Hàng chờ vật tư",
          "",
          0,
          orphans,
          "",
        )
      : null;
    this.unassignedMaterialCount = new Set(
      orphans.map((b) => toText(b.sapCode) || toText(b.partNumber)),
    ).size;

    // Giữ màn đang xem sau khi tải lại
    if (this.selectedInfoPo) {
      this.selectedInfoPo =
        this.infoPos.find((p) => p.id === this.selectedInfoPo?.id) ?? null;
    }
    if (this.selectedInfoMaterial) {
      const matId = this.selectedInfoMaterial.id;
      this.selectedInfoMaterial = this.infoLotsFromUnassigned
        ? this.unassignedMaterial
        : (this.selectedInfoPo?.materials.find((m) => m.id === matId) ?? null);
      if (!this.selectedInfoMaterial && this.mobileInfoStep === "lots") {
        this.mobileInfoStep = this.selectedInfoPo ? "materials" : "pos";
      }
    }
  }

  /** Vật tư → LOT (gom theo lot) → thùng; đếm số thùng + tổng SL theo từng LOT */
  private buildInfoMaterial(
    id: string,
    materialCode: string,
    materialName: string,
    whsCode: string,
    poQty: number,
    boxes: VendorLabelInfoDto[],
    poCode: string,
  ): MobileInfoMaterial {
    const byLot = new Map<string, VendorLabelInfoDto[]>();
    for (const b of boxes) {
      const lot = toText(b.lot);
      byLot.set(lot, [...(byLot.get(lot) ?? []), b]);
    }
    const lots: MobileInfoLot[] = [];
    byLot.forEach((lotBoxes, lotNumber) => {
      const infoBoxes: MobileInfoBox[] = lotBoxes.map((b) => ({
        id: `box-${b.id}`,
        code: toText(b.reelId),
        quantity: Number(b.initialQuantity ?? 0),
        vendor: toText(b.vendor),
        mfgDate: this.toDisplayDate(b.manufacturingDate),
        palletCode: toText(b.serialPallet) || "—",
        location: boxLocation(b),
        missingInfo: !this.isBoxComplete(b),
        queueReason: queueReasonOf(b),
        recordId: b.id,
      }));
      const common = (pick: (b: VendorLabelInfoDto) => unknown): string => {
        const set = new Set(lotBoxes.map((b) => toText(pick(b))));
        return set.size === 1 ? [...set][0] : "";
      };
      const qtySet = new Set(
        lotBoxes.map((b) => Number(b.initialQuantity ?? 0)),
      );
      lots.push({
        id: `${id}-lot-${lotNumber}`,
        lotNumber: lotNumber || "—",
        boxCount: infoBoxes.length,
        totalQty: infoBoxes.reduce((s, b) => s + b.quantity, 0),
        complete: infoBoxes.every((b) => !b.missingInfo),
        boxes: infoBoxes,
        quantity: qtySet.size === 1 ? [...qtySet][0] : null,
        po: poCode || common((b) => b.userData5),
        location: common((b) => boxLocation(b)),
        // Mã kho SAP = whsCode của dòng vật tư trong PO
        warehouseCode: whsCode,
        mfgDate: this.toDisplayDate(common((b) => b.manufacturingDate)),
        userData4: common((b) => b.userData4),
        msl: common((b) => b.msdLevel),
        rankAp: common((b) => b.userData1),
        rankMau: common((b) => b.userData2),
        rankQuang: common((b) => b.userData3),
        hsd: this.toDisplayDate(common((b) => b.expirationDate)),
        expiryMode: "month",
        expiryOffset: null,
      });
    });

    const partHint =
      (this.partsBySapCode.get(materialCode) ?? []).join(", ") ||
      this.distinctText(boxes.map((b) => b.partNumber));
    return {
      id,
      materialCode: materialCode || "—",
      reelHint: partHint || "—",
      materialName,
      boxCount: boxes.length,
      warehouseCode: whsCode || "—",
      poQty,
      location:
        this.distinctText(boxes.map((b) => boxLocation(b))) || "Chưa gán",
      receivedQty: boxes.reduce(
        (s, b) => s + Number(b.initialQuantity ?? 0),
        0,
      ),
      lotCount: lots.length,
      complete: lots.length > 0 && lots.every((l) => l.complete),
      lots,
    };
  }

  /** Đủ thông tin: MFG, HSD, vị trí kho (mã kho SAP theo dòng PO, không tính theo thùng) */
  private isBoxComplete(b: VendorLabelInfoDto): boolean {
    return !!(
      toText(b.manufacturingDate) &&
      toText(b.expirationDate) &&
      boxLocation(b)
    );
  }

  /** PO trong đơn có dòng vật tư khớp mã SAP / Part của thùng trong LOT, kèm SL còn nhận */
  private buildLotPoOptions(
    lot: MobileInfoLot,
  ): Array<{ poCode: string; remaining: number }> {
    const load = new Map<number, number>();
    this.infoRecords.forEach((r) => {
      if (r.sapPor1Id) {
        load.set(
          r.sapPor1Id,
          (load.get(r.sapPor1Id) ?? 0) + Number(r.initialQuantity ?? 0),
        );
      }
    });
    const byPo = new Map<string, Set<ParentItem>>();
    for (const box of lot.boxes) {
      const rec = this.infoRecords.get(box.recordId);
      const sap = toText(rec?.sapCode).toLowerCase();
      const part = toText(rec?.partNumber).toLowerCase();
      const parents = this.data.parentItems ?? [];
      const bySap = parents.filter(
        (p) => !!sap && toText(p.sapCode).toLowerCase() === sap,
      );
      const lines =
        bySap.length || !part
          ? bySap
          : parents.filter((p) => this.partsOf(p).includes(part));
      for (const l of lines) {
        const po = toText(l.poCode);
        if (po) {
          byPo.set(po, (byPo.get(po) ?? new Set()).add(l));
        }
      }
    }
    return [...byPo.entries()].map(([poCode, lines]) => ({
      poCode,
      remaining: [...lines].reduce(
        (s, l) =>
          s + Math.max(0, Number(l.orderQty ?? 0) - (load.get(l.id) ?? 0)),
        0,
      ),
    }));
  }

  /**
   * Các dòng vật tư trong đơn theo mã PO + mã SAP (không có thì Part) — 1 PO có thể có
   * nhiều dòng cùng mã vật tư (khác SL).
   */
  private findParentLinesByPo(
    poCode: string,
    sapCode: string,
    partNumber: string,
  ): ParentItem[] {
    const po = poCode.toLowerCase();
    const candidates = (this.data.parentItems ?? []).filter(
      (p) => toText(p.poCode).toLowerCase() === po,
    );
    const bySap = candidates.filter(
      (p) =>
        !!sapCode && toText(p.sapCode).toLowerCase() === sapCode.toLowerCase(),
    );
    const part = partNumber.toLowerCase();
    return bySap.length || !part
      ? bySap
      : candidates.filter((p) => this.partsOf(p).includes(part));
  }

  private distinctText(values: unknown[]): string {
    return [...new Set(values.map((v) => toText(v)).filter(Boolean))].join(
      ", ",
    );
  }

  /** yyyyMMdd / yyyy-MM-dd / dd/MM/yyyy → dd/MM/yyyy */
  private toDisplayDate(value: unknown): string {
    const d = this.parseAnyDate(toText(value));
    if (!d) {
      return toText(value);
    }
    const pad = (n: number): string => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  /** → yyyyMMdd (định dạng lưu khi scan) */
  private toApiDate(value: unknown): string {
    const d = this.parseAnyDate(toText(value));
    if (!d) {
      return toText(value);
    }
    const pad = (n: number): string => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  }

  private addExpiry(
    mfgYyyyMmDd: string,
    mode: "month" | "year",
    offset: number,
  ): string {
    const d = this.parseAnyDate(mfgYyyyMmDd);
    if (!d) {
      return "";
    }
    if (mode === "year") {
      d.setFullYear(d.getFullYear() + offset);
    } else {
      d.setMonth(d.getMonth() + offset);
    }
    const pad = (n: number): string => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  }

  private parseAnyDate(raw: string): Date | null {
    const slash = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
    if (slash) {
      return new Date(Number(slash[3]), Number(slash[2]) - 1, Number(slash[1]));
    }
    const digits = raw.replace(/\D/g, "");
    if (digits.length >= 8 && Number(digits.slice(0, 4)) > 1900) {
      return new Date(
        Number(digits.slice(0, 4)),
        Number(digits.slice(4, 6)) - 1,
        Number(digits.slice(6, 8)),
      );
    }
    return null;
  }

  /**
   * Kịch bản khớp giá trị ô kịch bản: mã NCC, tên NCC hoặc dạng "mã - tên" (không phân biệt
   * hoa thường). Đơn có thể chỉ lưu tên NCC nên không chỉ so theo mã.
   */
  private findScenario(value: string): ScenarioOption | undefined {
    const v = toText(value).toLowerCase();
    if (!v) {
      return undefined;
    }
    return this.scenarioOptions.find(
      (s) =>
        s.vendorCode.toLowerCase() === v ||
        s.vendorName.toLowerCase() === v ||
        `${s.vendorCode} - ${s.vendorName}`.toLowerCase() === v,
    );
  }

  /**
   * Cấu hình tách QR đang dùng. Chưa có (vd mở từ màn mobile, ô kịch bản đã điền sẵn nhưng chưa
   * chọn lại) → tự áp kịch bản khớp ô kịch bản. Cấu hình dạng chuỗi JSON → parse.
   */
  private ensureMappingConfig(): VendorQrMappingConfig | null {
    let config: unknown = this.data.mappingConfig;
    if (typeof config === "string") {
      try {
        config = JSON.parse(config);
      } catch {
        config = null;
      }
      this.data.mappingConfig = config;
    }
    const current = config as VendorQrMappingConfig | null | undefined;
    if (current?.fieldMappings?.length) {
      return current;
    }
    const matched = this.findScenario(this.scenarioCodeValue);
    if (!matched) {
      return null;
    }
    this.onScenarioSelected(matched);
    return (this.data.mappingConfig as VendorQrMappingConfig | null) ?? null;
  }

  private unknownBaseData(): UnknownListDialogData | null {
    const deliveryId = this.data.deliveryNotificationId ?? null;
    if (deliveryId === null) {
      return null;
    }
    return {
      deliveryNotificationId: deliveryId,
      deliveryNotice: toText(this.data.deliveryNotice),
      vendorCode: toText(this.data.vendorCode),
      vendorName: toText(this.data.vendorName),
      vehicleNumber: toText(this.data.vehicleNumber),
      invoiceNumber: "",
      contractCode: toText(this.data.contractCode),
      lines: (this.data.parentItems ?? []).map((p) => ({
        id: p.id,
        poCode: toText(p.poCode),
        sapCode: toText(p.sapCode),
        partNumber: toText(p.partNumber),
        materialName: toText(p.materialName),
        whsCode: "",
        orderQty: Number(p.orderQty ?? 0),
        receivedQty: this.receivedByParent.get(p.id) ?? 0,
      })),
      mappingConfig: this.ensureMappingConfig(),
      isMobile: this.isMobile,
    };
  }

  private unknownDialogSize(width: string): {
    width: string;
    maxWidth: string;
    height: string;
    maxHeight: string;
    autoFocus: boolean;
    disableClose: boolean;
  } {
    return {
      width: this.isMobile ? "100vw" : width,
      maxWidth: this.isMobile ? "100vw" : "96vw",
      height: this.isMobile ? "100dvh" : "90vh",
      maxHeight: this.isMobile ? "100dvh" : "90vh",
      autoFocus: false,
      disableClose: true,
    };
  }

  private afterUnknownDialog(changed: boolean): void {
    this.unknownDialogOpen = false;
    if (changed) {
      this.reloadScannedBoxes();
      if (this.isMobile) {
        this.loadInfoData();
      }
    }
  }
}
