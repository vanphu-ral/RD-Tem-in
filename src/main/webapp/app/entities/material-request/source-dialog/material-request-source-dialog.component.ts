import { Component, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import { MaterialRequestService } from "../material-request.service";
import { SourceLine, SourceResult } from "../material-request.models";

export interface MaterialRequestSourceDialogData {
  kind: "bom" | "wo";
  fromWarehouse: string | null;
  toWarehouse: string | null;
}

/** Lấy danh sách vật tư theo BOM TP/BTP hoặc Work Order → preview, sửa SL → chuyển vào đề nghị */
@Component({
  selector: "jhi-material-request-source-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-source-dialog.component.html",
  styleUrls: ["./material-request-source-dialog.component.scss"],
})
export class MaterialRequestSourceDialogComponent {
  code = "";
  /** SL sản xuất — chỉ dùng cho BOM (WO đã có planQty) */
  quantity: number | null = null;
  version = "";
  loading = false;
  stockLoading = false;
  error = "";
  stockError = "";
  result: SourceResult | null = null;
  filters = { code: "", name: "", pn: "", norm: "" };

  constructor(
    private dialogRef: MatDialogRef<
      MaterialRequestSourceDialogComponent,
      SourceLine[]
    >,
    @Inject(MAT_DIALOG_DATA) public data: MaterialRequestSourceDialogData,
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
  ) {}

  get isWo(): boolean {
    return this.data.kind === "wo";
  }

  get kindLabel(): string {
    return this.isWo ? "Work Order" : "BOM";
  }

  /** Chưa chọn đủ kho xuất / kho nhận ở form đề nghị → không lấy được tồn */
  get missingWarehouse(): boolean {
    return !this.data.fromWarehouse || !this.data.toWarehouse;
  }

  fetch(): void {
    if (!this.code.trim()) {
      this.error = this.isWo ? "Nhập mã Work Order" : "Nhập mã TP / BTP";
      return;
    }
    if (!this.isWo && !this.version.trim()) {
      this.error = "Nhập version BOM";
      return;
    }
    this.loading = true;
    this.error = "";
    this.stockError = "";
    const req$ = this.isWo
      ? this.service.getByWorkOrder(this.code)
      : this.service.getByBom(this.code, this.version);
    req$.subscribe({
      next: (r) => {
        this.result = r;
        this.loading = false;
        this.recalc();
        this.loadStock(r.lines);
      },
      error: (e: {
        message?: string;
        status?: number;
        error?: { message?: string };
      }) => {
        this.result = null;
        this.error =
          e.error?.message ??
          (e.status === 0
            ? "Không kết nối được máy chủ"
            : (e.message ?? "Lỗi lấy dữ liệu"));
        this.loading = false;
      },
    });
  }

  /**
   * SL cần cho SX: BOM = định mức × SL sản xuất; WO = planQty − đã cấp (có sẵn).
   * Dự kiến cần nhận = SL cần − tồn kho nhận (chưa có tồn → coi như 0).
   * Gọi lại khi đổi SL sản xuất — ghi đè số đã sửa tay.
   */
  recalc(): void {
    if (!this.result) {
      return;
    }
    if (!this.isWo) {
      const qty = this.quantity && this.quantity > 0 ? this.quantity : 0;
      this.result.quantity = qty;
    }
    this.result.lines.forEach((l) => this.recalcLine(l));
  }

  /** Đổi part của 1 dòng → lấy lại tồn dòng đó */
  onPartChange(l: SourceLine): void {
    l.stockIssue = null;
    l.stockReceive = null;
    this.recalcLine(l);
    this.loadStock([l]);
  }

  get lines(): SourceLine[] {
    const f = this.filters;
    const has = (t: string, q: string): boolean =>
      !q.trim() || t.toLowerCase().includes(q.trim().toLowerCase());
    return (this.result?.lines ?? []).filter(
      (l) =>
        has(l.code, f.code) &&
        has(l.name, f.name) &&
        has(l.partOptions.join(" ") || l.partNumber, f.pn) &&
        has(String(l.norm), f.norm),
    );
  }

  get totalNeed(): number {
    return round((this.result?.lines ?? []).reduce((s, l) => s + l.needQty, 0));
  }

  get totalExpect(): number {
    return round(
      (this.result?.lines ?? []).reduce((s, l) => s + (l.expectQty || 0), 0),
    );
  }

  /** Mã có tồn kho xuất thấp hơn SL dự kiến cần nhận */
  get lowStock(): string[] {
    return (this.result?.lines ?? [])
      .filter((l) => l.stockIssue != null && l.expectQty > l.stockIssue)
      .map((l) => l.code);
  }

  /** Dòng có nhiều part mà chưa chọn */
  get unpickedParts(): number {
    return (this.result?.lines ?? []).filter(
      (l) => l.partOptions.length > 1 && !l.partNumber,
    ).length;
  }

  /** Số mã sẽ chuyển (SL dự kiến > 0) */
  get pickCount(): number {
    return (this.result?.lines ?? []).filter((l) => l.expectQty > 0).length;
  }

  /** Còn dòng sẽ chuyển (SL > 0) mà chưa chọn part → chặn chuyển */
  get blockedByPart(): boolean {
    return (this.result?.lines ?? []).some(
      (l) => l.expectQty > 0 && l.partOptions.length > 1 && !l.partNumber,
    );
  }

  stockClass(l: SourceLine): string {
    if (l.stockIssue == null) {
      return "";
    }
    if (l.stockIssue <= 0) {
      return "sd-red";
    }
    return l.stockIssue < l.expectQty ? "sd-amber" : "sd-green";
  }

  confirm(): void {
    this.dialogRef.close(
      (this.result?.lines ?? []).filter((l) => l.expectQty > 0),
    );
  }

  close(): void {
    this.dialogRef.close();
  }

  private recalcLine(l: SourceLine): void {
    if (!this.isWo) {
      l.needQty = round(l.norm * (this.result?.quantity ?? 0));
    }
    l.expectQty = round(Math.max(l.needQty - (l.stockReceive ?? 0), 0));
  }

  /** 1 lần gọi lấy tồn kho xuất + kho nhận cho các dòng đã có part */
  private loadStock(lines: SourceLine[]): void {
    const from = this.data.fromWarehouse;
    const to = this.data.toWarehouse;
    const targets = lines.filter((l) => l.partNumber);
    if (!from || !to || !targets.length) {
      return;
    }
    this.stockLoading = true;
    this.service
      .getStock([...new Set(targets.map((l) => l.partNumber))], [from, to])
      .subscribe({
        next: (rows) => {
          const qty = (part: string, wh: string): number =>
            rows.find((r) => r.partNumber === part && r.warehouseCode === wh)
              ?.quantity ?? 0;
          for (const l of targets) {
            l.stockIssue = qty(l.partNumber, from);
            l.stockReceive = qty(l.partNumber, to);
            this.recalcLine(l);
          }
          this.stockLoading = false;
        },
        error: () => {
          this.stockError = "Không lấy được tồn kho";
          this.stockLoading = false;
        },
      });
  }
}

/** Làm tròn 4 chữ số thập phân — tránh 0.1 × 3 = 0.30000000000000004 */
function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}
