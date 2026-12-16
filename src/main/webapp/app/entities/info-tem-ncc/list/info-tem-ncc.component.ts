import { AccountService } from "app/core/auth/account.service";
import { forkJoin, Observable, of, take, Subject } from "rxjs";
import {
  catchError,
  debounceTime,
  map,
  shareReplay,
  switchMap,
} from "rxjs/operators";
import {
  Component,
  OnInit,
  AfterViewInit,
  ViewChild,
  ChangeDetectorRef,
} from "@angular/core";
import { MatTableDataSource } from "@angular/material/table";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { MatDialog } from "@angular/material/dialog";
import { Router } from "@angular/router";
import {
  animate,
  state,
  style,
  transition,
  trigger,
} from "@angular/animations";

import { DialogContentExampleDialogComponent } from "./confirm-dialog/confirm-dialog.component";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import {
  ManagerTemNccService,
  PoImportTem,
  SapOcrd,
} from "app/entities/list-material/services/info-tem-ncc.service";
import { ScanImportDialogComponent } from "../add-info-tem-ncc/scan-import-dialog/scan-import-dialog.component";
import {
  UnknownDeclareDialogComponent,
  UnknownDeclareDialogData,
  UnknownDeclareDialogResult,
} from "../add-info-tem-ncc/unknown-declare-dialog/unknown-declare-dialog.component";
import { ScanImportDialogData } from "../add-info-tem-ncc/scan-import-dialog/scan-import.models";
import {
  SendSystemDialogComponent,
  SendSystemDialogData,
  SendSystemMaterial,
} from "./send-system-dialog/send-system-dialog.component";
import {
  DeliveryNotificationDto,
  InfoTemNccService,
} from "../services/info-tem-ncc.service";
import { PageEvent } from "@angular/material/paginator";
import {
  MiniPageState,
  slicePage,
} from "../shared/mini-pager/mini-pager.component";
import {
  DeliveryNotificationDetailDto,
  SapPor1R1Dto,
  toText,
  VendorLabelInfoDto,
} from "../services/info-tem-ncc.service";
import {
  isUnknownPending,
  readUnknownMeta,
} from "../shared/unknown-material.util";
import {
  ReceivingStation,
  receivingStationLabel,
  searchReceivingStations,
} from "../shared/receiving-station.util";
import {
  ReceivingInfo,
  ReceivingInfoDialogComponent,
  ReceivingInfoDialogData,
} from "./receiving-info-dialog/receiving-info-dialog.component";
import { boxLocation, locationFields } from "../shared/box-location.util";
import { isSendFlagOn } from "../services/vendor-label-send.service";
import { openChoiceDialog } from "../shared/choice-dialog/choice-dialog.component";

/** Role được sửa Trạm tiếp nhận / Người tiếp nhận trên danh sách TBGH */
const RECEIVING_EDIT_ROLES = [
  "ROLE_TEM_NCC_RECEIVE",
  "ROLE_ADMIN",
  "ROLE_ADMIN_TEM",
];

/** Giữ export cũ cho OrderSummaryDialog / chỗ khác còn import. */
export interface SessionItem {
  importDate: string;
  warehouse: string;
  warehouseType: string;
  status: string;
  totalQty: number;
  totalScanQty: number;
  itemCount: number;
  transactionId: number;
  note: string;
}

export interface TemNccItem {
  id: number;
  poCode: string;
  vendorName: string;
  arrivalDate: string;
  createdDate: string;
  createdBy: string;
  warehouse: string;
  poComments: string;
  status: string;
  sessions?: SessionItem[];
  _raw?: PoImportTem;
  hasPanaSent?: boolean;
}

/** Cấp 3: vật tư trong PO */
export interface MaterialItem {
  id: number;
  materialCode: string;
  materialName: string;
  partNumber: string;
  warehouseCode: string;
  lotQuantity: number;
  poQuantity: number;
  receivedQuantity: number;
  palletCount: number;
  boxCount: number;
  importedBy: string;
  /** 0–100 */
  progress: number;
  /** Thùng thật (vendorLabelInfoList của API detail) */
  boxes: VendorLabelInfoDto[];
}

/** Cấp 2: PO trong đợt giao hàng */
export interface PoItem {
  /** Key duy nhất: `${deliveryId}-${docEntry}` */
  id: string;
  poCode: string;
  warehouseKeeper: string;
  vendorCode: string;
  vendorName: string;
  vehicleNumber: string;
  invoiceNumber: string;
  contractCode: string;
  importDate: string;
  importBatch: number | null;
  materialTypeCount: number;
  totalQuantity: number;
  status: "IMPORTING" | "WAITING";
  materials: MaterialItem[];
}

/** Cấp 1: Thông báo giao hàng */
export interface DeliveryNoticeItem {
  id: number;
  deliveryNotice: string;
  importDate: string;
  invoiceNumber: string;
  contractCode: string;
  vendorName: string;
  /** Đầu mối mua hàng */
  employee: string;
  vehicleNumber: string;
  /** Loại thông báo (type), VD "Transport" */
  type: string;
  /** Ngày thông báo (yyyy-MM-dd) */
  noticeDate: string;
  /** Nhà máy, VD "LED" */
  factory: string;
  poCount: number;
  materialQuantity: number;
  /** INCOMPLETE = chưa scan (New), SCANNING = đã scan thùng vào (Đang nhập), COMPLETED = Hoàn thành */
  status: "INCOMPLETE" | "SCANNING" | "COMPLETED";
  /** Nguồn tạo (giá trị gốc từ API, VD: "system", "appSmart") */
  source: string;
  /** Trạm tiếp nhận đang ở (tên location) — bind ô sửa; giá trị đã lưu nằm ở raw */
  receivingStation: string;
  /** Người tiếp nhận — bind ô sửa; giá trị đã lưu nằm ở raw */
  assignee: string;
  pos: PoItem[];
  /** Bản ghi gốc từ API — dùng khi PUT (xóa mềm) */
  raw: DeliveryNotificationDto;
}

export interface FilterValues {
  deliveryNotice: string;
  invoiceNumber: string;
  contractCode: string;
  vendorName: string;
  employee: string;
  vehicleNumber: string;
  /** Ngày nhập (yyyy-MM-dd, từ input type="date"); rỗng = không lọc */
  importDate: string;
  poCount: string;
  materialQuantity: string;
  status: string;
  source: string;
}

/** sessionStorage: bộ lọc / trang / TBGH đang mở — quay lại từ chi tiết đơn vẫn giữ kết quả tìm */
const LIST_STATE_KEY = "info-tem-ncc.list.state";

interface ListState {
  filterValues: FilterValues;
  pageIndex: number;
  pageSize: number;
  expandedDeliveryIds: number[];
  groupByPo?: boolean;
}

/** Dòng vật tư ở chế độ không gom theo PO (kèm PO chứa vật tư) */
export interface FlatMaterialRow {
  po: PoItem;
  m: MaterialItem;
}

/** Nhãn + màu badge cho các nguồn đã biết (key viết thường) */
const SOURCE_BADGES: Record<string, { label: string; bg: string; fg: string }> =
  {
    system: { label: "Hệ thống", bg: "#e0e7ff", fg: "#4338ca" },
    "smart-system": { label: "SMART-SYSTEM", bg: "#fce7f3", fg: "#be185d" },
    appsmart: { label: "AppSmart", bg: "#fce7f3", fg: "#be185d" },
  };

