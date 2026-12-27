import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule, formatNumber } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import { ResolvedRequestApprover } from "app/entities/approval-scenario/approval-scenario.models";
import { MrConfirmService } from "../shared/mr-confirm-dialog.component";
import {
  MaterialRequestService,
  splitParts,
} from "../material-request.service";
import {
  MaterialRequest,
  MaterialRequestItem,
  STATUS_LABEL,
  ScenarioChoice,
} from "../material-request.models";

export interface MaterialRequestDetailDialogData {
  request: MaterialRequest;
  /** Mở từ màn Phê duyệt */
  approveView?: boolean;
  /** Màn Phê duyệt + phiếu chờ duyệt: các kịch bản để duyệt; không có → chỉ xem */
  choices?: ScenarioChoice[];
}

/** Xem chi tiết đề nghị; đề nghị chờ duyệt thì duyệt / từ chối ngay tại đây */
@Component({
  selector: "jhi-material-request-detail-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-detail-dialog.component.html",
  styleUrls: ["./material-request-detail-dialog.component.scss"],
})
export class MaterialRequestDetailDialogComponent implements OnInit {
  r: MaterialRequest;
  readonly choices: ScenarioChoice[];
  /** Kịch bản đang chọn; mặc định = kịch bản đầu tiên tài khoản duyệt được */
  choice: ScenarioChoice | null;
  busy = false;
  /** Ô tìm ở header bảng vật tư; stock: "enough" = đủ, "short" = tồn kho xuất < SL yêu cầu */
  filters = { code: "", name: "", unit: "", part: "", stock: "" };
  readonly statusLabel = STATUS_LABEL;
  readonly isMobile = window.innerWidth <= 768;
  approveView: boolean;
  private stockState: "loading" | "done" | "error" = "loading";
  /** Tồn theo "part|kho" */
  private stock = new Map<string, number>();
  /** Chỉ xem: kịch bản của phiếu */
  private viewApprover: ResolvedRequestApprover | null = null;
  private me = "";
  private meLogin = "";

  constructor(
    private dialogRef: MatDialogRef<
      MaterialRequestDetailDialogComponent,
      boolean
    >,
    @Inject(MAT_DIALOG_DATA) data: MaterialRequestDetailDialogData,
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private account: AccountService,
    private notify: NotificationService,
    private confirm: MrConfirmService,
  ) {
    this.r = data.request;
    this.approveView = !!data.approveView;
    this.choices = data.choices ?? [];
    this.choice =
      this.choices.find((c) => !c.blockedReason) ?? this.choices[0] ?? null;
  }

  ngOnInit(): void {
    if (!this.choice) {
      this.viewApprover = this.scenarios.resolveRequest(
        this.r.fromWarehouse,
        this.r.toWarehouse,
        this.r.scenarioId,
      );
    }
    this.loadStock();
    this.account.identity().subscribe((a) => {
      if (a) {
        this.meLogin = a.login;
        this.me = `${a.login} - ${[a.lastName, a.firstName].filter(Boolean).join(" ") || a.login}`;
      }
    });
  }

  get totalQty(): number {
    return this.r.items.reduce((s, i) => s + i.qty, 0);
  }

  get canApprove(): boolean {
    return !!this.choice && !this.choice.blockedReason;
  }

  get approver(): ResolvedRequestApprover | null {
    return this.choice ? this.choice.approver : this.viewApprover;
  }

  get blockedReason(): string {
    return this.choice?.blockedReason ?? "";
  }

  /** Vật tư sau khi lọc ở header */
  get filteredItems(): MaterialRequestItem[] {
    const f = this.filters;
    const has = (v: string, q: string): boolean =>
      v.toLowerCase().includes(q.trim().toLowerCase());
    return this.r.items.filter(
      (i) =>
        has(i.code, f.code) &&
        has(i.name, f.name) &&
        has(i.unit, f.unit) &&
        has(i.partNumber, f.part) &&
        (!f.stock ||
          (i.stockIssue != null &&
            i.qty > i.stockIssue === (f.stock === "short"))),
    );
  }

