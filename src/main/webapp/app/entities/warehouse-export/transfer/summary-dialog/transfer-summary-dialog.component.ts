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
import {
  ExportRequestListRow,
  SAP_CLOSE_NOTE,
} from "../../warehouse-export.service";
import { NotViewOnlyDirective } from "app/shared/auth/not-view-only.directive";

/** Mobile: thao tác chọn ở chân màn hình, danh sách thực hiện sau khi đóng */
export type TransferSummaryResult = "complete" | "export";

type LineState = "full" | "partial" | "none";

const STATE_LABEL: Record<LineState, string> = {
  full: "Đủ SL",
  partial: "Scan 1 phần",
  none: "Chưa scan",
};

/** Tổng hợp nhanh 1 phiếu (chỉ xem): tiến độ, từng mã vật tư, lịch sử các phiên */
@Component({
  selector: "jhi-transfer-summary-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatIconModule,
    NotViewOnlyDirective,
  ],
  templateUrl: "./transfer-summary-dialog.component.html",
  styleUrls: ["./transfer-summary-dialog.component.scss"],
})
export class TransferSummaryDialogComponent implements OnInit {
  readonly statusLabel = TRANSFER_STATUS_LABEL;
  readonly sourceLabel = TRANSFER_SOURCE_LABEL;
  readonly stateLabel = STATE_LABEL;
  readonly isMobile = window.innerWidth <= 768;
  readonly sapCloseNote = SAP_CLOSE_NOTE;
  /** Mobile: tab ở đáy */
  mobileTab: "items" | "history" = "history";
  /** Mobile, đang xem 1 lần xuất: chỉ mã của lần đó / mọi mã của phiếu */
  sessionTab: "session" | "all" = "session";
  confirmComplete = false;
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
    private ref: MatDialogRef<
      TransferSummaryDialogComponent,
      TransferSummaryResult
    >,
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

  // ---------- mobile ----------
  /** Lần xuất mới nhất lên đầu */
  get sessionsDesc(): TransferSession[] {
    return this.r.sessions.slice().reverse();
  }

  sessionNo(s: TransferSession): number {
    return this.r.sessions.indexOf(s) + 1;
  }

  /** "3 mã · Scan thùng: 3 thùng · Khai báo: 2 thùng" */
  sessionText(s: TransferSession): string {
    const boxes = new Map<string, number>();
    s.lines.forEach((l) => {
      const label = EXPORT_METHOD_LABEL[l.method];
      boxes.set(label, (boxes.get(label) ?? 0) + l.boxes);
    });
    return [
      `${this.sessionCodes(s)} mã`,
      ...[...boxes].map(([label, n]) => `${label}: ${n} thùng`),
    ].join(" · ");
  }

  openSession(s: TransferSession): void {
    this.session = s;
    this.sessionTab = "session";
  }

  get sessionItems(): TransferItem[] {
    return this.sessionTab === "all"
      ? this.r.items
      : this.r.items.filter((i) => this.inSession(i) > 0);
  }

  itemBoxes(i: TransferItem): number {
    return this.r.sessions
      .flatMap((s) => s.lines)
      .filter((l) => l.code === i.code)
      .reduce((n, l) => n + l.boxes, 0);
  }

  get shortItems(): TransferItem[] {
    return this.r.items.filter((i) => this.remain(i) > 0);
  }

  /** Cùng điều kiện nút Hoàn thành ở danh sách */
  get canComplete(): boolean {
    return (
      this.row.requisitionId != null &&
      this.row.status === TRANSFER_STATUS_LABEL.exporting
    );
  }

  finish(action: TransferSummaryResult): void {
    this.ref.close(action);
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

  /** Đang xem 1 phiên → chỉ xuất phần của phiên đó */
  exportExcel(): void {
    this.svc.exportExcel(this.r, this.session);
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
