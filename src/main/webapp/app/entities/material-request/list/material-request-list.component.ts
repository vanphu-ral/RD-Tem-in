import { Component, HostListener, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { Subscription } from "rxjs";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import { MaterialRequestApprovalService } from "../material-request-approval.service";
import { MaterialRequestService } from "../material-request.service";
import {
  MaterialRequest,
  MaterialRequestStatus,
  PartWarehouseStock,
  STATUS_LABEL,
} from "../material-request.models";
import {
  MaterialRequestCreateDialogComponent,
  MaterialRequestCreateDialogData,
} from "../create-dialog/material-request-create-dialog.component";
import {
  MaterialRequestDetailDialogComponent,
  MaterialRequestDetailDialogData,
} from "../detail-dialog/material-request-detail-dialog.component";
import { MrConfirmService } from "app/entities/material-request/shared/mr-confirm-dialog.component";
import {
  TransferPrintSigner,
  printTransferRequests,
} from "app/entities/warehouse-export/print/transfer-request-print.util";

type Tab = "all" | MaterialRequestStatus;

const PAGE_SIZE = 10;
/** Số nút trang hiện 2 bên trang đang xem */
const PAGE_WINDOW = 3;
/** Chờ gõ xong ô lọc rồi mới gọi SAP */
const FILTER_DEBOUNCE_MS = 400;
/** Màn hình hẹp → giao diện mobile */
const MOBILE_BREAKPOINT = 768;

const EMPTY_FILTERS = {
  code: "",
  source: "",
  requester: "",
  from: "",
  to: "",
  date: "",
  /** Mobile: ngày tạo từ / đến (yyyy-MM-dd) */
  dateFrom: "",
  dateTo: "",
  approver: "",
  status: "",
  description: "",
};

@Component({
  selector: "jhi-material-request-list",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-list.component.html",
  styleUrls: ["./material-request-list.component.scss"],
})
export class MaterialRequestListComponent implements OnInit, OnDestroy {
  /** "approve": vào từ menu Phê duyệt — mặc định mở tab Chờ duyệt */
  mode: "request" | "approve" = "request";
  tab: Tab = "all";
  isLoading = false;
  page = 1;
  rows: MaterialRequest[] = [];
  filters = { ...EMPTY_FILTERS };
  readonly statusLabel = STATUS_LABEL;
  tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "Tất cả" },
    { key: "pending", label: "Chờ duyệt" },
    { key: "approved", label: "Đã duyệt" },
    { key: "rejected", label: "Từ chối" },
    { key: "exporting", label: "Đang xuất" },
    { key: "done", label: "Hoàn thành" },
    { key: "draft", label: "Nháp" },
  ];
  /** Màn Phê duyệt: phiếu SAP đã tải (chờ duyệt, chưa lưu) / tổng số phiếu SAP theo ô lọc */
  sapRows: MaterialRequest[] = [];
  sapTotal = 0;
  sapHasMore = false;
  sapLoading = false;
  isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
  /** Mobile: bộ lọc đang chỉnh trong sheet, chưa áp dụng (null = sheet đóng) */
  filterDraft: typeof EMPTY_FILTERS | null = null;
  /** Phiếu trong bảng đề nghị; rows = savedRows + phiếu SAP chưa lưu */
  private savedRows: MaterialRequest[] = [];
  private sapPage = 0;
  private sapSub?: Subscription;
  private filterTimer?: ReturnType<typeof setTimeout>;
  private decidedSub?: Subscription;

  constructor(
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private notify: NotificationService,
    private confirm: MrConfirmService,
    private approval: MaterialRequestApprovalService,
  ) {}

  @HostListener("window:resize")
  onResize(): void {
    this.isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
  }

  ngOnInit(): void {
    this.mode =
      this.route.snapshot.data["mode"] === "approve" ? "approve" : "request";
    if (this.mode === "approve") {
      this.tab = "pending";
      this.tabs = [
        { key: "pending", label: "Chờ duyệt" },
        { key: "rejected", label: "Từ chối" },
        { key: "approved", label: "Đã duyệt" },
        { key: "all", label: "Tất cả" },
      ];
      this.approval.loadAccount().subscribe({
        error: () =>
          this.notify.error("Không đọc được quyền kho của tài khoản"),
      });
    }
    this.decidedSub = this.service.decided$.subscribe(() => this.load());
    this.load();
  }

  ngOnDestroy(): void {
    this.decidedSub?.unsubscribe();
    clearTimeout(this.filterTimer);
    this.sapSub?.unsubscribe();
  }

  get title(): string {
    return this.mode === "approve"
      ? "Phê duyệt đề nghị lĩnh vật tư"
      : "Danh sách đề nghị lĩnh vật tư";
  }

  load(): void {
    this.isLoading = true;
    // Màn Phê duyệt: cùng API danh sách, lọc từ chờ duyệt trở đi (không lấy nháp)
    this.service
      .getRequests(
        this.mode === "approve"
          ? ["pending", "approved", "rejected", "exporting", "done"]
          : undefined,
      )
      .subscribe({
        next: (list) => {
          this.savedRows = list;
          this.mergeRows();
          this.isLoading = false;
        },
        error: () => {
          this.savedRows = [];
          this.mergeRows();
          this.isLoading = false;
          this.notify.error("Không tải được danh sách đề nghị");
        },
      });
    if (this.mode === "approve") {
      this.loadSap(true);
    }
  }

  /** Tải phiếu SAP (mới nhất trước): reset → từ trang đầu theo ô lọc, không → trang kế tiếp */
  loadSap(reset: boolean): void {
    this.sapSub?.unsubscribe();
    const page = reset ? 0 : this.sapPage + 1;
    this.sapLoading = true;
    this.sapSub = this.service
      .getSapRequests(page, this.sapFilters())
      .subscribe({
        next: (res) => {
          this.sapPage = page;
          this.sapTotal = res.total;
          this.sapHasMore = !res.last;
          // Có phiếu mới trên SAP giữa 2 lần tải → trang sau lặp lại phiếu đã có
          const loaded = reset ? [] : this.sapRows;
          const known = new Set(loaded.map((r) => r.docEntry));
          this.sapRows = [
            ...loaded,
            ...res.rows.filter((r) => !known.has(r.docEntry)),
          ];
          this.sapLoading = false;
          this.mergeRows();
        },
        error: () => {
          this.sapLoading = false;
          this.notify.error("Không tải được danh sách phiếu SAP");
        },
      });
  }

  /** Đổi ô lọc: về trang 1; màn Phê duyệt tải lại phiếu SAP theo ô lọc */
  onFilterChange(): void {
    this.page = 1;
    if (this.mode !== "approve") {
      return;
    }
    clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => this.loadSap(true), FILTER_DEBOUNCE_MS);
  }

  count(tab: Tab): number {
    return tab === "all"
      ? this.rows.length
      : this.rows.filter((r) => this.inTab(r, tab)).length;
  }

  canApprove(r: MaterialRequest): boolean {
    return this.mode === "approve" && this.approval.canApprove(r);
  }

  get filtered(): MaterialRequest[] {
    const f = this.filters;
    const has = (text: string, q: string): boolean =>
      !q.trim() || text.toLowerCase().includes(q.trim().toLowerCase());
    return this.rows.filter(
      (r) =>
        this.inTab(r, this.tab) &&
        has(r.code, f.code) &&
        (!f.source || r.source === f.source) &&
        has(`${r.requesterName} ${r.unit}`, f.requester) &&
        has(this.wh(r.fromWarehouse), f.from) &&
        has(this.wh(r.toWarehouse), f.to) &&
        has(`${r.createdAt} ${r.requiredDate}`, f.date) &&
        this.inDateRange(r.createdAt) &&
        has(this.approverText(r).join(" "), f.approver) &&
        (!f.status || r.status === f.status) &&
        has(r.description, f.description),
    );
  }

  get paged(): MaterialRequest[] {
    const start = (this.page - 1) * PAGE_SIZE;
    return this.filtered.slice(start, start + PAGE_SIZE);
  }

  get pages(): number[] {
    const n = Math.max(1, Math.ceil(this.filtered.length / PAGE_SIZE));
    return Array.from({ length: n }, (_, i) => i + 1);
  }

  /** Các nút trang quanh trang đang xem */
  get visiblePages(): number[] {
    return this.pages.filter((p) => Math.abs(p - this.page) <= PAGE_WINDOW);
  }

  get rangeText(): string {
    const total = this.filtered.length;
    if (!total) {
      return "Không có đề nghị";
    }
    const start = (this.page - 1) * PAGE_SIZE + 1;
    return `Hiển thị ${start}–${Math.min(start + PAGE_SIZE - 1, total)} trên ${total} đề nghị`;
  }

  /** Số ô lọc đang dùng (mobile, không tính ô tìm mã) */
  get filterCount(): number {
    const { code, ...rest } = this.filters;
    return Object.values(rest).filter((v) => !!v.trim()).length;
  }

  openFilter(): void {
    this.filterDraft = { ...this.filters };
  }

  /** Đặt lại các ô trong sheet (giữ mã đang tìm) — có hiệu lực khi bấm Áp dụng */
  resetFilterDraft(): void {
    this.filterDraft = { ...EMPTY_FILTERS, code: this.filters.code };
  }

  applyFilter(): void {
    if (this.filterDraft) {
      this.filters = this.filterDraft;
      this.filterDraft = null;
      this.onFilterChange();
    }
  }

  setTab(t: Tab): void {
    this.tab = t;
    this.page = 1;
  }

  wh(code: string): string {
    return this.scenarios.warehouseLabel(code);
  }

  totalQty(r: MaterialRequest): number {
    return r.totalQuantity ?? r.items.reduce((s, i) => s + i.qty, 0);
  }

  /** [dòng chính, dòng phụ] của cột Người duyệt */
  approverText(r: MaterialRequest): string[] {
    if (r.status !== "draft" && r.status !== "pending") {
      const verb = r.status === "rejected" ? "Từ chối" : "Duyệt";
      return [r.approvedBy ?? "", `${verb} ${r.approvedAt ?? ""}`.trim()];
    }
    if (r.status === "draft") {
      return ["— chưa gửi —", ""];
    }
    const all = this.scenarios.resolveRequests(
      r.fromWarehouse,
      r.toWarehouse,
      r.scenarioId,
    );
    if (!all.length) {
      return ["Chưa có kịch bản", ""];
    }
    const names = new Set(
      all.flatMap((a) => a.groups.flatMap((g) => g.users.map((u) => u.name))),
    );
    return [
      [...names].join(", "),
      `Theo ${all.map((a) => a.scenario.name).join(" / ")} · kho ${all[0].warehouseCode}`,
    ];
  }

  /** Tạo mới / sửa đề nghị — dialog có sẵn nhập tay, lấy BOM, lấy WO */
  create(request?: MaterialRequest): void {
    if (request?.id != null) {
      // Sửa: tải đủ dòng vật tư của phiếu trước khi mở dialog
      this.withItems(request, (full) => this.openCreate(full));
      return;
    }
    this.openCreate(request);
  }

  view(r: MaterialRequest): void {
    this.withItems(r, (full) => this.openView(full));
  }

  remove(r: MaterialRequest): void {
    this.confirm
      .ask({
        title: `Xoá đề nghị nháp ${r.code}?`,
        message: "Đề nghị nháp và danh sách vật tư sẽ bị xoá.",
        confirmText: "Xoá",
        danger: true,
      })
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.service.delete(r).subscribe({
          next: () => {
            this.notify.success(`Đã xoá ${r.code}`);
            this.load();
          },
          error: () => this.notify.error(`Không xoá được ${r.code}`),
        });
      });
  }

  /** In phiếu Đề nghị lĩnh (mẫu của Xuất chuyển kho); ô ký theo kịch bản của kho nhận (không có → kho xuất) */
  print(r: MaterialRequest): void {
    this.withItems(r, (full) => {
      // Tồn kho xưởng = tồn tại kho xuất (POST /api/inventory/stock-by-parts); lỗi → in để trống
      const parts = [
        ...new Set(
          full.items
            .map((i) => i.partNumber.trim())
            .filter((p) => p && !p.includes(",")),
        ),
      ];
      if (!parts.length || !full.fromWarehouse) {
        this.printRequest(full, null);
        return;
      }
      this.service.getStock(parts, [full.fromWarehouse]).subscribe({
        next: (stock) => this.printRequest(full, stock),
        error: () => {
          this.notify.warning("Không lấy được tồn kho — in với ô tồn để trống");
          this.printRequest(full, null);
        },
      });
    });
  }

  private printRequest(
    full: MaterialRequest,
    stock: PartWarehouseStock[] | null,
  ): void {
    const stockOf = (part: string): number | null => {
      const p = part.trim();
      if (!stock || !p || p.includes(",")) {
        return null;
      }
      return (
        stock.find(
          (x) => x.partNumber === p && x.warehouseCode === full.fromWarehouse,
        )?.quantity ?? 0
      );
    };
    const resolved = this.scenarios.resolveRequest(
      full.fromWarehouse,
      full.toWarehouse,
      full.scenarioId,
    );
    const signers: TransferPrintSigner[] | undefined = resolved?.groups.map(
      (g) => ({
        title: g.group.printTitle,
        name: g.users.map((u) => u.name).join(", "),
      }),
    );
    printTransferRequests({
      deliveryDate: full.requiredDate,
      signers,
      lines: full.items.map((i) => ({
        requestCode: full.code,
        itemCode: i.code,
        itemName: i.name,
        partNumber: i.partNumber,
        batches: [],
        uom: i.unit,
        requestedQty: i.qty,
        stockQty: stockOf(i.partNumber),
        issuedQty: 0,
        fromLabel: this.wh(full.fromWarehouse),
        toLabel: this.wh(full.toWarehouse),
        note: full.description,
      })),
    });
  }

  /** Ngày tạo (dd/MM/yyyy) nằm trong khoảng Từ – Đến của bộ lọc mobile */
  private inDateRange(createdAt: string): boolean {
    const { dateFrom, dateTo } = this.filters;
    if (!dateFrom && !dateTo) {
      return true;
    }
    const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(createdAt);
    const day = m ? `${m[3]}-${m[2]}-${m[1]}` : "";
    return (
      !!day && (!dateFrom || day >= dateFrom) && (!dateTo || day <= dateTo)
    );
  }

  /** Màn Phê duyệt: "Đã duyệt" gồm cả phiếu đã duyệt đang xuất / hoàn thành */
  private inTab(r: MaterialRequest, tab: Tab): boolean {
    if (tab === "all") {
      return true;
    }
    return this.mode === "approve" && tab === "approved"
      ? r.status !== "pending" && r.status !== "rejected"
      : r.status === tab;
  }

  /** Ghép phiếu đã lưu + phiếu SAP chưa lưu (phiếu SAP đã lưu thì chỉ hiện bản đã lưu) */
  private mergeRows(): void {
    const saved = new Set(
      this.savedRows.filter((r) => r.source === "SAP").map((r) => r.docEntry),
    );
    this.rows = [
      ...this.savedRows,
      ...this.sapRows.filter((r) => !saved.has(r.docEntry)),
    ];
  }

  /** Ô lọc → tham số API SAP; ô API không hỗ trợ (hoặc gõ chưa đủ) chỉ lọc trên các phiếu đã tải */
  private sapFilters(): Record<string, string> {
    const f = this.filters;
    const out: Record<string, string> = {};
    const code = f.code.trim();
    if (/^\d+$/.test(code)) {
      out["docEntry"] = code;
    }
    const from = /^\d+/.exec(f.from.trim());
    if (from) {
      out["filler"] = from[0];
    }
    const to = /^\d+/.exec(f.to.trim());
    if (to) {
      out["toWhsCode"] = to[0];
    }
    const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(f.date.trim());
    if (date) {
      out["docDate"] = `${date[3]}-${date[2]}-${date[1]}`;
    } else if (f.dateFrom && f.dateFrom === f.dateTo) {
      // API SAP chỉ lọc đúng 1 ngày; khoảng ngày thì lọc trên các phiếu đã tải
      out["docDate"] = f.dateFrom;
    }
    if (f.description.trim()) {
      out["remark"] = f.description.trim();
    }
    return out;
  }

  private withItems(
    r: MaterialRequest,
    open: (full: MaterialRequest) => void,
  ): void {
    if (r.id == null) {
      // Phiếu SAP chưa lưu: lấy chi tiết từ SAP
      this.service.getSapRequest(r.docEntry!).subscribe({
        next: open,
        error: (e: { message?: string; status?: number }) =>
          this.notify.error(
            e.status === undefined && e.message
              ? e.message
              : `Không lấy được phiếu SAP ${r.code}`,
          ),
      });
      return;
    }
    this.service.getRequest(r.id).subscribe({
      next: open,
      error: () => this.notify.error(`Không tải được đề nghị ${r.code}`),
    });
  }

  private openCreate(request?: MaterialRequest): void {
    this.dialog
      .open<
        MaterialRequestCreateDialogComponent,
        MaterialRequestCreateDialogData,
        boolean
      >(MaterialRequestCreateDialogComponent, {
        ...(this.isMobile
          ? {
              width: "100vw",
              maxWidth: "100vw",
              height: "100vh",
              panelClass: "m-full-dialog",
            }
          : { width: "98vw", maxWidth: "98vw", height: "96vh" }),
        autoFocus: false,
        disableClose: true,
        data: { request },
      })
      .afterClosed()
      .subscribe((changed) => changed && this.load());
  }

  private openView(r: MaterialRequest): void {
    this.dialog.open<
      MaterialRequestDetailDialogComponent,
      MaterialRequestDetailDialogData,
      boolean
    >(MaterialRequestDetailDialogComponent, {
      ...(this.isMobile
        ? {
            width: "100vw",
            maxWidth: "100vw",
            height: "100vh",
            panelClass: "m-full-dialog",
          }
        : { width: "1200px", maxWidth: "96vw" }),
      autoFocus: false,
      data: {
        request: r,
        approveView: this.mode === "approve",
        choices:
          this.mode === "approve" && r.status === "pending"
            ? this.approval.choices(r)
            : undefined,
      },
    });
  }
}
