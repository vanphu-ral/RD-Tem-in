import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatTableDataSource, MatTableModule } from "@angular/material/table";
import { MatSort, MatSortModule } from "@angular/material/sort";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatIconModule } from "@angular/material/icon";
import { MatTooltipModule } from "@angular/material/tooltip";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import { SsoUserService } from "app/entities/info-tem-ncc/services/sso-user.service";
import { forkJoin, Observable, Subject, Subscription } from "rxjs";
import { debounceTime, switchMap, take } from "rxjs/operators";
import {
  ExportRequestListPage,
  ExportRequestListRow,
  TRANSFER_SESSION_STATUS_LABELS,
  TransferSessionPage,
  TransferSessionRow,
  WarehouseExportService,
  REQUISITION_STATUS,
  SAP_CLOSE_NOTE,
} from "../warehouse-export.service";
import {
  WarehouseExportDialogComponent,
  WarehouseExportDialogData,
  WarehouseExportDialogResult,
} from "../warehouse-export-dialog.component";
import { openChoiceDialog } from "app/entities/info-tem-ncc/shared/choice-dialog/choice-dialog.component";
import { ClampTipDirective } from "app/shared/clamp-tip/clamp-tip.directive";
import { FULL_DIALOG } from "app/entities/material-request/shared/full-dialog";
import { NotViewOnlyDirective } from "app/shared/auth/not-view-only.directive";
import { TRANSFER_STATUS_LABEL } from "../transfer/transfer.models";
import { TransferService } from "../transfer/transfer.service";
import {
  TransferSummaryDialogComponent,
  TransferSummaryResult,
} from "../transfer/summary-dialog/transfer-summary-dialog.component";

const ALL_COLUMNS = [
  "select",
  "code",
  "proposer",
  "receivingUnit",
  "issuingUnit",
  "createdDate",
  "requestDate",
  "approver",
  "status",
  "warehouse",
  "description",
  "progress",
  "source",
  "actions",
];

/**
 * Tab Đang xử lý: mỗi dòng = 1 phiên (gom nhiều phiếu) → chỉ các cột chung của phiên,
 * không có cột riêng của từng phiếu (người đề nghị, đơn vị, kho...)
 */
const SESSION_COLUMNS = [
  "requestCodes",
  "status",
  "note",
  "createdBy",
  "createdAt",
  "updatedAt",
  "actions",
];

/**
 * Lọc ở header tab Đang xử lý → query param của GET /warehouse-transfer-sessions
 * (key = tên param). Ngày dạng yyyy-MM-dd.
 */
interface SessionFilters {
  owtqDocEntry: string;
  status: string;
  note: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

const EMPTY_SESSION_FILTERS: SessionFilters = {
  owtqDocEntry: "",
  status: "",
  note: "",
  createdBy: "",
  createdAt: "",
  updatedAt: "",
};

/**
 * Lọc ở header tab Tất cả phiếu (Xuất chuyển kho) → query param của GET /owtq
 * (key = tên param). Ngày dạng yyyy-MM-dd, text lọc theo chuỗi con (BE).
 */
interface RequestFilters {
  docEntry: string;
  docDate: string;
  docDueDate: string;
  /** Từ kho */
  filler: string;
  /** Đến kho */
  toWhsCode: string;
  /** Người giao */
  uPurNvGiao: string;
  /** Người nhận */
  uPurNvNhan: string;
  approver: string;
  /** "" = mọi trạng thái; dùng chung cho cụm tab trạng thái và ô lọc cột */
  status: string;
  source: string;
  remark: string;
}

/** Trạng thái lọc mặc định: phiếu còn phải xuất */
const STATUS_TO_EXPORT = `${REQUISITION_STATUS.APPROVED},${REQUISITION_STATUS.EXPORTING}`;

const EMPTY_REQUEST_FILTERS: RequestFilters = {
  docEntry: "",
  docDate: "",
  docDueDate: "",
  filler: "",
  toWhsCode: "",
  uPurNvGiao: "",
  uPurNvNhan: "",
  approver: "",
  status: STATUS_TO_EXPORT,
  source: "",
  remark: "",
};

/** Màn hình hẹp → danh sách dạng card */
const MOBILE_BREAKPOINT = 768;

/** Trang danh sách đã cache của 1 tab */
interface TabPageCache<T> {
  pageIndex: number;
  pageSize: number;
  total: number;
  rows: T[];
}

/** Trạng thái phiên (BE) → nhãn hiển thị */
const SESSION_STATUS_LABELS: Record<string, string> =
  TRANSFER_SESSION_STATUS_LABELS;

/**
 * Tab danh sách (chỉ Xuất chuyển kho): Tất cả phiếu (SAP) / Đang xử lý (phiên xuất chuyển kho)
 * / Đã xuất (chưa có API, đang dùng dữ liệu mẫu)
 */
type ListTab = "all" | "processing" | "exported";

/** Lọc theo kho của tài khoản: kho xuất hoặc kho nhận / chỉ kho xuất / chỉ kho nhận */
type WhsScope = "both" | "from" | "to";
const WHS_SCOPES: Array<{ value: WhsScope; label: string }> = [
  { value: "both", label: "Kho xuất hoặc kho nhận" },
  { value: "from", label: "Kho xuất" },
  { value: "to", label: "Kho nhận" },
];
const WHS_SCOPE_KEY = "warehouse-export.whs-scope";

/** Cấu hình trang theo route: Xuất chuyển kho / Xuất kho khuyến nghị */
export interface WarehouseExportListRouteData {
  mode: "request" | "planning";
  title: string;
  /** Tên cột mã (Mã đề nghị / Mã lệnh) */
  codeLabel: string;
  searchPlaceholder: string;
  /**
   * Nguồn phiếu bảng chung được hiện (Criteria source.in): Xuất chuyển kho = SAP + WMS (Tem-in),
   * Xuất kho khuyến nghị = PLANNING. Không khai báo → mọi nguồn.
   */
  sources?: string[];
  /** Chỉ hiện phiếu có kho xuất / kho nhận thuộc kho được gán cho tài khoản (claim whsCode) */
  byWarehouse?: boolean;
}

/**
 * Trang Xuất kho (dùng chung cho Xuất chuyển kho / Xuất kho khuyến nghị). Chưa nhập mã → danh sách
 * phân trang từ API; nhập mã → Enter → tạo chip + tra mã đó, danh sách chỉ gồm các mã đã nhập.
 * Tích chọn → "Chi tiết xuất" (hoặc icon xem ở từng dòng) → màn Xuất kho với các yêu cầu đã chọn.
 */
@Component({
  selector: "jhi-warehouse-export-list",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatCheckboxModule,
    MatIconModule,
    MatTooltipModule,
    NotViewOnlyDirective,
    ClampTipDirective,
  ],
  templateUrl: "./warehouse-export-list.component.html",
  styleUrls: ["./warehouse-export-list.component.scss"],
})
export class WarehouseExportListComponent implements OnInit, OnDestroy {
  /**
   * Cột bảng:
   * - Xuất kho khuyến nghị: tạm ẩn Tiến độ (chưa có dữ liệu)
   * - Xuất chuyển kho, tab Tất cả phiếu (SAP): ẩn Trạng thái
   * - Tab Đang xử lý dùng bảng phiên riêng (sessionColumns, không có Tiến độ)
   */
  get displayedColumns(): string[] {
    if (this.config.mode === "planning") {
      return ALL_COLUMNS.filter(
        (c) => c !== "progress" && c !== "source" && c !== "approver",
      );
    }
    // Tab Tất cả phiếu cũng hiện Trạng thái (Chờ xuất / Đang xuất / Hoàn thành theo bảng chung)
    return ALL_COLUMNS;
  }

