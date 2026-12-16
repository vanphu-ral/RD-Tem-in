import { HttpClient, HttpResponse } from "@angular/common/http";
import { ApplicationConfigService } from "app/core/config/application-config.service";
import { IChiTietLenhSanXuat } from "app/entities/chi-tiet-lenh-san-xuat/chi-tiet-lenh-san-xuat.model";
import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  Input,
  ChangeDetectorRef,
} from "@angular/core";
import { ActivatedRoute, Router, Routes } from "@angular/router";
import * as XLSX from "xlsx";
import { ILenhSanXuat } from "../lenh-san-xuat.model";
import { ngxCsv } from "ngx-csv/ngx-csv";
import { PageEvent } from "@angular/material/paginator";
import { MatTabGroup, MatTab } from "@angular/material/tabs";
import { DataSource } from "@angular/cdk/collections";
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from "../confirm-dialog/confirm-dialog.component";
import {
  CreateDialogComponent,
  DialogData,
  DialogResult,
  BoxFormData,
  PalletFormData,
} from "../create-dialog/create-dialog.component";
import { MatDialog } from "@angular/material/dialog";
import {
  PalletDetailDialogComponent,
  PalletDetailData,
  MultiPalletDialogData,
} from "../detail-pallet-dialog/detail-pallet-dialog.component";
import {
  BoxDetailData,
  DetailBoxDialogComponent,
} from "../detail-box-dialog/detail-box-dialog.component";
import { PackagePalletDialogComponent } from "../pakage-pallet-dialog/package-pallet-dialog.component";
import {
  PlanningWorkOrderService,
  PlanningWorkOrder,
  WarehouseNotePayload,
  WorkshopHierarchy,
  PlanningWorkOrderResponse,
  Area,
} from "../service/planning-work-order.service";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import {
  catchError,
  finalize,
  firstValueFrom,
  map,
  Observable,
  of,
  startWith,
  switchMap,
  timeout,
} from "rxjs";
import { LenhSanXuatService } from "../service/lenh-san-xuat.service";
import { PrintPalletData } from "../service/pallet.service";
import {
  // PrintPalletData,
  PrintPalletDialogComponent,
} from "../print-pallet-dialog/print-pallet-dialog.component";
import { SerialBoxPalletMapping } from "../scan-pallet-dialog/scan-pallet-dialog.component";
import {
  PalletDialogItem,
  WmsApproveDialogComponent,
  WmsDialogData,
} from "../wms-approve-dialog/wms-approve-dialog.component";
import { MatTableDataSource } from "@angular/material/table";
import jsPDF from "jspdf";
import QRCode from "qrcode";

export interface ProductionOrder {
  id?: number;
  maLenhSanXuat: string;
  maSAP: string;
  tenHangHoa: string;
  maWO: string;
  version: string;
  maKhoNhap: string;
  lotNumber?: string;
  nganhRaw?: string; // branchCode từ search (raw)
  toRaw?: string; // groupCode từ search (raw)
  // các mã sau khi map từ hierarchy
  xuong?: string; // workshop_code (VD: '01')
  xuongId?: string; // workshop id (VD: '1')
  nganh?: string; // branch_code (VD: 'DTTD')
  nganhId?: string; // branch id (VD: '5')
  to?: string;
  toId?: string; // team id (VD: '1')
  tongSoLuong: number;
  trangThai: string;
  loaiSanPham: string;
  woId?: string;
}

export interface WarehouseNoteInfo {
  id: number;
  ma_lenh_san_xuat: string;
  sap_code: string;
  sap_name: string;
  work_order_code: string;
  version: string;
  storage_code: string;
  total_quantity: number;
  create_by: string;
  entry_time: string;
  trang_thai: string;
  group_name: string;
  branch: string;
  lot_number?: string;
  product_type: string;
}

//ban thanh pham
export interface ReelData {
  id?: number;
  reelID: string;
  partNumber: string;
  vendor: string;
  lot: string;
  userData1: string;
  userData2: string;
  userData3: string;
  userData4: string;
  userData5: string;
  initialQuantity: number;
  msdLevel: string;
  msdInitialFloorTime: string;
  msdBagSealDate: string;
  marketUsage: string;
  quantityOverride: string;
  shelfTime: string;
  spMaterialName: string;
  warningLimit: string;
  maximumLimit: string;
  comments: string;
  warmupTime: string;
  storageUnit: string;
  subStorageUnit: string;
  locationOverride: string;
  expirationDate: string;
  manufacturingDate: string;
  partClass: string;
  sapCode: string;
  trangThai: string;
  TPNK?: string;
  rank?: string;
  qrCode?: string;
  tongSl?: number;
  note?: string;
  createdAt?: string;
  batchGroupId?: string;
  printStatus?: boolean;
}
export interface ReelSubItem {
  id?: number;
  reelID: string;
  partNumber?: string;
  lot?: string;
  userData1?: string;
  userData2?: string;
  userData3?: string;
  userData4?: string;
  userData5?: string;
  initialQuantity: number;
  expirationDate?: string;
  manufacturingDate?: string;
  TPNK?: string;
  rank?: string;
  qrCode?: string;
  note?: string;
  comments?: string;
  printStatus?: boolean;
  createdAt?: string;
}

export interface ReelGroup {
  id?: number;
  reelGroupCreatedAt: string;
  stt: number;
  partNumber?: string;
  sapCode?: string;
  lot?: string;
  vendor?: string;
  tenSanPham?: string;
  soLuongThung: number; // số reel (subItems)
  soLuongSp: number; // tổng initial_quantity
  soLuongTrongThung: number; // trung bình
  comments?: string;
  storageUnit?: string;
  trangThai?: string;
  subItems: ReelSubItem[];
  createdAt?: string;
  printStatus?: boolean;
}

//thanh pham
interface BoxItem {
  stt: number;
  id?: number;
  maSanPham: string;
  lotNumber: string;
  vendor: string;
  version: string;
  tenSanPham: string;
  soLuongThung: number;
  soLuongSp: number;
  soLuongTrongThung: number;
  ghiChu: string;
  kho: string;
  trangThaiIn: boolean;
  serialBox: string;
  subItems: BoxSubItem[];
  createdAt?: string;
}
export interface BoxSubItem {
  id?: number;
  stt: number;
  maThung: string;
  soLuong: number;
  note?: string;
  createdAt?: string;
}
export interface PalletItem {
  stt: number;
  id?: number;
  maLenhSanXuatId?: number;
  tenSanPham: string;
  noSKU: string;
  createdAt: string;
  tongPallet: number;
  tongSlSp: number;
  tongSoThung: number;
  thungScan?: number;
  khachHang: string;
  poNumber: string;
  dateCode: string;
  qdsx: string;
  thuTuPallet?: number;
  nguoiKiemTra: string;
  ketQuaKiemTra: string;
  trangThaiIn: boolean;
  serialPallet: string;
  subItems: PalletBoxItem[];
  tienDoScan?: number;
  nganh?: string;
  note: string;
  to?: string;
  lotNumber?: string;
  wmsSent?: boolean;
  status?: string;
  palletIndex?: number;
}
export interface PalletBoxItem {
  stt: number;
  id?: number;
  maPallet: string;
  tongSoThung: number;
  thungScan?: number;
  qrCode?: string;
  tienDoScan?: number;
  sucChua?: string;
  scannedBoxes?: string[];
  createdAt?: string;
  wmsSent?: boolean;
  lotNumber?: string;
  status?: string;
  thuTuPallet?: number;
  printStatus?: boolean;
}
interface AreaOption {
  value: string; // areaId (string để bind vào mat-select)
  label: string; // hiển thị (ví dụ "01 - Kho ...")
  description?: string; // areaDescription
}
export interface WarehouseNoteResponse {
  warehouse_note_info: WarehouseNoteInfo;
  warehouse_note_info_details: any[];
  serial_box_pallet_mappings: any[];
  pallet_infor_details: any[];
}
@Component({
  selector: "jhi-lenh-san-xuat-detail",
  templateUrl: "./add-new-lenh-san-xuat.component.html",
  styleUrls: ["./add-new-lenh-san-xuat.component.scss"],
  standalone: false,
})
export class AddNewLenhSanXuatComponent implements OnInit {
  resourceUrl1 = this.applicationConfigService.getEndpointFor(
    "/api/chi-tiet-lenh-san-xuat/update",
  );
  storageOptions: AreaOption[] = []; // sẽ gán từ maKhoNhapOptionsBTP hoặc loadAreaOptions()
  filteredStorageOptions: Observable<AreaOption[]>[] = [];
  filteredHeaderOptions: Observable<AreaOption[]> = of([]);
  woId = "";
  maLenhSanXuatId?: number;
  currentStorageCode = "";
  displayedColumns: string[] = [
    "maLenhSanXuat",
    "maSAP",
    "tenHangHoa",
    "maWO",
    "version",
    "maKhoNhap",
    "nganh",
    "to",
    "tongSoLuong",
    "trangThai",
    "loaiSanPham",
  ];

  boxColumns: string[] = [
    "stt",
    "maSanPham",
    "tenSanPham",
    "lotNumber",
    // "vendor",
    "soLuongThung",
    "soLuongSp",
    "ghiChu",
    "kho",
    // "trangThaiIn",
    "tuyChon",
  ];

  palletColumns: string[] = [
    "stt",
    "tenSanPham",
    "noSKU",
    "createdAt",
    "tongPallet",
    // "tongSlSp",
    "tongSoThung",
    "khachHang",
    "poNumber",
    "dateCode",
    "qdsx",
    "nguoiKiemTra",
    "ketQuaKiemTra",
    "note",
    "trangThaiIn",
    "tuyChon",
  ];
  //tạo tem
  reelColumns: string[] = [
    "stt",
    "createdAt",
    "partNumber",
    // "sapCode",
    "lot",
    "TPNK",
    "rank",
    // "tenSanPham",
    "soLuongThung",
    "soLuongSp",
    "storageUnit",
    "comments",
    "note",
    "trangThai",
    "trangThaiIn",
    "actions",
    "select",
  ];

  // Danh sách cố định cho Bán thành phẩm
  maKhoNhapOptionsBTP = [
    { value: "", label: "--" },
    { value: "RD-Warehouse", label: "RD-Warehouse - RD-Warehouse" },
    { value: "RD-LED-19", label: "RD-LED-19 - Kho LKDT thủ công" },
    { value: "RD-LED-03", label: "RD-LED-03 - Kho vật tư TBCS" },
    { value: "RD-LED-02", label: "RD-LED-02 - Kho C Ha" },
    { value: "05-A01-01", label: "RD-LED-05 - Kho ngành DTTD" },
    { value: "RD-LED-12", label: "RD-LED-12 - Kho A Hai" },
    { value: "RD-LED-17", label: "RD-LED-17 - Kho C Huong-SKD" },
    { value: "RD-LED-09", label: "RD-LED-09 - Kho vật tư Xuất khẩu" },
    { value: "RD-LED-07", label: "RD-LED-07 - Kho ngành LED1" },
    { value: "RD-LED-06", label: "RD-LED-06 - Kho ngành LED1" },
    { value: "RD-LED-08", label: "RD-LED-08 - Kho ngành SMART" },
    { value: "RD-LED-11", label: "RD-LED-11 - Kho ngành CNPT" },
    {
      value: "RD-BTP-MODUL-DRV",
      label: "RD-BTP-MODUL-DRV - Kho BTP MODULE DRV",
    },
    { value: "LR-LED1", label: "LR-LED1 - Kho-Ngành-LED1" },
    { value: "LR-LED2", label: "LR-LED2 - Kho-Ngành-LED2" },
    { value: "CNPT-01", label: "CNPT-01 - Kho-Ngành-CNPT" },
    { value: "LR-SMART", label: "LR-SMART - Kho-Ngành-SMART" },
    { value: "RD-TT-18", label: "RD-TT-18 - Kho TT R&D" },
  ];
  //sumary
  boxSummaryContext = {
    totalRows: 0,
    totalBoxes: 0,
    totalItems: 0,
    totalLots: 0,
    mainLabel: "Thùng",
  };

  palletSummaryContext = {
    totalRows: 0,
    totalPallets: 0,
    totalItems: 0,
    totalPO: 0,
    mainLabel: "Pallet",
  };
  // Danh sách động cho Thành phẩm
  maKhoNhapOptionsTP: { value: string; label: string }[] = [];

  isUnsaved = false;

  /** Tài khoản chỉ xem: disable các nút thao tác, ẩn nút xoá */
  get isViewOnly(): boolean {
    return this.accountService.hasAnyAuthority(Authority.WMS_VIEW_ONLY);
  }

  // Data source
  productionOrders: ProductionOrder[] = [];

  boxItems: BoxItem[] = [];

  palletItems: PalletItem[] = [];

  reelDataList: ReelData[] = [];

  reelGroups: ReelGroup[] = [];

  selectedBranch = "Led1";
  boxQuantity = 1;
  quantityPerBox = 200;

  //biến tab
  selectedTabIndex = 0;
  fabMenuOpen = false;

  //form
  form = this.fb.group({
    woId: ["", Validators.required],
  });
  storageUnitHeaderValue = "";
  //loader
  loading = false;
  loadingBox = false;

  //mobile
  isMobile = false;

  //flag tab
  showThungTab = false;
  showTemBtpTab = false;
  showPalletTab = false;
  lenhSanXuat: any;
  isThanhPham: boolean = false;

  warehouseNoteInfo!: WarehouseNoteInfo; // hoặc interface cụ thể
  details: any[] = [];
  mappings: any[] = [];
  pallets: any[] = [];
  isLoadingProgress: { [maPallet: string]: boolean } = {};
  lastPalletForm: PalletFormData | null = null;
  lastBtpForm: BoxFormData | null = null;
  isDetail = false;
  //chọn bản cần xuất file
  selectedReelIds = new Set<string>();

  private hierarchyCache: any[] = [];

  //po counter
  private poCounters = new Map<string, number>();
  //log

  // Thêm vào component
  private readonly BRANCH_TO_WAREHOUSE_MAP: Record<string, string> = {
    DTTD: "RD-LED-05", // Kho ngành DTTD
    CNPT: "CNPT-01", // Kho-Ngành-CNPT (hoặc RD-LED-11)
    "LR LED": "LR-LED1", // Kho-Ngành-LED1
    LRLED: "LR-LED1", // Alternative format
    LED1: "LR-LED1", // Kho-Ngành-LED1
    LED2: "LR-LED2", // Kho-Ngành-LED2
    TBCS: "RD-LED-03", // Kho vật tư TBCS
    SMART: "LR-SMART", // Kho-Ngành-SMART (hoặc RD-LED-08)
  };
  constructor(
    private dialog: MatDialog,
    private planningService: PlanningWorkOrderService,
    private fb: FormBuilder,
    private snackBar: MatSnackBar,
    private accountService: AccountService,
    private router: Router,
    protected http: HttpClient,
    private route: ActivatedRoute,
    protected applicationConfigService: ApplicationConfigService,
    protected lenhSanXuatService: LenhSanXuatService,
    private cdr: ChangeDetectorRef,
  ) {}

  async ngOnInit(): Promise<void> {
    this.selectedTabIndex = 0;
    this.showPalletTab = true;
    this.isMobile = window.innerWidth < 768;
    this.isDetail = false;
    await this.loadHierarchyCache();
    this.loadAreaOptions();

    const id = this.route.snapshot.params["id"];
    if (id) {
      this.isDetail = true;
      this.maLenhSanXuatId = Number(id);
      this.route.data.subscribe((data) => {
        const response = data["lenhSanXuat"] as WarehouseNoteResponse;
        if (response) {
          console.log(
            "[ngOnInit] Got warehouse note response, calling handleExistingWarehouseNote",
          );
          this.handleExistingWarehouseNote(response);
        }
      });
    } else {
      this.productionOrders = [];
    }

    window.addEventListener("resize", () => {
      this.isMobile = window.innerWidth < 768;
    });
  }
  get maKhoNhapOptionsMerged(): { value: string; label: string }[] {
    const btp = this.maKhoNhapOptionsBTP ?? [];
    const tp = this.maKhoNhapOptionsTP ?? [];
    // Gộp 2 list, loại trùng theo value
    return [...btp, ...tp].filter(
      (opt, idx, arr) => arr.findIndex((x) => x.value === opt.value) === idx,
    );
  }
  loadAreaOptions(): void {
    this.planningService.getArea().subscribe({
      next: (res: any) => {
        const areas = Array.isArray(res) ? res : (res?.data ?? []);

        const mapped: AreaOption[] = (areas || [])
          .filter((a: any) => a.areaId !== 1)
          .map((a: any) => ({
            value: String(a.areaName ?? ""),
            label: `${a.areaName} - ${a.areaDescription}`,
            description: a.areaDescription ?? "",
          }));

        this.maKhoNhapOptionsBTP = [{ value: "", label: "--" }, ...mapped];
        this.storageOptions = this.maKhoNhapOptionsBTP;
        this.initStorageFilters();
      },
      error: (err) => {
        console.error("Lỗi khi load area options", err);
      },
    });
  }
  initStorageFilters(): void {
    this.storageOptions = this.maKhoNhapOptionsBTP ?? this.storageOptions ?? [];

    // header observable: filter theo storageUnitHeaderValue
    this.filteredHeaderOptions = of(this.storageOptions).pipe(
      // startWith để có giá trị ban đầu; dùng map để filter theo header value
      startWith(this.storageOptions),
      map(() => this._filterStorageOptions(this.storageUnitHeaderValue)),
    );

    // tạo observable mặc định cho mỗi dòng (không reset controls)
    const list = this.reelGroups ?? [];
    this.filteredStorageOptions = list.map(() =>
      of<AreaOption[]>(this.storageOptions),
    );
  }
  // gọi khi user gõ trong header (nếu muốn realtime)
  onHeaderInputChange(val: string): void {
    this.storageUnitHeaderValue = val ?? "";
    this.filteredHeaderOptions = of(
      this._filterStorageOptions(this.storageUnitHeaderValue),
    );
  }