/** Bảng màu cho nguồn chưa khai báo — chọn ổn định theo tên nguồn */
const SOURCE_FALLBACK_COLORS: { bg: string; fg: string }[] = [
  { bg: "#ccfbf1", fg: "#0f766e" },
  { bg: "#fef3c7", fg: "#b45309" },
  { bg: "#ede9fe", fg: "#6d28d9" },
  { bg: "#e0f2fe", fg: "#0369a1" },
  { bg: "#fee2e2", fg: "#b91c1c" },
  { bg: "#ecfccb", fg: "#4d7c0f" },
];

@Component({
  selector: "jhi-info-tem-ncc",
  standalone: false,
  templateUrl: "./info-tem-ncc.component.html",
  styleUrls: ["./info-tem-ncc.component.scss"],
  animations: [
    trigger("detailExpand", [
      state(
        "collapsed",
        style({ height: "0px", minHeight: "0", overflow: "hidden" }),
      ),
      state("expanded", style({ height: "*", overflow: "hidden" })),
      transition(
        "expanded <=> collapsed",
        animate("220ms cubic-bezier(0.4, 0.0, 0.2, 1)"),
      ),
    ]),
  ],
})
export class InfoTemNccComponent implements OnInit, AfterViewInit {
  /** Các cột cho phép ẩn/hiện qua ô "Chọn cột" (STT, Thao tác luôn hiển thị) */
  readonly toggleableColumns: { key: string; label: string }[] = [
    { key: "deliveryNotice", label: "Thông báo giao hàng" },
    { key: "importDate", label: "Ngày nhập" },
    { key: "invoiceNumber", label: "Số hóa đơn" },
    { key: "contractCode", label: "Mã hợp đồng" },
    { key: "vendorName", label: "Nhà cung cấp" },
    { key: "employee", label: "Đầu mối mua hàng" },
    { key: "vehicleNumber", label: "Số xe" },
    { key: "type", label: "Loại" },
    { key: "noticeDate", label: "Ngày thông báo" },
    { key: "factory", label: "Nhà máy" },
    { key: "poCount", label: "Số lượng PO" },
    { key: "materialQuantity", label: "Số lượng vật tư" },
    { key: "unknown", label: "Chưa xác định" },
    { key: "receivingStation", label: "Trạm tiếp nhận" },
    { key: "assignee", label: "Người tiếp nhận" },
    { key: "source", label: "Nguồn tạo" },
    { key: "status", label: "Trạng thái" },
  ];
  /** Mặc định ẩn bớt cột ít dùng cho bảng thoáng */
  visibleColumns: string[] = this.toggleableColumns
    .map((c) => c.key)
    .filter(
      (k) =>
        ![
          "invoiceNumber",
          "contractCode",
          "type",
          "factory",
          "unknown",
        ].includes(k),
    );
  displayedColumns: string[] = ["stt", "actions", ...this.visibleColumns];
  /** Tem vật tư không xác định chờ xử lý theo đơn: SL + số tem (cột Chưa xác định) */
  unknownByDelivery = new Map<number, { qty: number; count: number }>();
  /** Có role sửa Trạm tiếp nhận / Người tiếp nhận (không có → chỉ xem) */
  canEditReceiving = false;
  /** Gợi ý trạm tiếp nhận (danh sách cố định) cho ô đang focus */
  stationOptions: ReceivingStation[] = [];
  readonly stationLabel = receivingStationLabel;
  isLoading = false;
  totalItems = 0;
  pageIndex = 0;

  dataSource = new MatTableDataSource<DeliveryNoticeItem>([]);
  pageSize = 20;
  pageSizeOptions = [10, 20, 50];
  /** Cỡ trang cho bảng lồng (lớp 2 PO, lớp 3 vật tư) */
  readonly nestedPageSizeOptions = [5, 10, 20];

  filterValues: FilterValues = {
    deliveryNotice: "",
    invoiceNumber: "",
    contractCode: "",
    vendorName: "",
    employee: "",
    vehicleNumber: "",
    importDate: "",
    poCount: "",
    materialQuantity: "",
    status: "",
    source: "",
  };
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  /** Mobile: mở rộng bộ lọc */
  mobileFilterExpanded = false;
  /** Hàng con: true = gom vật tư theo PO (mặc định), false = 1 danh sách mã kèm cột PO */
  groupByPo = true;
  /** Mobile: đơn cha đang xem chi tiết (null = list) */
  selectedDelivery: DeliveryNoticeItem | null = null;

  detailLoadingIds: Record<number, boolean> = {};
  detailErrorIds: Record<number, boolean> = {};
  private detailLoadedIds = new Set<number>();

  /** Phân trang lớp 2 (PO theo đơn) và lớp 3 (vật tư theo PO) */
  private poPageStates = new Map<number, MiniPageState>();
  private materialPageStates = new Map<string, MiniPageState>();
  /** Lọc lớp 3 theo từng PO */
  private materialFilters = new Map<
    string,
    { code: string; name: string; part: string }
  >();
  /** PO đã gọi lấy part-numbers (chỉ gọi khi expand PO lần đầu) */
  private partLoadedPoIds = new Set<string>();

  private expandedDeliveryIds = new Set<number>();
  private expandedPoIds = new Set<string>();
  private readonly mobileBreakpoint = 768;
  /** Danh sách NCC SAP (tải 1 lần khi bấm Bắt đầu nhập kho) — tra mã kịch bản scan */
  private sapVendors$?: Observable<SapOcrd[]>;
  /** Debounce cho bộ lọc — tránh gọi API quá nhiều khi user đang gõ */
  private filterSubject = new Subject<void>();
  /** TBGH đang mở lúc rời trang — mở lại sau lần tải đầu tiên */
  private restoreExpandedIds: number[] = [];

  constructor(
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private notificationService: NotificationService,
    private router: Router,
    private infoTemNccService: InfoTemNccService,
    private accountService: AccountService,
    private managerTemNccService: ManagerTemNccService,
  ) {}