  readonly sessionColumns = SESSION_COLUMNS;
  /** Tab Đang xử lý: lọc ở header (gửi theo param) */
  sessionFilters: SessionFilters = { ...EMPTY_SESSION_FILTERS };
  /** Lọc header tab Tất cả phiếu (Xuất chuyển kho) */
  requestFilters: RequestFilters = { ...EMPTY_REQUEST_FILTERS };
  /** Tab trạng thái phiếu (Xuất chuyển kho / Xuất kho khuyến nghị) */
  readonly requestStatusTabs = [
    { value: STATUS_TO_EXPORT, label: "Chờ + Đang xuất" },
    { value: REQUISITION_STATUS.APPROVED, label: "Chờ xuất" },
    { value: REQUISITION_STATUS.EXPORTING, label: "Đang xuất" },
    { value: REQUISITION_STATUS.DONE, label: "Hoàn thành" },
  ];
  /** Lựa chọn lọc Trạng thái */
  readonly sessionStatusOptions = Object.entries(SESSION_STATUS_LABELS).map(
    ([value, label]) => ({ value, label }),
  );
  /** Tab "Đã xuất": tạm ẩn (chưa có API) — bật lại khi dùng */
  readonly showExportedTab = false;
  /** Mobile: hiển thị dạng card thay cho bảng */
  isMobile = this.detectMobile();
  /** Phiếu đang gửi hoàn thành (chặn bấm 2 lần) */
  readonly completingIds = new Set<number>();
  /** Số mã đề nghị hiện trực tiếp trong ô, phần còn lại gộp thành "+n" */
  readonly sessionCodePreview = 2;

  dataSource = new MatTableDataSource<ExportRequestListRow>([]);
  /** Tab Đang xử lý: các phiên của trang hiện tại */
  sessionSource = new MatTableDataSource<TransferSessionRow>([]);
  search = "";
  /** Mã đã nhập (mỗi mã 1 chip) — danh sách bên dưới chỉ hiển thị các mã này */
  codes: string[] = [];
  /** Dropdown "Đã chọn N mã": mở / ô tìm / trang */
  pickerOpen = false;
  pickerSearch = "";
  pickerPage = 0;
  readonly pickerPageSize = 10;
  /** Mã đang tra (chưa có kết quả) */
  pending = new Set<string>();

  /** Tab đang mở + số phiếu đang xử lý (badge) */
  tab: ListTab = "all";
  processingCount = 0;

  /** Danh sách phân trang (khi chưa nhập mã nào) */
  total = 0;
  pageIndex = 0;
  pageSize = 20;
  readonly pageSizeOptions = [20, 50, 100];
  listLoading = false;
  /** Đang tạo phiên xuất chuyển kho (trước khi mở Chi tiết xuất) */
  creatingSession = false;

  /** Theo route (mặc định Xuất chuyển kho) */
  config: WarehouseExportListRouteData = {
    mode: "request",
    title: "Xuất chuyển kho",
    codeLabel: "Mã đề nghị",
    searchPlaceholder: "Nhập mã yêu cầu...",
  };

  /** Mobile: bộ lọc đang chỉnh trong sheet, chưa áp dụng (null = sheet đóng) */
  filterDraft: RequestFilters | null = null;
  /** Mobile: số phiếu theo từng tab trạng thái (key = giá trị status) */
  statusCounts: Record<string, number> = {};

  /** Tài khoản chưa được gán kho nào → không hiện phiếu */
  noWarehouse = false;
  /** Xuất chuyển kho: đang xem giỏ xuất (chỉ các phiếu đã tích) */
  cartView = false;