  onStorageUnitChange(
    value: string,
    element: {
      storageUnit?: string;
      subItems?: any[];
      reelID?: string;
      _storageControl?: any;
    },
    index: number,
  ): void {
    const newVal = (value ?? "").trim();

    // 1) Cập nhật trực tiếp trên element (group hoặc reel item)
    element.storageUnit = newVal;

    // 2) Nếu element là group (có subItems), cập nhật tất cả reelDataList tương ứng
    if (Array.isArray(element.subItems) && element.subItems.length > 0) {
      const reelIds: string[] = element.subItems
        .map((s: any) =>
          String(s.reelID ?? s.reelId ?? s.maThung ?? s.maPallet ?? ""),
        )
        .filter((id: string) => id.length > 0);

      (this.reelDataList || []).forEach((r) => {
        if (r && r.reelID && reelIds.includes(String(r.reelID))) {
          r.storageUnit = newVal;
        }
      });
    } else {
      // 3) Nếu element là một reel item, cập nhật item tương ứng
      const reelId = String(element.reelID ?? "");
      if (reelId) {
        const found = (this.reelDataList || []).find(
          (r) => String(r.reelID) === reelId,
        );
        if (found) {
          found.storageUnit = newVal;
        }
      }
    }

    // 4) Nếu dùng per-row FormControl, cập nhật control (không emit event)
    if (
      element._storageControl &&
      typeof element._storageControl.setValue === "function"
    ) {
      element._storageControl.setValue(newVal, { emitEvent: false });
    }

    // 5) Cập nhật filtered observable cho dòng index để autocomplete show label
    const q = (newVal || "").toLowerCase();
    const filtered: AreaOption[] = (this.storageOptions || []).filter(
      (o: AreaOption) =>
        o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q),
    );
    this.filteredStorageOptions[index] = of<AreaOption[]>(filtered);
  }
  onHeaderStorageUnitChange(value: string): void {
    const newVal = (value ?? "").trim();

    // cập nhật model header
    this.storageUnitHeaderValue = newVal;

    // lọc danh sách options theo chuỗi nhập
    const q = newVal.toLowerCase();
    const filtered: AreaOption[] = (this.storageOptions || []).filter(
      (o: AreaOption) =>
        o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q),
    );

    // cập nhật observable cho autocomplete ở header
    this.filteredHeaderOptions = of<AreaOption[]>(filtered);
  }

  displayAreaLabel(val: string | AreaOption): string {
    if (!val) {
      return "";
    }
    if (typeof val === "object") {
      return (val as AreaOption).label ?? (val as any).value ?? "";
    }
    // đảm bảo storageOptions là mảng trước khi dùng find
    const options = this.storageOptions ?? [];
    const found = options.find((o) => o.value === val);
    return found ? found.label : String(val);
  }

  onMaKhoNhapChange(value: string, productionOrder?: any): void {
    if (!value) {
      return;
    }

    (this.reelGroups || []).forEach((g, idx) => {
      g.storageUnit = value;

      // nếu dùng FormControl per-row
      if (
        (g as any)._storageControl &&
        typeof (g as any)._storageControl.setValue === "function"
      ) {
        (g as any)._storageControl.setValue(value);
      }

      // đảm bảo filtered observable tồn tại cho dòng idx
      this.filteredStorageOptions[idx] = of<AreaOption[]>(
        this.storageOptions ?? [],
      );
    });

    // Đồng bộ vào reelDataList (nơi saveCombined đọc)
    (this.reelDataList || []).forEach((r) => {
      r.storageUnit = value;
    });

    this.storageUnitHeaderValue = value;

    if (productionOrder) {
      productionOrder.maKhoNhap = value;
    }
  }
  //gui phe duyet
  onApprove(): void {
    if (this.isThanhPham) {
      // Xử lý cho Thành phẩmD
      // this.sendWmsApproval();
      this.openWmsApprovalDialog();
    } else {
      // xử lý cho Bán thành phẩm
      this.openWmsApprovalDialog();
    }
  }
  openWmsApprovalDialog(): void {
    if (!this.maLenhSanXuatId) {
      this.snackBar.open("Không có ID lệnh sản xuất", "Đóng", {
        duration: 3000,
      });
      return;
    }

    // Hiển thị loading snackbar
    this.snackBar.open("Đang tải dữ liệu pallet...", "", { duration: 0 });

    // Gọi API lấy warehouse note + pallet details
    this.planningService
      .findWarehouseNoteWithChildren(this.maLenhSanXuatId)
      .subscribe({
        next: (httpResp: HttpResponse<any>) => {
          this.snackBar.dismiss();

          const body = httpResp?.body as WarehouseNoteResponse | undefined;
          if (this.isThanhPham) {
            if (
              !body ||
              !Array.isArray(body.pallet_infor_details) ||
              body.pallet_infor_details.length === 0
            ) {
              this.snackBar.open("Không có dữ liệu pallet để duyệt", "Đóng", {
                duration: 3000,
              });
              return;
            }
          }

          // Map palletDetails -> PalletItem[]
          const palletItems = this.mapPalletsToPalletItems(
            body?.pallet_infor_details ?? [],
          );
          // Lưu vào component nếu cần
          this.palletItems = palletItems.map((p) => ({
            ...p,
            maLenhSanXuatId: this.maLenhSanXuatId,
          }));

          // Map PalletItem -> PalletDetailData (dùng loadAllPalletProgressAsync)
          const allPallets: PalletDetailData[] = this.palletItems.reduce(
            (
              acc: PalletDetailData[],
              pallet: PalletItem,
              parentIndex: number,
            ) => {
              const subs =
                Array.isArray(pallet.subItems) && pallet.subItems.length > 0
                  ? pallet.subItems
                  : [null];
              const mapped = subs.map((sub: any, idx: number) => ({
                id: sub?.id,
                stt: sub?.stt ?? idx + 1,
                tenSanPham: pallet.tenSanPham ?? "",
                noSKU: pallet.noSKU ?? "",
                createdAt: pallet.createdAt ?? "",
                tongPallet: 1,
                tongSlSp: pallet.tongSlSp ?? 0,
                tongSoThung: sub?.tongSoThung ?? pallet.tongSoThung ?? 0,
                thungScan: sub?.thungScan ?? pallet.tienDoScan ?? 0,
                serialPallet: sub?.maPallet ?? pallet.serialPallet ?? "",
                khachHang: pallet.khachHang ?? "",
                poNumber: pallet.poNumber ?? "",
                dateCode: pallet.dateCode ?? "",
                qdsx: pallet.qdsx ?? "",
                note: pallet.note ?? "",
                nguoiKiemTra: pallet.nguoiKiemTra ?? "",
                ketQuaKiemTra: pallet.ketQuaKiemTra ?? "",
                branch: this.productionOrders?.[0]?.nganh ?? "",
                team: this.productionOrders?.[0]?.to ?? "",
                maLenhSanXuatId: pallet.maLenhSanXuatId ?? this.maLenhSanXuatId,
                validReelIds: [], // gán nếu cần
                tienDoScan: 0,
                scannedBoxes: [],
                parentPalletIndex: parentIndex,
                boxItems: this.boxItems,
                wms_send_status: sub?.wmsSent,
              }));
              return acc.concat(mapped);
            },
            [],
          );

          // (Tùy chọn) gán validReelIds giống logic openPackagePalletDialog
          const validReelIds: string[] = [];
          if (this.warehouseNoteInfo?.product_type === "Thành phẩm") {
            this.boxItems.forEach((box) =>
              (box.subItems || []).forEach((s) => {
                if (s.maThung && s.maThung.trim()) {
                  validReelIds.push(s.maThung.trim());
                }
              }),
            );
          } else if (
            this.warehouseNoteInfo?.product_type === "Bán thành phẩm"
          ) {
            this.reelDataList.forEach((r) => {
              if (r.reelID && r.reelID.trim()) {
                validReelIds.push(r.reelID.trim());
              }
            });
          }
          allPallets.forEach((p) => (p.validReelIds = validReelIds));

          // Hiển thị loading tiến độ
          this.snackBar.open("Đang tải tiến độ scan...", "", { duration: 0 });
          console.log(
            "allPallets (with id):",
            allPallets.map((p) => ({ serialPallet: p.serialPallet, id: p.id })),
          );
          // Preload tiến độ rồi mở dialog
          this.loadAllPalletProgressAsync(allPallets)
            .then(() => {
              this.snackBar.dismiss();

              // Mở dialog, truyền ID và (tùy chọn) preloaded pallets
              const dialogData: WmsDialogData & {
                preloadedPallets?: PalletDetailData[];
              } = {
                maLenhSanXuatId: this.maLenhSanXuatId!,
                preloadedPallets: allPallets,
                warehouseNoteInfo: body?.warehouse_note_info,
                warehouseNoteInfoDetails: body?.warehouse_note_info_details,
                productType:
                  this.warehouseNoteInfo?.product_type || "Thành phẩm",

                boxItems:
                  this.warehouseNoteInfo?.product_type === "Thành phẩm"
                    ? this.boxItems
                    : undefined,
                reelDataList:
                  this.warehouseNoteInfo?.product_type === "Bán thành phẩm"
                    ? this.reelDataList
                    : undefined,
              };

              console.log("dialog data", dialogData);

              const dialogRef = this.dialog.open(WmsApproveDialogComponent, {
                width: "100vw",
                maxWidth: "100vw",
                height: "100vh",
                maxHeight: "100vh",
                disableClose: false,
                data: dialogData,
                panelClass: "wms-dialog-fullscreen",
              });

              dialogRef.afterClosed().subscribe((result) => {
                if (!result) {
                  console.log("Dialog closed without changes");
                  return;
                }

                console.log("✓ Dialog result:", result);
                if (result.sentPallets && result.sentPallets.length > 0) {
                  if (
                    this.productionOrders &&
                    this.productionOrders.length > 0
                  ) {
                    this.productionOrders[0].trangThai = "Chờ duyệt";
                  }
                  this.snackBar.open(
                    `✓ Đã gửi ${result.sentPallets.length} pallet thành công`,
                    "Đóng",
                    { duration: 3000, panelClass: ["success-snackbar"] },
                  );
                  this.reloadData();
                }
              });
            })
            .catch((err) => {
              this.snackBar.dismiss();
              console.error("Lỗi khi load tiến độ:", err);
              this.snackBar.open(
                "Không thể tải tiến độ pallet. Vui lòng thử lại",
                "Đóng",
                { duration: 4000, panelClass: ["error-snackbar"] },
              );
            });
        },
        error: (err) => {
          this.snackBar.dismiss();
          console.error("Lỗi khi lấy warehouse note:", err);
          this.snackBar.open("Không thể tải dữ liệu pallet", "Đóng", {
            duration: 3000,
          });
        },
      });
  }
  getPalletStatus(pallet: any): "sent" | "unsent" {
    // Logic kiểm tra - ví dụ dựa vào 1 trường trong data
    // Bạn cần điều chỉnh theo cấu trúc dữ liệu thực tế
    if (pallet.isApproved || pallet.status === "approved" || pallet.wmsSent) {
      return "sent";
    }
    return "unsent";
  }
  updatePalletStatus(result: any): void {
    // Cập nhật lại palletItems với status mới
    const sentPalletIds = result.sentPallets.map((p: PalletDialogItem) => p.id);

    this.palletItems.forEach((parentPallet) => {
      parentPallet.subItems.forEach((subItem) => {
        const itemId = subItem.id ?? `${parentPallet.id}-${subItem.stt}`;
        if (sentPalletIds.includes(itemId)) {
          // Đánh dấu pallet này đã được gửi
          subItem.wmsSent = true;
          subItem.status = "approved";
          // Hoặc bất kỳ trường nào bạn dùng để đánh dấu
        }
      });
    });

    // Có thể gọi API để lưu trạng thái
    this.savePalletStatusToBackend(sentPalletIds);
  }
  savePalletStatusToBackend(palletIds: string[]): void {
    // Gọi API để cập nhật trạng thái pallet đã gửi
    console.log("Saving pallet status to backend:", palletIds);
    // this.palletService.updateStatus(palletIds, 'sent').subscribe(...);
  }

  // tính summary cho Thùng
  computeBoxSummary(): void {
    const items = this.boxItems ?? [];
    const rows = items.length;
    const totalBoxes = items.reduce((s, b) => s + (b.soLuongThung ?? 0), 0);
    const totalItems = items.reduce((s, b) => s + (b.soLuongSp ?? 0), 0);
    const lots = new Set<string>();
    items.forEach((b) => {
      if (b.lotNumber) {
        lots.add(b.lotNumber);
      }
    });

    this.boxSummaryContext = {
      totalRows: rows,
      totalBoxes,
      totalItems,
      totalLots: lots.size,
      mainLabel: "Thùng",
    };
  }

  // tính summary cho Pallet
  computePalletSummary(): void {
    const items = this.palletItems ?? [];
    const rows = items.length;
    const totalPallets = items.reduce(
      (s, p) => s + (p.subItems?.length ?? 0),
      0,
    );

    // totalItems: nếu p.tongSlSp là số sản phẩm trên 1 pallet con
    const totalItems = items.reduce((s, p) => s + (p.tongSoThung ?? 0), 0);

    const POs = new Set<string>();
    items.forEach((p) => {
      const po = (p.poNumber ?? "").toString().trim();
      if (po) {
        POs.add(po);
      }
    });

    this.palletSummaryContext = {
      totalRows: rows,
      totalPallets,
      totalItems,
      totalPO: POs.size,
      mainLabel: "Pallet",
    };
  }
  removeSpaces(): void {
    const control = this.form.get("woId");
    if (control) {
      const value = control.value ?? ""; // tránh null
      control.setValue(value.replace(/\s/g, ""), { emitEvent: false });
    }
  }

  //get data
  onApply(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    const { woId } = this.form.value;

    this.planningService
      .checkIdentifyWo(woId!)
      .pipe(
        timeout(8000),
        catchError((err) => {
          console.error("Lỗi checkIdentifyWo hoặc timeout:", err);
          this.snackBar.open(
            "Không kiểm tra được trạng thái lệnh, thử tìm lệnh SX",
            "Đóng",
            { duration: 3000 },
          );
          return of([] as any[]);
        }),
        switchMap((checkRes: any[]) => {
          // Nếu có dữ liệu từ checkIdentifyWo
          if (checkRes && checkRes.length > 0) {
            // Sắp xếp theo id giảm dần để lấy id mới nhất
            const sortedRes = [...checkRes].sort((a, b) => {
              const idA = a.id ?? a.warehouse_note_info?.id ?? 0;
              const idB = b.id ?? b.warehouse_note_info?.id ?? 0;
              return idB - idA;
            });

            const latestItem = sortedRes[0];
            const latestId =
              latestItem.id ?? latestItem.warehouse_note_info?.id ?? null;

            // --- NEW: nếu bất kỳ item nào có trạng thái Approved -> dừng và thông báo ---
            const hasApproved = sortedRes.some((it: any) => {
              // kiểm tra cả trường trực tiếp và trong warehouse_note_info
              const statusDirect = (it.trang_thai ?? it.trangThai) as
                | string
                | undefined;
              const statusNested =
                it.warehouse_note_info?.trang_thai ??
                it.warehouse_note_info?.trangThai;
              return statusDirect === "Approved" || statusNested === "Approved";
            });

            if (hasApproved) {
              console.log(
                "onApply: checkIdentifyWo returned an Approved order, aborting flow",
                sortedRes,
              );
              this.snackBar.open(
                "Lệnh này đã hoàn thành, hãy thử lệnh khác",
                "Đóng",
                { duration: 4000, panelClass: ["snackbar-info"] },
              );
              // Trả về observable dạng ERROR để pipeline dừng (subscriber sẽ set loading = false)
              return of({ type: "ERROR" as const, data: null, id: null });
            }
            // --- END NEW ---

            if (!latestId) {
              console.warn("Không tìm thấy id trong checkRes, fallback search");
              return this.searchWorkOrder(woId!);
            }

            // Navigate đến URL mới với id mới nhất
            this.router.navigate(
              ["/warehouse-note-infos", latestId, "add-new"],
              { replaceUrl: true },
            );

            // Gọi API lấy chi tiết
            return this.planningService
              .findWarehouseNoteWithChildren(latestId)
              .pipe(
                map((detailRes) => ({
                  type: "EXISTING" as const,
                  data: detailRes,
                  id: latestId,
                })),
                catchError((err) => {
                  console.error("Lỗi getWarehouseNoteById:", err);
                  this.snackBar.open(
                    "Không lấy được chi tiết warehouse note",
                    "Đóng",
                    { duration: 3000 },
                  );
                  return of({ type: "ERROR" as const, data: null, id: null });
                }),
              );
          }

          // Nếu không có dữ liệu -> tạo mới
          return this.searchWorkOrder(woId!);
        }),
      )
      .subscribe({
        next: (res) => {
          if (!res || res.type === "ERROR") {
            this.loading = false;
            return;
          }

          // Trường hợp load warehouse note đã tồn tại
          if (res.type === "EXISTING") {
            const payload = res.data as unknown as WarehouseNoteResponse;
            if (!payload) {
              this.snackBar.open("Không có dữ liệu chi tiết", "Đóng", {
                duration: 3000,
              });
              this.loading = false;
              return;
            }

            this.handleExistingWarehouseNote(payload);
            this.isUnsaved = false;
            this.loading = false;
            return;
          }

          // Trường hợp tạo mới (NEW_ORDER)
          if (res.type === "NEW_ORDER") {
            // Kiểm tra res.data trước khi truyền vào
            if (!res.data || res.data.length === 0) {
              this.snackBar.open("Không có dữ liệu đơn sản xuất", "Đóng", {
                duration: 3000,
              });
              this.loading = false;
              return;
            }
            this.isUnsaved = true;
            this.handleNewProductionOrder(res.data, woId!);
            return; // loading sẽ được set false trong getHierarchy subscribe
          }

          this.loading = false;
        },
        error: (err) => {
          console.error("Unexpected error in onApply flow:", err);
          this.snackBar.open("Có lỗi xảy ra", "Đóng", { duration: 3000 });
          this.loading = false;
        },
      });
  }

  toggleFabMenu(): void {
    this.fabMenuOpen = !this.fabMenuOpen;
  }
  printAllPallets(): void {
    if (!this.palletItems || this.palletItems.length === 0) {
      this.snackBar.open("Chưa có pallet nào để in", "Đóng", {
        duration: 3000,
      });
      return;
    }

    const allPrintData: PrintPalletData[] = [];
    const poCounters = new Map<string, number>(); // bộ đếm theo poNumber
    console.log("Starting print preparation...");
    this.refreshPalletItemsBeforePrint().then(() => {
      this.palletItems.forEach((palletGroup, groupIndex) => {
        console.log(
          "\n=== Processing Pallet Group " + (groupIndex + 1) + " ===",
        );

        palletGroup.subItems.forEach((palletSub, subIndex) => {
          console.log(
            "Processing sub-pallet " +
              (subIndex + 1) +
              "/" +
              palletGroup.subItems.length,
          );
          const poRaw = palletGroup.poNumber ?? "";
          const poKey = String(poRaw).trim().toUpperCase();
          // const current = poCounters.get(po) ?? 0;
          // const nextCounter = current + 1;
          // poCounters.set(po, nextCounter);
          let thuTuGiaPallet: number;
          if (poKey) {
            const current = poCounters.get(poKey) ?? 0;
            const nextCounter = current + 1;
            poCounters.set(poKey, nextCounter);
            thuTuGiaPallet = nextCounter;
          } else {
            thuTuGiaPallet = palletSub.stt;
          }
          // QUAN TRỌNG: Lấy scannedBoxes từ palletSub (đã có sẵn từ loadPalletProgress)
          const scannedBoxes: string[] = palletSub.scannedBoxes ?? [];

          console.log("  scannedBoxes from palletSub:", scannedBoxes);
          console.log("  scannedBoxes count:", scannedBoxes.length);

          let tongSoSanPhamDaScan = 0;
          let soLuongSpTrong1ThungThucTe = 0;

          // Nếu đã có dữ liệu scan
          if (scannedBoxes.length > 0) {
            const uniqueScanned = [...new Set(scannedBoxes)];

            uniqueScanned.forEach((serial, idx) => {
              const trimmed = serial.trim();
              let qtyFound = 0;
              let found = false;

              if (this.warehouseNoteInfo?.product_type === "Thành phẩm") {
                // Ưu tiên 1: Tìm trong subItems trước
                for (const box of this.boxItems) {
                  if (found) {
                    break;
                  }

                  const subItem = box.subItems?.find(
                    (sub: any) => sub.maThung === trimmed,
                  );

                  if (subItem) {
                    qtyFound = subItem.soLuong || 0;
                    tongSoSanPhamDaScan += qtyFound;

                    if (idx === 0) {
                      soLuongSpTrong1ThungThucTe = qtyFound;
                    }

                    found = true;
                    console.log(
                      "    Found in subItems: " +
                        trimmed +
                        " -> " +
                        qtyFound +
                        " SP",
                    );
                    break;
                  }
                }

                // Ưu tiên 2: Nếu không tìm thấy trong subItems, check box cha
                if (!found) {
                  for (const box of this.boxItems) {
                    if (box.serialBox === trimmed) {
                      qtyFound = box.soLuongTrongThung || 0;
                      tongSoSanPhamDaScan += qtyFound;

                      if (idx === 0) {
                        soLuongSpTrong1ThungThucTe = qtyFound;
                      }

                      found = true;
                      console.log(
                        "    Found as parent box: " +
                          trimmed +
                          " -> " +
                          qtyFound +
                          " SP",
                      );
                      break;
                    }
                  }
                }

                if (!found) {
                  console.warn("    Box not found: " + trimmed);
                }
              }

              if (this.warehouseNoteInfo?.product_type === "Bán thành phẩm") {
                const reel = this.reelDataList.find(
                  (r: any) => r.reelID === trimmed,
                );
                if (reel) {
                  qtyFound = reel.initialQuantity || 0;
                  tongSoSanPhamDaScan += qtyFound;

                  if (idx === 0) {
                    soLuongSpTrong1ThungThucTe = qtyFound;
                  }

                  console.log(
                    "    Found reel: " + trimmed + " -> " + qtyFound + " SP",
                  );
                } else {
                  console.warn("    Reel not found: " + trimmed);
                }
              }
            });
          }

          const soThungDuKien = palletSub.tongSoThung;

          // Số lượng SP trong 1 thùng
          const soLuongSpTrong1Thung =
            scannedBoxes.length > 0
              ? soLuongSpTrong1ThungThucTe
              : this.warehouseNoteInfo?.product_type === "Thành phẩm"
                ? this.boxItems[0]?.soLuongTrongThung || 0
                : this.reelDataList[0]?.initialQuantity || 0;

          // soLuongCaiDatPallet chỉ là tổng số sản phẩm đã scan
          const soLuongCaiDatPallet = tongSoSanPhamDaScan;

          let totalProductsOnPallet: number | undefined;
          if (this.warehouseNoteInfo?.product_type === "Bán thành phẩm") {
            totalProductsOnPallet = soThungDuKien * soLuongSpTrong1Thung;
          }

          // console.log("  Summary:", {
          //   scannedBoxesCount: scannedBoxes.length,
          //   tongSoSanPhamDaScan: tongSoSanPhamDaScan,
          //   soLuongSpTrong1Thung: soLuongSpTrong1Thung,
          //   soThungDuKien: soThungDuKien,
          //   soLuongCaiDatPallet: soLuongCaiDatPallet,
          // });

          // Lấy thông tin box đầu tiên
          const normalize = (v: any): string =>
            v === null || v === undefined ? "" : String(v).trim();

          // Lấy thông tin box đầu tiên và tìm lotNumber (thay thế đoạn cũ)
          let firstBoxSerial = "";
          let foundLot = "";

          // Nếu palletSub đã có lotNumber (được map trước đó), ưu tiên dùng nó
          if (
            palletSub.lotNumber &&
            String(palletSub.lotNumber).trim() !== ""
          ) {
            foundLot = normalize(palletSub.lotNumber);
            // Nếu palletSub.maPallet chưa set firstBoxSerial, set từ maPallet
            firstBoxSerial = normalize(palletSub.maPallet);
          } else {
            // Nếu có scannedBoxes, lấy serial đầu tiên
            if (scannedBoxes.length > 0) {
              firstBoxSerial = normalize(scannedBoxes[0]);
            } else {
              firstBoxSerial = normalize(palletSub.maPallet);
            }

            // 1) thử lấy lot từ palletGroup.subItems (nếu subItems chứa lotNumber)
            if (!foundLot && Array.isArray(palletGroup.subItems)) {
              const subMatch = palletGroup.subItems.find(
                (s: any) =>
                  normalize(s.maPallet ?? s.maThung ?? s.maThung) ===
                  firstBoxSerial,
              );
              if (subMatch && subMatch.lotNumber) {
                foundLot = normalize(subMatch.lotNumber);
              }
            }

            // 2) thử lấy lot từ palletGroup.lotNumber (group level)
            if (!foundLot && palletGroup.lotNumber) {
              foundLot = normalize(palletGroup.lotNumber);
            }

            // 3) tìm trong boxItems: so sánh serialBox và subItems.maThung
            if (!foundLot && Array.isArray(this.boxItems)) {
              for (const box of this.boxItems) {
                if (normalize(box.serialBox) === firstBoxSerial) {
                  foundLot = normalize(box.lotNumber);
                  break;
                }
                const sub = (box.subItems ?? []).find(
                  (s: any) => normalize(s.maThung) === firstBoxSerial,
                );
                if (sub) {
                  foundLot = normalize(box.lotNumber);
                  break;
                }
              }
            }

            // 4) tìm trong reelDataList (nếu bán thành phẩm)
            if (!foundLot && Array.isArray(this.reelDataList)) {
              const reel = this.reelDataList.find(
                (r: any) => normalize(r.reelID) === firstBoxSerial,
              );
              if (reel) {
                foundLot = normalize(reel.lot);
              }
            }

            // nếu vẫn không tìm thấy, để rỗng (không fallback về serial)
            if (!foundLot) {
              foundLot = "";
              console.warn("lotNumber not found for serial:", firstBoxSerial);
            }
          }
          const printData: PrintPalletData = {
            // id từng pallet (pallet-infor-detail) — id nhóm chỉ là id pallet đầu → cập nhật trạng thái in sai
            id: palletSub.id ?? palletGroup.id,
            khachHang: palletGroup.khachHang ?? "N/A",
            serialPallet: palletSub.maPallet,
            tenSanPham: palletGroup.tenSanPham,
            poNumber: palletGroup.poNumber ?? "",
            itemNoSku: palletGroup.noSKU ?? "",
            dateCode: palletGroup.dateCode ?? "",
            soQdsx: palletGroup.qdsx ?? "",
            ngaySanXuat: palletGroup.createdAt
              ? new Date(palletGroup.createdAt).toLocaleDateString("vi-VN")
              : new Date().toLocaleDateString("vi-VN"),
            nguoiKiemTra: palletGroup.nguoiKiemTra ?? "",
            ketQuaKiemTra: palletGroup.ketQuaKiemTra ?? "",
            nganh: palletGroup.nganh ?? this.productionOrders[0]?.nganh ?? "",
            led2: palletGroup.nganh ?? this.productionOrders[0]?.nganh ?? "",
            to: palletGroup.to ?? this.productionOrders[0]?.to ?? "",
            lpl2: palletGroup.to ?? this.productionOrders[0]?.to ?? "",

            soLuongCaiDatPallet: soLuongCaiDatPallet,
            // thuTuGiaPallet: thuTuGiaPallet,
            thuTuGiaPallet: Number(palletSub?.thuTuPallet),

            soLuongBaoNgoaiThungGiaPallet: soThungDuKien.toString(),
            slThung: palletGroup.tongSlSp,

            note: palletGroup.note ?? "",
            productCode: palletGroup.tenSanPham,
            serialBox: firstBoxSerial,
            qty: soLuongCaiDatPallet,
            lot: foundLot,
            date: new Date().toLocaleDateString("vi-VN"),
            scannedBoxes: scannedBoxes,
            printStatus: palletSub.printStatus ?? palletGroup.trangThaiIn,

            //btp
            productType: this.warehouseNoteInfo?.product_type ?? "Thành phẩm",
            version: this.warehouseNoteInfo?.version ?? "",
            maSAP:
              this.warehouseNoteInfo?.sap_code ?? palletGroup.tenSanPham ?? "",
            woId: this.warehouseNoteInfo?.work_order_code ?? "",
            // erpWo: this.warehouseNoteInfo?.work_order_code ?? "",
            erpWo:
              this.productionOrders?.[0]?.maWO ??
              this.warehouseNoteInfo?.work_order_code ??
              "",
            maLenhSanXuat: this.warehouseNoteInfo?.ma_lenh_san_xuat ?? "",
            totalProductsOnPallet,
          };

          console.log("  Print data for pallet " + palletSub.maPallet + ":", {
            qty: printData.qty,
            lot: printData.lot,
            scannedBoxesFromPallet: scannedBoxes.length,
            version: printData.version,
            maSAP: printData.maSAP,
            woId: printData.woId,
            erpWo: printData.erpWo,
            totalProductsOnPallet,
            soLuongCaiDatPallet: printData.soLuongCaiDatPallet,
            soLuongBaoNgoaiThungGiaPallet: soThungDuKien.toString(),
            slThung: printData.slThung,
          });
          console.log("boxItems snapshot", this.boxItems);

          console.log("palletGroup", palletGroup);

          console.log("palletSub", palletSub);

          allPrintData.push(printData);
        });
      });

      if (allPrintData.length === 0) {
        this.snackBar.open("Không có dữ liệu để in", "Đóng", {
          duration: 3000,
        });
        return;
      }

      console.log("Prepared " + allPrintData.length + " print data items");
      this.openPrintDialogFromAddNew(allPrintData);
    });
  }

  onCreateLabels(): void {
    this.generateReelData();
  }

  //chuyển tab button
  goToBoxTab(): void {
    this.selectedTabIndex = 0;
  }

  goToPalletTab(): void {
    this.selectedTabIndex = 1;
  }

  goToCreateTemTab(): void {
    this.selectedTabIndex = 2;
  }

  //xuất excel
  exportReelToExcel(): void {
    if (this.reelDataList.length === 0) {
      this.snackBar.open("Chưa có dữ liệu reel để xuất!", "Đóng", {
        duration: 3000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      });
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(this.reelDataList);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reel Data");

    const fileName = `Reel_${new Date().getTime()}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }

  //nhap kho
  applyStorageUnitToAll(): void {
    const newStorage = (this.storageUnitHeaderValue ?? "").trim();
    const loaiSanPham = this.productionOrders?.[0]?.loaiSanPham;

    if (loaiSanPham === "Bán thành phẩm") {
      // cập nhật reelDataList (giữ reference)
      (this.reelDataList || []).forEach((item) => {
        item.storageUnit = newStorage;
      });

      // cập nhật reelGroups và filtered observable cho UI
      (this.reelGroups || []).forEach((group, idx) => {
        group.storageUnit = newStorage;
        // nếu dùng FormControl per-row, setValue ở đây (nếu có)
        if (
          (group as any)._storageControl &&
          typeof (group as any)._storageControl.setValue === "function"
        ) {
          (group as any)._storageControl.setValue(newStorage);
        }
        this.filteredStorageOptions[idx] = of<AreaOption[]>(
          this.storageOptions,
        );
      });

      this.snackBar.open(
        `Đã áp dụng Storage Unit "${newStorage}" cho ${this.reelDataList?.length ?? 0} tem`,
        "Đóng",
        {
          duration: 2000,
          panelClass: ["snackbar-success"],
        },
      );
    }

    // lưu ngay nếu bạn muốn auto-save
    this.saveCombined(this.maLenhSanXuatId);
  }

  async exportAllQRCodesPdf(): Promise<void> {
    const items = this.collectAllBoxSubItems();
    if (!items.length) {
      return;
    }

    const doc = new jsPDF({
      unit: "mm",
      format: "a4",
      orientation: "portrait",
      compress: true, //  bật nén PDF
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 8;

    const cols = 4;
    const rowsPerPage = 5;
    const itemsPerPage = cols * rowsPerPage;

    const gapX = 5;

    const contentWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;

    const cellWidth = (contentWidth - gapX * (cols - 1)) / cols;
    const cellHeight = usableHeight / rowsPerPage;

    const qrSize = Math.min(cellWidth, cellHeight * 0.65);

    const qtyFontSize = 18;
    const labelFontSize = 8;

    // --- helper: truncate text ---
    const truncateToWidth = (
      text: string,
      maxWidth: number,
      fontSize: number,
    ): string => {
      doc.setFontSize(fontSize);
      if (doc.getTextWidth(text) <= maxWidth) {
        return text;
      }

      let low = 0;
      let high = text.length;
      let best = "";
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        const candidate = text.slice(0, mid);
        if (doc.getTextWidth(candidate) <= maxWidth) {
          best = candidate;
          low = mid + 1;
        } else {
          high = mid;
        }
      }
      return best || text.slice(0, 1);
    };

    // --- helper: PNG -> JPEG để giảm size ---
    const pngToJpeg = (dataUrl: string, quality = 0.65): Promise<string> =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = dataUrl;
      });

    for (let i = 0; i < items.length; i++) {
      if (i > 0 && i % itemsPerPage === 0) {
        doc.addPage();
      }

      const indexInPage = i % itemsPerPage;
      const row = Math.floor(indexInPage / cols);
      const col = indexInPage % cols;

      const xCell = margin + col * (cellWidth + gapX);
      const yCell = margin + row * cellHeight;

      let dataUrl: string;
      try {
        const text = String(items[i].maThung ?? "");
        //  giảm kích thước QR gốc
        dataUrl = await (QRCode as any).toDataURL(text, {
          width: 280,
          margin: 1,
        });
      } catch (err) {
        console.warn("QR gen failed:", items[i], err);
        continue;
      }

      //  convert sang JPEG để giảm size PDF
      const jpegUrl = await pngToJpeg(dataUrl, 0.65);

      const xQR = xCell + (cellWidth - qrSize) / 2;
      const yQR = yCell + 4;

      doc.addImage(jpegUrl, "JPEG", xQR, yQR, qrSize, qrSize);

      const qtyRaw = String(items[i].soLuong ?? "");
      const labelRaw = String(items[i].maThung ?? "");

      // số lượng
      doc.setFontSize(qtyFontSize);
      const qtyWidth = doc.getTextWidth(qtyRaw);
      doc.text(qtyRaw, xCell + (cellWidth - qtyWidth) / 2, yQR + qrSize + 6);

      // mã thùng
      const truncatedLabel = truncateToWidth(
        labelRaw,
        cellWidth,
        labelFontSize,
      );
      doc.setFontSize(labelFontSize);
      const labelWidth = doc.getTextWidth(truncatedLabel);
      doc.text(
        truncatedLabel,
        xCell + (cellWidth - labelWidth) / 2,
        yQR + qrSize + 11,
      );
    }

    doc.save(`qr-all-boxes-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  // Mở dialog tạo thùng sản phẩm
  openCreateBoxDialog(): void {
    const firstOrder = this.productionOrders[0];
    if (!firstOrder) {
      console.warn("Không có productionOrder nào để tạo thùng/tem");
      return;
    }

    // chuẩn bị defaults ban đầu từ lastBtpForm (chuyển null -> undefined)
    let defaults: BoxFormData | undefined = this.lastBtpForm ?? undefined;

    // Nếu là Bán thành phẩm thì lấy record mới nhất từ this.details (đã load trong ngOnInit)
    if (firstOrder.loaiSanPham === "Bán thành phẩm") {
      const details = (this.details ?? []) as any[]; // details đã gán trong handleExistingWarehouseNote

      if (details.length > 0) {
        let latest: any = details[0];
        let latestDate = new Date(
          String(latest.created_at ?? latest.createdAt ?? ""),
        );
        for (let i = 1; i < details.length; i++) {
          const d = details[i];
          const dDate = new Date(String(d?.created_at ?? d?.createdAt ?? ""));
          if (!isNaN(dDate.getTime()) && dDate > latestDate) {
            latest = d;
            latestDate = dDate;
          }
        }
        const parsedMfg = this.parseApiDateToDate(latest?.manufacturing_date);
        // map chỉ các trường cần thiết, ép kiểu an toàn
        defaults = {
          // các field bắt buộc trong BoxFormData
          maSanPham:
            (latest?.sap_code as string) ?? firstOrder.tenHangHoa ?? "",
          soLuongTrongThung: Number(latest?.initial_quantity ?? 0),
          soLuongThung: 1,
          // các field BTP cần điền sẵn
          TPNK: (latest?.tp_nk as string) ?? "",
          rank: (latest?.rank as string) ?? "",
          mfg: parsedMfg ?? undefined,
          note: (latest?.note_2 as string) ?? "",
          comments: (latest?.comments as string) ?? "",
        } as BoxFormData;
      }
    }

    // chuẩn bị dialogData và mở dialog
    const dialogData: DialogData & { defaults?: BoxFormData } = {
      type: "box",
      maSanPham: firstOrder.tenHangHoa,
      woId: firstOrder.woId,
      loaiSanPham: firstOrder.loaiSanPham,
      defaults: defaults ?? undefined,
    };

    const dialogRef = this.dialog.open(CreateDialogComponent, {
      width: "750px",
      maxWidth: "100vw",
      data: dialogData,
      disableClose: false,
      autoFocus: true,
    });

    dialogRef.afterClosed().subscribe((result: DialogResult) => {
      if (result && result.type === "box") {
        const boxData = result.data as BoxFormData;

        if (dialogData.loaiSanPham === "Thành phẩm") {
          this.handleBoxCreation(boxData, dialogData.woId!);
        } else if (dialogData.loaiSanPham === "Bán thành phẩm") {
          this.handleTemBTPCreation(boxData, dialogData.woId!);
          this.lastBtpForm = boxData;
        }
      }
    });
  }

  // Mở dialog tạo pallet
  openCreatePalletDialog(): void {
    // Lấy tên sản phẩm từ productionOrders nếu có
    const tenSanPham = this.productionOrders?.[0]?.tenHangHoa ?? "";

    // Lấy defaults hiện có (lastPalletForm có thể null)
    let defaults: PalletFormData | undefined = this.lastPalletForm ?? undefined;

    // Nếu đã có pallet_infor_details (this.pallets) thì tìm bản ghi mới nhất
    const details = (this.pallets ?? []) as any[]; // this.pallets được gán trong handleExistingWarehouseNote

    if (details.length > 0) {
      // Tìm bản ghi mới nhất theo updated_at (hoặc updatedAt)
      let latest: any = details[0];
      let latestDate = new Date(
        String(latest.updated_at ?? latest.updatedAt ?? ""),
      );

      for (let i = 1; i < details.length; i++) {
        const d = details[i];
        const dDate = new Date(String(d?.updated_at ?? d?.updatedAt ?? ""));
        if (!isNaN(dDate.getTime()) && dDate > latestDate) {
          latest = d;
          latestDate = dDate;
        }
      }

      // Map các trường pallet_infor_details -> PalletFormData (chỉ các trường bạn cần)
      defaults = {
        // giữ các field bắt buộc/hiện có trong PalletFormData
        tenSanPham: tenSanPham,
        // map các trường cụ thể
        khachHang: (latest.customer_name as string) ?? "",
        poNumber: (latest.po_number as string) ?? "",
        dateCode: (latest.date_code as string) ?? "",
        qdsx: (latest.qdsx_no as string) ?? "",
        nguoiKiemTra: (latest.inspector_name as string) ?? undefined,
        ketQuaKiemTra: (latest.inspection_result as string) ?? undefined,
        note: (latest.note as string) ?? "",
        qtyPerBox: Number(
          latest.quantity_per_box ?? latest.num_box_config ?? 1,
        ),
        soLuongThungScan: Number(1),
        soLuongThungThucTe: Number(latest.num_box_actual ?? 1),
        soLuongPallet: Number(latest.num_box_config ?? 1),
        noSKU: (latest.item_no_sku as string) ?? "",
        // nếu PalletFormData có thêm trường khác, gán tương tự ở đây
      } as PalletFormData;
    }

    // Chuẩn bị dialogData và mở dialog
    const dialogData: DialogData & { defaults?: PalletFormData } = {
      type: "pallet",
      tenSanPham: tenSanPham,
      defaults: defaults ?? undefined,
    };

    const dialogRef = this.dialog.open(CreateDialogComponent, {
      width: "750px",
      maxWidth: "100vw",
      data: dialogData,
      disableClose: false,
      autoFocus: true,
    });

    dialogRef.afterClosed().subscribe((result: DialogResult) => {
      if (result && result.type === "pallet") {
        const palletData = result.data as PalletFormData;
        this.handlePalletCreation(palletData);
        this.lastPalletForm = palletData; // lưu cho lần mở sau
      }
    });
  }

  //detail pallet
  openPalletDetailDialog(pallet: PalletItem): void {
    const validReelIds: string[] = [];
    if (this.warehouseNoteInfo?.product_type === "Thành phẩm") {
      this.boxItems.forEach((box) => {
        (box.subItems || []).forEach((sub) => {
          if (sub.maThung && sub.maThung.trim()) {
            validReelIds.push(sub.maThung.trim());
          }
        });
      });
    } else {
      this.reelDataList.forEach((reel) => {
        if (reel.reelID && reel.reelID.trim()) {
          validReelIds.push(reel.reelID.trim());
        }
      });
    }

    const firstSub =
      pallet.subItems && pallet.subItems.length > 0 ? pallet.subItems[0] : null;

    // KHỞI TẠO các trường chỉ có trong PalletDetailData nếu PalletItem không có
    const singleDetail: PalletDetailData = {
      id: pallet.id,
      stt: pallet.stt ?? 1,
      tenSanPham: pallet.tenSanPham ?? "",
      noSKU: pallet.noSKU ?? "",
      createdAt: pallet.createdAt ?? "",
      tongPallet: pallet.tongPallet ?? 1,
      tongSlSp: pallet.tongSlSp ?? 0,
      tongSoThung: firstSub?.tongSoThung ?? pallet.tongSoThung ?? 0,
      thungScan: firstSub?.thungScan ?? pallet.thungScan ?? 1,
      serialPallet: firstSub?.maPallet ?? (pallet as any).serialPallet ?? "",
      khachHang: pallet.khachHang ?? "",
      poNumber: pallet.poNumber ?? "",
      dateCode: pallet.dateCode ?? "",
      qdsx: pallet.qdsx ?? "",
      note: pallet.note ?? "",
      nguoiKiemTra: pallet.nguoiKiemTra ?? "",
      ketQuaKiemTra: pallet.ketQuaKiemTra ?? "",
      branch: pallet.nganh ?? this.productionOrders?.[0]?.nganh ?? "",
      team: pallet.to ?? this.productionOrders?.[0]?.to ?? "",
      maLenhSanXuatId: pallet.maLenhSanXuatId ?? this.maLenhSanXuatId,
      validReelIds: validReelIds,
      // KHỞI TẠO mặc định cho tiến độ / scanned list
      tienDoScan: (pallet as any).tienDoScan ?? 0,
      scannedBoxes: (pallet as any).scannedBoxes ?? [],
      printStatus: (pallet as any).trangThaiIn ?? false,
      boxItems:
        this.warehouseNoteInfo?.product_type === "Thành phẩm"
          ? this.boxItems
          : this.reelDataList,

      thuTuPallet: pallet.thuTuPallet ?? 1,
      productType: this.warehouseNoteInfo?.product_type ?? "Thành phẩm",
      version: this.warehouseNoteInfo?.version ?? "",
      maSAP: this.warehouseNoteInfo?.sap_code ?? pallet.tenSanPham ?? "",
      woId: this.warehouseNoteInfo?.work_order_code ?? "",
      erpWo: this.warehouseNoteInfo?.work_order_code ?? "",
      maLenhSanXuat: this.warehouseNoteInfo?.ma_lenh_san_xuat ?? "",
      subItems: pallet.subItems ?? [],
    };

    const dialogData: MultiPalletDialogData = {
      mode: "single",
      singleData: singleDetail,
      poCounters: this.poCounters,
    };

    const dialogRef = this.dialog.open(PalletDetailDialogComponent, {
      width: "1200px",
      maxWidth: "100vw",
      maxHeight: "90vh",
      data: dialogData,
      disableClose: false,
      autoFocus: false,
    });
    const detailInstance = dialogRef.componentInstance;
    dialogRef.afterClosed().subscribe((result) => {
      console.log("Dialog closed with result:", result);

      // Đã in trong dialog → tải lại từ server để cập nhật trạng thái in
      if (detailInstance.hasPrinted) {
        this.reloadData();
        return;
      }

      if (!result) {
        console.log("Dialog closed without changes");
        return;
      }

      // Nếu không có cập nhật gì thì thôi
      if (!(result.updated || result.deleted)) {
        console.log("No update/delete flags in result, nothing to do.");
        return;
      }

      console.log("Processing updates:", {
        deleted: result.deletedCount ?? 0,
        remaining: result.remainingCount,
        allDeleted: result.allDeleted,
      });

      // 1) Trường hợp xóa hết cả nhóm pallet
      if (result.allDeleted) {
        const palletIndex = this.palletItems.findIndex(
          (p) => p.id === pallet.id,
        );
        if (palletIndex > -1) {
          this.palletItems.splice(palletIndex, 1);
          console.log(`Removed pallet group at index ${palletIndex}`);
        }
        // cập nhật STT
        this.palletItems = this.palletItems.map((p, idx) => ({
          ...p,
          stt: idx + 1,
        }));
        this.snackBar.open(
          "Đã xóa tất cả pallet. Đang tải lại dữ liệu...",
          "Đóng",
          { duration: 2000 },
        );
        this.reloadData();
        this.computePalletSummary();
        return;
      }

      // 2) Trường hợp backend trả remainingSources (cập nhật chi tiết từ server)
      if (
        Array.isArray(result.remainingSources) &&
        result.remainingSources.length > 0
      ) {
        const palletIndex = this.palletItems.findIndex(
          (p) => p.id === pallet.id,
        );
        if (palletIndex === -1) {
          console.warn("Pallet not found in palletItems");
        } else {
          const updatedPallet = result.remainingSources[0];
          console.log("remainingSources[0]:", updatedPallet);

          // Map subItems giống cấu trúc FE
          const newSubItems = (updatedPallet.subItems || []).map(
            (sub: any, idx: number) => ({
              id: sub.id,
              stt: idx + 1,
              maPallet: sub.maPallet || sub.serialPallet,
              tongSoThung: Number(sub.tongSoThung ?? 0),
              thungScan: Number(sub.thungScan ?? 1),
              qrCode: sub.qrCode || sub.maPallet,
              tienDoScan: Number(sub.tienDoScan ?? 0),
              sucChua: `${Number(sub.tongSoThung ?? 0)} thùng`,
              scannedBoxes: sub.scannedBoxes || [],
              createdAt: sub.createdAt,
              wmsSent: sub.wmsSent || false,
              thuTuPallet: sub.thuTuPallet ?? idx + 1,
            }),
          );

          // Tính lại tổng từ subItems (FE đảm bảo đúng dù backend trả không nhất quán)
          const newTongPallet = newSubItems.length;
          const newTongSoThung = newSubItems.reduce(
            (sum: number, s: any) => sum + (Number(s.tongSoThung) || 0),
            0,
          );

          // Tạo object pallet mới và thay thế phần tử trong mảng
          const newPalletObj = {
            ...this.palletItems[palletIndex],
            subItems: newSubItems,
            tongPallet: newTongPallet,
            tongSoThung: newTongSoThung,
          };

          this.palletItems = [
            ...this.palletItems.slice(0, palletIndex),
            newPalletObj,
            ...this.palletItems.slice(palletIndex + 1),
          ];

          // Cập nhật STT và summary
          this.palletItems = this.palletItems.map((p, idx) => ({
            ...p,
            stt: idx + 1,
          }));
          this.computePalletSummary();
          try {
            this.cdr.detectChanges();
          } catch (e) {
            /* ignore if not available */
          }

          this.snackBar.open(
            `✓ Đã cập nhật. Còn lại ${result.remainingCount} pallet`,
            "Đóng",
            { duration: 2000 },
          );
        }
        return;
      }

      // 3) Trường hợp remainingSources tồn tại nhưng rỗng (Array(0)) OR backend không trả remainingSources
      //    => cố gắng cập nhật FE dựa trên deletedIds / deletedSerials nếu dialog trả về,
      //    nếu không có thông tin chi tiết thì fallback reloadData().

      // Tìm index pallet hiện tại
      const palletIndex = this.palletItems.findIndex((p) => p.id === pallet.id);

      // Nếu dialog trả về danh sách id pallet con đã xóa (recommended)
      const deletedIds: number[] = Array.isArray(result.deletedIds)
        ? result.deletedIds
        : [];
      const deletedSerials: string[] = Array.isArray(result.deletedSerials)
        ? result.deletedSerials
        : [];

      if (
        palletIndex > -1 &&
        (deletedIds.length > 0 || deletedSerials.length > 0)
      ) {
        // Xóa subItems theo id hoặc theo serial
        let currentSubItems = this.palletItems[palletIndex].subItems || [];

        if (deletedIds.length > 0) {
          currentSubItems = currentSubItems.filter(
            (s: any) => !deletedIds.includes(s.id),
          );
        } else if (deletedSerials.length > 0) {
          const normalizedDeleted = deletedSerials.map((x: string) =>
            (x || "").toString().trim(),
          );
          currentSubItems = currentSubItems.filter(
            (s: any) =>
              !normalizedDeleted.includes(
                (s.maPallet || s.qrCode || "").toString().trim(),
              ),
          );
        }

        // Tạo subItems mới với stt cập nhật
        const newSubItems = currentSubItems.map(
          (sub: PalletBoxItem, idx: number) => ({
            ...sub,
            stt: idx + 1,
          }),
        );

        // Tính lại tổng
        const newTongPallet = newSubItems.length;
        const newTongSoThung = newSubItems.reduce(
          (sum: number, s: any) => sum + (Number(s.tongSoThung) || 0),
          0,
        );

        // Thay thế pallet object
        const newPalletObj = {
          ...this.palletItems[palletIndex],
          subItems: newSubItems,
          tongPallet: newTongPallet,
          tongSoThung: newTongSoThung,
        };

        this.palletItems = [
          ...this.palletItems.slice(0, palletIndex),
          newPalletObj,
          ...this.palletItems.slice(palletIndex + 1),
        ];

        // Cập nhật STT và summary
        this.palletItems = this.palletItems.map((p, idx) => ({
          ...p,
          stt: idx + 1,
        }));
        this.computePalletSummary();
        try {
          this.cdr.detectChanges();
        } catch (e) {
          /* ignore */
        }

        this.snackBar.open(
          `✓ Đã cập nhật. Còn lại ${result.remainingCount} pallet`,
          "Đóng",
          { duration: 2000 },
        );
        return;
      }

      // 4) Nếu không có remainingSources và không có deletedIds/deletedSerials => fallback reload
      console.warn(
        "No remainingSources and no deletedIds/deletedSerials returned by dialog. Falling back to reloadData().",
      );
      this.reloadData();
      this.computePalletSummary();
      this.snackBar.open("Đã cập nhật (tải lại dữ liệu).", "Đóng", {
        duration: 2000,
      });
    });
  }

  // Method mở dialog chi tiết thùng
  openBoxDetailDialog(box: BoxItem): void {
    // Nếu bạn có this.reelDataList (ReelData[]), dùng nó để enrich
    const reelMap = new Map<string, ReelData>();
    (this.reelDataList || []).forEach((r) => {
      if (r.reelID) {
        reelMap.set(String(r.reelID), r);
      }
    });

    // Map subItems (có thể chỉ có maThung, soLuong, qrCode)
    const enrichedSubItems: BoxSubItem[] = (box.subItems || []).map(
      (s: any, idx: number) => {
        const key = String(s.maThung ?? s.reelID ?? s.reel_id ?? "");
        const reel = reelMap.get(key);
        return {
          stt: s.stt ?? idx + 1,
          id: reel?.id,
          maThung: key,
          soLuong: Number(s.soLuong ?? s.initialQuantity ?? 0),
          qrCode: s.qrCode ?? s.qr_code ?? reel?.qrCode ?? reel?.qrCode ?? "",
          // merge fields from reel if present
          reelID: reel?.reelID ?? key,
          partNumber: reel?.partNumber ?? s.partNumber ?? "",
          initialQuantity: reel?.initialQuantity ?? Number(s.soLuong ?? 0),
          manufacturingDate:
            reel?.manufacturingDate ?? s.manufacturingDate ?? "",
          expirationDate: reel?.expirationDate ?? s.expirationDate ?? "",
          userData1: reel?.userData1 ?? s.userData1 ?? "",
          userData2: reel?.userData2 ?? s.userData2 ?? "",
          userData3: reel?.userData3 ?? s.userData3 ?? "",
          userData4: reel?.userData4 ?? s.userData4 ?? "",
          userData5: reel?.userData5 ?? s.userData5 ?? "",
          vendor: reel?.vendor ?? s.vendor ?? box.vendor ?? "RD",
          storageUnit: reel?.storageUnit ?? s.storageUnit ?? box.kho ?? "",
          TPNK: reel?.TPNK ?? s.TPNK ?? "",
          rank: reel?.rank ?? s.rank ?? "",
          note: reel?.note ?? s.note ?? "",
          comments: reel?.comments ?? s.comments ?? "",
          qrCodeFull: reel?.qrCode ?? s.qrCode ?? "",
          printStatus: reel?.printStatus ?? false,
        } as BoxSubItem;
      },
    );

    const dialogData: BoxDetailData = {
      stt: box.stt,
      maSanPham: box.maSanPham,
      lotNumber: box.lotNumber,
      vendor: box.vendor,
      tenSanPham: box.tenSanPham,
      soLuongThung: box.soLuongThung,
      soLuongSp: box.soLuongSp,
      soLuongTrongThung: box.soLuongTrongThung,
      kho: box.kho,
      ghiChu: box.ghiChu,
      serialBox: box.serialBox,
      // truyền enrichedSubItems thay vì raw subItems
      subItems: enrichedSubItems,
      isBtp: this.productionOrders?.[0]?.loaiSanPham === "Bán thành phẩm",
      productionOrders: this.productionOrders ?? [],
      po: this.productionOrders?.[0] ?? null,
    };

    this.dialog.open(DetailBoxDialogComponent, {
      width: "900px",
      maxWidth: "100vw",
      maxHeight: "90vh",
      data: dialogData,
      disableClose: false,
      autoFocus: false,
    });
  }

  openGroupDetailDialog(group: ReelGroup): void {
    const box: BoxItem = {
      stt: group.stt,
      id: undefined,
      maSanPham: group.sapCode ?? "",
      lotNumber: group.lot ?? "",
      vendor: group.vendor ?? "",
      version: this.productionOrders?.[0]?.version ?? "",
      tenSanPham: group.tenSanPham ?? "",
      soLuongThung: group.soLuongThung ?? group.subItems?.length ?? 0,
      soLuongSp:
        group.soLuongSp ??
        group.subItems?.reduce((s, si) => s + (si.initialQuantity ?? 0), 0),
      soLuongTrongThung: group.soLuongThung
        ? Math.round((group.soLuongSp ?? 0) / group.soLuongThung)
        : 0,
      ghiChu: group.comments ?? "",
      kho: group.storageUnit ?? "",
      trangThaiIn: false,
      serialBox: "",
      subItems: (group.subItems || []).map((si, idx) => ({
        id: si.id,
        stt: idx + 1,
        maThung: si.reelID ?? "",
        soLuong: si.initialQuantity ?? 0,
        qrCode: si.qrCode ?? "", // <-- đảm bảo lấy qr_code
        note: si.note ?? si.comments ?? "",
        createdAt: si.createdAt ?? group.reelGroupCreatedAt,
      })) as BoxSubItem[],
      createdAt: group.reelGroupCreatedAt,
    };

    this.openBoxDetailDialog(box);
  }

  openPackagePalletDialog(): void {
    const validReelIds: string[] = [];
    if (this.warehouseNoteInfo?.product_type === "Thành phẩm") {
      this.boxItems.forEach((box) => {
        (box.subItems || []).forEach((sub) => {
          if (sub.maThung && sub.maThung.trim()) {
            validReelIds.push(sub.maThung.trim());
          }
        });
      });
    } else if (this.warehouseNoteInfo?.product_type === "Bán thành phẩm") {
      this.reelDataList.forEach((r) => {
        if (r.reelID && r.reelID.trim()) {
          validReelIds.push(r.reelID.trim());
        }
      });
    }

    const allPallets: PalletDetailData[] = this.palletItems.reduce(
      (acc: PalletDetailData[], pallet: PalletItem, parentIndex: number) => {
        const subData = pallet.subItems.map(
          (sub: PalletBoxItem, index: number) => ({
            // id từng pallet (pallet-infor-detail): dùng để in / cập nhật trạng thái in / xoá
            id: sub.id ?? pallet.id,
            stt: index + 1,
            tenSanPham: pallet.tenSanPham,
            noSKU: pallet.noSKU,
            createdAt: pallet.createdAt,
            tongPallet: 1,
            tongSlSp: pallet.tongSlSp,
            tongSoThung: sub.tongSoThung ?? 0,
            thungScan: sub.thungScan ?? 1,
            serialPallet: sub.maPallet,
            khachHang: pallet.khachHang,
            poNumber: pallet.poNumber,
            dateCode: pallet.dateCode,
            qdsx: pallet.qdsx,
            note: pallet.note,
            nguoiKiemTra: pallet.nguoiKiemTra,
            ketQuaKiemTra: pallet.ketQuaKiemTra,
            branch: pallet.nganh ?? this.productionOrders[0]?.nganh ?? "",
            team: pallet.to ?? this.productionOrders[0]?.to ?? "",
            maLenhSanXuatId: pallet.maLenhSanXuatId,
            validReelIds: validReelIds,
            tienDoScan: 0,
            scannedBoxes: [],
            printStatus: sub.printStatus ?? pallet.trangThaiIn,
            parentPalletIndex: parentIndex,
            boxItems:
              this.warehouseNoteInfo?.product_type === "Bán thành phẩm"
                ? this.reelDataList
                : this.boxItems,
            thuTuPallet: sub.thuTuPallet ?? 1,
            productType: this.warehouseNoteInfo?.product_type ?? "Thành phẩm",
            version: this.warehouseNoteInfo?.version ?? "",
            maSAP: this.warehouseNoteInfo?.sap_code ?? pallet.tenSanPham ?? "",
            woId: this.warehouseNoteInfo?.work_order_code ?? "",
            erpWo: this.warehouseNoteInfo?.work_order_code ?? "",
            maLenhSanXuat: this.warehouseNoteInfo?.ma_lenh_san_xuat ?? "",
          }),
        );
        return acc.concat(subData);
      },
      [],
    );

    this.snackBar.open("Đang tải tiến độ scan...", "", { duration: 0 });

    // Đợi Promise hoàn tất và nhận kết quả
    this.loadAllPalletProgressAsync(allPallets).then((updatedPallets) => {
      this.snackBar.dismiss();

      // Log sau khi đã update xong
      // console.log("Đã load xong tiến độ:");
      updatedPallets.forEach((p) => {
        console.log(
          `  ${p.serialPallet}: ${p.tienDoScan}/${p.tongSoThung} (${p.scannedBoxes?.length || 0} boxes)`,
        );
      });

      const dialogData: MultiPalletDialogData = {
        mode: "multiple",
        multipleData: updatedPallets, // Dùng updatedPallets thay vì allPallets
        boxItems:
          this.warehouseNoteInfo?.product_type === "Bán thành phẩm"
            ? this.reelDataList
            : this.boxItems,
      };

      const dialogRef = this.dialog.open(PalletDetailDialogComponent, {
        width: "1200px",
        maxWidth: "100vw",
        maxHeight: "900px",
        data: dialogData,
        disableClose: true,
        autoFocus: true,
      });

      const detailInstance = dialogRef.componentInstance;
      dialogRef.afterClosed().subscribe((result) => {
        if (result) {
          // console.log("Package completed:", result);
          this.handlePackageComplete(result);
        }
        if (detailInstance.hasPrinted) {
          this.reloadData();
        }
      });
    });
  }

  isBoxScannedIntoPallet(box: BoxItem): boolean {
    const boxSerials = new Set<string>();

    if (box.serialBox?.trim()) {
      boxSerials.add(box.serialBox.trim());
    }
    (box.subItems ?? []).forEach((sub) => {
      if (sub.maThung?.trim()) {
        boxSerials.add(sub.maThung.trim());
      }
    });

    return (this.mappings ?? []).some(
      (m: any) =>
        m.status === 1 && boxSerials.has(String(m.serial_box ?? "").trim()),
    );
  }

  //lay thong tin tao bang tao tem
  generateReelData(): void {
    if (this.productionOrders.length === 0) {
      this.snackBar.open("Chưa có thông tin lệnh sản xuất!", "Đóng", {
        duration: 3000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      });
      return;
    }

    if (this.boxItems.length === 0) {
      this.snackBar.open("Chưa có thông tin thùng!", "Đóng", {
        duration: 3000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      });
      return;
    }

    this.reelDataList = [];
    const now = new Date();
    let counter = 1;

    // Lấy thông tin từ production order
    const productionOrder = this.productionOrders[0];

    // Lặp qua từng box để tạo reel data
    this.boxItems.forEach((box) => {
      // Tạo số lượng reel dựa vào soLuongThung
      for (let i = 0; i < box.soLuongThung; i++) {
        const reelID = this.generateReelID(now, productionOrder.maSAP, counter);

        const reelData: ReelData = {
          // Dữ liệu có từ 2 bảng
          reelID: reelID,
          partNumber: ``,
          vendor: box.vendor || "",
          lot: box.lotNumber || "",
          userData5: productionOrder.maLenhSanXuat || "",
          initialQuantity: box.soLuongTrongThung || 0,
          sapCode: productionOrder.maSAP || "",
          trangThai: "Active",
          storageUnit: box.kho || "",
          comments: box.ghiChu || "",

          // Dữ liệu để trống (chưa có từ 2 bảng)
          userData1: box.soLuongSp.toString() || "0",
          userData2: "",
          userData3: box.tenSanPham || "",
          userData4: productionOrder.maSAP || "",
          msdLevel: "1",
          msdInitialFloorTime: "",
          spMaterialName: "",
          msdBagSealDate: "",
          marketUsage: "",
          quantityOverride: "",
          shelfTime: "",
          warningLimit: "",
          maximumLimit: "",
          warmupTime: "",
          subStorageUnit: "",
          locationOverride: "",
          expirationDate: (() => {
            const d = new Date();
            return `${d.getFullYear() + 2}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
          })(),
          manufacturingDate: new Date()
            .toISOString()
            .split("T")[0]
            .replace(/-/g, ""),
          partClass: "",
        };

        this.reelDataList.push(reelData);
        counter++;
      }
    });

    console.log(`Đã tạo ${this.reelDataList.length} reel items`);
    this.goToCreateTemTab();
  }

  //xoa BTP
  deleteReelGroup(index: number): void {
    // console.log('deleteReelGroup called with param=', param);
    const group = Array.isArray(this.reelGroups)
      ? this.reelGroups[index]
      : undefined;
    if (!group) {
      console.warn("deleteReelGroup: Không tìm thấy group tại index=", index);
      this.snackBar.open("Không tìm thấy nhóm để xóa.", "Đóng", {
        duration: 3000,
        panelClass: ["snackbar-error"],
      });
      return;
    }

    const displayName =
      group.tenSanPham ?? group.partNumber ?? `Group ${group.stt}`;
    const subCount = Array.isArray(group.subItems) ? group.subItems.length : 0;

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "520px",
      data: {
        title: "Xác nhận xóa nhóm Bán thành phẩm",
        message: `Bạn có chắc muốn xóa nhóm "${displayName}" gồm ${subCount} reel?\n\nHành động này không thể hoàn tác!`,
        confirmText: "Xóa",
        cancelText: "Hủy",
        type: "danger",
      } as ConfirmDialogData,
      disableClose: false,
    });

    dialogRef.afterClosed().subscribe((confirmed: boolean): void => {
      if (!confirmed) {
        return;
      }

      // Log để debug
      console.log("deleteReelGroup: group.subItems =", group.subItems);

      // Lấy subItems đã có id numeric (đã lưu DB)
      const subs: any[] = Array.isArray(group.subItems) ? group.subItems : [];
      const subsWithId = subs.filter(
        (s: any) => s && s.id !== undefined && s.id !== null,
      );
      console.log("deleteReelGroup: subsWithId =", subsWithId);

      if (subsWithId.length > 0) {
        const deletePromises: Promise<void>[] = subsWithId.map(
          (sub: any) =>
            new Promise<void>((resolve, reject) => {
              const idToDelete = sub.id;
              if (!idToDelete) {
                resolve();
                return;
              }
              console.log(
                "deleteReelGroup: calling deleteBoxDetail id=",
                idToDelete,
              );
              this.planningService.deleteBoxDetail(idToDelete).subscribe({
                next: () => {
                  console.log(`Đã xóa reel detail ID ${idToDelete} khỏi DB`);
                  resolve();
                },
                error: (err) => {
                  console.error(`Lỗi xóa reel detail ID ${idToDelete}:`, err);
                  reject(err);
                },
              });
            }),
        );

        Promise.all(deletePromises)
          .then(async () => {
            // Sau khi xóa DB xong: refresh từ server để đồng bộ
            try {
              if (this.maLenhSanXuatId) {
                const resp = await firstValueFrom(
                  this.planningService.findWarehouseNoteWithChildren(
                    this.maLenhSanXuatId,
                  ),
                );
                const body = (resp && (resp.body ?? resp)) as any;
                this.details = body?.warehouse_note_info_details ?? [];
                this.reelGroups = this.mapDetailsToReelData(this.details || []);
                this.initCheckboxSelection();
                this.reelDataList = this.buildReelDataListFromDetails(
                  this.details || [],
                );
                this.reelGroups = [...this.reelGroups];
                this.reelDataList = [...this.reelDataList];
                this.cdr.detectChanges();
              } else {
                // fallback: remove local
                const firstReelId =
                  subsWithId[0]?.reelID ?? subsWithId[0]?.reel_id;
                if (firstReelId) {
                  this.details = (this.details || []).filter(
                    (d: any) => d.reel_id !== firstReelId,
                  );
                  this.reelGroups = this.mapDetailsToReelData(
                    this.details || [],
                  );
                  this.initCheckboxSelection();
                  this.reelDataList = (this.reelDataList || []).filter(
                    (r: any) => r.reelID !== firstReelId,
                  );
                } else {
                  this.reelGroups.splice(index, 1);
                  if (
                    Array.isArray(this.reelDataList) &&
                    this.reelDataList.length > index
                  ) {
                    this.reelDataList.splice(index, 1);
                  }
                }
              }
            } catch (err) {
              console.warn(
                "deleteReelGroup: refresh failed, fallback local removal",
                err,
              );
              this.reelGroups.splice(index, 1);
              if (
                Array.isArray(this.reelDataList) &&
                this.reelDataList.length > index
              ) {
                this.reelDataList.splice(index, 1);
              }
              const firstSubReelId =
                subsWithId[0]?.reelID ?? subsWithId[0]?.reel_id;
              if (firstSubReelId) {
                this.details = (this.details || []).filter(
                  (d: any) => d.reel_id !== firstSubReelId,
                );
              }
            }

            try {
              this.computeBoxSummary();
            } catch {
              /* ignore */
            }
            try {
              this.saveWarehouseNotes();
            } catch {
              /* ignore */
            }
            try {
              this.cdr.detectChanges();
            } catch {
              /* ignore */
            }

            this.snackBar.open(
              "Đã xóa nhóm Bán thành phẩm khỏi cơ sở dữ liệu",
              "Đóng",
              { duration: 3000, panelClass: ["snackbar-success"] },
            );
          })
          .catch((err) => {
            console.error("Lỗi khi xóa nhóm Bán thành phẩm:", err);
            this.snackBar.open("Lỗi khi xóa nhóm khỏi cơ sở dữ liệu", "Đóng", {
              duration: 4000,
              panelClass: ["snackbar-error"],
            });
          });
      } else {
        // Chưa lưu DB → xóa trực tiếp FE
        if (
          Array.isArray(this.reelGroups) &&
          index >= 0 &&
          index < this.reelGroups.length
        ) {
          this.reelGroups.splice(index, 1);
        }
        if (
          Array.isArray(this.reelDataList) &&
          index >= 0 &&
          index < this.reelDataList.length
        ) {
          this.reelDataList.splice(index, 1);
        }
        const firstSubReelId = subs[0]?.reelID ?? subs[0]?.reel_id;
        if (firstSubReelId) {
          this.details = (this.details || []).filter(
            (d: any) => d.reel_id !== firstSubReelId,
          );
        }

        try {
          this.computeBoxSummary();
        } catch {
          /* ignore */
        }
        try {
          this.saveWarehouseNotes();
        } catch {
          /* ignore */
        }
        try {
          this.cdr.detectChanges();
        } catch {
          /* ignore */
        }

        this.snackBar.open("Đã xóa nhóm Bán thành phẩm", "Đóng", {
          duration: 2000,
        });
      }
    });
  }

  //lưu bảng 1
  saveWarehouseNotes(): void {
    const currentUser = this.accountService.isAuthenticated()
      ? this.accountService["userIdentity"]?.login
      : "unknown";

    this.productionOrders.forEach((order) => {
      if (!order.maKhoNhap || order.maKhoNhap.trim() === "") {
        this.snackBar.open("Vui lòng chọn mã kho nhập trước khi lưu!", "Đóng", {
          duration: 4000,
          panelClass: ["snackbar-error"],
        });
        return;
      }

      let request$;

      if (order.id) {
        // payload cho update chỉ gửi các field cần thay đổi
        const updatePayload = {
          storage_code: order.maKhoNhap,
          total_quantity: order.tongSoLuong,
          time_update: new Date().toISOString(),
        };

        request$ = this.planningService.updateWarehouseNote(
          order.id,
          updatePayload,
        );
      } else {
        // payload cho create gửi đầy đủ
        const createPayload: WarehouseNotePayload = {
          ma_lenh_san_xuat: order.maLenhSanXuat,
          sap_code: order.maSAP,
          sap_name: order.tenHangHoa,
          work_order_code: order.maWO,
          version: order.version,
          storage_code: order.maKhoNhap,
          total_quantity: order.tongSoLuong,
          create_by: currentUser ?? "",
          trang_thai: order.trangThai,
          group_name: order.to,
          lot_number: order.lotNumber,
          comment_2: "",
          approver_by: currentUser ?? "",
          branch: order.nganh,
          product_type: order.loaiSanPham,
          destination_warehouse: 1,
        };

        request$ = this.planningService.createWarehouseNote(createPayload);
      }

      request$.subscribe({
        next: (res) => {
          const newId = res.warehouse_note_info?.id ?? res.id ?? order.id;

          console.log("Full response:", res);
          console.log("Extracted ID:", newId);

          const storageCodeFromRes =
            res.warehouse_note_info?.storage_code ?? res.storage_code ?? null;

          if (storageCodeFromRes) {
            this.currentStorageCode = String(storageCodeFromRes);
            console.log("Saved currentStorageCode =", this.currentStorageCode);

            order.maKhoNhap = this.currentStorageCode;
          }

          this.maLenhSanXuatId = newId;
          order.id = newId;

          console.log("maLenhSanXuatId updated to:", this.maLenhSanXuatId);

          this.snackBar.open(`Lưu thành công!`, "Đóng", {
            duration: 3000,
            panelClass: ["snackbar-success"],
          });

          this.isUnsaved = false;
          this.router.navigate([`/warehouse-note-infos/${newId}/add-new`]);
        },
        error: (err) => {
          console.error("Lỗi khi lưu:", err);
          this.snackBar.open(`Lưu thất bại!`, "Đóng", {
            duration: 4000,
            panelClass: ["snackbar-error"],
          });
        },
      });
    });
  }
  showUnsavedWarning(): void {
    this.snackBar.open(
      "Vui lòng lưu ghi chú kho trước khi thực hiện thao tác này",
      "Đóng",
      { duration: 3000, panelClass: ["snackbar-warning"] },
    );
  }
  // Xóa Box
  deleteBox(index: number): void {
    const box = this.boxItems[index];
    if (this.isBoxScannedIntoPallet(box)) {
      this.snackBar.open(
        "Thùng này đã được scan vào pallet, không thể xóa",
        "Đóng",
        { duration: 3000, panelClass: ["snackbar-error"] },
      );
      return;
    }

    // ===== MỞ CONFIRM DIALOG =====
    const dialogData: ConfirmDialogData = {
      title: "Xác nhận xóa thùng",
      message: `Bạn có chắc muốn xóa thùng "${box.maSanPham}" với ${box.subItems.length} thùng con?\n\nHành động này không thể hoàn tác!`,
      confirmText: "Xóa",
      cancelText: "Hủy",
      type: "danger",
    };

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "500px",
      data: dialogData,
      disableClose: false,
    });

    dialogRef.afterClosed().subscribe((confirmed: boolean) => {
      if (!confirmed) {
        return; // User clicked "Hủy"
      }

      // ===== USER CONFIRMED → PROCEED WITH DELETE =====

      // Check nếu có subItems với ID (đã lưu DB)
      const subItemsWithId = box.subItems.filter((sub) => sub.id);

      if (subItemsWithId.length > 0) {
        // ===== XÓA TRONG DB =====
        const deletePromises: Promise<void>[] = [];

        subItemsWithId.forEach((subItem) => {
          const promise = new Promise<void>((resolve, reject) => {
            this.planningService.deleteBoxDetail(subItem.id!).subscribe({
              next: () => {
                console.log(`Đã xóa box detail ID ${subItem.id} khỏi DB`);
                this.computeBoxSummary();
                resolve();
              },
              error: (err) => {
                console.error(`Lỗi xóa box detail ID ${subItem.id}:`, err);
                reject(err);
              },
            });
          });
          deletePromises.push(promise);
        });

        // Đợi tất cả API xóa hoàn thành
        Promise.all(deletePromises)
          .then(() => {
            // Xóa khỏi FE sau khi xóa DB thành công
            this.removeBoxFromFE(index);
            this.computeBoxSummary();
            this.saveWarehouseNotes();

            this.snackBar.open("Đã xóa thùng khỏi cơ sở dữ liệu", "Đóng", {
              duration: 3000,
              panelClass: ["snackbar-success"],
            });
          })
          .catch((err) => {
            console.error("Lỗi khi xóa box:", err);
            this.snackBar.open("Lỗi khi xóa thùng khỏi cơ sở dữ liệu", "Đóng", {
              duration: 4000,
              panelClass: ["snackbar-error"],
            });
          });
      } else {
        // ===== CHƯA LƯU DB → XÓA TRỰC TIẾP FE =====
        this.removeBoxFromFE(index);

        this.snackBar.open("Đã xóa thùng", "Đóng", {
          duration: 2000,
        });
        this.computeBoxSummary();
        this.saveWarehouseNotes();
      }
    });
  }

  // Xóa Pallet
  deletePallet(palletItem: PalletItem, subIndex?: number): void {
    // ===== CASE 1: XÓA PALLET CON CỤ THỂ =====
    if (subIndex !== undefined) {
      const palletSub = palletItem.subItems[subIndex];

      // ===== MỞ CONFIRM DIALOG =====
      const dialogData: ConfirmDialogData = {
        title: "Xác nhận xóa pallet",
        message: `Bạn có chắc muốn xóa pallet "${palletSub.maPallet}"?\n\nHành động này không thể hoàn tác!`,
        confirmText: "Xóa",
        cancelText: "Hủy",
        type: "danger",
      };

      const dialogRef = this.dialog.open(ConfirmDialogComponent, {
        width: "500px",
        data: dialogData,
      });

      dialogRef.afterClosed().subscribe((confirmed: boolean) => {
        if (!confirmed) {
          return;
        }

        // ===== USER CONFIRMED =====
        if (palletSub.id) {
          // Đã lưu DB → gọi API
          this.planningService.deletePalletDetail(palletSub.id).subscribe({
            next: () => {
              this.removePalletSubFromFE(palletItem, subIndex);
              this.computePalletSummary();

              this.snackBar.open("Đã xóa pallet khỏi cơ sở dữ liệu", "Đóng", {
                duration: 3000,
                panelClass: ["snackbar-success"],
              });
            },
            error: (err) => {
              console.error("Lỗi xóa pallet:", err);
              this.snackBar.open(
                "Lỗi khi xóa pallet khỏi cơ sở dữ liệu",
                "Đóng",
                {
                  duration: 4000,
                  panelClass: ["snackbar-error"],
                },
              );
            },
          });
        } else {
          // Chưa lưu DB → xóa trực tiếp FE
          this.removePalletSubFromFE(palletItem, subIndex);
          this.computePalletSummary();

          this.snackBar.open("Đã xóa pallet", "Đóng", {
            duration: 2000,
          });
        }
      });
    }
    // ===== CASE 2: XÓA TOÀN BỘ PALLET GROUP =====
    else {
      const dialogData: ConfirmDialogData = {
        title: "Xác nhận xóa tất cả pallet",
        message: `Bạn có chắc muốn xóa tất cả ${palletItem.subItems.length} pallet?\n\nHành động này không thể hoàn tác!`,
        confirmText: "Xóa tất cả",
        cancelText: "Hủy",
        type: "danger",
      };

      const dialogRef = this.dialog.open(ConfirmDialogComponent, {
        width: "500px",
        data: dialogData,
      });

      dialogRef.afterClosed().subscribe((confirmed: boolean) => {
        if (!confirmed) {
          return;
        }

        // ===== XÓA TẤT CẢ PALLET CON =====
        const deletePromises: Promise<void>[] = [];

        palletItem.subItems.forEach((sub) => {
          if (sub.id) {
            const promise = new Promise<void>((resolve, reject) => {
              this.planningService.deletePalletDetail(sub.id!).subscribe({
                next: () => {
                  console.log(`Đã xóa pallet detail ID ${sub.id} khỏi DB`);
                  this.computePalletSummary();
                  resolve();
                },
                error: (err) => {
                  console.error(`Lỗi xóa pallet detail ID ${sub.id}:`, err);
                  reject(err);
                },
              });
            });
            deletePromises.push(promise);
          }
        });

        if (deletePromises.length > 0) {
          Promise.all(deletePromises)
            .then(() => {
              this.removePalletGroupFromFE(palletItem);
              this.computePalletSummary();

              this.snackBar.open(
                "Đã xóa tất cả pallet khỏi cơ sở dữ liệu",
                "Đóng",
                {
                  duration: 3000,
                  panelClass: ["snackbar-success"],
                },
              );
            })
            .catch((err) => {
              console.error("Lỗi khi xóa pallet:", err);
              this.snackBar.open(
                "Lỗi khi xóa pallet khỏi cơ sở dữ liệu",
                "Đóng",
                {
                  duration: 4000,
                  panelClass: ["snackbar-error"],
                },
              );
            });
        } else {
          // Tất cả chưa lưu DB → xóa trực tiếp
          this.removePalletGroupFromFE(palletItem);

          this.snackBar.open("Đã xóa tất cả pallet", "Đóng", {
            duration: 2000,
          });
        }
      });
    }
  }

  //export excel realdata
  exportExcelReelData(): void {
    if (!this.reelDataList || this.reelDataList.length === 0) {
      this.snackBar.open("Không có dữ liệu để xuất Excel", "Đóng", {
        duration: 3000,
      });
      return;
    }

    console.log("Sample reelDataList:", this.reelDataList.slice(0, 5));

    // Lọc reels chưa in
    // const filteredReels = this.reelGroups
    //   .flatMap((g) => g.subItems)
    //   .filter((si) => si.printStatus === false);
    const filteredReels = this.reelGroups
      .flatMap((g) => g.subItems)
      .filter((si) => this.selectedReelIds.has(si.reelID));

    if (filteredReels.length === 0) {
      this.snackBar.open("Không có btp nào được chọn để xuất Excel", "Đóng", {
        duration: 3000,
      });
      return;
    }

    // Header cố định
    const headers = [
      "NumberOfPlanning",
      "ItemCode",
      "ProductName",
      "SapWo",
      "Lot",
      "Version",
      "TimeRecieved",
      "ReelID",
      "PartNumber",
      "Vendor",
      "QuantityOfPackage",
      "MFGDate",
      "ProductionShilt",
      "OpName",
      "Comments",
      "Comments2",
      "StorageUnit",
      "TP/NK",
      "Rank",
      "QrCode",
    ];

    // Map dữ liệu
    const rows = filteredReels.map((si) => {
      const group = this.reelGroups.find((g) =>
        g.subItems.some((item) => item.reelID === si.reelID),
      );

      return [
        si.userData1 ?? "",
        si.userData4 ?? "",
        si.userData3 ?? "",
        si.userData5 ?? "",
        si.lot ?? "",
        this.productionOrders[0]?.version ?? "",
        si.manufacturingDate ?? "",
        si.reelID,
        si.partNumber ?? group?.partNumber ?? "",
        group?.vendor ?? "RD",
        si.initialQuantity ?? "",
        si.manufacturingDate ?? "",
        this.productionOrders[0]?.to ?? "",
        si.TPNK ?? "",
        si.comments ?? "",
        si.note ?? "",
        group?.storageUnit ?? "",
        si.TPNK ?? "",
        si.rank ?? "",
        si.qrCode ?? "",
      ];
    });

    // Tạo worksheet
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([
      headers,
      ...rows,
    ]);
    const workbook: XLSX.WorkBook = {
      Sheets: { ReelData: worksheet },
      SheetNames: ["ReelData"],
    };

    const now = new Date();
    const timestamp =
      now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, "0") +
      String(now.getDate()).padStart(2, "0") +
      "_" +
      String(now.getHours()).padStart(2, "0") +
      String(now.getMinutes()).padStart(2, "0") +
      String(now.getSeconds()).padStart(2, "0");

    const fileName = `ReelData.xlsx`;

    // Xuất file
    XLSX.writeFileXLSX(workbook, fileName, {
      bookType: "xlsx",
      bookSST: false,
      type: "binary",
      compression: true,
    });

    // Cập nhật trạng thái in
    const payload = filteredReels
      .filter((it) => it.id !== undefined && it.id !== null)
      .map((it) => ({ id: it.id as number, print_status: true }));

    if (payload.length > 0) {
      // Tạo Set chứa reelID đã xuất để cập nhật nhanh
      const exportedReelIds = new Set(
        filteredReels.map((it) => it.reelID).filter(Boolean),
      );

      // 1. CẬP NHẬT BACKEND
      this.planningService.updatePrintBtpDetails(payload).subscribe({
        next: () => {
          console.log("✓ Backend updated successfully");

          // 2. CẬP NHẬT UI - reelGroups (source of truth cho template)
          this.reelGroups.forEach((group) => {
            group.subItems.forEach((subItem) => {
              if (exportedReelIds.has(subItem.reelID)) {
                subItem.printStatus = true;
              }
            });

            // Cập nhật printStatus cho group (tất cả subItems đã in)
            group.printStatus = group.subItems.every((s) => s.printStatus);
          });

          // 3. CẬP NHẬT reelDataList (nếu dùng để hiển thị)
          this.reelDataList.forEach((reel) => {
            if (exportedReelIds.has(reel.reelID)) {
              reel.printStatus = true;
            }
          });

          // 4. CẬP NHẬT details (cache backend data)
          if (this.details && Array.isArray(this.details)) {
            this.details.forEach((detail: any) => {
              const reelId = detail.reel_id || detail.reelID;
              if (reelId && exportedReelIds.has(reelId)) {
                detail.print_status = true;
              }
            });
          }

          // 5. TRIGGER CHANGE DETECTION
          this.reelGroups = [...this.reelGroups];
          this.reelDataList = [...this.reelDataList];

          try {
            this.cdr.detectChanges();
          } catch (e) {
            console.warn("Change detection error:", e);
          }

          // Thông báo thành công
          this.snackBar.open(
            `✓ Đã xuất ${filteredReels.length} reel và cập nhật trạng thái`,
            "Đóng",
            {
              duration: 3000,
              panelClass: ["snackbar-success"],
            },
          );
        },
        error: (err) => {
          console.error("Lỗi cập nhật trạng thái in:", err);
          this.snackBar.open(
            "Xuất Excel thành công nhưng lỗi cập nhật trạng thái in",
            "Đóng",
            {
              duration: 4000,
              panelClass: ["snackbar-error"],
            },
          );
        },
      });
    } else {
      // Trường hợp không có item nào có ID (chưa lưu DB)
      console.warn("No items with ID to update print status");
      this.snackBar.open(
        "Đã xuất Excel (các reel chưa lưu DB không cập nhật trạng thái)",
        "Đóng",
        {
          duration: 3000,
        },
      );
    }
  }

  //hoan thanh lenh san xuat
  async onComplete(maLenhSanXuatId: number): Promise<void> {
    if (!maLenhSanXuatId) {
      this.snackBar.open("Không có ID lệnh sản xuất", "Đóng", {
        duration: 3000,
      });
      return;
    }

    const dialogData: ConfirmDialogData = {
      title: "Xác nhận hoàn thành",
      message: "Bạn có chắc muốn đánh dấu lệnh sản xuất này là Hoàn thành?",
      confirmText: "Hoàn thành",
      cancelText: "Hủy",
      type: "info",
    };

    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: "480px",
      data: dialogData,
      disableClose: false,
    });

    const confirmed = await firstValueFrom(ref.afterClosed());
    if (!confirmed) {
      return;
    }

    try {
      // Payload tối giản cho approval: backend có thể chỉ cần id + trạng thái
      // const approvalPayload = {
      //   id: maLenhSanXuatId,
      //   ma_lenh_san_xuat: String(this.warehouseNoteInfo?.ma_lenh_san_xuat ?? maLenhSanXuatId),
      //   trang_thai: "Approved",
      //   time_update: new Date().toISOString(),
      // };

      // Thử PATCH approval (nếu resource tồn tại)
      // try {
      //   await firstValueFrom(this.planningService.completeWo(maLenhSanXuatId, approvalPayload));
      //   console.log('completeWo: PATCH success for id', maLenhSanXuatId);
      // } catch (patchErr: any) {
      //   console.warn('completeWo: PATCH failed', patchErr);

      //   const detail = patchErr?.error?.detail ?? patchErr?.message ?? '';
      //   const status = patchErr?.status ?? patchErr?.statusCode ?? null;
      //   const notFound = (typeof detail === 'string' && detail.toLowerCase().includes('not found')) || status === 404;

      //   if (notFound) {
      //     if (typeof (this.planningService as any).createApproval === 'function') {
      //       try {
      //         await firstValueFrom((this.planningService as any).createApproval(approvalPayload));
      //         console.log('createApproval: POST success for id', maLenhSanXuatId);
      //       } catch (postErr: any) {
      //         console.error('createApproval failed', postErr);
      //         throw postErr;
      //       }
      //     } else {
      //       console.warn('planningService.createApproval not available, fallback to updateWarehouseNote');
      //     }
      //   } else {
      //     throw patchErr;
      //   }
      // }

      const updatePayload: any = {
        ...this.warehouseNoteInfo,
        ma_lenh_san_xuat:
          this.warehouseNoteInfo?.ma_lenh_san_xuat ?? String(maLenhSanXuatId),
        trang_thai: "Approved",
        time_update: new Date().toISOString(),
      };

      await firstValueFrom(
        this.planningService.updateWarehouseNote(
          maLenhSanXuatId,
          updatePayload,
        ),
      );
      console.log("updateWarehouseNote: PATCH success for id", maLenhSanXuatId);

      if (this.productionOrders && this.productionOrders.length > 0) {
        this.productionOrders[0].trangThai = "Approved";
      }
      if (this.warehouseNoteInfo) {
        this.warehouseNoteInfo.trang_thai = "Approved";
      }

      try {
        if (this.maLenhSanXuatId) {
          const resp = await firstValueFrom(
            this.planningService.findWarehouseNoteWithChildren(
              this.maLenhSanXuatId,
            ),
          );
          const body = (resp && (resp.body ?? resp)) as any;
          this.details =
            body?.warehouse_note_info_details ?? this.details ?? [];
          this.reelGroups = this.mapDetailsToReelData(this.details || []);
          this.initCheckboxSelection();
          this.reelDataList = this.buildReelDataListFromDetails(
            this.details || [],
          );
          this.reelGroups = [...this.reelGroups];
          this.reelDataList = [...this.reelDataList];
          this.cdr.detectChanges();
        }
      } catch (refreshErr) {
        console.warn("Refresh after complete failed", refreshErr);
      }

      this.snackBar.open("Đã hoàn thành lệnh sản xuất", "Đóng", {
        duration: 3000,
        panelClass: ["snackbar-success"],
      });
      setTimeout(() => {
        this.router.navigate(["/warehouse-note-infos"], { replaceUrl: true });
      }, 3200);
    } catch (err: any) {
      console.error("Lỗi khi hoàn thành lệnh:", err);
      const msg =
        err?.error?.message || err?.message || "Không thể hoàn thành lệnh";
      this.snackBar.open(`Lỗi: ${msg}`, "Đóng", {
        duration: 4000,
        panelClass: ["snackbar-error"],
      });
    } finally {
      try {
        this.cdr.detectChanges();
      } catch (e) {
        /* ignore */
      }
    }
  }

  //lưu dữ liệu box và pallet
  async saveCombined(maLenhSanXuatId?: number): Promise<void> {
    // Validate maLenhSanXuatId
    if (maLenhSanXuatId == null) {
      // null hoặc undefined
      this.snackBar.open(
        "Lỗi: Chưa có ID lệnh sản xuất. Vui lòng lưu lệnh sản xuất trước.",
        "Đóng",
        { duration: 4000, panelClass: ["snackbar-error"] },
      );
      return;
    }

    const currentUser = this.accountService.isAuthenticated()
      ? this.accountService["userIdentity"]?.login
      : "unknown";
    const version = this.productionOrders[0]?.version ?? "1.0";
    const loaiSanPham = this.productionOrders[0]?.loaiSanPham;

    // Tạo Set serial đã tồn tại từ backend data
    const existingPalletSerials: Set<string> = new Set<string>();
    for (let i = 0; i < (this.pallets?.length ?? 0); i++) {
      const serial = this.getPalletSerialSafe(this.pallets![i]);
      if (serial) {
        existingPalletSerials.add(serial);
      }
    }

    const existingBoxSerials: Set<string> = new Set<string>();
    for (let i = 0; i < (this.details?.length ?? 0); i++) {
      const serial = this.getBoxSerialSafe(this.details![i]);
      if (serial) {
        existingBoxSerials.add(serial);
      }
    }
    const storageFromOrder = this.productionOrders[0]?.maKhoNhap;
    const storage =
      storageFromOrder && storageFromOrder.trim() !== ""
        ? storageFromOrder
        : this.currentStorageCode || "RD";
    // Log để debug
    // console.log("=== DEBUG SAVE COMBINED ===");
    // console.log("Existing Pallet Serials:", Array.from(existingPalletSerials));
    // console.log("Existing Box Serials:", Array.from(existingBoxSerials));
    // console.log("Current palletItems count:", this.palletItems?.length);
    // console.log("Current boxItems count:", this.boxItems?.length);

    // Pallet payload - CHỈ lưu pallet CHƯA tồn tại
    const pallet_infor_detail: any[] = [];
    for (const p of this.palletItems) {
      for (const sub of p.subItems) {
        const isExisting = existingPalletSerials.has(sub.maPallet);
        console.log(
          `Pallet ${sub.maPallet}: ${isExisting ? "SKIP (đã tồn tại)" : "ADD (mới)"}`,
        );

        if (!isExisting) {
          pallet_infor_detail.push({
            id: null,
            serial_pallet: sub.maPallet,
            ma_lenh_san_xuat_id: maLenhSanXuatId,
            customer_name: p.khachHang ?? null,
            po_number: p.poNumber ?? null,
            date_code: p.dateCode ?? null,
            item_no_sku: p.noSKU ?? null,
            quantity_per_box: p.tongSlSp,
            qdsx_no: p.qdsx ?? null,
            production_date: p.createdAt ?? null,
            inspector_name: p.nguoiKiemTra ?? null,
            inspection_result: p.ketQuaKiemTra ?? null,
            scan_progress: sub.tienDoScan ?? 0,
            num_box_actual: sub.tongSoThung,
            num_box_config: sub.thungScan ?? 1,
            pallet_index: sub.thuTuPallet ?? null,
            updated_at: new Date().toISOString(),
            updated_by: currentUser,
            created_at: p.createdAt,
            note: p.note ?? null,
          });
        }
      }
    }
    if (this.lastPalletForm) {
      this.persistPalletDefaults(this.lastPalletForm);
    }
    // Box/Tem payload - CHỈ lưu box/tem CHƯA tồn tại
    let warehouse_note_info_detail: any[] = [];
    const warehouse_note_info_updates: any[] = [];

    if (loaiSanPham === "Thành phẩm") {
      // Thành phẩm: flatten boxItems
      for (const b of this.boxItems) {
        // Trường hợp không có subItems (box không chia nhỏ)
        if (!b.subItems || b.subItems.length === 0) {
          const isExisting = existingBoxSerials.has(b.serialBox);
          console.log(
            `Box ${b.serialBox}: ${isExisting ? "SKIP (đã tồn tại)" : "ADD (mới)"}`,
          );

          if (!isExisting && b.serialBox) {
            warehouse_note_info_detail.push({
              id: null,
              reel_id: b.serialBox,
              part_number: `${b.maSanPham}_V${version}`,
              vendor: b.vendor,
              lot: b.lotNumber,
              user_data1: "",
              user_data2: "",
              user_data3: "",
              user_data4: "",
              user_data5: "",
              initial_quantity: b.soLuongSp,
              msd_level: "1",
              msd_initial_floor_time: "",
              msd_bag_seal_date: new Date().toISOString().split("T")[0],
              sp_material_name: b.tenSanPham,
              comments: b.ghiChu,
              storage_unit: storage,
              sap_code: b.maSanPham,
              ma_lenh_san_xuat_id: maLenhSanXuatId,
              trang_thai: "ACTIVE",
              checked: 1,
              created_at: b.createdAt,
            });
          }
          continue;
        }

        // Trường hợp có subItems (box chia thành nhiều thùng con)
        for (const sub of b.subItems) {
          const isExisting = existingBoxSerials.has(sub.maThung);
          console.log(
            `Box ${sub.maThung}: ${isExisting ? "SKIP (đã tồn tại)" : "ADD (mới)"}`,
          );

          if (!isExisting && sub.maThung) {
            warehouse_note_info_detail.push({
              id: null,
              reel_id: sub.maThung,
              part_number: `${b.maSanPham}_V${version}`,
              vendor: b.vendor,
              lot: b.lotNumber,
              initial_quantity: sub.soLuong,
              msd_level: "1",
              msd_bag_seal_date: new Date().toISOString().split("T")[0],
              sp_material_name: b.tenSanPham,
              comments: b.ghiChu,
              storage_unit: storage,
              sap_code: b.maSanPham,
              ma_lenh_san_xuat_id: maLenhSanXuatId,
              trang_thai: "ACTIVE",
              checked: 1,
              created_at: b.createdAt,
            });
          }
        }
      }
    } else if (loaiSanPham === "Bán thành phẩm") {
      const reelMap = new Map<string, any>();

      for (const reel of this.reelDataList) {
        const key = reel.reelID;

        // Kiểm tra xem reel đã tồn tại trong backend chưa
        const existingDetail = this.details?.find(
          (d: any) => d.reel_id === key,
        );

        // Nếu reel ĐÃ TỒN TẠI và có thay đổi storage_unit -> UPDATE
        if (existingDetail && existingDetail.id) {
          const existingStorage = (existingDetail?.storage_unit ?? "")
            .toString()
            .trim();
          const newStorage = reel.storageUnit || "";

          if (existingStorage !== newStorage) {
            console.log(
              `Reel ${key}: UPDATE storage_unit from "${existingStorage}" to "${newStorage}"`,
            );

            // ===== GỬI ĐẦY ĐỦ DỮ LIỆU KHI UPDATE, KHÔNG CHỈ STORAGE_UNIT =====
            warehouse_note_info_detail.push({
              id: existingDetail.id, // CÓ ID -> Backend sẽ UPDATE
              reel_id: key,
              part_number: existingDetail.part_number,
              vendor: existingDetail.vendor,
              lot: existingDetail.lot,
              user_data_1: existingDetail.user_data_1,
              user_data_2: existingDetail.user_data_2,
              user_data_3: existingDetail.user_data_3,
              user_data_4: existingDetail.user_data_4,
              user_data_5: existingDetail.user_data_5,
              initial_quantity: existingDetail.initial_quantity,
              msd_level: existingDetail.msd_level,
              msd_initial_floor_time: existingDetail.msd_initial_floor_time,
              msd_bag_seal_date: existingDetail.msd_bag_seal_date,
              sp_material_name: existingDetail.sp_material_name,
              comments: existingDetail.comments,
              storage_unit: newStorage, // CHỈ CẬP NHẬT FIELD NÀY
              sub_storage_unit: existingDetail.sub_storage_unit,
              location_override: existingDetail.location_override,
              expiration_date: existingDetail.expiration_date,
              manufacturing_date: existingDetail.manufacturing_date,
              part_class: existingDetail.part_class,
              sap_code: existingDetail.sap_code,
              ma_lenh_san_xuat_id: existingDetail.ma_lenh_san_xuat_id,
              lenh_san_xuat_id: existingDetail.lenh_san_xuat_id,
              trang_thai: existingDetail.trang_thai,
              checked: existingDetail.checked,
              tp_nk: existingDetail.tp_nk,
              qr_code: existingDetail.qr_code,
              rank: existingDetail.rank,
              note_2: existingDetail.note_2,
              updated_by: currentUser,
              updated_at: new Date().toISOString(),
              created_at: existingDetail.created_at, // Giữ nguyên created_at
            });
          } else {
            console.log(`Reel ${key}: SKIP (storage_unit không đổi)`);
          }

          continue; // Skip khỏi việc thêm mới
        }

        // Nếu reel CHƯA TỒN TẠI -> thêm mới
        console.log(`Reel ${key}: PROCESS (mới hoặc merge)`);

        if (reelMap.has(key)) {
          const existing = reelMap.get(key);
          existing.initial_quantity += reel.initialQuantity ?? 0;
          if (reel.userData1) {
            existing.user_data_1 = reel.userData1;
          }
          if (reel.comments) {
            existing.comments = reel.comments;
          }
          if (reel.storageUnit) {
            existing.storage_unit = reel.storageUnit;
          }
        } else {
          const now = new Date().toISOString();
          reelMap.set(key, {
            id: null, // KHÔNG CÓ ID -> Backend sẽ INSERT
            reel_id: reel.reelID,
            part_number: `${reel.sapCode}_V${version}`,
            vendor: reel.vendor ?? "",
            lot: reel.lot ?? "",
            user_data_1: reel.userData1 ?? "",
            user_data_2: reel.userData2 ?? "",
            user_data_3: reel.userData3 ?? "",
            user_data_4: reel.userData4 ?? "",
            user_data_5: reel.userData5 ?? "",
            initial_quantity: reel.initialQuantity ?? 0,
            msd_level: reel.msdLevel ?? "1",
            msd_initial_floor_time: reel.msdInitialFloorTime ?? "",
            msd_bag_seal_date: reel.msdBagSealDate ?? "",
            sp_material_name: reel.spMaterialName ?? "",
            comments: reel.comments ?? "",
            storage_unit: reel.storageUnit ?? storage,
            sub_storage_unit: reel.subStorageUnit ?? "",
            location_override: reel.locationOverride ?? "",
            expiration_date: reel.expirationDate ?? "",
            manufacturing_date: reel.manufacturingDate ?? "",
            part_class: reel.partClass ?? "",
            sap_code: reel.sapCode ?? "",
            ma_lenh_san_xuat_id: maLenhSanXuatId,
            lenh_san_xuat_id: null,
            trang_thai: reel.trangThai ?? "New",
            checked: 1,
            tp_nk: reel.TPNK ?? "",
            qr_code: reel.qrCode ?? "",
            rank: reel.rank ?? "",
            note_2: reel.note ?? "",
            created_at: now,
          });
        }
      }

      warehouse_note_info_detail = [
        ...warehouse_note_info_detail, // Các UPDATE items
        ...Array.from(reelMap.values()), // Các INSERT items
      ];
    }

    console.log(`New Pallets to save: ${pallet_infor_detail.length}`);
    console.log(`New Boxes to save: ${warehouse_note_info_detail.length}`);
    console.log("=== END DEBUG ===");

    // Kiểm tra nếu không có gì mới để lưu
    if (
      pallet_infor_detail.length === 0 &&
      warehouse_note_info_detail.length === 0
    ) {
      this.snackBar.open(
        "Không có dữ liệu mới để lưu. Tất cả thùng và pallet đã tồn tại.",
        "Đóng",
        {
          duration: 3000,
          panelClass: ["snackbar-info"],
        },
      );
      return;
    }

    // Payload tổng
    const payload = {
      pallet_infor_detail,
      warehouse_note_info_detail,
    };

    console.log("Final Payload to save:", payload);
    try {
      // chuyển Observable -> Promise và await
      const res = await firstValueFrom(
        this.planningService.saveCombined(maLenhSanXuatId, payload),
      );
      console.log("Lưu thành công:", res);

      // cập nhật cache / state giống code cũ
      pallet_infor_detail.forEach((p) => {
        if (p.serial_pallet) {
          existingPalletSerials.add(p.serial_pallet);
          this.pallets = this.pallets ?? [];
          this.pallets.push(p);
        }
      });

      warehouse_note_info_detail.forEach((b) => {
        if (b.reel_id) {
          existingBoxSerials.add(b.reel_id);

          // Nếu có ID -> UPDATE cache, không có ID -> PUSH mới
          if (b.id) {
            const detail = this.details?.find((d: any) => d.id === b.id);
            if (detail) {
              detail.storage_unit = b.storage_unit;
              detail.updated_at = b.updated_at;
              detail.updated_by = b.updated_by;
            }
          } else {
            this.details = this.details ?? [];
            const reelData = this.reelDataList.find(
              (r) => r.reelID === b.reel_id,
            );
            this.details.push({
              ...b,
              created_at: b.created_at || new Date().toISOString(), // ===== QUAN TRỌNG =====
              tp_nk: reelData?.TPNK ?? b.tp_nk ?? "",
              rank: reelData?.rank ?? b.rank ?? "",
              note_2: reelData?.note ?? b.note_2 ?? "",
            });
          }
        }
      });
      if (
        res.warehouse_note_info_detail &&
        Array.isArray(res.warehouse_note_info_detail)
      ) {
        res.warehouse_note_info_detail.forEach((savedItem: any) => {
          const reelId = savedItem.reel_id;
          const newId = savedItem.id;

          if (reelId && newId) {
            // Cập nhật ID trong reelDataList
            const reelInList = this.reelDataList.find(
              (r) => r.reelID === reelId,
            );
            if (reelInList) {
              reelInList.id = newId;
              reelInList.printStatus = savedItem.print_status ?? false;
              console.log(
                `Mapped ID ${newId} to reel ${reelId} in reelDataList`,
              );
            }

            // Cập nhật ID trong reelGroups.subItems
            this.reelGroups.forEach((group) => {
              const subItem = group.subItems.find((si) => si.reelID === reelId);
              if (subItem) {
                subItem.id = newId;
                subItem.printStatus = savedItem.print_status ?? false;
                console.log(
                  `Mapped ID ${newId} to reel ${reelId} in reelGroups`,
                );
              }
            });

            // Cập nhật ID trong details cache
            const detailInCache = this.details?.find(
              (d: any) => d.reel_id === reelId,
            );
            if (detailInCache) {
              detailInCache.id = newId;
              detailInCache.print_status = savedItem.print_status ?? false;
            }
          }
        });

        // Trigger change detection để UI cập nhật
        this.reelGroups = [...this.reelGroups];
        this.reelDataList = [...this.reelDataList];
        this.initCheckboxSelection();

        console.log("✓ Đã map ID từ response vào UI state");
      }

      warehouse_note_info_updates.forEach((update) => {
        const detail = this.details?.find((d: any) => d.id === update.id);
        if (detail) {
          detail.storage_unit = update.storage_unit;
          detail.updated_at = update.updated_at;
          detail.updated_by = update.updated_by;
          console.log(`Updated cache for reel ${update.reel_id}`);
        }
      });
      if (loaiSanPham === "Bán thành phẩm") {
        this.refreshReelGroupsFromDetails();
        this.cdr.detectChanges();
      }
      this.saveWarehouseNotes();
      this.computeBoxSummary();
      this.computePalletSummary();

      const messages: string[] = [];
      if (pallet_infor_detail.length > 0) {
        messages.push(`${pallet_infor_detail.length} pallet mới`);
      }
      if (warehouse_note_info_detail.length > 0) {
        messages.push(`${warehouse_note_info_detail.length} thùng/tem mới`);
      }
      if (warehouse_note_info_updates.length > 0) {
        messages.push(
          `${warehouse_note_info_updates.length} storage unit đã cập nhật`,
        );
      }

      this.snackBar.open(`Lưu thành công: ${messages.join(", ")}`, "Đóng", {
        duration: 3000,
        panelClass: ["snackbar-success"],
      });
    } catch (err: any) {
      console.error("Lỗi khi lưu:", err);
      this.snackBar.open(
        `Lỗi khi lưu: ${err?.error?.message || err?.message || "Không xác định"}`,
        "Đóng",
        { duration: 4000, panelClass: ["snackbar-error"] },
      );
    } finally {
      //
    }
  }
  // Toggle từng reel
  toggleReelSelection(reelID: string): void {
    if (this.selectedReelIds.has(reelID)) {
      this.selectedReelIds.delete(reelID);
    } else {
      this.selectedReelIds.add(reelID);
    }
  }

  isReelSelected(reelID: string): boolean {
    return this.selectedReelIds.has(reelID);
  }
  isGroupAllSelected(group: ReelGroup): boolean {
    return group.subItems.every((si) => this.isReelSelected(si.reelID));
  }

  isGroupPartialSelected(group: ReelGroup): boolean {
    const some = group.subItems.some((si) => this.isReelSelected(si.reelID));
    return some && !this.isGroupAllSelected(group);
  }

  toggleGroupSelection(group: ReelGroup, checked: boolean): void {
    group.subItems.forEach((si) =>
      this.toggleReelSelection(
        checked
          ? this.isReelSelected(si.reelID)
            ? si.reelID
            : si.reelID // luôn add
          : si.reelID,
      ),
    );
    group.subItems.forEach((si) => {
      if (checked) {
        this.selectedReelIds.add(si.reelID);
      } else {
        this.selectedReelIds.delete(si.reelID);
      }
    });
  }
  // xuất csv bán thành phẩm
  public exportTemBtpCsv(): void {
    const filteredReelData = this.reelDataList.filter((item: ReelData) =>
      this.selectedReelIds.has(item.reelID),
    );

    if (filteredReelData.length === 0) {
      this.snackBar.open("Không có reel nào được chọn để xuất CSV", "Đóng", {
        duration: 3000,
      });
      return;
    }
    const headers = [
      "ReelID",
      "PartNumber",
      "Vendor",
      "Lot",
      "UserData1",
      "UserData2",
      "UserData3",
      "UserData4",
      "UserData5",
      "InitialQuantity",
      "MSDLevel",
      "MSDInitialFloorTime",
      "MSDBagSealDate",
      "MarketUsage",
      "QuantityOverride",
      "ShelfTime",
      "SPMaterialName",
      "WarningLimit",
      "MaximumLimit",
      "Comments",
      "WarmupTime",
      "StorageUnit",
      "SubStorageUnit",
      "LocationOverride",
      "ExpirationDate",
      "ManufacturingDate",
      "Partclass",
      "SAPCode",
    ];

    //Map reelDataList thành rows
    const rows = filteredReelData.map((item: ReelData) => [
      item.reelID,
      item.partNumber,
      item.vendor,
      item.lot,
      item.userData1,
      item.userData2,
      item.userData3,
      item.userData4,
      item.userData5,
      item.initialQuantity,
      "",
      "",
      "",
      "",
      "1",
      "",
      "",
      "",
      "",
      "",
      "",
      item.storageUnit,
      "",
      "",
      item.expirationDate?.replace(/-/g, "") ?? "",
      item.manufacturingDate?.replace(/-/g, "") ?? "",
      "",
      item.sapCode,
    ]);

    // Ghép header + rows thành CSV string
    const csvRows = [headers, ...rows]
      .map((row) => row.map((cell) => cell ?? "").join(","))
      .join("\n");

    const csvContent = "\ufeff" + csvRows;

    // Xuất file CSV
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, -5);
    link.download = `BTP_BoxDetail_export.csv`;
    link.click();

    this.snackBar.open("Xuất CSV thành công", "Đóng", {
      duration: 3000,
    });
  }

  // Helper: đọc serial pallet từ cả PalletItem (serialPallet) lẫn raw API (serial_pallet)
  private getPalletSerialSafe(p: any): string | undefined {
    const s = p?.serialPallet ?? p?.serial_pallet;
    return typeof s === "string" && s.length ? s : undefined;
  }

  // Helper: đọc serial box từ cả ReelData (reelID) lẫn raw API (reel_id)
  private getBoxSerialSafe(d: any): string | undefined {
    const s = d?.reelID ?? d?.reel_id;
    return typeof s === "string" && s.length ? s : undefined;
  }

  private buildReelDataListFromDetails(details: any[]): ReelData[] {
    return (details || []).map((d: any) => {
      const qty =
        typeof d.initial_quantity === "number"
          ? d.initial_quantity
          : Number(d.initial_quantity) || 0;
      return {
        id: d.id ?? undefined,
        reelID: d.reel_id ?? d.reelID ?? "",
        partNumber: d.part_number ?? "",
        vendor: d.vendor ?? "",
        lot: d.lot ?? "",
        userData1: d.user_data_1 ?? d.userData1 ?? "",
        userData2: d.user_data_2 ?? d.userData2 ?? "",
        userData3: d.user_data_3 ?? d.userData3 ?? "",
        userData4: d.user_data_4 ?? d.userData4 ?? "",
        userData5: d.user_data_5 ?? d.userData5 ?? "",
        initialQuantity: qty,
        msdLevel: d.msd_level ?? d.msdLevel ?? "",
        msdInitialFloorTime:
          d.msd_initial_floor_time ?? d.msdInitialFloorTime ?? "",
        msdBagSealDate: d.msd_bag_seal_date ?? d.msdBagSealDate ?? "",
        marketUsage: d.market_usage ?? "",
        quantityOverride: d.quantity_override ?? "",
        shelfTime: d.shelf_time ?? "",
        spMaterialName: d.sp_material_name ?? "",
        warningLimit: d.warning_limit ?? "",
        maximumLimit: d.maximum_limit ?? "",
        comments: d.comments ?? "",
        warmupTime: d.warmup_time ?? "",
        storageUnit: d.storage_unit ?? "",
        subStorageUnit: d.sub_storage_unit ?? "",
        locationOverride: d.location_override ?? "",
        expirationDate: d.expiration_date ?? "",
        manufacturingDate: d.manufacturing_date ?? "",
        partClass: d.part_class ?? "",
        sapCode: d.sap_code ?? "",
        trangThai: d.trang_thai ?? "",
        TPNK: d.tp_nk ?? "",
        rank: d.rank ?? "",
        qrCode: d.qr_code ?? "",
        tongSl:
          typeof d.tong_sl === "number"
            ? d.tong_sl
            : Number(d.tong_sl) || undefined,
        note: d.note_2 ?? d.note ?? "",
        createdAt: d.created_at ?? "",
      } as ReelData;
    });
  }

  private handlePackageComplete(result: any): void {
    console.log("[handlePackageComplete] raw result:", JSON.stringify(result));

    this.snackBar.open(
      `Đã hoàn thành package ${result.soThungDaScan} thùng vào pallet ${result.pallet?.maPallet}`,
      "Đóng",
      {
        duration: 3000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      },
    );

    // Thử append từ result nếu có đủ data
    const scannedBoxes: string[] =
      result.scannedBoxes ?? result.pallet?.scannedBoxes ?? [];
    const serialPallet: string =
      result.pallet?.maPallet ??
      result.pallet?.serialPallet ??
      result.serialPallet ??
      "";

    if (scannedBoxes.length > 0 && serialPallet) {
      const existingSerials = new Set(
        (this.mappings ?? []).map((m: any) => String(m.serial_box ?? "")),
      );
      const toAdd = scannedBoxes
        .filter((s: string) => s && !existingSerials.has(s))
        .map((serialBox: string) => ({
          status: 1,
          serial_box: serialBox,
          serial_pallet: serialPallet,
        }));
      this.mappings = [...this.mappings, ...toAdd];
      // console.log('[handlePackageComplete] Appended mappings:', toAdd);
    } else {
      if (this.maLenhSanXuatId) {
        this.planningService
          .findWarehouseNoteWithChildren(this.maLenhSanXuatId)
          .subscribe({
            next: (res: any) => {
              const body = res?.body ?? res;
              this.mappings = body?.serial_box_pallet_mappings ?? [];
              // console.log('[handlePackageComplete] Refreshed mappings from API:', this.mappings.length);
            },
            error: (err) => console.error("Lỗi refresh mappings:", err),
          });
      }
    }
  }
  // map mã ngành tổ
  private resolveCodesFromHierarchy(
    workshops: any[],
    branchInput?: string,
    teamInput?: string,
  ): {
    xuong?: string;
    xuongId?: string;
    nganh?: string;
    nganhId?: string;
    to?: string;
    toId?: string;
  } {
    const normalize = (s?: string): string =>
      (s ?? "").toString().trim().toUpperCase().replace(/\s+/g, " ");

    const normalizeCompact = (s?: string): string =>
      (s ?? "").toString().trim().toUpperCase().replace(/\s+/g, "");

    const stripTeamPrefix = (s?: string): string =>
      (s ?? "")
        .toString()
        .trim()
        .replace(/^(TỔ|TO)\s+/i, "")
        .replace(/\s+/g, " ");

    console.log("[resolveCodesFromHierarchy] raw inputs:", {
      branchInput,
      teamInput,
    });

    if (!workshops || workshops.length === 0) {
      console.warn("[resolveCodesFromHierarchy] No workshops data available");
      return {
        xuong: "01",
        xuongId: "01",
        nganh: branchInput ?? "",
        nganhId: "01",
        to: teamInput ?? "",
        toId: "01",
      };
    }

    const branchNorm = normalize(branchInput);
    const branchNormCompact = normalizeCompact(branchInput);
    const teamNorm = normalize(stripTeamPrefix(teamInput));
    const teamNormCompact = normalizeCompact(stripTeamPrefix(teamInput));

    console.log("[resolveCodesFromHierarchy] normalized:", {
      branchNorm,
      branchNormCompact,
      teamNorm,
      teamNormCompact,
    });

    for (const ws of workshops) {
      console.log(
        "Workshop:",
        ws.workShopName,
        "| code:",
        ws.workshopCode,
        "| id:",
        ws.id,
      );

      if (!ws.branchs || ws.branchs.length === 0) {
        continue;
      }

      for (const br of ws.branchs) {
        const brCode = (br.branchCode ?? "").toString().trim();
        const brName = (br.branchName ?? "").toString().trim();

        const brCodeNorm = normalize(brCode);
        const brCodeCompact = normalizeCompact(brCode);
        const brNameNorm = normalize(brName);
        const brNameCompact = normalizeCompact(brName);

        console.log("Checking branch:", {
          brCode,
          brName,
          brCodeNorm,
          brNameNorm,
        });

        const branchMatched =
          (branchNorm &&
            (brCodeNorm === branchNorm || brNameNorm === branchNorm)) ||
          (branchNormCompact &&
            (brCodeCompact === branchNormCompact ||
              brNameCompact === branchNormCompact)) ||
          (branchNorm &&
            (brCodeNorm.includes(branchNorm) ||
              brNameNorm.includes(branchNorm))) ||
          (branchNormCompact &&
            (brCodeCompact.includes(branchNormCompact) ||
              brNameCompact.includes(branchNormCompact)));

        if (!branchMatched) {
          continue;
        }

        console.log("[resolveCodesFromHierarchy] Found branch match:", {
          brCode,
          brName,
        });

        const xuong = ws.workshopCode ?? "01";
        const xuongId = String(ws.id ?? "01").padStart(2, "0");
        const nganh = br.branchCode ?? br.branchName ?? branchInput ?? "";
        const nganhId = String(br.id ?? "01").padStart(2, "0");

        let toCode: string | undefined;
        let toId: string | undefined;

        if (
          br.productionTeams &&
          br.productionTeams.length > 0 &&
          (teamNorm || teamNormCompact)
        ) {
          for (const team of br.productionTeams) {
            const tCode = (team.productionTeamCode ?? "").toString().trim();
            const tName = (team.productionTeamName ?? "").toString().trim();

            const tCodeNorm = normalize(tCode);
            const tCodeCompact = normalizeCompact(tCode);
            const tNameNorm = normalize(tName);
            const tNameCompact = normalizeCompact(tName);

            const teamMatched =
              (teamNorm &&
                (tCodeNorm === teamNorm || tNameNorm === teamNorm)) ||
              (teamNormCompact &&
                (tCodeCompact === teamNormCompact ||
                  tNameCompact === teamNormCompact)) ||
              (teamNorm &&
                (tCodeNorm.includes(teamNorm) ||
                  tNameNorm.includes(teamNorm))) ||
              (teamNormCompact &&
                (tCodeCompact.includes(teamNormCompact) ||
                  tNameCompact.includes(teamNormCompact)));

            console.log("Checking team:", { tCode, tName, teamMatched });

            if (teamMatched) {
              toCode = tCode || tName;
              toId = String(team.id ?? "01").padStart(2, "0");
              break;
            }
          }
        }

        if (!toId) {
          toCode = stripTeamPrefix(teamInput) ?? "";
          toId = "01";
          console.log(
            "[resolveCodesFromHierarchy] Team not found, fallback to:",
            { toCode, toId },
          );
        }

        const result = {
          xuong,
          xuongId,
          nganh,
          nganhId,
          to: (toCode ?? "").toString().replace(/\s+/g, ""),
          toId,
        };

        console.log("[resolveCodesFromHierarchy] result:", result);
        return result;
      }
    }

    console.log(
      "[resolveCodesFromHierarchy] No match found, returning defaults",
    );
    return {
      xuong: "01",
      xuongId: "01",
      nganh: branchInput ?? "",
      nganhId: "01",
      to: (stripTeamPrefix(teamInput) ?? "").replace(/\s+/g, ""),
      toId: "01",
    };
  }

  // Xử lý tạo thùng
  private async handleBoxCreation(
    data: BoxFormData,
    woId: string,
  ): Promise<void> {
    this.loadingBox = true;
    console.log("[handleBoxCreation] start (use warehouse_note_info)", {
      woId,
      form: data,
    });

    // Tìm production order đã lưu (được load từ warehouse_note_info)
    const prodOrder = this.productionOrders.find(
      (po) =>
        po.maLenhSanXuat === woId || po.maWO === woId || po.id === Number(woId),
    );

    if (!prodOrder) {
      console.warn(
        "[handleBoxCreation] No production order found in memory for woId",
        woId,
      );
      this.snackBar.open(
        "Không tìm thấy lệnh sản xuất trong dữ liệu đã load",
        "Đóng",
        { duration: 3000 },
      );
      this.loadingBox = false;
      return;
    }

    try {
      const tongSoLuongSp = data.soLuongTrongThung * data.soLuongThung;
      const baseIndex = this.boxItems.length + 1;

      // Lấy id đã map (ưu tiên xuongId/nganhId/toId). Nếu thiếu, cố resolve từ hierarchyCache.
      let xuongId = prodOrder.xuongId ?? "";
      let nganhId = prodOrder.nganhId ?? "";
      let toId = prodOrder.toId ?? "";

      // Nếu thiếu bất kỳ id nào, cố resolve từ hierarchyCache bằng nganhRaw / toRaw / branch/group
      // Thay thế đoạn hiện tại bằng logic này
      const pickId = (
        current?: string,
        mappedValue?: string,
        fallback = "01",
      ): string => {
        // Nếu current là chuỗi có nội dung -> dùng current
        if (current && current.toString().trim() !== "") {
          return current.toString().trim();
        }
        // Nếu mappedValue có nội dung -> dùng mappedValue
        if (mappedValue && mappedValue.toString().trim() !== "") {
          return mappedValue.toString().trim();
        }
        // fallback
        return fallback;
      };

      if (
        (!xuongId || !nganhId || !toId) &&
        this.hierarchyCache &&
        this.hierarchyCache.length > 0
      ) {
        const branchInput =
          prodOrder.nganhRaw ??
          prodOrder.nganh ??
          this.warehouseNoteInfo?.branch ??
          this.warehouseNoteInfo?.group_name ??
          "";
        const teamInput = prodOrder.toRaw ?? prodOrder.to ?? "";
        const mapped = this.resolveCodesFromHierarchy(
          this.hierarchyCache,
          branchInput,
          teamInput,
        );

        xuongId = pickId(xuongId, mapped.xuongId, "01");
        nganhId = pickId(nganhId, mapped.nganhId, "01");
        toId = pickId(toId, mapped.toId, "01");

        console.log("[handleBoxCreation] resolved ids from cache:", {
          xuongId,
          nganhId,
          toId,
          mapped,
        });
      }

      // Sau khi có giá trị cuối cùng, chuẩn hóa thành 2 chữ số
      xuongId = String(xuongId ?? "01")
        .trim()
        .padStart(2, "0");
      nganhId = String(nganhId ?? "01")
        .trim()
        .padStart(2, "0");
      toId = String(toId ?? "01")
        .trim()
        .padStart(2, "0");

      console.log("[handleBoxCreation] IDs for box generation (final):", {
        baseIndex,
        xuongId,
        nganhId,
        toId,
        prodOrder: {
          xuong: prodOrder.xuong,
          nganh: prodOrder.nganh,
          to: prodOrder.to,
          nganhRaw: prodOrder.nganhRaw,
          toRaw: prodOrder.toRaw,
        },
      });

      const now = new Date().toISOString();
      const selectedStorage = prodOrder.maKhoNhap ?? "RD";

      // Tạo subItems với serial unique cho từng thùng
      const subItems: BoxSubItem[] = [];
      for (let i = 1; i <= data.soLuongThung; i++) {
        const boxIndex = baseIndex + (i - 1);
        const maThung = this.generateBoxCode(boxIndex, xuongId, nganhId, toId);

        const subItem: BoxSubItem = {
          stt: i,
          maThung,
          soLuong: data.soLuongTrongThung,
          note: data.note,
          createdAt: now,
        };

        subItems.push(subItem);
      }

      console.log("[handleBoxCreation] created subItems:", subItems);

      const newBox: BoxItem = {
        stt: baseIndex,
        maSanPham: prodOrder.maSAP ?? prodOrder.maLenhSanXuat ?? "",
        lotNumber: prodOrder.lotNumber ?? "",
        version: prodOrder.version ?? "",
        vendor: "RD", // nếu cần gán vendor từ prodOrder, thêm ở đây
        tenSanPham: prodOrder.tenHangHoa ?? "",
        soLuongThung: data.soLuongThung,
        soLuongSp: tongSoLuongSp,
        soLuongTrongThung: data.soLuongTrongThung,
        ghiChu: data.note ?? "",
        kho: selectedStorage,
        trangThaiIn: false,
        serialBox: this.generateBoxCode(baseIndex, xuongId, nganhId, toId),
        subItems,
        createdAt: now,
      };

      console.log("[handleBoxCreation] newBox to push:", newBox);

      this.boxItems = [...this.boxItems, newBox];
      this.updateProductionOrderTotal();
      // if (this.maLenhSanXuatId == null) {
      //   // Nếu chưa có id, bạn có 2 lựa chọn:
      //   // 1) Tạo lệnh sản xuất trước (gọi API) và lấy id, rồi gọi saveCombined
      //   // 2) Hoặc lưu tạm local và yêu cầu user lưu lệnh thủ công
      //   console.warn("maLenhSanXuatId chưa có, bỏ qua auto-save");
      // } else {
      // }
      await this.saveCombined(this.maLenhSanXuatId);
      this.reloadData();
      this.goToBoxTab();
    } catch (err) {
      console.error("[handleBoxCreation] error", err);
      this.snackBar.open("Lỗi khi tạo thùng", "Đóng", { duration: 3000 });
    } finally {
      this.loadingBox = false;
    }
  }

  private generateBoxCode(
    index: number,
    xuongId?: string,
    nganhId?: string,
    toId?: string,
  ): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    const sequence = String(index).padStart(4, "0");

    // safePad có kiểu trả về rõ ràng : string
    const safePad = (s?: string): string =>
      s && s.toString().trim() !== ""
        ? s.toString().trim().padStart(2, "0")
        : "01";

    const xuongPart = safePad(xuongId);
    const nganhPart = safePad(nganhId);
    const toPart = safePad(toId);

    const boxCode = `B${xuongPart}${nganhPart}${toPart}${year}${month}${day}${hours}${minutes}${sequence}`;

    console.log("[generateBoxCode] Generated:", {
      input: { index, xuongId, nganhId, toId },
      parts: { xuongPart, nganhPart, toPart },
      result: boxCode,
    });

    return boxCode;
  }

  // Xử lý tạo tem BTP
  private async handleTemBTPCreation(
    data: BoxFormData,
    woId: string,
  ): Promise<void> {
    if (this.productionOrders.length === 0) {
      this.snackBar.open("Chưa có thông tin lệnh sản xuất!", "Đóng", {
        duration: 3000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      });
      return;
    }

    const version = this.productionOrders[0]?.version ?? "";
    const now = new Date();
    // counter bắt đầu từ số reel hiện có + 1
    let counter = (this.reelDataList?.length ?? 0) + 1;

    // Lấy lotNumber
    let lotNumber = "";
    // try {
    //   const res: any = await this.planningService.search(woId).toPromise();
    //   const item =
    //     res?.content?.find((c: any) => c.woId === woId) ?? res?.content?.[0];
    //   lotNumber = item?.lotNumber ?? "";
    // } catch (error) {
    //   console.error("Error fetching lotNumber:", error);
    //   lotNumber = "";
    // }
    // sau khi set this.productionOrders = [...]
    this.productionOrders[0].lotNumber =
      this.warehouseNoteInfo.lot_number ?? "";
    // hoặc lưu riêng
    lotNumber = this.warehouseNoteInfo.lot_number ?? "";
    console.log("Lot number from payload:", this.productionOrders[0].lotNumber);

    const productionOrder =
      this.productionOrders.find((po) => po.maWO === woId) ??
      this.productionOrders[0];

    // Tính tổng hiện tại và tổng sau khi tạo batch mới
    const currentTotal = (this.reelDataList || []).reduce(
      (sum, r) => sum + (Number(r.initialQuantity) || 0),
      0,
    );
    const newQuantity =
      Number(data.soLuongThung || 0) * Number(data.soLuongTrongThung || 0);
    const totalQuantityAfterCreation = currentTotal + newQuantity;

    // helper chuẩn hoá
    const norm = (v: any): string => {
      if (v === null || v === undefined) {
        return "";
      }
      return String(v).trim();
    };

    // manufacturingDate và expirationDate chuẩn (YYYYMMDD)
    const formatDateToYYYYMMDD = (
      date: Date | string | null | undefined,
    ): string => {
      if (!date) {
        const d = new Date();
        return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
      }

      const d = date instanceof Date ? date : new Date(date);

      if (isNaN(d.getTime())) {
        const fallback = new Date();
        return `${fallback.getFullYear()}${String(fallback.getMonth() + 1).padStart(2, "0")}${String(fallback.getDate()).padStart(2, "0")}`;
      }

      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    };

    // Lấy manufacturingDate từ form data
    const manufacturingDate = formatDateToYYYYMMDD(data.mfg);
    const expirationDate = (() => {
      const d = new Date();
      return `${d.getFullYear() + 2}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    })();

    // createdAt cho batch (ISO) giống pallet
    const createdAtForBatch = new Date().toISOString();

    // Set để kiểm tra reelID đã tồn tại
    const existingReelIDs = new Set(
      (this.reelDataList || []).map((r) => r.reelID),
    );

    const newReels: ReelData[] = [];

    const reelBaseDate: Date = (() => {
      if (!data.mfg) {
        return now; // fallback
      }

      const d = data.mfg instanceof Date ? data.mfg : new Date(data.mfg);
      if (isNaN(d.getTime())) {
        return now;
      }

      // Giữ ngày theo manufacturingDate, giờ theo hiện tại
      d.setHours(
        now.getHours(),
        now.getMinutes(),
        now.getSeconds(),
        now.getMilliseconds(),
      );

      return d;
    })();

    for (let i = 0; i < Number(data.soLuongThung || 0); i++) {
      // Sinh reelID và đảm bảo không trùng (so với existing + newReels)
      let reelID = this.generateReelID(
        reelBaseDate,
        productionOrder.maSAP ?? "",
        counter,
      );
      while (
        existingReelIDs.has(reelID) ||
        newReels.some((nr) => nr.reelID === reelID)
      ) {
        counter++;
        reelID = this.generateReelID(
          reelBaseDate,
          productionOrder.maSAP ?? "",
          counter,
        );
      }
      counter++;

      // chuẩn bị các trường dùng để tạo qrCode
      const f_reelID = norm(reelID);
      const f_partNumber = norm(`${productionOrder.maSAP}_V${version}`);
      const f_storageUnit = norm(productionOrder.maKhoNhap ?? "RD01");
      const f_vendor = norm("RD");
      const f_lot = norm(lotNumber);
      const f_userData1 = norm("NO");
      const f_userData2 = norm("NO");
      const f_userData3 = norm("NO");
      const f_userData4 = norm(`${productionOrder.maSAP}-${manufacturingDate}`);
      const f_userData5 = norm(productionOrder.maLenhSanXuat ?? "");
      const f_initialQuantity = norm(data.soLuongTrongThung ?? 0);
      const f_one = "1";
      const f_manufacturingDate = norm(manufacturingDate);
      const f_expirationDate = norm(expirationDate || "");
      const f_sapCode = norm(productionOrder.maSAP ?? "");

      const qrCodeValue = [
        f_reelID,
        f_partNumber,
        f_vendor,
        f_lot,
        f_userData1,
        f_userData2,
        f_userData3,
        f_userData4,
        f_userData5,
        f_initialQuantity,
        f_one,
        f_storageUnit,
        f_manufacturingDate,
        f_expirationDate,
        f_sapCode,
      ].join("#");

      const reelData: ReelData = {
        reelID,
        partNumber: f_partNumber,
        vendor: "RD",
        lot: lotNumber,
        userData5: productionOrder.maLenhSanXuat || "",
        initialQuantity: Number(data.soLuongTrongThung || 0),
        sapCode: productionOrder.maSAP || "",
        trangThai: "New",
        storageUnit: f_storageUnit,
        comments: data.comments ?? "",
        userData1: totalQuantityAfterCreation.toString(),
        userData2: data.rank ?? "",
        userData3: productionOrder.tenHangHoa ?? "",
        userData4: productionOrder.maSAP || "",
        TPNK: data.TPNK ?? "",
        rank: data.rank ?? "",
        msdLevel: "1",
        msdInitialFloorTime: "",
        spMaterialName: "",
        msdBagSealDate: "",
        marketUsage: "",
        quantityOverride: "",
        shelfTime: "",
        warningLimit: "",
        maximumLimit: "",
        warmupTime: "",
        subStorageUnit: "",
        locationOverride: "",
        expirationDate: f_expirationDate,
        manufacturingDate: f_manufacturingDate,
        partClass: "",
        tongSl: totalQuantityAfterCreation,
        qrCode: qrCodeValue,
        note: data.note ?? "",
        // Lưu createdAt giống pallet (ISO) để group client-side
        createdAt: createdAtForBatch,
        printStatus: false,
      };
      newReels.push(reelData);
      existingReelIDs.add(reelID);
      console.log("Thêm mới reelData (tạm):", reelData);
    }

    // Merge + dedupe: ưu tiên bản hiện có (server) nếu có, thêm newReels nếu reelID chưa tồn tại
    const mergedMap = new Map<string, ReelData>();
    for (const r of this.reelDataList || []) {
      mergedMap.set(r.reelID, r);
    }
    for (const nr of newReels) {
      if (!mergedMap.has(nr.reelID)) {
        mergedMap.set(nr.reelID, nr);
      } else {
        // nếu existing không có createdAt nhưng nr có, cập nhật createdAt
        const existing = mergedMap.get(nr.reelID)!;
        if (!existing.createdAt && nr.createdAt) {
          existing.createdAt = nr.createdAt;
        }
        // nếu muốn cập nhật các trường khác từ nr, làm merge ở đây
      }
    }

    // Gán lại reelDataList theo thứ tự: giữ thứ tự hiện có, thêm mới ở cuối
    this.reelDataList = Array.from(mergedMap.values());

    // Tính lại tổng sau khi tạo xong tất cả
    const finalTotal = this.reelDataList.reduce(
      (sum, r) => sum + (Number(r.initialQuantity) || 0),
      0,
    );

    // Cập nhật lại tongSl và userData1 cho tất cả reels
    this.reelDataList.forEach((reel) => {
      reel.tongSl = finalTotal;
      reel.userData1 = finalTotal.toString();
    });

    // Cập nhật tổng số lượng cho production order
    this.updateProductionOrderTotalBTP();

    console.log("Final reelDataList:", this.reelDataList);
    console.log(`Đã tạo ${newReels.length} reel items mới cho Tem BTP`);
    console.log(`Tổng số lượng: ${finalTotal}`);

    // if (this.maLenhSanXuatId == null) {
    //   console.warn("maLenhSanXuatId chưa có, bỏ qua auto-save");
    // } else {
    // }
    await this.saveCombined(this.maLenhSanXuatId);

    this.goToCreateTemTab();
  }

  private updateProductionOrderTotal(): void {
    const total = this.boxItems.reduce((sum, box) => sum + box.soLuongSp, 0);

    if (this.productionOrders.length > 0) {
      this.productionOrders[0].tongSoLuong = total;
    }
  }
  private updateProductionOrderTotalBTP(): void {
    const total = this.reelDataList.reduce(
      (sum, box) => sum + box.initialQuantity,
      0,
    );

    if (this.productionOrders.length > 0) {
      this.productionOrders[0].tongSoLuong = total;
    }
  }

  // Xử lý tạo pallet
  private async handlePalletCreation(data: PalletFormData): Promise<void> {
    const index = this.palletItems.length + 1;
    const subItems: PalletBoxItem[] = [];
    const now = new Date().toISOString();

    // Tính số pallet đã có cùng mã PO
    const existingCountSamePO = this.palletItems
      .filter((p) => p.poNumber === data.poNumber)
      .reduce((sum, p) => sum + p.subItems.length, 0);

    // Thứ tự pallet mới cho PO này
    let thuTuStart = existingCountSamePO + 1;

    for (let i = 1; i <= data.soLuongPallet; i++) {
      const palletCode = this.generatePalletCode(index, i);
      subItems.push({
        stt: i,
        maPallet: palletCode,
        tongSoThung: data.soLuongThungThucTe,
        thungScan: data.soLuongThungScan,
        qrCode: palletCode,
        tienDoScan: 0,
        sucChua: `${data.soLuongThungThucTe} thùng`,
        createdAt: now,
        // thêm trường thuTuPallet cho subItem nếu cần
        thuTuPallet: thuTuStart++,
      });
    }

    const newPallet: PalletItem = {
      stt: index,
      tenSanPham: data.tenSanPham,
      noSKU: data.noSKU,
      createdAt: now,
      tongPallet: data.soLuongPallet,
      tongSlSp: data.qtyPerBox,
      tongSoThung: data.soLuongThungThucTe,
      thungScan: data.soLuongThungScan,
      khachHang: data.khachHang,
      poNumber: data.poNumber,
      dateCode: data.dateCode,
      qdsx: data.qdsx,
      nguoiKiemTra: data.nguoiKiemTra,
      ketQuaKiemTra: data.ketQuaKiemTra,
      trangThaiIn: false,
      serialPallet: this.generatePalletCode(index, 1),
      subItems,
      nganh: this.productionOrders[0]?.nganh ?? "",
      to: this.productionOrders[0]?.to ?? "",
      note: data.note,
      maLenhSanXuatId: this.maLenhSanXuatId,
    };

    this.palletItems = [...this.palletItems, newPallet];

    console.log("Đã tạo Pallet với", data.soLuongPallet, "pallet con");
    console.log("SubItems:", subItems);

    if (this.maLenhSanXuatId == null) {
      console.warn("maLenhSanXuatId chưa có, bỏ qua auto-save");
    } else {
      await this.saveCombined(this.maLenhSanXuatId);
    }

    this.goToPalletTab();
    this.reloadData();
  }

  private generatePalletCode(sourceIndex: number, palletIndex: number): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    const sequence = String(palletIndex).padStart(4, "0");

    // Format: PYYYYMMDDHHMMSS + sourceIndex + sequence
    return `P${year}${month}${day}${hours}${minutes}${seconds}${sequence}`;
  }

  private removeBoxFromFE(index: number): void {
    this.boxItems = this.boxItems.filter((_, i) => i !== index);

    // Cập nhật lại STT
    this.boxItems = this.boxItems.map((b, idx) => ({
      ...b,
      stt: idx + 1,
    }));

    // Cập nhật tổng số lượng
    this.updateProductionOrderTotal();

    console.log(`Đã xóa thùng tại index ${index} khỏi FE`);
  }

  private removePalletSubFromFE(
    palletItem: PalletItem,
    subIndex: number,
  ): void {
    palletItem.subItems = palletItem.subItems.filter((_, i) => i !== subIndex);

    // Cập nhật lại STT
    palletItem.subItems = palletItem.subItems.map((sub, idx) => ({
      ...sub,
      stt: idx + 1,
    }));

    // Cập nhật tổng pallet
    palletItem.tongPallet = palletItem.subItems.length;

    // Nếu không còn pallet con nào → xóa luôn palletItem cha
    if (palletItem.subItems.length === 0) {
      this.palletItems = this.palletItems.filter((p) => p !== palletItem);
    }

    console.log(`Đã xóa pallet con tại index ${subIndex} khỏi FE`);
  }
  private removePalletGroupFromFE(palletItem: PalletItem): void {
    this.palletItems = this.palletItems.filter((p) => p !== palletItem);
    console.log(`Đã xóa pallet group khỏi FE`);
  }
  //generate realID
  private generateReelID(date: Date, sapCode: string, counter: number): string {
    // Format: YYMMDDHHMMXX00001
    // VD: 25112408082100001

    const year = date.getFullYear().toString().slice(-2); // 25
    const month = String(date.getMonth() + 1).padStart(2, "0"); // 11
    const day = String(date.getDate()).padStart(2, "0"); // 24
    const hours = String(date.getHours()).padStart(2, "0"); // 08
    const minutes = String(date.getMinutes()).padStart(2, "0"); // 08
    const seconds = String(date.getSeconds()).padStart(2, "0"); // 21

    // Lấy 2 số cuối của sapCode
    const sapCodeLast2 = sapCode.slice(-2); // 21 (từ maSAP)

    // Counter tự nhiên tăng dần (5 chữ số)
    const counterStr = String(counter).padStart(5, "0"); // 00001

    return `${year}${month}${day}${hours}${minutes}${seconds}${counterStr}`;
  }

  //map data detail
  private mapDetailsToBoxItems(details: any[]): BoxItem[] {
    console.log(" mapDetailsToBoxItems - Input:", details);

    //  Group theo: sapCode + lot + vendor + sp_material_name
    const grouped: { [key: string]: BoxItem } = {};

    for (const d of details) {
      //  Parse qty an toàn
      const qty =
        typeof d.initial_quantity === "number"
          ? d.initial_quantity
          : Number(d.initial_quantity) || 0;

      //  Key group theo thông tin sản phẩm
      const key = d.created_at;

      if (!grouped[key]) {
        //  Tạo BoxItem cha mới
        grouped[key] = {
          stt: Object.keys(grouped).length + 1,
          maSanPham: d.sap_code || "", //  Lấy từ sap_code
          lotNumber: (d.lot ?? d.lot_number ?? d.lotNumber ?? "")
            .toString()
            .trim(),
          vendor: d.vendor || "",
          version: this.productionOrders[0]?.version ?? "",
          tenSanPham: d.sp_material_name || "", //  Lấy từ sp_material_name
          soLuongThung: 0, // Sẽ tính = số subItems
          soLuongSp: 0, // Sẽ tính = tổng qty
          soLuongTrongThung: 0, // Sẽ tính = trung bình
          ghiChu: d.comments ?? "",
          kho: d.storage_unit ?? "RD",
          trangThaiIn: false,
          serialBox: "", // Box cha không có serial riêng
          subItems: [],
        };
      }

      //  Thêm box con vào subItems
      grouped[key].subItems.push({
        id: d.id,
        stt: grouped[key].subItems.length + 1,
        maThung: d.reel_id || "", //  Serial từ reel_id
        soLuong: qty,
      });

      //  Cập nhật tổng số
      grouped[key].soLuongThung = grouped[key].subItems.length;
      grouped[key].soLuongSp += qty;

      //  Tính số lượng trung bình trong 1 thùng
      grouped[key].soLuongTrongThung = Math.round(
        grouped[key].soLuongSp / grouped[key].soLuongThung,
      );
    }

    const result = Object.values(grouped);

    console.log(" mapDetailsToBoxItems - Output:", result);
    console.log(" Total BoxItems:", result.length);
    result.forEach((box, idx) => {
      console.log(` BoxItem ${idx + 1}:`, {
        maSanPham: box.maSanPham,
        tenSanPham: box.tenSanPham,
        soLuongThung: box.soLuongThung,
        soLuongSp: box.soLuongSp,
        soLuongTrongThung: box.soLuongTrongThung,
        subItemsCount: box.subItems.length,
        subItems: box.subItems,
      });
    });

    return result;
  }
  //  THÊM HÀM MAP CHO PALLET ITEMS
  private mapPalletsToPalletItems(palletDetails: any[]): PalletItem[] {
    const grouped: { [key: string]: PalletItem } = {};

    const normalize = (v: any): string => {
      if (v === null || v === undefined) {
        return "";
      }
      return String(v).trim();
    };

    const makeKey = (detail: any): string => {
      // Nếu bạn muốn gộp chỉ theo po_number, đổi thành: return normalize(detail.po_number);
      const updatedAt = normalize(detail.updated_at);
      const po = normalize(detail.po_number);
      const qdsx = normalize(detail.qdsx_no);
      const sku = normalize(detail.item_no_sku);
      const customer = normalize(detail.customer_name);
      const result = normalize(detail.inspection_result);
      const note = normalize(detail.note);
      const dateCode = normalize(detail.date_code);
      // Dùng dấu phân cách rõ ràng để tránh nhầm lẫn
      return `${updatedAt}|${po}|${qdsx}|${sku}|${customer}|${result}|${note}|${dateCode}`;
    };

    const findLotBySerial = (serialRaw: any): string => {
      const serial = normalize(serialRaw);
      if (!serial) {
        return "";
      }

      for (const box of this.boxItems ?? []) {
        const boxSerial = normalize(box.serialBox);
        if (boxSerial && boxSerial === serial) {
          return normalize(box.lotNumber);
        }

        const sub = (box.subItems ?? []).find(
          (s: any) => normalize(s.maThung) === serial,
        );
        if (sub) {
          return normalize(box.lotNumber);
        }
      }
      return "";
    };

    for (const detail of palletDetails) {
      const key = makeKey(detail);

      if (!grouped[key]) {
        grouped[key] = {
          id: detail.id,
          stt: Object.keys(grouped).length + 1,
          tenSanPham: this.productionOrders?.[0]?.tenHangHoa ?? "",
          noSKU: detail.item_no_sku ?? "",
          createdAt: detail.production_date ?? "",
          tongPallet: 0,
          tongSlSp: 0,
          tongSoThung: 0,
          khachHang: detail.customer_name ?? "",
          poNumber: detail.po_number ?? "",
          dateCode: detail.date_code ?? "",
          thuTuPallet: detail.pallet_index ?? "",
          qdsx: detail.qdsx_no ?? "",
          nguoiKiemTra: detail.inspector_name ?? "",
          ketQuaKiemTra: detail.inspection_result ?? "",
          trangThaiIn: detail.print_status,
          note: detail.note ?? "",
          serialPallet: "",
          subItems: [],
          tienDoScan: 0,
          lotNumber: "",
        };
      }

      const serialPallet = normalize(detail.serial_pallet);
      const foundLot = findLotBySerial(serialPallet);

      const subItem = {
        id: detail.id,
        stt: grouped[key].subItems.length + 1,
        maPallet: detail.serial_pallet,
        tongSoThung: Number(detail.num_box_actual ?? 0),
        thungScan: Number(detail.num_box_config ?? 1),
        qrCode: detail.serial_pallet,
        tienDoScan: Number(detail.scan_progress ?? 0),
        sucChua: `${Number(detail.num_box_actual ?? 0)} thùng`,
        wmsSent: detail.wms_send_status,
        thuTuPallet: detail.pallet_index,
        lotNumber: foundLot,
        printStatus: Boolean(detail.print_status),
      };

      grouped[key].subItems.push(subItem);

      if (!grouped[key].lotNumber && foundLot) {
        grouped[key].lotNumber = foundLot;
      }

      // Cập nhật tổng số liệu
      grouped[key].tongPallet = grouped[key].subItems.length;
      grouped[key].tongSoThung += Number(detail.num_box_actual ?? 0);
      // Nếu quantity_per_box là số lượng SP trên 1 thùng, tổng SP phải cộng (num_box_actual * quantity_per_box)
      const qtyPerBox = Number(
        detail.quantity_per_box ?? detail.quantityPerBox ?? 0,
      );
      grouped[key].tongSlSp = qtyPerBox;
      grouped[key].trangThaiIn =
        grouped[key].trangThaiIn || Boolean(detail.print_status);
    }

    return Object.values(grouped);
  }

  private initCheckboxSelection(): void {
    this.selectedReelIds.clear();
    this.reelGroups
      .flatMap((g) => g.subItems)
      .filter((si) => si.printStatus === false)
      .forEach((si) => this.selectedReelIds.add(si.reelID));
  }

  //  THÊM HÀM MAP CHO REEL DATA (Tem BTP)
  private mapDetailsToReelData(details: unknown[]): ReelGroup[] {
    // this.initCheckboxSelection();
    console.log("mapDetailsToReelData - Input:", details);

    const grouped: Record<string, ReelGroup & { id?: number }> = {};
    const seenReelIDs = new Set<string>();

    const normalize = (v: any): string => {
      if (v === null || v === undefined) {
        return "";
      }
      return String(v).trim();
    };

    // Tạo localMap từ reelDataList (client cache) để lấy createdAt cục bộ nếu có
    const localMap = new Map<string, ReelData>();
    (this.reelDataList || []).forEach((r) => {
      if (r.reelID) {
        localMap.set(String(r.reelID), r);
      }
    });

    // Helper tạo key giống pallet: kết hợp createdAt + sap + part + lot + user_data_3
    const makeKey = (d: Record<string, unknown>): string => {
      const createdAt = normalize(d.created_at ?? d.createdAt ?? "");
      const sap = normalize(d.sap_code ?? d.user_data_4 ?? "");
      const part = normalize(d.part_number ?? "");
      const lot = normalize(d.lot ?? "");
      const user3 = normalize(d.user_data_3 ?? d.sp_material_name ?? "");
      return `${createdAt}|${sap}|${part}|${lot}|${user3}`;
    };

    for (const raw of details) {
      const d = raw as Record<string, unknown>;

      const qty =
        typeof d.initial_quantity === "number"
          ? (d.initial_quantity as number)
          : Number(d.initial_quantity as string) || 0;

      const reelId = normalize(d.reel_id ?? d.reelID ?? "");

      // Nếu đã xử lý reelId này (trùng), bỏ qua để tránh lặp
      if (reelId && seenReelIDs.has(reelId)) {
        continue;
      }

      // Lấy các nguồn batch/created:
      const batchFromField = normalize(
        d.batch_id ?? d.batchKey ?? d.batch ?? "",
      );
      const createdAtServer = normalize(d.created_at ?? d.createdAt ?? "");

      // Lấy createdAt cục bộ nếu có (client-side batchId khi tạo)
      const local = reelId ? localMap.get(reelId) : undefined;
      const localCreatedAt = local?.createdAt ? normalize(local.createdAt) : "";

      // parse batch trong qr_code nếu có token BATCH:... (nếu bạn từng dùng)
      const qrRaw = normalize(d.qr_code ?? "");
      let batchFromQr = "";
      if (qrRaw) {
        const m = qrRaw.match(/BATCH:([^#]+)/);
        if (m && m[1]) {
          batchFromQr = m[1];
        }
      }

      // Chọn key ưu tiên: batchFromField -> localCreatedAt -> batchFromQr -> createdAtServer -> fallback makeKey
      let key =
        batchFromField || localCreatedAt || batchFromQr || createdAtServer;
      if (!key) {
        key = makeKey(d);
      }

      if (!grouped[key]) {
        grouped[key] = {
          id: undefined,
          reelGroupCreatedAt: key,
          stt: Object.keys(grouped).length + 1,
          partNumber: (d.part_number as string) ?? "",
          sapCode: (d.sap_code as string) ?? (d.user_data_4 as string) ?? "",
          lot: (d.lot as string) ?? "",
          vendor: (d.vendor as string) ?? "",
          tenSanPham:
            (d.user_data_3 as string) ?? (d.sp_material_name as string) ?? "",
          soLuongThung: 0,
          soLuongSp: 0,
          soLuongTrongThung: 0,
          comments: (d.comments as string) ?? "",
          storageUnit: (d.storage_unit as string) ?? "",
          trangThai: (d.trang_thai as string) ?? "Active",
          subItems: [],
          createdAt: key,
          TPNK: (d.tp_nk as string) ?? "",
          rank: (d.rank as string) ?? "",
          note: (d.note_2 as string) ?? "",
        } as ReelGroup & { id?: number };
      }

      const subItem: ReelSubItem = {
        id: (d.id as number) ?? undefined,
        reelID: reelId,
        partNumber: (d.part_number as string) ?? "",
        lot: (d.lot as string) ?? "",
        userData1: (d.user_data_1 as string) ?? "",
        userData2: (d.user_data_2 as string) ?? "",
        userData3: (d.user_data_3 as string) ?? "",
        userData4: (d.user_data_4 as string) ?? "",
        userData5: (d.user_data_5 as string) ?? "",
        initialQuantity: qty,
        expirationDate: (d.expiration_date as string) ?? "",
        manufacturingDate: (d.manufacturing_date as string) ?? "",
        qrCode: (d.qr_code as string) ?? "",
        comments: (d.comments as string) ?? "",
        createdAt: key,
        TPNK: (d.tp_nk as string) ?? "",
        rank: (d.rank as string) ?? "",
        note: (d.note_2 as string) ?? "",
        printStatus: (d.print_status as boolean) ?? false,
      };

      // push subItem và cập nhật tổng
      grouped[key].subItems.push(subItem);
      grouped[key].soLuongThung = grouped[key].subItems.length;
      grouped[key].soLuongSp += qty;
      grouped[key].soLuongTrongThung = Math.round(
        grouped[key].soLuongSp / Math.max(1, grouped[key].soLuongThung),
      );
      grouped[key].printStatus = grouped[key].subItems.every(
        (s) => s.printStatus,
      );

      // set id nhóm nếu có
      if (
        grouped[key].id === undefined &&
        subItem.id !== undefined &&
        subItem.id !== null
      ) {
        grouped[key].id = subItem.id;
      }

      // đánh dấu reelId đã seen để tránh lặp
      if (reelId) {
        seenReelIDs.add(reelId);
      }
    }

    // Map sang ReelGroup[] và đảm bảo stt + id được giữ
    const result: ReelGroup[] = Object.values(grouped).map((group, index) => {
      const out: ReelGroup & { id?: number } = {
        ...group,
        stt: index + 1,
      };
      return out as ReelGroup;
    });

    console.log("mapDetailsToReelData - Output (groups):", result);
    console.log("Total Reel Groups:", result.length);

    return result;
  }

  private parseApiDateToDate(value?: string | null): Date | null {
    if (!value) {
      return null;
    }

    // Nếu dạng "YYYYMMDD" (ví dụ "20251222")
    const compact = String(value).trim();
    if (/^\d{8}$/.test(compact)) {
      const y = Number(compact.slice(0, 4));
      const m = Number(compact.slice(4, 6)) - 1; // monthIndex
      const d = Number(compact.slice(6, 8));
      const dt = new Date(y, m, d);
      return isNaN(dt.getTime()) ? null : dt;
    }

    return null;
  }

  private loadMaKhoNhapOptionsTP(): void {
    this.planningService.getAreas().subscribe({
      next: (areas: Area[]) => {
        // lọc chỉ những kho đang active
        const activeAreas = areas.filter((a) => a.isActive);

        // map sang options
        this.maKhoNhapOptionsTP = activeAreas.map((a) => ({
          value: a.code,
          label: `${a.code} - ${a.name}`,
        }));

        console.log("Options TP:", this.maKhoNhapOptionsTP);
      },
      error: (err) => {
        console.error("Lỗi lấy danh sách area:", err);
        this.snackBar.open("Không lấy được danh sách kho nhập", "Đóng", {
          duration: 3000,
        });
      },
    });
  }

  //in tat ca
  private openPrintDialogFromAddNew(data: PrintPalletData[]): void {
    const printRef = this.dialog.open(PrintPalletDialogComponent, {
      width: "100vw",
      height: "100vh",
      maxWidth: "100vw",
      maxHeight: "100vh",
      panelClass: "print-dialog-fullscreen",
      data: data, // Truyền array
      disableClose: false,
    });
    const printInstance = printRef.componentInstance;
    printRef.afterClosed().subscribe(() => {
      if (printInstance.hasPrinted) {
        this.reloadData();
      }
    });
  }
  //load tien do trong package
  private loadAllPalletProgressAsync(
    allPallets: PalletDetailData[],
  ): Promise<PalletDetailData[]> {
    // console.log(`Bắt đầu load tiến độ cho ${allPallets.length} pallet...`);

    const promises = allPallets.map((pallet, index) => {
      if (!pallet.serialPallet) {
        // console.warn(`Pallet ${index + 1}: Không có serialPallet, skip`);
        return Promise.resolve();
      }

      return new Promise<void>((resolve) => {
        this.planningService.getMappings(pallet.serialPallet).subscribe({
          next: (mappings) => {
            // console.log(`Pallet ${pallet.serialPallet}:`, {
            //   totalMappings: mappings?.length || 0,
            //   rawMappings: mappings
            // });

            // Kiểm tra mappings có hợp lệ không
            if (!mappings || !Array.isArray(mappings)) {
              console.warn(`${pallet.serialPallet}: mappings không hợp lệ`);
              pallet.tienDoScan = 0;
              pallet.scannedBoxes = [];
              resolve();
              return;
            }

            const successMappings = mappings.filter((m) => m.status === 1);
            console.log(` Success mappings: ${successMappings.length}`);

            // Chuẩn hóa và validate serial_box
            const scanned = successMappings
              .map((m) => {
                const serial = m.serial_box;
                // Kiểm tra kỹ hơn
                if (serial === null || serial === undefined || serial === "") {
                  return "";
                }
                return typeof serial === "string"
                  ? serial.trim()
                  : String(serial).trim();
              })
              .filter((s) => s.length > 0); // Chỉ lấy string có nội dung

            // Loại bỏ trùng lặp
            const uniqueScanned = [...new Set(scanned)];

            pallet.tienDoScan = uniqueScanned.length;
            pallet.scannedBoxes = uniqueScanned;

            console.log(
              `${pallet.serialPallet}: ${uniqueScanned.length} boxes scanned`,
              uniqueScanned,
            );
            resolve();
          },
          error: (err) => {
            if (err?.status === 404) {
              console.log(
                ` ${pallet.serialPallet}: Chưa có mapping (404) → chưa scan`,
              );
              pallet.tienDoScan = 0;
              pallet.scannedBoxes = [];
            } else {
              console.error(`Error loading ${pallet.serialPallet}:`, err);
              pallet.tienDoScan = 0;
              pallet.scannedBoxes = [];
            }
            resolve();
          },
        });
      });
    });

    return Promise.all(promises).then(() => {
      console.log(`Hoàn tất load tiến độ cho ${allPallets.length} pallet`);

      // Log tổng quan
      const summary = allPallets.map((p) => ({
        serial: p.serialPallet,
        scanned: p.tienDoScan,
        total: p.tongSoThung,
        boxes: p.scannedBoxes?.length || 0,
      }));
      console.table(summary);

      return allPallets;
    });
  }

  private loadPalletProgress(
    item: PalletBoxItem,
    maLenhSanXuatId: number,
  ): void {
    if (!item.maPallet) {
      console.warn(" Missing maPallet, cannot load progress");
      return;
    }

    // Set loading state
    this.isLoadingProgress[item.maPallet] = true;

    // Gọi API lấy danh sách box đã scan cho pallet này
    this.planningService
      .getMappings(item.maPallet)
      .pipe(
        finalize(() => {
          this.isLoadingProgress[item.maPallet] = false;
        }),
      )
      .subscribe({
        next: (mappings) => {
          // Lọc ra các box có status = 1 (success)
          const successMappings = mappings.filter((m) => m.status === 1);

          // Update tiến độ
          item.tienDoScan = successMappings.length;
          item.scannedBoxes = successMappings.map((m) => m.serial_box);
        },
        error: (error) => {
          // 404 = chưa có box nào được scan → OK
          if (error.status === 404) {
            console.log(` Pallet ${item.maPallet}: Chưa có box nào được scan`);
            item.tienDoScan = 0;
            item.scannedBoxes = [];
          } else {
            console.error(
              `Error loading progress for ${item.maPallet}:`,
              error,
            );
            item.tienDoScan = 0;
          }
        },
      });
  }
  private reloadData(): void {
    if (!this.maLenhSanXuatId) {
      return;
    }

    this.planningService
      .findWarehouseNoteWithChildren(this.maLenhSanXuatId)
      .subscribe({
        next: (httpResp: HttpResponse<any>) => {
          const response: WarehouseNoteResponse | null = httpResp?.body ?? null;

          if (!response) {
            console.warn("reloadData: response body is empty");
            return;
          }

          /* ================= PALLET ================= */
          if (response.pallet_infor_details) {
            this.pallets = response.pallet_infor_details;

            this.palletItems = this.mapPalletsToPalletItems(this.pallets).map(
              (p) => ({
                ...p,
                maLenhSanXuatId: this.maLenhSanXuatId,
              }),
            );

            this.computePalletSummary();
          } else {
            console.warn(
              "reloadData: pallet_infor_details not found",
              response,
            );
          }

          /* ================= BOX ================= */
          if (response.warehouse_note_info_details) {
            this.boxItems = this.mapDetailsToBoxItems(
              response.warehouse_note_info_details,
            );

            this.computeBoxSummary(); // nếu anh có hàm này
          } else {
            console.warn(
              "reloadData: warehouse_note_info_details not found",
              response,
            );
          }
        },

        error: (err) => {
          console.error("Error reloading data:", err);
        },
      });
  }

  private handleLoadedWarehouseNoteResponse(
    response: WarehouseNoteResponse,
  ): void {
    if (!response) {
      return;
    }
    this.warehouseNoteInfo = response.warehouse_note_info;
    this.details = (response.warehouse_note_info_details ?? []) as ReelData[];
    this.mappings = response.serial_box_pallet_mappings ?? [];
    this.pallets = (response.pallet_infor_details ?? []) as PalletItem[];

    this.maLenhSanXuatId = this.warehouseNoteInfo.id;

    this.productionOrders = [
      {
        id: this.warehouseNoteInfo.id,
        maLenhSanXuat: this.warehouseNoteInfo.ma_lenh_san_xuat,
        maSAP: this.warehouseNoteInfo.sap_code,
        tenHangHoa: this.warehouseNoteInfo.sap_name,
        maWO: this.warehouseNoteInfo.work_order_code,
        version: this.warehouseNoteInfo.version,
        maKhoNhap: this.warehouseNoteInfo.storage_code,
        tongSoLuong: this.warehouseNoteInfo.total_quantity,
        trangThai: this.warehouseNoteInfo.trang_thai,
        loaiSanPham: this.warehouseNoteInfo.product_type,
        nganh: this.warehouseNoteInfo.branch,
        to: this.warehouseNoteInfo.group_name,
        woId: this.warehouseNoteInfo.work_order_code,
        lotNumber: this.warehouseNoteInfo.lot_number,
      },
    ];

    this.isThanhPham = this.productionOrders[0]?.loaiSanPham === "Thành phẩm";

    if (this.details && this.details.length > 0) {
      if (this.warehouseNoteInfo.product_type === "Thành phẩm") {
        // Thành phẩm: map về boxItems như trước
        this.boxItems = this.mapDetailsToBoxItems(this.details);
        const total = this.boxItems.reduce(
          (sum, b) => sum + (b.soLuongSp ?? 0),
          0,
        );
        this.productionOrders[0].tongSoLuong = total;
        this.computeBoxSummary();
      } else {
        // Bán thành phẩm: map về nhóm (ReelGroup[]) rồi flatten về ReelData[] để dùng tiếp
        const groups = this.mapDetailsToReelData(this.details as unknown[]); // trả về ReelGroup[]
        this.reelGroups = groups;
        this.initCheckboxSelection();

        // Flatten subItems thành danh sách ReelData (hoặc tương đương ReelData)
        // Flatten subItems thành danh sách ReelData (không dùng flatMap để tương thích TS target cũ)
        const flatReels: ReelData[] = groups.reduce((acc: ReelData[], g) => {
          const mapped = g.subItems.map((si) => ({
            id: si.id,
            reelID: si.reelID,
            partNumber: si.partNumber ?? g.partNumber ?? "",
            vendor: g.vendor ?? "",
            lot: si.lot ?? g.lot ?? "",
            userData1: si.userData1 ?? "",
            userData2: si.userData2 ?? "",
            userData3: si.userData3 ?? "",
            userData4: si.userData4 ?? "",
            userData5: si.userData5 ?? "",
            initialQuantity: si.initialQuantity ?? 0,
            msdLevel: "1",
            msdInitialFloorTime: "",
            msdBagSealDate: "",
            marketUsage: "",
            quantityOverride: "",
            shelfTime: "",
            spMaterialName: g.tenSanPham ?? "",
            warningLimit: "",
            maximumLimit: "",
            comments: si.comments ?? g.comments ?? "",
            warmupTime: "",
            storageUnit: g.storageUnit ?? "",
            subStorageUnit: "",
            locationOverride: "",
            expirationDate: si.expirationDate ?? "",
            manufacturingDate: si.manufacturingDate ?? "",
            partClass: "",
            sapCode: g.sapCode ?? "",
            trangThai: g.trangThai ?? "Active",
            TPNK: si.TPNK ?? "",
            rank: si.rank ?? "",
            qrCode: si.qrCode ?? "",
            tongSl: 0, // sẽ cập nhật sau khi tính tổng
            note: si.note ?? "",
          })) as ReelData[];

          return acc.concat(mapped);
        }, []);

        // Tính tổng số lượng dựa trên danh sách phẳng
        const total = flatReels.reduce(
          (sum, r) => sum + (r.initialQuantity ?? 0),
          0,
        );

        // Cập nhật tongSl cho mỗi reel nếu bạn muốn lưu tổng vào từng item
        flatReels.forEach((r) => (r.tongSl = total));

        // Gán vào reelDataList để các logic khác (tính tổng, tìm reel) vẫn hoạt động
        this.reelDataList = flatReels;

        // Gán tổng vào productionOrders
        this.productionOrders[0].tongSoLuong = total;
      }
    }

    if (this.pallets && this.pallets.length > 0) {
      this.palletItems = this.mapPalletsToPalletItems(this.pallets).map(
        (p) => ({ ...p, maLenhSanXuatId: this.maLenhSanXuatId }),
      );
      this.computePalletSummary();
    }

    // hiển thị tab theo loại
    const loai = this.productionOrders[0]?.loaiSanPham;
    if (loai === "Thành phẩm") {
      this.showThungTab = true;
      this.showPalletTab = true;
      this.showTemBtpTab = false;
      this.loadMaKhoNhapOptionsTP();
    } else if (loai === "Bán thành phẩm") {
      this.goToCreateTemTab();
      this.showTemBtpTab = true;
      this.showPalletTab = true;
      this.showThungTab = false;
    }
  }
  private searchWorkOrder(woId: string): Observable<{
    type: "ERROR" | "NEW_ORDER";
    data: any[] | null;
  }> {
    return this.planningService.search(woId).pipe(
      timeout(10000),
      map((searchRes) => {
        const items = searchRes?.content ?? [];
        const filtered = items.filter((item) => item.woId === woId);

        if (filtered.length === 0) {
          this.snackBar.open("Không tìm thấy thông tin đơn sản xuất", "Đóng", {
            duration: 3000,
          });
          return { type: "ERROR" as const, data: null };
        }

        // Sắp xếp và lấy item mới nhất
        const sorted = [...filtered].sort((a, b) => {
          // Sắp xếp theo id, createdDate, hoặc timestamp giảm dần
          const idA = Number(a.id ?? 0);
          const idB = Number(b.id ?? 0);
          return idB - idA; // Lấy mới nhất
        });

        const latestItem = sorted[0];

        console.log(
          `Found ${filtered.length} items for woId ${woId}, using latest:`,
          latestItem,
        );

        // Chỉ trả về 1 item mới nhất trong array
        return {
          type: "NEW_ORDER" as const,
          data: [latestItem], // Wrap trong array để giữ nguyên logic downstream
        };
      }),
      catchError((err) => {
        console.error("Lỗi search hoặc timeout:", err);
        this.snackBar.open("Không tìm thấy thông tin đơn sản xuất", "Đóng", {
          duration: 3000,
        });
        return of({ type: "ERROR" as const, data: null });
      }),
    );
  }
  private handleExistingWarehouseNote(payload: WarehouseNoteResponse): void {
    if (typeof this.handleLoadedWarehouseNoteResponse === "function") {
      this.handleLoadedWarehouseNoteResponse(payload);
    } else {
      // Xử lý thủ công
      this.warehouseNoteInfo = payload.warehouse_note_info;
      this.details = (payload.warehouse_note_info_details ?? []) as ReelData[];
      this.mappings = payload.serial_box_pallet_mappings ?? [];
      this.pallets = (payload.pallet_infor_details ?? []) as PalletItem[];

      this.maLenhSanXuatId = this.warehouseNoteInfo.id;

      // Lấy tên ngành và tổ từ warehouse_note_info
      const branchCode = this.warehouseNoteInfo.branch?.trim();
      const groupCode = this.warehouseNoteInfo.group_name?.trim();

      console.log("[handleExistingWarehouseNote] Branch & Group from API:", {
        branchCode,
        groupCode,
      });

      // Hàm xử lý mapping
      const processMapping = (workshops: any[]): void => {
        const mapped = this.resolveCodesFromHierarchy(
          workshops,
          branchCode,
          groupCode,
        );

        console.log("[handleExistingWarehouseNote] Mapped codes:", mapped);
        const existingStorage = this.warehouseNoteInfo.storage_code?.trim();
        let autoWarehouse = existingStorage || "";

        // if (
        //   !autoWarehouse &&
        //   this.warehouseNoteInfo.product_type === "Bán thành phẩm"
        // ) {
        //   autoWarehouse = this.autoSelectWarehouse(mapped.nganh ?? branchCode);
        //   if (autoWarehouse) {
        //     console.log(
        //       "[handleExistingWarehouseNote] Auto-selected warehouse:",
        //       autoWarehouse,
        //     );
        //   }
        // }
        if (!autoWarehouse) {
          // Auto-select cho cả BTP, TP và null
          autoWarehouse = this.autoSelectWarehouse(
            mapped.nganh ?? branchCode,
            this.warehouseNoteInfo.product_type,
          );
        }
        this.productionOrders = [
          {
            id: this.warehouseNoteInfo.id,
            maLenhSanXuat: this.warehouseNoteInfo.ma_lenh_san_xuat,
            maSAP: this.warehouseNoteInfo.sap_code,
            tenHangHoa: this.warehouseNoteInfo.sap_name,
            maWO: this.warehouseNoteInfo.work_order_code,
            version: this.warehouseNoteInfo.version,
            maKhoNhap: autoWarehouse,
            tongSoLuong: this.warehouseNoteInfo.total_quantity,
            trangThai: this.warehouseNoteInfo.trang_thai,
            loaiSanPham: this.warehouseNoteInfo.product_type,
            xuong: mapped.xuong,
            xuongId: mapped.xuongId,
            nganh: mapped.nganh,
            nganhId: mapped.nganhId,
            to: mapped.to,
            toId: mapped.toId,
            woId: this.warehouseNoteInfo.work_order_code,
            lotNumber: this.warehouseNoteInfo.lot_number,
          },
        ];

        console.log(
          "[handleExistingWarehouseNote] Final productionOrders:",
          this.productionOrders[0],
        );

        this.isThanhPham =
          this.productionOrders[0]?.loaiSanPham === "Thành phẩm";

        if (this.details && this.details.length > 0) {
          if (this.warehouseNoteInfo.product_type === "Thành phẩm") {
            this.boxItems = this.mapDetailsToBoxItems(this.details);
            const total = this.boxItems.reduce(
              (sum, b) => sum + (b.soLuongSp ?? 0),
              0,
            );
            this.productionOrders[0].tongSoLuong = total;
            this.computeBoxSummary();
          } else if (this.warehouseNoteInfo.product_type === "Bán thành phẩm") {
            // Bán thành phẩm: map về nhóm (ReelGroup[]) rồi flatten về ReelData[] để dùng tiếp
            const groups = this.mapDetailsToReelData(this.details as unknown[]); // trả về ReelGroup[]
            this.reelGroups = groups;
            this.initCheckboxSelection();

            // Flatten subItems thành danh sách ReelData (hoặc tương đương ReelData)
            const flatReels: ReelData[] = groups.reduce(
              (acc: ReelData[], g) => {
                const mappedR = g.subItems.map((si) => ({
                  id: si.id,
                  reelID: si.reelID,
                  partNumber: si.partNumber ?? g.partNumber ?? "",
                  vendor: g.vendor ?? "",
                  lot: si.lot ?? g.lot ?? "",
                  userData1: si.userData1 ?? "",
                  userData2: si.userData2 ?? "",
                  userData3: si.userData3 ?? "",
                  userData4: si.userData4 ?? "",
                  userData5: si.userData5 ?? "",
                  initialQuantity: si.initialQuantity ?? 0,
                  msdLevel: "1",
                  msdInitialFloorTime: "",
                  msdBagSealDate: "",
                  marketUsage: "",
                  quantityOverride: "",
                  shelfTime: "",
                  spMaterialName: g.tenSanPham ?? "",
                  warningLimit: "",
                  maximumLimit: "",
                  comments: si.comments ?? g.comments ?? "",
                  warmupTime: "",
                  storageUnit: g.storageUnit ?? "",
                  subStorageUnit: "",
                  locationOverride: "",
                  expirationDate: si.expirationDate ?? "",
                  manufacturingDate: si.manufacturingDate ?? "",
                  partClass: "",
                  sapCode: g.sapCode ?? "",
                  trangThai: g.trangThai ?? "Active",
                  TPNK: si.TPNK ?? "",
                  rank: si.rank ?? "",
                  qrCode: si.qrCode ?? "",
                  tongSl: 0, // sẽ cập nhật sau
                  note: si.note ?? "",
                  printStatus: si.printStatus ?? false,
                })) as ReelData[];

                return acc.concat(mappedR);
              },
              [],
            );

            // Tính tổng và cập nhật tongSl cho từng reel nếu cần
            const total = flatReels.reduce(
              (sum, r) => sum + (r.initialQuantity ?? 0),
              0,
            );
            flatReels.forEach((r) => (r.tongSl = total));

            // Gán vào reelDataList để các logic khác vẫn hoạt động
            this.reelDataList = flatReels;

            // Cập nhật tổng cho production order
            this.productionOrders[0].tongSoLuong = total;
          }
        }

        if (this.pallets && this.pallets.length > 0) {
          this.palletItems = this.mapPalletsToPalletItems(this.pallets).map(
            (p) => ({
              ...p,
              maLenhSanXuatId: this.maLenhSanXuatId,
            }),
          );
          this.computePalletSummary();
        }

        const loai = this.productionOrders[0]?.loaiSanPham;
        if (loai === "Thành phẩm") {
          this.showThungTab = true;
          this.showPalletTab = true;
          this.showTemBtpTab = false;
          this.loadMaKhoNhapOptionsTP();
        } else if (loai === "Bán thành phẩm") {
          this.showTemBtpTab = true;
          this.showPalletTab = true;
          this.showThungTab = false;
        } else {
          this.loadMaKhoNhapOptionsTP();
        }
      };
      if (this.hierarchyCache.length > 0) {
        console.log("Using hierarchy cache");
        processMapping(this.hierarchyCache);
      } else {
        console.log("Loading hierarchy from API");
        this.planningService
          .getHierarchy()
          .pipe(
            catchError((err) => {
              console.error("Lỗi lấy hierarchy:", err);
              return of([]);
            }),
          )
          .subscribe((workshops) => {
            this.hierarchyCache = workshops; // Cache for next time
            processMapping(workshops);
          });
      }
    }
  }

  // Thêm hàm helper này vào class
  private refreshReelGroupsFromDetails(): void {
    if (!this.details || this.details.length === 0) {
      this.reelGroups = [];
      this.reelDataList = [];
      console.log("No details to refresh");
      return;
    }

    console.log("Refreshing reelGroups from details...");
    console.log("Details count:", this.details.length);
    console.log("Sample detail:", this.details[0]);

    // Map lại details thành ReelGroup
    this.reelGroups = this.mapDetailsToReelData(this.details as unknown[]);
    this.initCheckboxSelection();
    console.log("ReelGroups after refresh:", this.reelGroups.length);

    // Flatten lại reelDataList từ reelGroups
    const flatReels: ReelData[] = this.reelGroups.reduce(
      (acc: ReelData[], g) => {
        const mappedR = g.subItems.map((si) => ({
          id: si.id,
          reelID: si.reelID,
          partNumber: si.partNumber ?? g.partNumber ?? "",
          vendor: g.vendor ?? "RD",
          lot: si.lot ?? g.lot ?? "",
          userData1: si.userData1 ?? "",
          userData2: si.userData2 ?? "",
          userData3: si.userData3 ?? "",
          userData4: si.userData4 ?? "",
          userData5: si.userData5 ?? "",
          initialQuantity: si.initialQuantity ?? 0,
          msdLevel: "1",
          msdInitialFloorTime: "",
          msdBagSealDate: "",
          marketUsage: "",
          quantityOverride: "",
          shelfTime: "",
          spMaterialName: "",
          warningLimit: "",
          maximumLimit: "",
          comments: si.comments ?? g.comments ?? "",
          warmupTime: "",
          storageUnit: g.storageUnit ?? "",
          subStorageUnit: "",
          locationOverride: "",
          expirationDate: si.expirationDate ?? "",
          manufacturingDate: si.manufacturingDate ?? "",
          partClass: "",
          sapCode: g.sapCode ?? "",
          trangThai: g.trangThai ?? "New",
          TPNK: si.TPNK ?? "",
          rank: si.rank ?? "",
          qrCode: si.qrCode ?? "",
          tongSl: 0,
          note: si.note ?? "",
        })) as ReelData[];

        return acc.concat(mappedR);
      },
      [],
    );

    const total = flatReels.reduce(
      (sum, r) => sum + (r.initialQuantity ?? 0),
      0,
    );
    flatReels.forEach((r) => (r.tongSl = total));

    this.reelDataList = flatReels;

    // Cập nhật tổng số lượng cho production order
    if (this.productionOrders[0]) {
      this.productionOrders[0].tongSoLuong = total;
    }

    console.log("ReelDataList refreshed:", this.reelDataList.length);
    console.log("Total quantity:", total);
  }

  // Helper method xử lý production order mới
  private handleNewProductionOrder(filtered: any[], woId: string): void {
    if (!filtered || filtered.length === 0) {
      this.snackBar.open("Không có dữ liệu đơn sản xuất", "Đóng", {
        duration: 3000,
      });
      return;
    }

    // Nếu có nhiều items, log cảnh báo và chỉ lấy cái đầu tiên
    if (filtered.length > 1) {
      console.warn(
        `Found ${filtered.length} items for woId ${woId}, using first item only`,
      );
    }

    // Chỉ lấy 1 item đầu tiên (hoặc mới nhất nếu đã sort ở upstream)
    const item = filtered[0];

    this.productionOrders = [
      {
        maLenhSanXuat: item.sapWoId ?? "",
        maSAP: item.productCode ?? "",
        tenHangHoa: item.productName ?? "",
        maWO: item.woId ?? "",
        version: item.bomVersion ?? "",
        maKhoNhap: "",
        tongSoLuong: 0,
        trangThai: "Bản nháp",
        loaiSanPham: item.productType ?? "",
        lotNumber: item.lotNumber ?? "",
        nganhRaw: item.branchCode ?? "",
        toRaw: item.groupCode ?? "",
        xuong: "",
        xuongId: "",
        nganh: "",
        nganhId: "",
        to: "",
        toId: "",
      },
    ];

    // Hàm xử lý mapping
    const processMapping = (workshops: any[]): void => {
      this.productionOrders = this.productionOrders.map((order) => {
        const mapped = this.resolveCodesFromHierarchy(
          workshops,
          order.nganhRaw,
          order.toRaw,
        );

        let autoWarehouse = order.maKhoNhap || "";

        if (!autoWarehouse) {
          // Ưu tiên dùng nganh đã map, fallback về nganhRaw
          const branchForWarehouse = mapped.nganh ?? order.nganhRaw ?? "";

          if (branchForWarehouse) {
            autoWarehouse = this.autoSelectWarehouse(
              branchForWarehouse,
              order.loaiSanPham,
            );

            if (autoWarehouse) {
              console.log(
                "[handleNewProductionOrder] Auto-selected warehouse:",
                {
                  branch: branchForWarehouse,
                  warehouse: autoWarehouse,
                },
              );
            } else {
              console.warn(
                "[handleNewProductionOrder] No warehouse found for branch:",
                branchForWarehouse,
              );
            }
          }
        }
        return {
          ...order,
          xuong: mapped.xuong ?? order.xuong,
          xuongId: mapped.xuongId ?? order.xuongId,
          nganh: mapped.nganh ?? order.nganh,
          nganhId: mapped.nganhId ?? order.nganhId,
          to: mapped.to ?? order.to,
          toId: mapped.toId ?? order.toId,
          maKhoNhap: autoWarehouse || order.maKhoNhap || "",
        };
      });

      console.log(
        "[handleNewProductionOrder] Final productionOrders:",
        this.productionOrders[0],
      );

      const loai = this.productionOrders[0]?.loaiSanPham;
      if (loai === "Thành phẩm") {
        this.showThungTab = true;
        this.showPalletTab = true;
        this.showTemBtpTab = false;
        this.loadMaKhoNhapOptionsTP();
      } else if (loai === "Bán thành phẩm") {
        this.showTemBtpTab = true;
        this.showPalletTab = true;
        this.showThungTab = false;
      } else {
        this.loadMaKhoNhapOptionsTP();
      }
      this.loading = false;
    };

    // Sử dụng cache nếu có, không thì gọi API
    if (this.hierarchyCache.length > 0) {
      console.log("Using hierarchy cache");
      processMapping(this.hierarchyCache);
    } else {
      console.log("Loading hierarchy from API");
      this.planningService
        .getHierarchy()
        .pipe(
          catchError((err) => {
            console.error("Lỗi lấy hierarchy:", err);
            this.snackBar.open(
              "Không lấy được thông tin xưởng/ngành/tổ",
              "Đóng",
              { duration: 3000 },
            );
            return of([]);
          }),
        )
        .subscribe((workshops) => {
          this.hierarchyCache = workshops; // Cache for next time
          processMapping(workshops);
        });
    }
  }
  private async refreshPalletItemsBeforePrint(): Promise<void> {
    console.log("Refreshing pallet items before print...");

    const promises = this.palletItems.map(async (pallet) => {
      const subPromises = (pallet.subItems ?? []).map(async (sub) => {
        try {
          // getMappings có thể trả về undefined → fallback []
          const mappings: SerialBoxPalletMapping[] =
            (await this.planningService
              .getMappings(sub.maPallet)
              .toPromise()) ?? [];

          const successMappings = mappings.filter((m) => m.status === 1);

          sub.scannedBoxes = successMappings.map((m) => m.serial_box);
          // Cập nhật luôn tiến độ: dialog chi tiết pallet thấy đã có scannedBoxes sẽ không
          // tự load lại tiến độ → thiếu tienDoScan thì tiến độ hiện 0
          sub.tienDoScan = successMappings.length;

          console.log(
            `Refreshed ${sub.maPallet}: ${sub.scannedBoxes?.length ?? 0} boxes`,
          );
        } catch (error) {
          console.error(`Error refreshing ${sub.maPallet}`, error);
          sub.scannedBoxes = [];
        }
      });

      await Promise.all(subPromises);
    });

    await Promise.all(promises);
    console.log("All pallet items refreshed");
  }
  private loadHierarchyCache(): Promise<void> {
    return new Promise((resolve) => {
      this.planningService
        .getHierarchy()
        .pipe(
          catchError((err) => {
            console.error("Lỗi load hierarchy cache:", err);
            return of([]);
          }),
        )
        .subscribe(
          (workshops) => {
            this.hierarchyCache = workshops || [];
            console.log("Hierarchy cache loaded:", this.hierarchyCache);
            resolve();
          },
          () => {
            // đảm bảo resolve trong mọi trường hợp
            resolve();
          },
        );
    });
  }

  // Kiểm tra object có phải BoxItem không
  private _filterStorageOptions(query: string): AreaOption[] {
    const q = (query ?? "").toLowerCase().trim();
    if (!q) {
      return this.storageOptions;
    }
    return this.storageOptions.filter(
      (o) =>
        o.value.toLowerCase().includes(q) || o.label.toLowerCase().includes(q),
    );
  }

  // gọi sau khi lưu pallet thành công
  private persistPalletDefaults(formValue: PalletFormData): void {
    const defaults = {
      khachHang: formValue.khachHang ?? "",
      poNumber: formValue.poNumber ?? "",
      dateCode: formValue.dateCode ?? "",
      qdsx: formValue.qdsx ?? "",
      nguoiKiemTra: formValue.nguoiKiemTra ?? "",
      ketQuaKiemTra: formValue.ketQuaKiemTra ?? "Đạt",
      qtyPerBox: formValue.qtyPerBox ?? 1,
      soLuongThungScan: formValue.soLuongThungScan ?? 1,
      soLuongThungThucTe: formValue.soLuongThungThucTe ?? 1,
      soLuongPallet: formValue.soLuongPallet ?? 1,
      noSKU: formValue.noSKU ?? "",
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem("palletFormDefaults", JSON.stringify(defaults));
    } catch (e) {
      console.warn("Cannot save pallet defaults", e);
    }
  }
  //gom qr box
  private collectAllBoxSubItems(): BoxSubItem[] {
    const all: BoxSubItem[] = [];

    (this.boxItems || []).forEach((box) => {
      (box.subItems || []).forEach((s, idx) => {
        all.push({
          ...s,
          stt: all.length + 1,
        });
      });
    });

    return all;
  }

  //  Tự động chọn kho dựa trên mã ngành
  private autoSelectWarehouse(
    branchCode?: string,
    productType?: string,
  ): string {
    if (!branchCode) {
      console.log("[autoSelectWarehouse] No branch code provided");
      return "";
    }

    const normalized = branchCode
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    console.log("[autoSelectWarehouse] Normalized branch:", normalized);

    // Exact match
    let warehouseCode = this.BRANCH_TO_WAREHOUSE_MAP[normalized];

    // Partial match nếu không có exact
    if (!warehouseCode) {
      for (const [key, value] of Object.entries(this.BRANCH_TO_WAREHOUSE_MAP)) {
        const normalizedKey = key
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        if (
          normalized.includes(normalizedKey) ||
          normalizedKey.includes(normalized)
        ) {
          warehouseCode = value;
          console.log("[autoSelectWarehouse] Partial match:", { key, value });
          break;
        }
      }
    }

    if (!warehouseCode) {
      console.log(
        "[autoSelectWarehouse] No warehouse found for branch:",
        branchCode,
      );
      return "";
    }

    // Verify warehouse tồn tại trong đúng list theo product type
    const btpList = this.maKhoNhapOptionsBTP ?? [];
    const tpList = (this.maKhoNhapOptionsTP ?? []).map((o) => ({
      value: o.value,
    }));

    let exists = false;
    if (productType === "Bán thành phẩm") {
      exists = btpList.some((opt) => opt.value === warehouseCode);
    } else if (productType === "Thành phẩm") {
      exists = tpList.some((opt) => opt.value === warehouseCode);
    } else {
      // null/rỗng → tìm trong cả 2
      exists =
        btpList.some((opt) => opt.value === warehouseCode) ||
        tpList.some((opt) => opt.value === warehouseCode);
    }

    if (exists) {
      console.log("[autoSelectWarehouse] Selected warehouse:", warehouseCode);
      return warehouseCode;
    } else {
      console.warn(
        "[autoSelectWarehouse] Warehouse not in options:",
        warehouseCode,
      );
      return "";
    }
  }
}
