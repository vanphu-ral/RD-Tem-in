import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { SsoUserService } from "app/entities/info-tem-ncc/services/sso-user.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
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

@Component({
  selector: "jhi-material-request-list",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-list.component.html",
  styleUrls: ["./material-request-list.component.scss"],
})
export class MaterialRequestListComponent implements OnInit {
  /** "approve": vào từ menu Phê duyệt — mặc định mở tab Chờ duyệt */
  mode: "request" | "approve" = "request";
  tab: Tab = "all";
  isLoading = false;
  page = 1;
  rows: MaterialRequest[] = [];
  filters = {
    code: "",
    source: "",
    requester: "",
    from: "",
    to: "",
    date: "",
    approver: "",
    status: "",
    description: "",
  };
  readonly statusLabel = STATUS_LABEL;
  tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "Tất cả" },
    { key: "pending", label: "Chờ duyệt" },
    { key: "approved", label: "Đã duyệt" },
    { key: "exporting", label: "Đang xuất" },
    { key: "done", label: "Hoàn thành" },
    { key: "draft", label: "Nháp" },
  ];
  /** Kho tài khoản được quản lý (claim whsCode trong token) — chỉ duyệt phiếu có kho nhận thuộc đây */
  private myWarehouses: string[] = [];

  constructor(
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private notify: NotificationService,
    private confirm: MrConfirmService,
    private ssoUser: SsoUserService,
  ) {}

  ngOnInit(): void {
    this.mode =
      this.route.snapshot.data["mode"] === "approve" ? "approve" : "request";
    if (this.mode === "approve") {
      this.tab = "pending";
      this.tabs = [
        { key: "pending", label: "Chờ duyệt" },
        { key: "approved", label: "Đã duyệt" },
        { key: "all", label: "Tất cả" },
      ];
      this.ssoUser.getCurrentSapProfile().subscribe({
        next: (p) => (this.myWarehouses = p.whsCodes),
        error: () =>
          this.notify.error("Không đọc được quyền kho của tài khoản"),
      });
    }
    this.load();
  }

  get title(): string {
    return this.mode === "approve"
      ? "Phê duyệt đề nghị lĩnh vật tư"
      : "Danh sách đề nghị lĩnh vật tư";
  }

  load(): void {
    this.isLoading = true;
    // Màn Phê duyệt: cùng API danh sách, lọc chờ duyệt + đã duyệt (không lấy nháp)
    this.service
      .getRequests(
        this.mode === "approve"
          ? ["pending", "approved", "exporting", "done"]
          : undefined,
      )
      .subscribe({
        next: (list) => {
          this.rows = list;
          this.isLoading = false;
        },
        error: () => {
          this.rows = [];
          this.isLoading = false;
          this.notify.error("Không tải được danh sách đề nghị");
        },
      });
  }

  count(tab: Tab): number {
    return tab === "all"
      ? this.rows.length
      : this.rows.filter((r) => this.inTab(r, tab)).length;
  }

  canApprove(r: MaterialRequest): boolean {
    return (
      this.mode === "approve" &&
      r.status === "pending" &&
      this.myWarehouses.includes(r.toWarehouse.trim())
    );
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

  get rangeText(): string {
    const total = this.filtered.length;
    if (!total) {
      return "Không có đề nghị";
    }
    const start = (this.page - 1) * PAGE_SIZE + 1;
    return `Hiển thị ${start}–${Math.min(start + PAGE_SIZE - 1, total)} trên ${total} đề nghị`;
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
      return [r.approvedBy ?? "", `Duyệt ${r.approvedAt ?? ""}`.trim()];
    }
    if (r.status === "draft") {
      return ["— chưa gửi —", ""];
    }
    const res = this.scenarios.resolve(r.toWarehouse, "receive", r.scenarioId);
    if (!res) {
      return ["Chưa có kịch bản", ""];
    }
    const names = res.groups.flatMap((g) => g.users.map((u) => u.name));
    return [
      names.join(", "),
      `Theo ${res.scenario.name} · kho ${r.toWarehouse}`,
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

  /** In phiếu Đề nghị lĩnh (mẫu của Xuất chuyển kho); ô ký theo kịch bản của kho nhận */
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
    const resolved = this.scenarios.resolve(
      full.toWarehouse,
      "receive",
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

  /** Màn Phê duyệt: "Đã duyệt" gồm cả phiếu đã duyệt đang xuất / hoàn thành */
  private inTab(r: MaterialRequest, tab: Tab): boolean {
    if (tab === "all") {
      return true;
    }
    return this.mode === "approve" && tab === "approved"
      ? r.status !== "pending"
      : r.status === tab;
  }

  private withItems(
    r: MaterialRequest,
    open: (full: MaterialRequest) => void,
  ): void {
    this.service.getRequest(r.id!).subscribe({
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
        width: "98vw",
        maxWidth: "98vw",
        height: "96vh",
        autoFocus: false,
        disableClose: true,
        data: { request },
      })
      .afterClosed()
      .subscribe((changed) => changed && this.load());
  }

  private openView(r: MaterialRequest): void {
    this.dialog
      .open<
        MaterialRequestDetailDialogComponent,
        MaterialRequestDetailDialogData,
        boolean
      >(MaterialRequestDetailDialogComponent, {
        width: "1200px",
        maxWidth: "96vw",
        autoFocus: false,
        data: {
          request: r,
          canApprove: this.canApprove(r),
          noWarehouseRight:
            this.mode === "approve" &&
            r.status === "pending" &&
            !this.canApprove(r),
        },
      })
      .afterClosed()
      .subscribe((changed) => changed && this.load());
  }
}