  /** Các part của dòng — dòng chưa có part vẫn trả 1 phần tử rỗng để hiện 1 dòng */
  partsOf(i: MaterialRequestItem): string[] {
    const parts = splitParts(i.partNumber);
    return parts.length ? parts : [""];
  }

  /** Số tồn của 1 part tại 1 kho; không có tồn → 0 */
  stockOf(part: string, warehouse: string): string {
    if (!part) {
      return "Chưa có part";
    }
    if (!warehouse) {
      return "Chưa có kho";
    }
    if (this.stockState !== "done") {
      return this.stockState === "error" ? "Lỗi tra tồn" : "Đang tra...";
    }
    return formatNumber(this.stock.get(`${part}|${warehouse}`) ?? 0, "vi");
  }

  /** Số mã có tồn kho xuất thấp hơn SL yêu cầu */
  get lowStockCount(): number {
    return this.r.items.filter(
      (i) => i.stockIssue != null && i.qty > i.stockIssue,
    ).length;
  }

  /** Mobile: hỏi lại trước khi duyệt */
  confirmApprove(): void {
    this.confirm
      .ask({
        title: "Xác nhận phê duyệt",
        message: `Bạn có chắc chắn muốn phê duyệt đề nghị lĩnh #${this.r.code} không?`,
        confirmText: "Phê duyệt",
      })
      .subscribe((ok) => ok && this.approve());
  }

  approve(): void {
    this.decide("approved");
  }

  reject(): void {
    this.confirm
      .askReason({
        title: `Từ chối đề nghị ${this.r.code}?`,
        message: "Đề nghị bị từ chối sẽ không chuyển sang Xuất chuyển kho.",
        confirmText: "Từ chối",
        danger: true,
        reasonLabel: "Lý do từ chối",
      })
      .subscribe((reason) => reason && this.decide("rejected", reason));
  }

  close(): void {
    this.dialogRef.close(false);
  }

  /** PENDING → APPROVED / REJECTED; approver = tài khoản người thao tác */
  private decide(status: "approved" | "rejected", reason?: string): void {
    const verb = status === "approved" ? "duyệt" : "từ chối";
    this.busy = true;
    // Lưu kịch bản dùng để duyệt → ô ký trên bản in theo đúng kịch bản này
    const request = {
      ...this.r,
      scenarioId: this.approver?.scenario.id ?? this.r.scenarioId,
    };
    this.service.decide(request, status, this.meLogin, reason).subscribe({
      next: () => {
        this.notify.success(`Đã ${verb} ${this.r.code}`);
        this.dialogRef.close(true);
      },
      error: () => {
        this.busy = false;
        this.notify.error(`Không ${verb} được ${this.r.code}`);
      },
    });
  }

  /**
   * Tồn tại kho xuất / kho nhận theo part. 1 vật tư nhiều part (phiếu Planning / SAP) → tra từng
   * part, tồn của vật tư = tổng các part. Không có tồn → 0.
   */
  private loadStock(): void {
    const { fromWarehouse: from, toWarehouse: to } = this.r;
    const parts = [...new Set(this.r.items.flatMap((i) => this.partsOf(i)))];
    const whs = [...new Set([from, to].filter(Boolean))];
    if (!parts.filter(Boolean).length || !whs.length) {
      return;
    }
    this.service.getStock(parts.filter(Boolean), whs).subscribe({
      next: (stock) => {
        for (const s of stock) {
          this.stock.set(`${s.partNumber}|${s.warehouseCode}`, s.quantity);
        }
        const total = (i: MaterialRequestItem, wh: string): number | null =>
          i.partNumber.trim() && wh
            ? this.partsOf(i).reduce(
                (sum, p) => sum + (this.stock.get(`${p}|${wh}`) ?? 0),
                0,
              )
            : null;
        this.r.items = this.r.items.map((i) => ({
          ...i,
          stockIssue: total(i, from),
          stockReceive: total(i, to),
        }));
        this.stockState = "done";
      },
      error: () => (this.stockState = "error"),
    });
  }
}
