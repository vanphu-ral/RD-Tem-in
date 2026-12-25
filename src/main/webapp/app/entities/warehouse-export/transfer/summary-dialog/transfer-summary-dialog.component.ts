import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { FormsModule } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import {
  EXPORT_METHOD_LABEL,
  TRANSFER_SOURCE_LABEL,
  TRANSFER_STATUS_LABEL,
  TransferItem,
  TransferRequest,
  TransferSession,
} from "../transfer.models";
import { TransferService } from "../transfer.service";
import { ExportRequestListRow } from "../../warehouse-export.service";

type LineState = "full" | "partial" | "none";

const STATE_LABEL: Record<LineState, string> = {
  full: "Đủ SL",
  partial: "Xuất 1 phần",
  none: "Chưa xuất",
};

/** Tổng hợp nhanh 1 phiếu (chỉ xem): tiến độ, từng mã vật tư, lịch sử các phiên */
@Component({
  selector: "jhi-transfer-summary-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./transfer-summary-dialog.component.html",
  styleUrls: ["./transfer-summary-dialog.component.scss"],
})
export class TransferSummaryDialogComponent implements OnInit {
  readonly statusLabel = TRANSFER_STATUS_LABEL;
  readonly sourceLabel = TRANSFER_SOURCE_LABEL;
  readonly stateLabel = STATE_LABEL;
  readonly stateOptions = Object.entries(STATE_LABEL) as [LineState, string][];
  /** Lọc ở header bảng vật tư (chỉ lọc hiển thị, dòng tổng vẫn tính cả phiếu) */
  filters = { code: "", name: "", partNumber: "", uom: "", state: "" };
  /** Phiên đang xem; null = tổng hợp cả phiếu */
  session: TransferSession | null = null;
  /** Dữ liệu tổng hợp (có sau khi tải xong) */
  r!: TransferRequest;
  loading = true;
  error = "";

  constructor(
    @Inject(MAT_DIALOG_DATA) public row: ExportRequestListRow,
    private ref: MatDialogRef<TransferSummaryDialogComponent>,
    public svc: TransferService,
  ) {}

  ngOnInit(): void {
    this.svc.load(this.row).subscribe({
      next: (r) => {
        this.loading = false;
        if (r) {
          this.r = r;
        } else {
          this.error = `Không tìm thấy phiếu ${this.row.code}.`;
        }
      },
      error: () => {
        this.loading = false;
        this.error = "Không tải được dữ liệu tổng hợp.";
      },
    });
  }

  get required(): number {
    return this.svc.required(this.r);
  }

  get exported(): number {
    return this.svc.exportedTotal(this.r);
  }

  get percent(): number {
    return this.svc.percent(this.r);
  }

  /** Tổng thực xuất gồm cả phần vượt và vật tư phát sinh */
  get actualTotal(): number {
    return this.sumSessions(this.r.sessions);
  }

  /** Phiên đang xem nằm ở vị trí nào → các phiên trước nó */
  get previousSessions(): TransferSession[] {
    if (!this.session) {
      return [];
    }
    return this.r.sessions.slice(0, this.r.sessions.indexOf(this.session));
  }

  /** Vật tư sau khi lọc header */
  get filteredItems(): TransferItem[] {
    const f = this.filters;
    const has = (v: string, q: string): boolean =>
      !q.trim() || v.toLowerCase().includes(q.trim().toLowerCase());
    return this.r.items.filter(
      (i) =>
        has(i.code, f.code) &&
        has(i.name, f.name) &&
        has(i.partNumber, f.partNumber) &&
        has(i.uom, f.uom) &&
        (!f.state || this.state(i) === f.state),
    );
  }

  get hasFilter(): boolean {
    return Object.values(this.filters).some((v) => !!v.trim());
  }

  get counts(): Record<LineState | "extra", number> {
    const c = {
      full: 0,
      partial: 0,
      none: 0,
      extra: this.svc.extraCount(this.r),
    };
    this.r.items.forEach((i) => c[this.state(i)]++);
    return c;
  }

  get doneCodes(): number {
    return this.r.items.filter((i) => this.done(i) > 0).length;
  }

  get shortCodes(): number {
    return this.r.items.filter((i) => this.done(i) < i.requiredQty).length;
  }

  /** Đã xuất tới hết phiên đang xem (hoặc cả phiếu) */
  done(i: TransferItem): number {
    const upTo = this.session
      ? [...this.previousSessions, this.session]
      : this.r.sessions;
    return this.svc.exported(upTo, i.code);
  }

  inSession(i: TransferItem): number {
    return this.session ? this.svc.exported([this.session], i.code) : 0;
  }

  before(i: TransferItem): number {
    return this.svc.exported(this.previousSessions, i.code);
  }

  remain(i: TransferItem): number {
    return Math.max(i.requiredQty - this.done(i), 0);
  }

  state(i: TransferItem): LineState {
    const d = this.done(i);
    return d >= i.requiredQty ? "full" : d > 0 ? "partial" : "none";
  }

  /** Phương thức / diễn giải của mã trong phiên đang xem */
  sessionMethod(i: TransferItem): string {
    return this.linesOf(i)
      .map((l) => EXPORT_METHOD_LABEL[l.method])
      .join(", ");
  }

  sessionDetail(i: TransferItem): string {
    return this.linesOf(i)
      .map((l) => `${EXPORT_METHOD_LABEL[l.method]}: ${l.detail}`)
      .join(" · ");
  }

  sessionModes(s: TransferSession): string {
    return [...new Set(s.lines.map((l) => EXPORT_METHOD_LABEL[l.method]))].join(
      ", ",
    );
  }

  sessionQty(s: TransferSession): number {
    return this.sumSessions([s]);
  }

  sessionCodes(s: TransferSession): number {
    return new Set([
      ...s.lines.map((l) => l.code),
      ...s.extras.map((e) => e.code),
    ]).size;
  }

  clearFilters(): void {
    this.filters = { code: "", name: "", partNumber: "", uom: "", state: "" };
  }

  toggleSession(s: TransferSession): void {
    this.session = this.session === s ? null : s;
  }

  /** Dòng tổng của bảng vật tư */
  get totals(): {
    done: number;
    remain: number;
    inSession: number;
    before: number;
  } {
    const sum = (fn: (i: TransferItem) => number): number =>
      this.r.items.reduce((s, i) => s + fn(i), 0);
    return {
      done: sum((i) => this.done(i)),
      remain: sum((i) => this.remain(i)),
      inSession: sum((i) => this.inSession(i)),
      before: sum((i) => this.before(i)),
    };
  }

  print(): void {
    this.svc.print(this.r);
  }

  close(): void {
    this.ref.close();
  }

  /** Các dòng (scan thùng / pallet / khai báo) của mã trong phiên đang xem */
  private linesOf(i: TransferItem): TransferSession["lines"] {
    return this.session?.lines.filter((x) => x.code === i.code) ?? [];
  }

  private sumSessions(list: TransferSession[]): number {
    return list.reduce(
      (s, ss) =>
        s +
        ss.lines.reduce((a, l) => a + l.qty, 0) +
        ss.extras.reduce((a, e) => a + e.qty, 0),
      0,
    );
  }
}