  /** Kho được gán cho tài khoản (claim whsCode) */
  myWarehouses: string[] = [];
  readonly whsScopes = WHS_SCOPES;
  whsScope: WhsScope =
    WHS_SCOPES.find((x) => x.value === localStorage.getItem(WHS_SCOPE_KEY))
      ?.value ?? "both";
  /** Mã đã tích */
  private selected = new Set<string>();
  /** Dòng của các mã đã tích (giữ qua các trang) → hiển thị ở giỏ xuất */
  private pickedRows = new Map<string, ExportRequestListRow>();
  /** Gõ ô lọc → chờ gõ xong mới gọi API */
  private sessionFilter$ = new Subject<void>();
  private requestFilter$ = new Subject<void>();
  private subscriptions = new Subscription();
  /** Dòng của trang hiện tại / dòng của các chip */
  private pageRows: ExportRequestListRow[] = [];
  private chipRows: ExportRequestListRow[] = [];

  constructor(
    private exportService: WarehouseExportService,
    private dialog: MatDialog,
    private notificationService: NotificationService,
    private route: ActivatedRoute,
    private router: Router,
    private accountService: AccountService,
    private transferService: TransferService,
    private ssoUser: SsoUserService,
  ) {
    const data = this.route.snapshot
      .data as Partial<WarehouseExportListRouteData>;
    if (data.mode) {
      this.config = { ...this.config, ...data } as WarehouseExportListRouteData;
    }
  }