  ngOnInit(): void {
    this.accountService
      .getAuthenticationState()
      .pipe(take(1))
      .subscribe((account) => {
        this.canEditReceiving = !!account?.authorities?.some((a) =>
          RECEIVING_EDIT_ROLES.includes(a),
        );
      });
    this.filterSubject.pipe(debounceTime(350)).subscribe(() => {
      this.pageIndex = 0;
      this.loadData();
    });
    this.restoreListState();
    this.loadData();
  }
  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
  }

  loadData(): void {
    this.isLoading = true;
    this.loadUnknownSummary();
    const filters = this.buildCriteriaParams();
    this.infoTemNccService
      .getDeliveryNotifications(this.pageIndex, this.pageSize, filters)
      .subscribe({
        next: ({ items, total }) => {
          // Giữ nguyên thứ tự BE trả về
          this.dataSource.data = items.map((dto) => this.mapDelivery(dto));
          this.totalItems = total;
          this.isLoading = false;
          this.expandedDeliveryIds.clear();
          this.expandedPoIds = new Set<string>();
          this.detailLoadedIds.clear();
          this.poPageStates.clear();
          this.materialPageStates.clear();
          this.materialFilters.clear();
          this.partLoadedPoIds.clear();
          // Quay lại trang: mở lại các TBGH đang mở trước đó (nếu còn trong trang)
          const reopen = this.restoreExpandedIds;
          this.restoreExpandedIds = [];
          for (const row of this.dataSource.data) {
            if (reopen.includes(row.id)) {
              this.toggleDelivery(row);
            }
          }
          this.saveListState();
        },
        error: () => {
          this.dataSource.data = [];
          this.totalItems = 0;
          this.isLoading = false;
          this.notificationService.error(
            "Không tải được danh sách thông báo giao hàng.",
          );
        },
      });
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadData();
  }

  get isMobile(): boolean {
    return (
      typeof window !== "undefined" &&
      window.innerWidth <= this.mobileBreakpoint
    );
  }

  get mobileDeliveries(): DeliveryNoticeItem[] {
    return this.dataSource.filteredData;
  }

  toggleMobileFilter(): void {
    this.mobileFilterExpanded = !this.mobileFilterExpanded;
  }

  openMobileDetail(row: DeliveryNoticeItem): void {
    this.selectedDelivery = row;
    this.expandedPoIds = new Set<string>();
    if (row.pos.length) {
      this.expandedPoIds.add(row.pos[0].id);
      this.loadPartNumbers(row.pos[0]);
      return;
    }
    this.ensureDetail(row, true);
  }

  closeMobileDetail(): void {
    this.selectedDelivery = null;
  }

  onMobileSearch(): void {
    this.applyFilter();
  }

  /** Đơn đã hoàn thành → chỉ xem */
  isLocked(row: DeliveryNoticeItem | null | undefined): boolean {
    return row?.status === "COMPLETED";
  }

  onStartWarehouse(): void {
    const delivery = this.selectedDelivery;
    if (!delivery) {
      void this.router.navigate(["/info-tem-ncc/add-info-tem-ncc"]);
      return;
    }
    if (this.blockIfCompleted(delivery)) {
      return;
    }
    // Chưa có danh sách PO / vật tư của đơn → dialog không phân bổ được thùng vào PO
    if (this.isDetailLoading(delivery)) {
      this.notificationService.info(
        "Đang tải chi tiết đơn — vui lòng đợi giây lát rồi bấm lại.",
      );
      return;
    }
    if (
      this.hasDetailError(delivery) ||
      !this.detailLoadedIds.has(delivery.id)
    ) {
      this.notificationService.warning(
        "Chưa tải được chi tiết đơn — đang tải lại, vui lòng bấm lại sau.",
      );
      this.ensureDetail(delivery);
      return;
    }

    // Kịch bản scan giống trang chi tiết đơn: mã NCC tra theo danh sách NCC SAP
    // (theo mã, không có thì theo tên) — mã NCC lưu trên đơn có thể không phải mã kịch bản
    this.resolveVendorCode(delivery).subscribe((vendorCode: string) =>
      this.openScanDialog(delivery, vendorCode),
    );
  }

  /** Mobile: khai báo vật tư không xác định ngay từ dòng vật tư của đơn */
  onDeclareUnknown(m: MaterialItem, event?: Event): void {
    event?.stopPropagation();
    const delivery = this.selectedDelivery;
    if (!delivery || this.blockIfCompleted(delivery)) {
      return;
    }
    if (this.isDetailLoading(delivery)) {
      this.notificationService.info(
        "Đang tải chi tiết đơn — vui lòng đợi giây lát rồi bấm lại.",
      );
      return;
    }
    this.resolveVendorCode(delivery).subscribe((vendorCode: string) =>
      this.openDeclareDialog(delivery, vendorCode, m.materialCode),
    );
  }

  onImportSystem(po: PoItem, event?: Event): void {
    event?.stopPropagation();
    if (this.selectedDelivery && this.blockIfCompleted(this.selectedDelivery)) {
      return;
    }
    const isMobile =
      typeof window !== "undefined" &&
      window.innerWidth <= this.mobileBreakpoint;
    const data: SendSystemDialogData = {
      poCode: po.poCode,
      warehouseKeeper: po.warehouseKeeper,
      vendorName: po.vendorName,
      vehicleNumber: po.vehicleNumber,
      materialCount: po.materials.length,
      materials: this.buildSendSystemMaterials(po),
    };
    this.dialog
      .open(SendSystemDialogComponent, {
        width: isMobile ? "100vw" : "560px",
        maxWidth: isMobile ? "100vw" : "96vw",
        height: isMobile ? "100vh" : "90vh",
        maxHeight: isMobile ? "100dvh" : "92vh",
        panelClass: isMobile
          ? ["send-system-dialog-panel", "send-system-dialog-panel--mobile"]
          : ["send-system-dialog-panel"],
        autoFocus: false,
        disableClose: true,
        data,
      })
      .afterClosed()
      .subscribe((result: { changed?: boolean } | undefined) => {
        // Đã gửi SAP / PanaCIM → tải lại chi tiết đơn để cập nhật trạng thái
        const delivery = this.selectedDelivery;
        if (result?.changed && delivery) {
          this.detailLoadedIds.delete(delivery.id);
          this.partLoadedPoIds.clear();
          this.ensureDetail(delivery, true);
        }
      });
  }

  mobileDeliveryStatus(status: DeliveryNoticeItem["status"]): string {
    if (status === "SCANNING") {
      return "Đang nhập";
    }
    return status === "COMPLETED" ? "Đã hoàn thành" : "Chờ nhập";
  }

  /**
   * Chưa nhận thùng nào → Chờ nhập; nhận chưa đủ SL PO → Đang nhập;
   * đủ SL → theo gửi SAP / PanaCIM: còn thùng chưa gửi → "Chưa gửi …"; gửi hết → "Đã gửi SAP, PanaCIM".
   */
  mobilePoStatus(po: PoItem): string {
    const total = this.poTotalQty(po);
    const received = this.poReceivedQty(po);
    if (received <= 0) {
      return "Chờ nhập";
    }
    if (received < total) {
      return "Đang nhập";
    }
    // Đủ SL → theo trạng thái gửi SAP / PanaCIM của mọi thùng
    const boxes = po.materials.flatMap((m) => m.boxes);
    const sapDone = boxes.every((b) => this.isSapSent(b.sapSendStatus));
    const panaDone = boxes.every((b) => this.isSapSent(b.panaSendStatus));
    if (sapDone && panaDone) {
      return "Đã gửi SAP, PanaCIM";
    }
    if (!sapDone && !panaDone) {
      return "Chưa gửi SAP, PanaCIM";
    }
    return sapDone ? "Chưa gửi PanaCIM" : "Chưa gửi SAP";
  }

  mobilePoStatusClass(po: PoItem): string {
    const label = this.mobilePoStatus(po);
    if (label === "Chờ nhập") {
      return "waiting";
    }
    if (label.startsWith("Chưa gửi")) {
      return "sap";
    }
    if (label.startsWith("Đã gửi")) {
      return "done";
    }
    return "importing";
  }

  mobileMaterialStatus(m: MaterialItem): string {
    if (m.progress > 100) {
      return "Vượt SL";
    }
    if (m.progress >= 100) {
      return "Đủ SL";
    }
    if (m.progress > 0) {
      return "Đang nhập";
    }
    return "Chưa nhập";
  }

  mobileMaterialStatusClass(m: MaterialItem): string {
    if (m.progress >= 100) {
      return "done";
    }
    if (m.progress > 0) {
      return "importing";
    }
    return "pending";
  }

  poReceivedQty(po: PoItem): number {
    return po.materials.reduce((s, m) => s + (m.receivedQuantity || 0), 0);
  }

  poTotalQty(po: PoItem): number {
    return po.materials.reduce((s, m) => s + (m.poQuantity || 0), 0);
  }

  /** Cột Chưa xác định: gom tem vật tư không xác định chờ xử lý (mọi đơn) theo đơn giao hàng */
  loadUnknownSummary(): void {
    this.infoTemNccService.getUnknownVendorLabelInfos().subscribe({
      next: (labels) => {
        const byDelivery = new Map<number, { qty: number; count: number }>();
        for (const b of labels) {
          const id = b.deliveryNotificationId ?? b.deliveryNotification?.id;
          if (!id || !isUnknownPending(b)) {
            continue;
          }
          const cur = byDelivery.get(id) ?? { qty: 0, count: 0 };
          cur.qty += Number(b.initialQuantity ?? 0);
          cur.count += 1;
          byDelivery.set(id, cur);
        }
        this.unknownByDelivery = byDelivery;
      },
      error: () => {
        this.unknownByDelivery = new Map();
      },
    });
  }

  /** Tem vật tư không xác định chưa xử lý của PO: SL chưa xác định / chờ quét bù / số tem thiếu lot */
  poUnknown(po: PoItem): {
    unknown: number;
    rescan: number;
    noLot: number;
    percent: number;
  } {
    let unknown = 0;
    let rescan = 0;
    let noLot = 0;
    for (const b of po.materials.flatMap((m) => m.boxes)) {
      if (!isUnknownPending(b)) {
        continue;
      }
      const qty = Number(b.initialQuantity ?? 0);
      if (readUnknownMeta(b)?.source === "HIDDEN") {
        rescan += qty;
      } else {
        unknown += qty;
        noLot += toText(b.lot) ? 0 : 1;
      }
    }
    const total = this.poTotalQty(po);
    const percent = total
      ? Math.min(
          this.poProgressPercent(po),
          Math.round(((unknown + rescan) / total) * 100),
        )
      : 0;
    return { unknown, rescan, noLot, percent };
  }

  poProgressPercent(po: PoItem): number {
    const total = this.poTotalQty(po);
    if (!total) {
      return 0;
    }
    return Math.min(100, Math.round((this.poReceivedQty(po) / total) * 100));
  }

  formatDisplayDate(value: string): string {
    const raw = (value ?? "").trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    if (iso) {
      return `${iso[3]}/${iso[2]}/${iso[1]}`;
    }
    return raw;
  }

  applyFilter(): void {
    this.filterSubject.next();
  }

  // ---------- Lớp 2: PO ----------
  getPoPageState(row: DeliveryNoticeItem): MiniPageState {
    let st = this.poPageStates.get(row.id);
    if (!st) {
      st = { pageIndex: 0, pageSize: this.nestedPageSizeOptions[0] };
      this.poPageStates.set(row.id, st);
    }
    return st;
  }

  pagedPos(row: DeliveryNoticeItem): PoItem[] {
    return slicePage(row.pos, this.getPoPageState(row));
  }

  onPoPage(row: DeliveryNoticeItem, pageState: MiniPageState): void {
    this.poPageStates.set(row.id, pageState);
  }

  // ---------- Lớp 3: vật tư trong PO ----------
  getMaterialFilter(po: PoItem): { code: string; name: string; part: string } {
    let f = this.materialFilters.get(po.id);
    if (!f) {
      f = { code: "", name: "", part: "" };
      this.materialFilters.set(po.id, f);
    }
    return f;
  }

  onMaterialFilterChange(po: PoItem): void {
    const st = this.getMaterialPageState(po);
    this.materialPageStates.set(po.id, { ...st, pageIndex: 0 });
  }

  filteredMaterials(po: PoItem): MaterialItem[] {
    const f = this.getMaterialFilter(po);
    const has = (value: string, term: string): boolean =>
      !term.trim() ||
      toText(value).toLowerCase().includes(term.trim().toLowerCase());
    return po.materials.filter(
      (m) =>
        has(m.materialCode, f.code) &&
        has(m.materialName, f.name) &&
        has(m.partNumber, f.part),
    );
  }

  getMaterialPageState(po: PoItem): MiniPageState {
    let st = this.materialPageStates.get(po.id);
    if (!st) {
      st = { pageIndex: 0, pageSize: this.nestedPageSizeOptions[0] };
      this.materialPageStates.set(po.id, st);
    }
    return st;
  }

  pagedMaterials(po: PoItem): MaterialItem[] {
    return slicePage(this.filteredMaterials(po), this.getMaterialPageState(po));
  }

  onMaterialPage(po: PoItem, pageState: MiniPageState): void {
    this.materialPageStates.set(po.id, pageState);
  }

  /** STT liên tục qua các trang */
  materialRowNo(po: PoItem, indexInPage: number): number {
    const st = this.getMaterialPageState(po);
    return st.pageIndex * st.pageSize + indexInPage + 1;
  }

  // ---------- Hàng con không gom theo PO: mọi vật tư của đơn + cột PO ----------
  setGroupByPo(value: boolean): void {
    this.groupByPo = value;
    this.saveListState();
  }

  /** Lọc theo key `flat-<id đơn>` (dùng chung map lọc lớp 3) */
  getFlatFilter(row: DeliveryNoticeItem): {
    code: string;
    name: string;
    part: string;
    po: string;
  } {
    const key = `flat-${row.id}`;
    let f = this.materialFilters.get(key) as
      | { code: string; name: string; part: string; po: string }
      | undefined;
    if (!f) {
      f = { code: "", name: "", part: "", po: "" };
      this.materialFilters.set(key, f);
    }
    return f;
  }

  filteredFlatMaterials(row: DeliveryNoticeItem): FlatMaterialRow[] {
    const f = this.getFlatFilter(row);
    const has = (value: string, term: string): boolean =>
      !term.trim() ||
      toText(value).toLowerCase().includes(term.trim().toLowerCase());
    return row.pos.flatMap((po) =>
      po.materials
        .filter(
          (m) =>
            has(po.poCode, f.po) &&
            has(m.materialCode, f.code) &&
            has(m.materialName, f.name) &&
            has(m.partNumber, f.part),
        )
        .map((m) => ({ po, m })),
    );
  }

  getFlatPageState(row: DeliveryNoticeItem): MiniPageState {
    const key = `flat-${row.id}`;
    let st = this.materialPageStates.get(key);
    if (!st) {
      st = { pageIndex: 0, pageSize: this.nestedPageSizeOptions[1] };
      this.materialPageStates.set(key, st);
    }
    return st;
  }

  pagedFlatMaterials(row: DeliveryNoticeItem): FlatMaterialRow[] {
    return slicePage(
      this.filteredFlatMaterials(row),
      this.getFlatPageState(row),
    );
  }

  onFlatFilterChange(row: DeliveryNoticeItem): void {
    const st = this.getFlatPageState(row);
    this.materialPageStates.set(`flat-${row.id}`, { ...st, pageIndex: 0 });
  }

  onFlatPage(row: DeliveryNoticeItem, pageState: MiniPageState): void {
    this.materialPageStates.set(`flat-${row.id}`, pageState);
  }

  flatRowNo(row: DeliveryNoticeItem, indexInPage: number): number {
    const st = this.getFlatPageState(row);
    return st.pageIndex * st.pageSize + indexInPage + 1;
  }

  /** ISO → dd/MM/yyyy HH:mm (giờ địa phương); không parse được thì trả nguyên */
  /** Tích/bỏ tích 1 cột trong menu chọn cột */
  toggleColumn(key: string, checked: boolean): void {
    this.visibleColumns = checked
      ? [...this.visibleColumns, key]
      : this.visibleColumns.filter((k) => k !== key);
    this.onVisibleColumnsChange();
  }

  /** Chọn cột hiển thị: giữ đúng thứ tự cột gốc */
  onVisibleColumnsChange(): void {
    this.displayedColumns = [
      "stt",
      "actions",
      ...this.toggleableColumns
        .map((c) => c.key)
        .filter((k) => this.visibleColumns.includes(k)),
    ];
  }

  formatDateTime(value: string | null | undefined): string {
    const raw = toText(value);
    if (!raw) {
      return "";
    }
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) {
      return raw;
    }
    const pad = (n: number): string => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  getRowIndex(row: DeliveryNoticeItem): number {
    const index = this.dataSource.filteredData.indexOf(row);
    return this.pageIndex * this.pageSize + index + 1;
  }

  /** Mở TBGH → mở luôn lớp vật tư của tất cả PO (chưa tải chi tiết thì mở sau khi tải xong) */
  toggleDelivery(row: DeliveryNoticeItem): void {
    if (this.expandedDeliveryIds.has(row.id)) {
      this.expandedDeliveryIds.delete(row.id);
      this.saveListState();
      return;
    }
    this.expandedDeliveryIds.add(row.id);
    this.saveListState();
    if (this.detailLoadedIds.has(row.id)) {
      this.expandAllPos(row);
      return;
    }
    this.ensureDetail(row);
  }

  isDetailLoading(row: DeliveryNoticeItem): boolean {
    return !!this.detailLoadingIds[row.id];
  }
  hasDetailError(row: DeliveryNoticeItem): boolean {
    return !!this.detailErrorIds[row.id];
  }

  displayText(v: string | number | null | undefined): string {
    return v === null || v === undefined || v === "" ? "—" : String(v);
  }

  isDeliveryExpanded(row: DeliveryNoticeItem): boolean {
    return this.expandedDeliveryIds.has(row.id);
  }

  togglePo(po: PoItem, event?: Event): void {
    event?.stopPropagation();
    if (this.expandedPoIds.has(po.id)) {
      this.expandedPoIds.delete(po.id);
    } else {
      this.expandedPoIds.add(po.id);
      this.loadPartNumbers(po);
    }
    this.expandedPoIds = new Set(this.expandedPoIds);
  }

  isPoExpanded(po: PoItem): boolean {
    return this.expandedPoIds.has(po.id);
  }

  deliveryStatusLabel(status: DeliveryNoticeItem["status"]): string {
    if (status === "SCANNING") {
      return "Đang nhập";
    }
    return status === "COMPLETED" ? "Đã hoàn thành" : "Chưa hoàn thành";
  }

  sourceLabel(source: string): string {
    const raw = toText(source);
    if (!raw) {
      return "—";
    }
    return SOURCE_BADGES[raw.toLowerCase()]?.label ?? raw;
  }

  sourceBadgeStyle(source: string): { background: string; color: string } {
    const key = toText(source).toLowerCase();
    if (!key) {
      return { background: "#f1f5f9", color: "#64748b" };
    }
    const known = SOURCE_BADGES[key];
    if (known) {
      return { background: known.bg, color: known.fg };
    }
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    const c = SOURCE_FALLBACK_COLORS[hash % SOURCE_FALLBACK_COLORS.length];
    return { background: c.bg, color: c.fg };
  }

  poStatusLabel(status: PoItem["status"]): string {
    return status === "IMPORTING" ? "Đang nhập" : "Chờ nhập";
  }

  progressClass(progress: number): string {
    if (progress > 100) {
      return "over";
    }
    if (progress >= 100) {
      return "done";
    }
    if (progress > 0) {
      return "partial";
    }
    return "empty";
  }

  onScan(row: DeliveryNoticeItem, event?: Event): void {
    event?.stopPropagation();
    this.notificationService.info(`In phiếu: ${row.deliveryNotice} (mock)`);
  }

  onDelete(row: DeliveryNoticeItem, event?: Event): void {
    event?.stopPropagation();
    if (this.blockIfCompleted(row)) {
      return;
    }
    const dialogRef = this.dialog.open(DialogContentExampleDialogComponent, {
      width: "400px",
      data: {
        title: "Xác nhận xóa",
        message: `Bạn có chắc chắn muốn xóa ${row.deliveryNotice}?`,
        confirmText: "Xóa",
        cancelText: "Hủy",
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result !== true) {
        return;
      }
      // Xóa mềm: PUT /delivery-notifications/{id} với deletedAt / deletedBy
      this.accountService
        .getAuthenticationState()
        .pipe(take(1))
        .subscribe((account) => {
          const payload: DeliveryNotificationDto = {
            ...row.raw,
            deletedAt: new Date().toISOString(),
            deletedBy: account?.login ?? "",
          };
          this.infoTemNccService.updateDeliveryNotification(payload).subscribe({
            next: () => {
              this.expandedDeliveryIds.delete(row.id);
              this.notificationService.success(
                `Đã xóa đơn ${row.deliveryNotice || row.id}.`,
              );
              this.loadData();
            },
            error: () => {
              this.notificationService.error("Xóa đơn thất bại.");
            },
          });
        });
    });
  }

  /** Gõ Trạm tiếp nhận → lọc danh sách trạm theo mã / tên */
  onStationSearch(term: string): void {
    this.stationOptions = searchReceivingStations(term);
  }

  /**
   * Đóng gợi ý Trạm tiếp nhận mà không chọn trạm: ô trống → lưu xoá;
   * gõ tay không chọn từ danh sách → trả về giá trị đã lưu.
   */
  onStationClosed(row: DeliveryNoticeItem): void {
    const saved = toText(row.raw.receivingStation);
    if (row.receivingStation.trim() === saved) {
      return;
    }
    if (!row.receivingStation.trim()) {
      this.saveReceiving(row);
    } else {
      row.receivingStation = saved;
    }
  }

  /**
   * Lưu Trạm tiếp nhận / Người tiếp nhận của row (nếu có thay đổi). Chọn trạm mới →
   * hỏi xác nhận, đồng ý thì lưu đơn + gán vị trí đó cho mọi thùng đã scan của TBGH
   * (thùng scan sau tự lấy vị trí theo Trạm tiếp nhận ở màn scan); huỷ → trả trạm cũ.
   */
  saveReceiving(row: DeliveryNoticeItem): void {
    if (this.isLocked(row)) {
      return;
    }
    const station = row.receivingStation.trim();
    if (!station || station === toText(row.raw.receivingStation)) {
      this.putReceiving(row, false);
      return;
    }
    openChoiceDialog(this.dialog, {
      title: "Lưu Trạm tiếp nhận",
      message: `Áp vị trí này cho các thùng của TBGH ${row.deliveryNotice || row.id} (thùng đã scan chưa gửi SAP và thùng scan sau)?`,
      highlight: this.stationLabel(station),
      confirmText: "Lưu & áp vị trí",
      cancelText: "Huỷ",
    }).subscribe((ok) => {
      if (!ok) {
        row.receivingStation = toText(row.raw.receivingStation);
        // Người tiếp nhận (popup mobile) đổi cùng lúc vẫn được lưu
        this.putReceiving(row, false);
        this.cdr.markForCheck();
        return;
      }
      // (closed) của autocomplete chạy khi dialog đang mở đã trả ô về trạm cũ → gán lại trạm đã chọn
      row.receivingStation = station;
      this.putReceiving(row, true);
      this.cdr.markForCheck();
    });
  }

  /** Mobile: popup nhập cả Trạm tiếp nhận + Người tiếp nhận */
  openReceivingDialog(row: DeliveryNoticeItem, event?: Event): void {
    event?.stopPropagation();
    if (this.blockIfCompleted(row)) {
      return;
    }
    this.dialog
      .open<
        ReceivingInfoDialogComponent,
        ReceivingInfoDialogData,
        ReceivingInfo
      >(ReceivingInfoDialogComponent, {
        width: "92vw",
        maxWidth: "420px",
        data: {
          deliveryNotice: row.deliveryNotice,
          receivingStation: row.receivingStation,
          assignee: row.assignee,
        },
      })
      .afterClosed()
      .subscribe((result) => {
        if (!result) {
          return;
        }
        row.receivingStation = result.receivingStation;
        row.assignee = result.assignee;
        this.saveReceiving(row);
      });
  }

  /** PUT đơn với Trạm tiếp nhận / Người tiếp nhận hiện tại; applyLocation → gán vị trí cho thùng */
  private putReceiving(row: DeliveryNoticeItem, applyLocation: boolean): void {
    const receivingStation = row.receivingStation.trim();
    const assignee = row.assignee.trim();
    const prev = row.raw;
    if (
      receivingStation === toText(prev.receivingStation) &&
      assignee === toText(prev.assignee)
    ) {
      return;
    }
    const payload: DeliveryNotificationDto = {
      ...prev,
      receivingStation: receivingStation || null,
      assignee: assignee || null,
    };
    row.raw = payload;
    row.receivingStation = receivingStation;
    row.assignee = assignee;
    this.infoTemNccService.updateDeliveryNotification(payload).subscribe({
      next: (res) => {
        if (res) {
          row.raw = res;
        }
        this.notificationService.success(
          `Đã cập nhật tiếp nhận ${row.deliveryNotice || row.id}.`,
        );
        if (applyLocation && receivingStation) {
          this.applyStationToBoxes(row, receivingStation);
        }
      },
      error: () => {
        row.raw = prev;
        row.receivingStation = toText(prev.receivingStation);
        row.assignee = toText(prev.assignee);
        this.notificationService.error("Cập nhật tiếp nhận thất bại.");
      },
    });
  }

  /** Gán vị trí = Trạm tiếp nhận cho thùng đã scan của đơn (bỏ qua thùng đã đúng vị trí / đã gửi SAP) */
  private applyStationToBoxes(row: DeliveryNoticeItem, station: string): void {
    this.infoTemNccService
      .getVendorLabelInfosByDelivery(row.id)
      .pipe(
        switchMap((boxes) => {
          const pending = boxes.filter(
            (b) =>
              b.id &&
              boxLocation(b) !== station &&
              !isSendFlagOn(b.sapSendStatus),
          );
          if (!pending.length) {
            return of<boolean[]>([]);
          }
          return forkJoin(
            pending.map((b) =>
              this.infoTemNccService
                .updateVendorLabelInfo({
                  ...b,
                  ...locationFields(station),
                  deliveryNotificationId: b.deliveryNotificationId ?? row.id,
                  palletBoxMapping: undefined,
                })
                .pipe(
                  map(() => true),
                  catchError(() => of(false)),
                ),
            ),
          );
        }),
      )
      .subscribe({
        next: (results) => {
          const ok = results.filter(Boolean).length;
          const failed = results.length - ok;
          if (failed) {
            this.notificationService.warning(
              `Gán vị trí "${station}": ${ok} thùng thành công, ${failed} thùng lỗi.`,
            );
          } else if (ok) {
            this.notificationService.success(
              `Đã gán vị trí "${station}" cho ${ok} thùng của đơn.`,
            );
          }
        },
        error: () => {
          this.notificationService.error(
            "Không tải được danh sách thùng của đơn để gán vị trí.",
          );
        },
      });
  }

  /** Đơn đã hoàn thành → báo chỉ xem, true = chặn thao tác */
  private blockIfCompleted(row: DeliveryNoticeItem): boolean {
    if (!this.isLocked(row)) {
      return false;
    }
    this.notificationService.warning(
      `Đơn ${row.deliveryNotice || row.id} đã hoàn thành — chỉ được xem.`,
    );
    return true;
  }

  private mapDelivery(dto: DeliveryNotificationDto): DeliveryNoticeItem {
    const status = toText(dto.status).toUpperCase();
    return {
      id: dto.id,
      deliveryNotice: dto.deliveryNotificationCode ?? "",
      importDate: toText(dto.entryDate),
      invoiceNumber: dto.invoiceNumber ?? "",
      contractCode: dto.contractCode ?? "",
      vendorName: dto.vendorName ?? "",
      employee: toText(dto.employee),
      vehicleNumber: dto.contNo ?? "",
      type: toText(dto.type),
      noticeDate: toText(dto.noticeDate),
      factory: toText(dto.factory),
      poCount: dto.numberOfPo ?? 0,
      materialQuantity: dto.numberOfItem ?? 0,
      status:
        status === "COMPLETED" || status === "SCANNING" ? status : "INCOMPLETE",
      source: toText(dto.source),
      receivingStation: toText(dto.receivingStation),
      assignee: toText(dto.assignee),
      pos: [], // API list chưa trả về, cần load khi expand
      raw: dto,
    };
  }
  /**
   * Map FE filterValues → query params của GET /delivery-notifications (tham số rời).
   * Chuỗi (deliveryNotificationCode, invoiceNumber, contractCode, vendorName, employee,
   * contNo, status, source): BE lọc "chứa" không phân biệt hoa thường;
   * importDate → entryDateFrom/entryDateTo (khoảng trong ngày);
   * poCount → numberOfPo, materialQuantity → numberOfItem: bằng đúng giá trị (số nguyên).
   */
  private buildCriteriaParams(): Record<string, string> {
    const params: Record<string, string> = {};
    const f = this.filterValues;

    const addText = (paramName: string, value: string): void => {
      const v = (value ?? "").trim();
      if (v) {
        params[paramName] = v;
      }
    };

    addText("deliveryNotificationCode", f.deliveryNotice);
    addText("invoiceNumber", f.invoiceNumber);
    addText("contractCode", f.contractCode);
    addText("vendorName", f.vendorName);
    addText("employee", f.employee);
    addText("contNo", f.vehicleNumber);
    addText("source", f.source);

    // Ngày nhập (cả ngày theo giờ máy) → khoảng entryDateFrom..entryDateTo (ISO UTC)
    const day = (f.importDate ?? "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      params["entryDateFrom"] = new Date(`${day}T00:00:00`).toISOString();
      params["entryDateTo"] = new Date(`${day}T23:59:59.999`).toISOString();
    }

    // Status: FE hiển thị "Chưa hoàn thành" / "Đã hoàn thành" nhưng DB lưu "INCOMPLETE" / "COMPLETED"
    const statusTerm = (f.status ?? "").trim();
    if (statusTerm) {
      const statusMap: Record<string, string> = {
        "Chưa hoàn thành": "INCOMPLETE",
        "Chờ nhập": "INCOMPLETE",
        "Đang nhập": "SCANNING",
        "Đã hoàn thành": "COMPLETED",
      };
      params["status"] = statusMap[statusTerm] ?? statusTerm;
    }

    // poCount (Integer)
    const poCountTerm = (f.poCount ?? "").trim();
    if (poCountTerm && !isNaN(Number(poCountTerm))) {
      params["numberOfPo"] = poCountTerm;
    }

    // materialQuantity (Integer)
    const materialQtyTerm = (f.materialQuantity ?? "").trim();
    if (materialQtyTerm && !isNaN(Number(materialQtyTerm))) {
      params["numberOfItem"] = materialQtyTerm;
    }

    return params;
  }
  /** Gọi API detail nếu chưa tải; gán kết quả vào row.pos */
  private ensureDetail(row: DeliveryNoticeItem, expandFirstPo = false): void {
    const id = row.id;
    if (this.detailLoadedIds.has(id) || this.detailLoadingIds[id]) {
      return;
    }
    this.detailLoadingIds = { ...this.detailLoadingIds, [id]: true };
    this.detailErrorIds = { ...this.detailErrorIds, [id]: false };
    this.infoTemNccService.getDeliveryNotificationDetail(id).subscribe({
      next: (detail) => {
        const pos = this.mapPos(detail);
        row.pos = pos;
        row.poCount = pos.length;
        row.materialQuantity = pos.reduce((s, p) => s + p.materialTypeCount, 0);
        this.detailLoadedIds.add(id);
        this.detailLoadingIds = { ...this.detailLoadingIds, [id]: false };
        if (expandFirstPo && pos.length) {
          this.expandedPoIds = new Set([pos[0].id]);
          this.loadPartNumbers(pos[0]);
        } else if (this.expandedDeliveryIds.has(id)) {
          this.expandAllPos(row);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.detailLoadingIds = { ...this.detailLoadingIds, [id]: false };
        this.detailErrorIds = { ...this.detailErrorIds, [id]: true };
        this.notificationService.error(
          "Không tải được chi tiết thông báo giao hàng.",
        );
      },
    });
  }

  /** Gom sapPor1R1List theo docEntry (mã PO) → mỗi PO chứa các dòng vật tư */
  private mapPos(detail: DeliveryNotificationDetailDto): PoItem[] {
    const groups = new Map<string, SapPor1R1Dto[]>();
    for (const line of detail.sapPor1R1List ?? []) {
      const key = toText(line.docEntry);
      const list = groups.get(key);
      if (list) {
        list.push(line);
      } else {
        groups.set(key, [line]);
      }
    }

    const pos: PoItem[] = [];
    groups.forEach((lines, docEntry) => {
      const materials = lines.map((l) => this.mapMaterial(l));
      const totalQuantity = materials.reduce((s, m) => s + m.poQuantity, 0);
      const received = materials.reduce((s, m) => s + m.receivedQuantity, 0);
      pos.push({
        id: `${detail.id}-${docEntry}`,
        poCode: docEntry || "—",
        warehouseKeeper: this.distinctJoin(lines.map((l) => l.whsCode)),
        vendorCode: toText(detail.vendorCode) || toText(detail.vendorName),
        vendorName: toText(detail.vendorName),
        vehicleNumber: detail.contNo ?? "",
        invoiceNumber: detail.invoiceNumber ?? "",
        contractCode: detail.contractCode ?? "",
        importDate: toText(detail.entryDate),
        importBatch: null,
        materialTypeCount: new Set(lines.map((l) => l.itemCode ?? "")).size,
        totalQuantity,
        status: received > 0 ? "IMPORTING" : "WAITING",
        materials,
      });
    });
    return pos;
  }

  private mapMaterial(l: SapPor1R1Dto): MaterialItem {
    const reels = l.vendorLabelInfoList ?? [];
    const poQuantity = Number(l.quantity ?? 0);
    const receivedQuantity = reels.reduce(
      (s, r) => s + Number(r.initialQuantity ?? 0),
      0,
    );
    const distinctCount = (values: unknown[]): number =>
      new Set(values.map((v) => toText(v)).filter(Boolean)).size;
    return {
      id: l.id,
      materialCode: l.itemCode ?? "",
      materialName: l.dscription ?? "",
      partNumber: "", // lấy từ API OITM theo mã SAP, xem loadPartNumbers()
      warehouseCode: l.whsCode ?? "",
      lotQuantity: distinctCount(reels.map((r) => r.lot)),
      poQuantity,
      receivedQuantity,
      palletCount: distinctCount(reels.map((r) => r.serialPallet)),
      // mỗi bản ghi vendorLabelInfo = 1 thùng
      boxCount: reels.length,
      importedBy: this.distinctJoin(reels.map((r) => r.createdBy)),
      // Cho phép vượt 100% (nhận dư so với SL PO)
      progress: poQuantity
        ? Math.round((receivedQuantity / poQuantity) * 100)
        : 0,
      boxes: reels,
    };
  }

  /**
   * Gọi khi expand PO (lớp vật tư): mỗi mã SAP khác nhau gọi API part-numbers 1 lần,
   * gán cho các vật tư cùng mã. Service cache theo mã nên PO khác cùng mã không gọi lại.
   */
  private loadPartNumbers(po: PoItem): void {
    if (this.partLoadedPoIds.has(po.id)) {
      return;
    }
    this.partLoadedPoIds.add(po.id);
    const bySapCode = new Map<string, MaterialItem[]>();
    for (const m of po.materials) {
      const code = toText(m.materialCode);
      if (!code) {
        continue;
      }
      const list = bySapCode.get(code);
      if (list) {
        list.push(m);
      } else {
        bySapCode.set(code, [m]);
      }
    }
    bySapCode.forEach((materials, code) => {
      this.infoTemNccService
        .getPartNumbersBySapCode(code)
        .subscribe((parts) => {
          const partNumber = parts.join(", ");
          for (const m of materials) {
            m.partNumber = partNumber;
          }
          this.cdr.markForCheck();
        });
    });
  }

  private expandAllPos(row: DeliveryNoticeItem): void {
    for (const po of row.pos) {
      this.expandedPoIds.add(po.id);
      this.loadPartNumbers(po);
    }
    this.expandedPoIds = new Set(this.expandedPoIds);
    this.cdr.markForCheck();
  }

  private saveListState(): void {
    const saved: ListState = {
      filterValues: this.filterValues,
      pageIndex: this.pageIndex,
      pageSize: this.pageSize,
      expandedDeliveryIds: [...this.expandedDeliveryIds],
      groupByPo: this.groupByPo,
    };
    try {
      sessionStorage.setItem(LIST_STATE_KEY, JSON.stringify(saved));
    } catch {
      // sessionStorage bị chặn → bỏ qua, chỉ mất tính năng giữ kết quả tìm
    }
  }

  private restoreListState(): void {
    try {
      const raw = sessionStorage.getItem(LIST_STATE_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw) as Partial<ListState>;
      this.filterValues = { ...this.filterValues, ...saved.filterValues };
      this.pageIndex = Number(saved.pageIndex) || 0;
      this.pageSize = Number(saved.pageSize) || this.pageSize;
      this.restoreExpandedIds = saved.expandedDeliveryIds ?? [];
      this.groupByPo = saved.groupByPo ?? true;
    } catch {
      sessionStorage.removeItem(LIST_STATE_KEY);
    }
  }

  private distinctJoin(values: unknown[]): string {
    const set = new Set<string>();
    for (const v of values) {
      const t = toText(v);
      if (t) {
        set.add(t);
      }
    }
    return Array.from(set).join(", ");
  }
  /** Vật tư của PO → danh sách thùng thật (1 dòng = 1 thùng: LOT, ReelID, SL, đã gửi SAP) */
  private buildSendSystemMaterials(po: PoItem): SendSystemMaterial[] {
    return po.materials.map((m, i) => {
      let status: SendSystemMaterial["status"] = "waiting";
      if (m.poQuantity > 0 && m.receivedQuantity >= m.poQuantity) {
        status = "enough";
      } else if (m.receivedQuantity > 0) {
        status = "importing";
      }
      const lots: SendSystemMaterial["lots"] = m.boxes.map((b) => ({
        id: `box-${b.id}`,
        lotNumber: toText(b.lot) || "—",
        reelId: toText(b.reelId),
        quantity: Number(b.initialQuantity ?? 0),
        sent: this.isSapSent(b.sapSendStatus),
        panaSent: this.isSapSent(b.panaSendStatus),
        selected: false,
        record: b,
      }));
      return {
        id: String(m.id),
        materialName: m.materialName,
        materialCode: m.materialCode,
        partNumber: m.partNumber,
        warehouseCode: m.warehouseCode,
        receivedQty: m.receivedQuantity,
        poQty: m.poQuantity,
        boxCount: m.boxes.length,
        status,
        selected: false,
        expanded: i === 0 && lots.length > 0,
        lots,
      };
    });
  }

  /** sapSendStatus có thể là boolean / string / number */
  private isSapSent(value: unknown): boolean {
    const t = toText(value).toLowerCase();
    return t !== "" && t !== "false" && t !== "0";
  }

  /** Dialog khai báo vật tư không xác định — mở thẳng bước khai báo của vật tư đã chọn */
  private openDeclareDialog(
    delivery: DeliveryNoticeItem,
    vendorCode: string,
    sapCode: string,
  ): void {
    const isMobile =
      typeof window !== "undefined" &&
      window.innerWidth <= this.mobileBreakpoint;
    const data: UnknownDeclareDialogData = {
      deliveryNotificationId: delivery.id,
      deliveryNotice: toText(delivery.deliveryNotice),
      vendorCode,
      vendorName: toText(delivery.vendorName || delivery.pos[0]?.vendorName),
      vehicleNumber: toText(delivery.vehicleNumber),
      invoiceNumber: toText(delivery.invoiceNumber),
      contractCode: toText(delivery.contractCode),
      // Mọi dòng PO của đơn → phân bổ SL "trừ đuổi" qua các PO cùng vật tư
      lines: delivery.pos.flatMap((po) =>
        po.materials.map((mat) => ({
          id: mat.id,
          poCode: toText(po.poCode),
          sapCode: toText(mat.materialCode),
          partNumber: toText(mat.partNumber),
          materialName: toText(mat.materialName),
          whsCode: toText(mat.warehouseCode),
          orderQty: Number(mat.poQuantity ?? 0),
          receivedQty: Number(mat.receivedQuantity ?? 0),
        })),
      ),
      takenReelIds: delivery.pos
        .flatMap((po) => po.materials.flatMap((mat) => mat.boxes ?? []))
        .map((b) => toText(b.reelId))
        .filter(Boolean),
      // Bỏ qua bước chọn vật tư nên không cần kịch bản scan để tách tem
      mappingConfig: null,
      isMobile,
      presetSapCode: sapCode,
    };
    this.dialog
      .open<
        UnknownDeclareDialogComponent,
        UnknownDeclareDialogData,
        UnknownDeclareDialogResult
      >(UnknownDeclareDialogComponent, {
        width: isMobile ? "100vw" : "1100px",
        maxWidth: isMobile ? "100vw" : "96vw",
        height: isMobile ? "100dvh" : "90vh",
        maxHeight: isMobile ? "100dvh" : "90vh",
        autoFocus: false,
        disableClose: true,
        data,
      })
      .afterClosed()
      .subscribe((result) => {
        // Đã khai báo → tải lại chi tiết đơn + số chưa xác định
        if (result?.saved && this.selectedDelivery) {
          this.detailLoadedIds.delete(this.selectedDelivery.id);
          this.partLoadedPoIds.clear();
          this.ensureDetail(this.selectedDelivery, true);
          this.loadUnknownSummary();
        }
      });
  }

  /** Mở dialog scan nhập kho của đơn với mã NCC (kịch bản scan) đã tra */
  private openScanDialog(
    delivery: DeliveryNoticeItem,
    vendorCode: string,
  ): void {
    const isMobile =
      typeof window !== "undefined" &&
      window.innerWidth <= this.mobileBreakpoint;
    const data: ScanImportDialogData = {
      deliveryNotice: delivery.deliveryNotice,
      vehicleNumber: delivery.vehicleNumber,
      contractCode: delivery.contractCode,
      vendorName: delivery.vendorName || delivery.pos[0]?.vendorName,
      vendorCode,
      scenarioCode: vendorCode,
      warehouse: delivery.pos[0]?.warehouseKeeper,
      poCode: delivery.pos[0]?.poCode,
      deliveryNotificationId: delivery.id,
      arrivalDate: delivery.importDate,
      receivingStation: toText(delivery.raw.receivingStation),
      // id vật tư = sapPor1Id
      parentItems: delivery.pos.flatMap((po) =>
        po.materials.map((m) => ({
          id: m.id,
          partNumber: m.partNumber,
          sapCode: m.materialCode,
          orderQty: m.poQuantity,
          materialName: m.materialName,
          poCode: po.poCode,
        })),
      ),
      // Thùng đã có của đơn → báo trùng ngay khi scan (như trang chi tiết đơn)
      existingReelIds: delivery.pos
        .flatMap((po) => po.materials.flatMap((m) => m.boxes ?? []))
        .map((b) => toText(b.reelId))
        .filter(Boolean),
    };

    this.dialog.open(ScanImportDialogComponent, {
      width: isMobile ? "100vw" : "96vw",
      maxWidth: isMobile ? "100vw" : "1400px",
      height: isMobile ? "100vh" : "90vh",
      maxHeight: isMobile ? "100dvh" : "92vh",
      panelClass: isMobile
        ? ["scan-import-dialog-panel", "scan-import-dialog-panel--mobile"]
        : ["scan-import-dialog-panel"],
      autoFocus: false,
      disableClose: true,
      data,
    });
  }

  /**
   * Mã NCC của đơn theo danh sách NCC SAP — cùng cách trang chi tiết đơn (applyOrderVendor):
   * khớp mã trước, không có thì khớp tên; không tra được → giữ mã trên đơn.
   */
  private resolveVendorCode(delivery: DeliveryNoticeItem): Observable<string> {
    const code = toText(delivery.pos[0]?.vendorCode);
    const name = toText(delivery.pos[0]?.vendorName);
    this.sapVendors$ ??= this.managerTemNccService.getSapOcrds().pipe(
      catchError(() => of([] as SapOcrd[])),
      shareReplay(1),
    );
    return this.sapVendors$.pipe(
      take(1),
      map((list) => {
        const find = (value: string): SapOcrd | undefined => {
          const v = value.toLowerCase();
          if (!v) {
            return undefined;
          }
          return (
            list.find((o) => toText(o.cardCode).toLowerCase() === v) ??
            list.find((o) => toText(o.cardName).toLowerCase() === v)
          );
        };
        const found = find(code) ?? find(name);
        return toText(found?.cardCode) || code || name;
      }),
    );
  }
}