  @HostListener("window:resize")
  onResize(): void {
    this.isMobile = this.detectMobile();
  }

  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    if (sort) {
      this.dataSource.sort = sort;
      this.sessionSource.sort = sort;
    }
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.sessionFilter$.pipe(debounceTime(400)).subscribe(() => {
        this.pageIndex = 0;
        this.loadPage(true);
      }),
    );
    this.subscriptions.add(
      this.requestFilter$.pipe(debounceTime(400)).subscribe(() => {
        this.pageIndex = 0;
        this.loadPage(true);
      }),
    );
    // Chuông thông báo (Cần xuất): ?open=<id phiếu>&code=<mã> → như bấm vào dòng: tạo phiên và mở chi tiết xuất
    this.subscriptions.add(
      this.route.queryParamMap.subscribe((q) => {
        const id = Number(q.get("open"));
        const code = q.get("code");
        if (!id || !code) {
          return;
        }
        // Bỏ param khỏi URL để tải lại trang không mở lại
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          replaceUrl: true,
        });
        this.openRequests([
          { code, requisitionId: id } as ExportRequestListRow,
        ]);
      }),
    );
    this.sessionSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case "createdAt":
          return row.createdAtRaw;
        case "updatedAt":
          return row.updatedAtRaw;
        default:
          return (row as unknown as Record<string, string | number>)[column];
      }
    };
    // Quay lại trang: mở lại tab lần trước, dùng dữ liệu đã cache
    const lastTab = this.exportService.lastListTab.get(this.pageKey);
    if (
      this.showTabs &&
      lastTab &&
      (lastTab !== "exported" || this.showExportedTab)
    ) {
      this.tab = lastTab as ListTab;
    }
    this.restorePaging();
    if (!this.config.byWarehouse) {
      this.loadPage();
      this.loadProcessingCount();
      return;
    }
    this.listLoading = true;
    this.ssoUser.getCurrentSapProfile().subscribe({
      next: (p) => this.applyWarehouses(p.whsCodes),
      error: () => {
        this.notificationService.error(
          "Không đọc được quyền kho của tài khoản.",
        );
        this.applyWarehouses([]);
      },
    });
  }

  /** Xuất chuyển kho đã bỏ tab "Tất cả phiên" (25/12) → chỉ còn danh sách phiếu, ẩn cụm tab */
  get showTabs(): boolean {
    return false;
  }

  /** Lọc theo chip chỉ áp dụng cho tab Tất cả phiếu */
  get isChipFiltered(): boolean {
    return this.tab === "all" && this.codes.length > 0;
  }

  selectTab(tab: ListTab): void {
    if (this.tab === tab) {
      return;
    }
    this.tab = tab;
    this.exportService.lastListTab.set(this.pageKey, tab);
    this.pageRows = [];
    this.sessionSource.data = [];
    this.total = 0;
    this.restorePaging();
    this.refreshView();
    this.loadPage();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  /** Ô lọc header tab Tất cả phiếu: chỉ Xuất chuyển kho (GET /owtq nhận param lọc) */
  get showRequestFilters(): boolean {
    return this.config.mode === "request" && this.tab === "all";
  }

  /** Có đang lọc ở header tab Tất cả phiếu */
  get hasRequestFilter(): boolean {
    return (
      this.showRequestFilters &&
      Object.entries(this.requestFilters).some(
        ([k, v]) =>
          v.trim() !== EMPTY_REQUEST_FILTERS[k as keyof RequestFilters],
      )
    );
  }

  /** Mobile: có điều kiện lọc trong sheet (không tính mã đang tìm / tab trạng thái) */
  get hasSheetFilter(): boolean {
    const { docEntry, status, ...rest } = this.requestFilters;
    return Object.values(rest).some((v) => v.trim() !== "");
  }

  openFilter(): void {
    this.filterDraft = { ...this.requestFilters };
  }

  resetFilterDraft(): void {
    const { docEntry, status } = this.requestFilters;
    this.filterDraft = { ...EMPTY_REQUEST_FILTERS, docEntry, status };
  }

  applyFilter(): void {
    if (this.filterDraft) {
      this.requestFilters = this.filterDraft;
      this.filterDraft = null;
      this.pageIndex = 0;
      this.loadPage(true);
    }
  }

  /** Mobile, giỏ xuất: tổng SL yêu cầu của các phiếu đã chọn */
  get pickedQty(): number {
    return [...this.pickedRows.values()].reduce(
      (s, r) => s + (r.requiredQty ?? 0),
      0,
    );
  }

  /** Mobile, giỏ xuất: kho xuất chung của các phiếu đã chọn (khác nhau → rỗng) */
  get pickedFrom(): string {
    const whs = new Set(
      [...this.pickedRows.values()].map((r) => r.issuingUnit),
    );
    return whs.size === 1 ? [...whs][0] : "";
  }

  /** Đổi ô lọc header (tab Tất cả phiếu) → tải lại trang đầu theo bộ lọc */
  onRequestFilterChange(): void {
    this.requestFilter$.next();
  }

  selectStatus(status: string): void {
    if (this.requestFilters.status === status) {
      return;
    }
    this.requestFilters.status = status;
    this.pageIndex = 0;
    this.loadPage(true);
  }

  clearRequestFilters(): void {
    this.requestFilters = { ...EMPTY_REQUEST_FILTERS };
    this.pageIndex = 0;
    this.loadPage(true);
  }

  /** Có đang lọc ở header tab Đang xử lý */
  get hasSessionFilter(): boolean {
    return Object.values(this.sessionFilters).some((v) => v.trim() !== "");
  }

  /** Đổi ô lọc header (tab Đang xử lý) → tải lại trang đầu theo bộ lọc */
  onSessionFilterChange(): void {
    this.sessionFilter$.next();
  }

  clearSessionFilters(): void {
    this.sessionFilters = { ...EMPTY_SESSION_FILTERS };
    this.pageIndex = 0;
    this.loadPage(true);
  }

  /** Làm mới: gọi lại API danh sách của tab đang mở (+ số phiên đang xử lý) */
  refresh(): void {
    if (this.isLoading) {
      return;
    }
    this.loadPage(true);
    this.loadProcessingCount(true);
  }

  get selectedCount(): number {
    return this.selected.size;
  }

  /** Cột đang hiện ở tab hiện tại (card mobile dùng chung quy tắc ẩn/hiện của bảng) */
  hasColumn(column: string): boolean {
    return this.displayedColumns.includes(column);
  }

  /** Số dòng đang hiển thị (theo tab) */
  get rowCount(): number {
    return this.tab === "processing"
      ? this.sessionSource.data.length
      : this.dataSource.data.length;
  }

  get isLoading(): boolean {
    return this.pending.size > 0 || this.listLoading;
  }

  onPage(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadPage();
  }

  /** Enter ở ô nhập mã → tra mã, tìm thấy thì thêm chip + dòng (tự tích chọn) */
  onSearchEnter(): void {
    const code = this.search.trim();
    if (!code) {
      return;
    }
    const key = code.toLowerCase();
    if (
      this.codes.some((c) => c.toLowerCase() === key) ||
      [...this.pending].some((c) => c.toLowerCase() === key)
    ) {
      this.notificationService.warning(`Mã "${code}" đã được nhập.`);
      this.search = "";
      return;
    }
    this.search = "";
    this.pending.add(code);
    this.exportService
      .findExportRequestByCode(code, this.config.mode)
      .subscribe({
        next: (row: ExportRequestListRow | null) => {
          this.pending.delete(code);
          if (!row) {
            this.notificationService.error(
              `Không tìm thấy ${this.config.codeLabel.toLowerCase()} "${code}".`,
            );
            return;
          }
          if (this.codes.includes(row.code)) {
            return;
          }
          this.codes = [...this.codes, row.code];
          this.selected.add(row.code);
          this.pickedRows.set(row.code, row);
          this.chipRows = [...this.chipRows, row];
          this.loadProgress([row]);
          this.refreshView();
        },
        error: () => {
          this.pending.delete(code);
          this.notificationService.error(`Không tra được mã "${code}".`);
        },
      });
  }

  /** Mã trong dropdown: mã đã nhập + Enter, rồi tới các mã đã tích chọn khác */
  get pickedCodes(): string[] {
    return [
      ...this.codes,
      ...[...this.selected].filter((c) => !this.codes.includes(c)),
    ];
  }

  get pickerFiltered(): string[] {
    const term = this.pickerSearch.trim().toLowerCase();
    return term
      ? this.pickedCodes.filter((c) => c.toLowerCase().includes(term))
      : this.pickedCodes;
  }

  get pickerPageCount(): number {
    return Math.max(
      1,
      Math.ceil(this.pickerFiltered.length / this.pickerPageSize),
    );
  }

  get pickerPageItems(): string[] {
    const page = Math.min(this.pickerPage, this.pickerPageCount - 1);
    return this.pickerFiltered.slice(
      page * this.pickerPageSize,
      (page + 1) * this.pickerPageSize,
    );
  }

  togglePicker(): void {
    this.pickerOpen = !this.pickerOpen;
    this.pickerSearch = "";
    this.pickerPage = 0;
  }

  onPickerSearch(): void {
    this.pickerPage = 0;
  }

  setPickerPage(delta: number): void {
    this.pickerPage = Math.min(
      Math.max(0, this.pickerPage + delta),
      this.pickerPageCount - 1,
    );
  }

  isCodeSelected(code: string): boolean {
    return this.selected.has(code);
  }

  isEnteredCode(code: string): boolean {
    return this.codes.includes(code);
  }

  /** Tích / bỏ tích 1 mã trong dropdown (cùng trạng thái chọn với bảng) */
  togglePickedCode(code: string, checked: boolean): void {
    if (checked) {
      this.selected.add(code);
      const row = [...this.chipRows, ...this.pageRows].find(
        (r) => this.rowKey(r) === code,
      );
      if (row) {
        this.pickedRows.set(code, row);
      }
    } else {
      this.selected.delete(code);
      this.pickedRows.delete(code);
    }
  }

  /** Bỏ chọn tất cả mã đang lọc trong dropdown */
  unpickAll(): void {
    this.pickerFiltered.forEach((c) => this.togglePickedCode(c, false));
  }

  /** Bỏ 1 chip → bỏ dòng + bỏ chọn của mã đó */
  removeCode(code: string): void {
    this.codes = this.codes.filter((c) => c !== code);
    this.selected.delete(code);
    this.pickedRows.delete(code);
    this.chipRows = this.chipRows.filter((r) => r.code !== code);
    this.refreshView();
  }

  clearCodes(): void {
    this.codes.forEach((c) => {
      this.selected.delete(c);
      this.pickedRows.delete(c);
    });
    this.codes = [];
    this.chipRows = [];
    this.refreshView();
  }

  isSelected(row: ExportRequestListRow): boolean {
    return this.selected.has(this.rowKey(row));
  }

  /**
   * Khoá chọn của 1 dòng: phiếu bảng chung = mã + nguồn (phiếu SAP và Tem-in có thể trùng mã),
   * còn lại = mã. Cũng là nhãn hiện ở dropdown "Đã chọn".
   */
  rowKey(row: ExportRequestListRow): string {
    return row.requisitionId != null
      ? `${row.code} · ${row.source === "SAP" ? "SAP" : row.source === "PLANNING" ? "Planning" : "WMS"}`
      : row.code;
  }

  toggleRow(row: ExportRequestListRow, checked: boolean): void {
    if (checked && this.isDone(row)) {
      return;
    }
    const key = this.rowKey(row);
    if (checked) {
      this.selected.add(key);
      this.pickedRows.set(key, row);
    } else {
      this.selected.delete(key);
      this.pickedRows.delete(key);
      // Mobile: phiếu bỏ chọn vẫn nằm trong giỏ để chọn lại được
      if (this.cartView && !this.isMobile) {
        this.refreshView();
      }
    }
  }

  /** Giỏ xuất có ở Xuất chuyển kho (Xuất kho khuyến nghị giữ nút Chi tiết xuất) */
  get useCart(): boolean {
    return this.config.mode === "request";
  }

  /** Nút "Thực hiện xuất": ở danh sách → mở giỏ; ở giỏ → tạo phiên + vào chi tiết xuất */
  onCartButton(): void {
    if (!this.cartView) {
      if (!this.selected.size) {
        this.notificationService.warning(
          "Tích chọn ít nhất 1 phiếu để thêm vào giỏ xuất.",
        );
        return;
      }
      if (this.tab !== "all") {
        this.selectTab("all");
      }
      this.cartView = true;
      this.pickerOpen = false;
      this.refreshView();
      return;
    }
    this.openSelectedDetail();
  }

  closeCart(): void {
    this.cartView = false;
    this.refreshView();
  }

  /** Tổng hợp nhanh 1 phiếu: vật tư, tiến độ, lịch sử các phiên */
  openSummary(row: ExportRequestListRow): void {
    this.dialog
      .open<
        TransferSummaryDialogComponent,
        ExportRequestListRow,
        TransferSummaryResult
      >(TransferSummaryDialogComponent, {
        data: row,
        ...FULL_DIALOG,
        autoFocus: false,
      })
      .afterClosed()
      .subscribe((action) => {
        if (action === "complete") {
          this.submitComplete(row);
        } else if (action === "export") {
          this.openRowDetail(row);
        }
      });
  }

  /** Dòng chọn được của trang (bỏ phiếu đã hoàn thành) */
  get selectableRows(): ExportRequestListRow[] {
    return this.dataSource.data.filter((r) => !this.isDone(r));
  }

  get allPageSelected(): boolean {
    const rows = this.selectableRows;
    return (
      rows.length > 0 && rows.every((r) => this.selected.has(this.rowKey(r)))
    );
  }

  get somePageSelected(): boolean {
    const rows = this.selectableRows;
    const n = rows.filter((r) => this.selected.has(this.rowKey(r))).length;
    return n > 0 && n < rows.length;
  }

  toggleAllPage(checked: boolean): void {
    for (const row of this.dataSource.data) {
      this.toggleRow(row, checked);
    }
  }

  /** "Chi tiết xuất": mở màn Xuất kho với các yêu cầu đã tích */
  openSelectedDetail(): void {
    if (!this.selected.size) {
      this.notificationService.warning(
        `Chọn ít nhất 1 ${this.config.codeLabel.toLowerCase()} để xem chi tiết xuất.`,
      );
      return;
    }
    this.openRequests(
      [...this.selected].map(
        (code) =>
          this.pickedRows.get(code) ?? ({ code } as ExportRequestListRow),
      ),
    );
  }

  /** Icon xem ở 1 dòng: mở màn Xuất kho với yêu cầu đó */
  openRowDetail(row: ExportRequestListRow): void {
    this.openRequests([row]);
  }

  /** Bấm vào dòng = icon xem của dòng; phiếu đã hoàn thành → Tổng hợp nhanh. Đang bôi đen chữ thì bỏ qua */
  onRowClick(row: ExportRequestListRow): void {
    if (window.getSelection()?.toString()) {
      return;
    }
    if (!this.isDone(row)) {
      this.openRowDetail(row);
    } else if (this.useCart) {
      this.openSummary(row);
    }
  }

  onSessionClick(row: TransferSessionRow): void {
    if (!window.getSelection()?.toString()) {
      this.openSessionDetail(row);
    }
  }

  /** Nút Hoàn thành: chỉ phiếu Đang xuất (đủ SL cũng không tự hoàn thành) */
  canComplete(row: ExportRequestListRow): boolean {
    return (
      row.requisitionId != null &&
      row.status === TRANSFER_STATUS_LABEL.exporting
    );
  }

  /** Phiếu đã hoàn thành: chỉ xem Tổng hợp nhanh, không chọn / không tạo phiên */
  isDone(row: ExportRequestListRow): boolean {
    return row.status === TRANSFER_STATUS_LABEL.done;
  }

  /** Người dùng xác nhận hoàn thành đề nghị → đóng SAP (phiếu SAP) + DONE ở bảng chung */
  completeRequest(row: ExportRequestListRow): void {
    if (row.requisitionId == null) {
      return;
    }
    const short = row.scannedQty !== undefined && row.progress < 100;
    openChoiceDialog(this.dialog, {
      title: `Hoàn thành đề nghị ${row.code}?`,
      message:
        (short ? `Mới xuất ${row.progress}% SL yêu cầu. ` : "") +
        "Hoàn thành rồi sẽ không xuất tiếp được nữa." +
        (row.source === "SAP" ? ` ${SAP_CLOSE_NOTE}` : ""),
      confirmText: "Hoàn thành",
      cancelText: "Hủy",
      tone: short ? "warning" : "info",
    }).subscribe((ok) => ok && this.submitComplete(row));
  }

  statusClass(status: string): string {
    const s = status.toLowerCase();
    if (s.includes("đã xuất") || s.includes("hoàn thành")) {
      return "done";
    }
    if (s.includes("đang") || s.includes("đã gửi")) {
      return "doing";
    }
    return "waiting";
  }

  onWhsScopeChange(): void {
    localStorage.setItem(WHS_SCOPE_KEY, this.whsScope);
    this.pageIndex = 0;
    this.clearListCache();
    this.loadPage(true);
  }

  /** Angular gọi trackBy không kèm `this` → không gọi method của component ở đây */
  trackRow(_: number, row: ExportRequestListRow): string {
    return `${row.source ?? ""}|${row.requisitionId ?? ""}|${row.code}`;
  }

  trackSession(_: number, row: TransferSessionRow): number {
    return row.id;
  }

  sessionStatusLabel(status: string): string {
    return SESSION_STATUS_LABELS[status.toLowerCase()] ?? status;
  }

  /** Màu badge trạng thái phiên: mới tạo / đang xuất / hoàn thành / khác */
  sessionStatusTone(status: string): string {
    const s = (status ?? "").toLowerCase();
    return s === "new" || s === "exporting" || s === "completed" ? s : "other";
  }

  /** Icon xem ở 1 phiên: mở màn Xuất kho theo chi tiết phiên */
  openSessionDetail(row: TransferSessionRow): void {
    this.openDetail([], row.id);
  }

  /**
   * Xuất chuyển kho, tab Tất cả phiếu: tạo phiên (gom các phiếu đã chọn) rồi mở màn Xuất kho
   * theo phiên. Các trường hợp khác mở thẳng theo mã.
   */
  private openRequests(rows: ExportRequestListRow[]): void {
    const requestCodes = rows.map((r) => r.code);
    const requisitionIds = rows
      .map((r) => r.requisitionId)
      .filter((id): id is number => id != null);
    if (this.config.mode !== "request") {
      this.openDetail(requestCodes);
      return;
    }
    if (this.tab !== "all") {
      // Xem phiếu (không tạo phiên): nạp theo id phiếu để không lẫn phiếu SAP / Tem-in trùng mã
      this.openDetail(requestCodes, undefined, requisitionIds);
      return;
    }
    if (this.creatingSession) {
      return;
    }
    if (requisitionIds.length !== rows.length) {
      this.notificationService.error(
        "Có phiếu chưa có trong danh sách đề nghị — tải lại danh sách rồi chọn lại.",
      );
      return;
    }
    this.creatingSession = true;
    // Danh sách có thể đã cũ → hỏi lại trạng thái: phiếu đã hoàn thành thì không xuất nữa
    this.exportService.getDoneRequisitionCodes(requisitionIds).subscribe({
      next: (done) => {
        if (!done.length) {
          this.startSession(requestCodes, requisitionIds);
          return;
        }
        this.creatingSession = false;
        this.notificationService.warning(
          `Đề nghị ${done.join(", ")} đã hoàn thành, không xuất tiếp được — xem ở Tổng hợp nhanh.`,
        );
        this.resetPicks();
        this.clearListCache();
        this.loadPage(true);
      },
      error: () => {
        this.creatingSession = false;
        this.notificationService.error(
          "Không kiểm tra được trạng thái đề nghị — thử lại.",
        );
      },
    });
  }

  /** Gửi hoàn thành đề nghị (đã xác nhận ở popup hoặc ở Các đợt xuất trên mobile) */
  private submitComplete(row: ExportRequestListRow): void {
    const id = row.requisitionId;
    if (id == null || this.completingIds.has(id)) {
      return;
    }
    this.completingIds.add(id);
    this.accountService
      .identity()
      .pipe(
        take(1),
        switchMap(
          (account): Observable<string[]> =>
            this.exportService.completeRequisitions(
              [row],
              account?.login ?? "unknown",
            ),
        ),
      )
      .subscribe((errors) => {
        this.completingIds.delete(id);
        if (errors.length) {
          this.notificationService.error(
            `Chưa hoàn thành được đề nghị ${errors[0]}.`,
          );
          return;
        }
        this.notificationService.success(`Đã hoàn thành đề nghị ${row.code}.`);
        this.clearListCache();
        this.loadPage(true);
      });
  }

  private startSession(requestCodes: string[], requisitionIds: number[]): void {
    this.accountService
      .identity()
      .pipe(take(1))
      .subscribe((account) => {
        this.exportService
          .createTransferSession(requisitionIds, account?.login ?? "unknown")
          .subscribe({
            next: (sessionId) => {
              this.creatingSession = false;
              // Có phiên mới → tab Đang xử lý cần tải lại khi mở
              this.exportService.listCache.delete(this.cacheKey("processing"));
              this.exportService.processingCountCache = null;
              this.openDetail(requestCodes, sessionId, requisitionIds);
            },
            error: () => {
              this.creatingSession = false;
              this.notificationService.error(
                "Không tạo được phiên xuất chuyển kho.",
              );
            },
          });
      });
  }

  private openDetail(
    requestCodes: string[],
    sessionId?: number,
    requisitionIds?: number[],
  ): void {
    this.dialog
      .open<
        WarehouseExportDialogComponent,
        WarehouseExportDialogData,
        WarehouseExportDialogResult
      >(WarehouseExportDialogComponent, {
        width: "100vw",
        height: "100vh",
        maxWidth: "100vw",
        maxHeight: "100vh",
        panelClass: "warehouse-export-dialog-panel",
        autoFocus: false,
        disableClose: true,
        data: {
          requestCodes,
          requisitionIds,
          sessionId,
          mode: this.config.mode,
          title: this.config.title,
          hidePrint: this.config.sources?.includes("PLANNING"),
        },
      })
      .afterClosed()
      .subscribe((done) => {
        // Đóng chi tiết xuất (xuất xong / hủy phiên / đóng) → về danh sách chính, bỏ mã đã chọn.
        // Mobile mở từ giỏ mà chưa xuất → quay lại giỏ
        if (!this.isMobile || !this.cartView || done === true) {
          this.resetPicks();
        }
        if (sessionId != null && !done) {
          // Phiên / trạng thái phiếu có thể đã đổi → tải lại tab đang mở
          this.exportService.listCache.delete(this.cacheKey("processing"));
          this.exportService.listCache.delete(this.cacheKey("all"));
          this.loadPage(true);
        }
        if (done) {
          // Đã xuất xong / hủy phiên → tải lại trang danh sách
          this.clearListCache();
          this.loadPage(true);
          this.loadProcessingCount(true);
        }
      });
  }

  /** Bỏ hết mã đã nhập + mã đã tích, đóng dropdown → bảng về danh sách chính */
  private resetPicks(): void {
    this.codes = [];
    this.chipRows = [];
    this.selected.clear();
    this.pickedRows.clear();
    this.cartView = false;
    this.pickerOpen = false;
    this.pickerSearch = "";
    this.pickerPage = 0;
    this.refreshView();
  }

  /** Có chip → chỉ hiện các mã đã nhập; chưa có → trang danh sách hiện tại */
  private refreshView(): void {
    if (this.cartView) {
      this.dataSource.data = [...this.pickedRows.values()];
      return;
    }
    this.dataSource.data = this.isChipFiltered ? this.chipRows : this.pageRows;
  }

  /** Badge "Đang xử lý (n)" — chỉ hiện khi BE trả totalElements. Có cache thì không gọi lại */
  private loadProcessingCount(force = false): void {
    if (!this.showTabs) {
      return;
    }
    const cached = this.exportService.processingCountCache;
    if (!force && cached !== null) {
      this.processingCount = cached;
      return;
    }
    this.exportService.getTransferSessionList(0, 1).subscribe({
      next: (page: TransferSessionPage) => {
        this.processingCount = page.total ?? 0;
        this.exportService.processingCountCache = this.processingCount;
      },
      error: () => {
        this.processingCount = 0;
      },
    });
  }

  /**
   * Xuất chuyển kho, tab Tất cả phiếu: sau khi có danh sách phiếu → 1 request lấy tiến độ của
   * cả trang để điền cột Tiến độ (điền thẳng vào dòng nên dữ liệu cache cũng có tiến độ).
   */
  private loadProgress(rows: ExportRequestListRow[]): void {
    if (this.config.mode !== "request" || !rows.length) {
      return;
    }
    this.transferService.fillProgress(rows).subscribe(() => {
      // Dòng đã đổi giá trị → vẽ lại bảng (sort theo Tiến độ dùng giá trị mới)
      this.dataSource.data = [...this.dataSource.data];
    });
  }

  /** Tab Đang xử lý đang lọc → không dùng cache (cache chỉ giữ danh sách chưa lọc) */
  private isFilteredSessions(): boolean {
    return this.tab === "processing" && this.hasSessionFilter;
  }

  private detectMobile(): boolean {
    return (
      typeof window !== "undefined" && window.innerWidth <= MOBILE_BREAKPOINT
    );
  }

  /** Khoá cache / tab đã xem của trang: 2 trang cùng mode request khác nhau ở nguồn */
  private get pageKey(): string {
    return `${this.config.mode}|${(this.config.sources ?? []).join(",")}`;
  }

  private cacheKey(tab: ListTab = this.tab): string {
    return `${this.pageKey}:${tab}`;
  }

  /** Trang đã cache của tab đang mở — đúng trang / cỡ trang hiện tại mới dùng */
  private cachedPage<T>(): TabPageCache<T> | null {
    if (this.isFilteredSessions() || this.hasRequestFilter) {
      return null;
    }
    const cached = this.exportService.listCache.get(this.cacheKey()) as
      | TabPageCache<T>
      | undefined;
    return cached &&
      cached.pageIndex === this.pageIndex &&
      cached.pageSize === this.pageSize
      ? cached
      : null;
  }

  private storePage<T>(rows: T[], total: number): void {
    if (this.isFilteredSessions() || this.hasRequestFilter) {
      return;
    }
    this.exportService.listCache.set(this.cacheKey(), {
      pageIndex: this.pageIndex,
      pageSize: this.pageSize,
      total,
      rows,
    });
  }

  /** Mở lại tab: về đúng trang đã xem lần trước (chưa có thì trang đầu) */
  private restorePaging(): void {
    const cached = this.exportService.listCache.get(this.cacheKey());
    this.pageIndex = cached?.pageIndex ?? 0;
    this.pageSize = cached?.pageSize ?? this.pageSize;
  }

  /** Xuất xong: dữ liệu mọi tab của trang này đã cũ */
  private clearListCache(): void {
    for (const key of [...this.exportService.listCache.keys()]) {
      if (key.startsWith(`${this.pageKey}:`)) {
        this.exportService.listCache.delete(key);
      }
    }
    this.exportService.processingCountCache = null;
  }

  /** Tab Đang xử lý: danh sách phiên */
  private loadSessions(force: boolean): void {
    const cached = force ? null : this.cachedPage<TransferSessionRow>();
    if (cached) {
      this.sessionSource.data = cached.rows;
      this.total = cached.total;
      return;
    }
    this.listLoading = true;
    const { pageIndex, pageSize } = this;
    this.exportService
      .getTransferSessionList(pageIndex, pageSize, { ...this.sessionFilters })
      .subscribe({
        next: (page: TransferSessionPage) => {
          if (this.tab !== "processing") {
            return;
          }
          this.listLoading = false;
          // Mã phiếu: Criteria BE chưa có → lọc tại FE trong trang vừa tải
          const owtq = this.sessionFilters.owtqDocEntry.trim().toLowerCase();
          const rows = owtq
            ? page.rows.filter((r) =>
                r.requestCodes.some((c) => c.toLowerCase().includes(owtq)),
              )
            : page.rows;
          this.sessionSource.data = rows;
          // BE chưa trả totalElements → trang đầy thì cho sang trang sau
          this.total =
            page.total ??
            pageIndex * pageSize +
              page.rows.length +
              (page.rows.length === pageSize ? 1 : 0);
          this.storePage(rows, this.total);
        },
        error: () => {
          this.listLoading = false;
          this.sessionSource.data = [];
          this.total = 0;
          this.notificationService.error(
            "Không tải được danh sách phiên xuất chuyển kho.",
          );
        },
      });
  }

  /**
   * Kho được phân quyền → tải danh sách theo kho của tài khoản (kho xuất / kho nhận / cả hai).
   * Không gán kho: ROLE_ADMIN_TEM thấy phiếu mọi kho, tài khoản khác không thấy phiếu nào.
   */
  private applyWarehouses(codes: string[]): void {
    const isAdmin = this.accountService.hasAnyAuthority(Authority.ADMIN_TEM);
    this.listLoading = false;
    this.myWarehouses = codes;
    this.noWarehouse = !isAdmin && !codes.length;
    this.loadPage();
  }

  /** Điều kiện kho gửi kèm bộ lọc (trang không lọc theo kho / admin không gán kho → không gửi) */
  private whsFilter(): Record<string, string> {
    return this.config.byWarehouse && this.myWarehouses.length
      ? { whsCodes: this.myWarehouses.join(","), whsScope: this.whsScope }
      : {};
  }

  /** Mobile: số phiếu của từng tab trạng thái theo bộ lọc hiện tại (chỉ lấy tổng, size = 1) */
  private loadStatusCounts(): void {
    const filters = this.requestFilters;
    forkJoin(
      this.requestStatusTabs.map((t) =>
        this.exportService.getExportRequestList(
          "",
          0,
          1,
          this.config.mode,
          {
            ...filters,
            status: t.value,
            ...this.whsFilter(),
          },
          this.config.sources,
        ),
      ),
    ).subscribe({
      next: (pages) => {
        this.statusCounts = Object.fromEntries(
          this.requestStatusTabs.map((t, i) => [t.value, pages[i].total]),
        );
      },
      error: () => (this.statusCounts = {}),
    });
  }

  /** Tải trang danh sách của tab đang mở — đã cache thì dùng lại (force = gọi lại API) */
  private loadPage(force = false): void {
    if (this.noWarehouse) {
      return;
    }
    if (this.tab === "processing") {
      this.loadSessions(force);
      return;
    }
    const cached = force ? null : this.cachedPage<ExportRequestListRow>();
    if (cached) {
      this.pageRows = cached.rows;
      this.total = cached.total;
      // Cache chỉ giữ dòng phiếu; tiến độ có thể đã đổi từ lần xem trước → tính lại
      if (this.tab === "all") {
        this.loadProgress(cached.rows);
      }
      this.refreshView();
      return;
    }
    if (this.isMobile && this.showRequestFilters) {
      this.loadStatusCounts();
    }
    this.listLoading = true;
    const tab = this.tab;
    const status = this.requestFilters.status;
    const page$ =
      tab === "all"
        ? this.exportService.getExportRequestList(
            "",
            this.pageIndex,
            this.pageSize,
            this.config.mode,
            this.showRequestFilters
              ? {
                  ...this.requestFilters,
                  ...this.whsFilter(),
                }
              : {},
            this.config.sources,
          )
        : this.exportService.getExportTrackingList(
            tab,
            this.pageIndex,
            this.pageSize,
          );
    page$.subscribe({
      next: (page: ExportRequestListPage) => {
        if (tab !== this.tab || status !== this.requestFilters.status) {
          return;
        }
        this.listLoading = false;
        this.pageRows = page.rows;
        this.total = page.total;
        this.storePage(page.rows, page.total);
        if (tab === "all") {
          this.loadProgress(page.rows);
        }
        this.refreshView();
      },
      error: () => {
        this.listLoading = false;
        this.pageRows = [];
        this.total = 0;
        this.refreshView();
        this.notificationService.error(
          `Không tải được danh sách ${this.config.title.toLowerCase()}.`,
        );
      },
    });
  }
}
