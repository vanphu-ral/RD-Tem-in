import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import * as XLSX from "xlsx";
import { AccountService } from "app/core/auth/account.service";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import {
  ApprovalScenario,
  ResolvedApprover,
} from "app/entities/approval-scenario/approval-scenario.models";
import {
  MaterialRequestService,
  SapRequestDraft,
  splitParts,
} from "../material-request.service";
import {
  MaterialInfo,
  MaterialRequest,
  SourceLine,
} from "../material-request.models";
import {
  MaterialRequestSourceDialogComponent,
  MaterialRequestSourceDialogData,
} from "../source-dialog/material-request-source-dialog.component";
import { MrConfirmService } from "app/entities/material-request/shared/mr-confirm-dialog.component";

export interface MaterialRequestCreateDialogData {
  /** Sửa nháp / sửa & gửi lại đề nghị bị từ chối */
  request?: MaterialRequest;
}

interface GridRow {
  code: string;
  qty: number | null;
  /** info.partNumber = part đang chọn ("" khi có nhiều part mà chưa chọn) */
  info?: MaterialInfo;
  /** Các part có thể chọn — > 1 thì hiện ô chọn */
  partOptions?: string[];
  state: "empty" | "loading" | "ok" | "notfound";
}

/** Cột nhập được: 0 = Mã, 1 = SL */
type EditCol = 0 | 1;

const START_ROWS = 10;

@Component({
  selector: "jhi-material-request-create-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./material-request-create-dialog.component.html",
  styleUrls: ["./material-request-create-dialog.component.scss"],
})
export class MaterialRequestCreateDialogComponent implements OnInit {
  form = {
    code: "",
    requesterCode: "",
    requesterName: "",
    unit: "",
    fromWarehouse: null as string | null,
    toWarehouse: null as string | null,
    createdAt: "",
    requiredDate: "",
    description: "",
    scenarioId: null as number | null,
  };
  rows: GridRow[] = [];
  scenarioList: ApprovalScenario[] = [];
  submitted = false;
  /** Lấy từ phiếu SAP: thanh nhập mã đang mở / mã / đang tải / lỗi */
  sapOpen = false;
  sapCode = "";
  sapLoading = false;
  sapError = "";
  /** Đã lấy phiếu SAP → form chỉ xem, Xác nhận lưu = PENDING */
  sapDocEntry: number | null = null;
  saving = false;
  private isEdit = false;
  private sapDocDate = "";

  constructor(
    private dialogRef: MatDialogRef<
      MaterialRequestCreateDialogComponent,
      boolean
    >,
    @Inject(MAT_DIALOG_DATA) public data: MaterialRequestCreateDialogData,
    private service: MaterialRequestService,
    public scenarios: ApprovalScenarioService,
    private account: AccountService,
    private confirm: MrConfirmService,
    private dialog: MatDialog,
    private notify: NotificationService,
  ) {}

  ngOnInit(): void {
    this.scenarios
      .getScenarios()
      .subscribe((list) => (this.scenarioList = list.filter((s) => s.active)));
    const r = this.data.request;
    if (r) {
      this.isEdit = true;
      this.form = {
        code: r.code,
        requesterCode: r.requesterCode,
        requesterName: r.requesterName,
        unit: r.unit,
        fromWarehouse: r.fromWarehouse,
        toWarehouse: r.toWarehouse,
        createdAt: r.createdAt,
        requiredDate: toIsoDate(r.requiredDate),
        description: r.description,
        scenarioId: r.scenarioId,
      };
      this.rows = r.items.map((i) => ({
        code: i.code,
        qty: i.qty,
        info: { ...i },
        partOptions: splitParts(i.partNumber),
        state: "ok" as const,
      }));
      this.padRows();
      this.refreshStock();
    } else {
      const today = new Date();
      // Mã đề nghị = id BE trả khi lưu
      this.form.createdAt = toDisplayDate(today);
      this.form.requiredDate = toIsoDate(
        toDisplayDate(new Date(today.getTime() + 86400000)),
      );
      this.rows = Array.from({ length: START_ROWS }, () => emptyRow());
      this.account.identity().subscribe((acc) => {
        if (acc) {
          this.form.requesterCode = acc.login;
          this.form.requesterName =
            [acc.lastName, acc.firstName].filter(Boolean).join(" ") ||
            acc.login;
        }
      });
    }
  }

  get title(): string {
    if (this.isSap) {
      return `Tạo đề nghị lĩnh từ phiếu SAP ${this.sapDocEntry}`;
    }
    if (!this.isEdit) {
      return "Tạo đề nghị lĩnh vật tư";
    }
    return `Sửa đề nghị ${this.form.code}`;
  }

  // ---------- người duyệt theo kịch bản ----------
  get approver(): ResolvedApprover | null {
    return this.scenarios.resolve(
      this.form.toWarehouse,
      "receive",
      this.form.scenarioId,
    );
  }

  /** Kịch bản có kho nhận đang chọn — đưa lên đầu dropdown */
  get scenarioOptions(): { s: ApprovalScenario; match: boolean }[] {
    return this.scenarioList
      .map((s) => ({
        s,
        match: s.warehouses.some(
          (w) =>
            w.warehouseCode === this.form.toWarehouse && w.role === "receive",
        ),
      }))
      .sort((a, b) => Number(b.match) - Number(a.match));
  }

  onToWarehouseChange(): void {
    const hit = this.scenarios.resolve(this.form.toWarehouse, "receive");
    this.form.scenarioId = hit?.scenario.id ?? null;
    this.refreshStock();
  }

  /** Dòng có nhiều part mà chưa chọn */
  needsPart(r: GridRow): boolean {
    return (r.partOptions?.length ?? 0) > 1 && !r.info?.partNumber;
  }

  /**
   * Lấy tồn WMS cho các dòng đã có đúng 1 part: tổng mọi vị trí + kho xuất + kho nhận.
   * Dòng nhiều part chưa chọn → để trống.
   */
  refreshStock(): void {
    const rows = this.rows.filter(
      (r) =>
        r.state === "ok" &&
        r.info?.partNumber.trim() &&
        !r.info.partNumber.includes(","),
    );
    if (!rows.length) {
      return;
    }
    const from = this.form.fromWarehouse;
    const to = this.form.toWarehouse;
    const parts = [...new Set(rows.map((r) => r.info!.partNumber.trim()))];
    const whs = [from, to].filter((w): w is string => !!w);
    this.service.getStock(parts, whs, true).subscribe({
      next: (stock) => {
        const qty = (part: string, wh: string | null): number | null =>
          wh
            ? (stock.find(
                (s) => s.partNumber === part && s.warehouseCode === wh,
              )?.quantity ?? 0)
            : null;
        for (const r of rows) {
          const part = r.info!.partNumber.trim();
          // info có thể dùng chung giữa các dòng trùng mã → tạo bản mới
          r.info = {
            ...r.info!,
            stockTotal: qty(part, "ALL"),
            stockIssue: qty(part, from),
            stockReceive: qty(part, to),
          };
        }
      },
      error: () => this.notify.error("Không lấy được tồn kho"),
    });
  }

  approverNames(): string {
    const a = this.approver;
    if (!a) {
      return "";
    }
    return a.groups
      .map((g) => `${g.group.name}: ${g.users.map((u) => u.name).join(", ")}`)
      .join(" · ");
  }

  // ---------- lưới ----------
  /** Dòng trước đó có cùng mã (số thứ tự 1-based), 0 nếu không trùng */
  dupOf(i: number): number {
    const code = this.rows[i].code.trim();
    if (!code) {
      return 0;
    }
    const k = this.rows.findIndex((r, j) => j < i && r.code.trim() === code);
    return k >= 0 ? k + 1 : 0;
  }

  rowError(i: number): string {
    const r = this.rows[i];
    if (!r.code.trim()) {
      return r.qty ? "Chưa nhập mã" : "";
    }
    if (r.state === "notfound") {
      return "Không tìm thấy mã";
    }
    const d = this.dupOf(i);
    if (d) {
      return `Trùng dòng ${d}`;
    }
    if (r.state === "ok" && (!r.qty || r.qty <= 0)) {
      return "Chưa nhập SL";
    }
    if (r.state === "ok" && this.needsPart(r)) {
      return "Chưa chọn part";
    }
    return "";
  }

  get filledCount(): number {
    return this.rows.filter((r) => r.code.trim()).length;
  }

  get errorCount(): number {
    return this.rows.filter((_, i) => this.rowError(i)).length;
  }

  get notFoundCount(): number {
    return this.rows.filter((r) => r.state === "notfound").length;
  }

  get dupCount(): number {
    return this.rows.filter((_, i) => this.dupOf(i) > 0).length;
  }

  get loadingCount(): number {
    return this.rows.filter((r) => r.state === "loading").length;
  }

  get totalQty(): number {
    return this.rows.reduce(
      (s, r) => s + (r.code.trim() && r.qty ? r.qty : 0),
      0,
    );
  }

  addRows(n = START_ROWS): void {
    for (let k = 0; k < n; k++) {
      this.rows.push(emptyRow());
    }
  }

  removeRow(i: number): void {
    this.rows.splice(i, 1);
    this.padRows();
  }

  removeNotFound(): void {
    this.rows = this.rows.filter((r) => r.state !== "notfound");
    this.padRows();
  }

  /** Gộp dòng trùng mã: cộng SL vào dòng đầu */
  mergeDuplicates(): void {
    const kept: GridRow[] = [];
    for (const r of this.rows) {
      const code = r.code.trim();
      const first = code ? kept.find((k) => k.code.trim() === code) : undefined;
      if (first) {
        first.qty = (first.qty ?? 0) + (r.qty ?? 0);
      } else {
        kept.push(r);
      }
    }
    this.rows = kept;
    this.padRows();
  }

  onCodeChange(i: number): void {
    const r = this.rows[i];
    if (!r.code.trim()) {
      r.info = undefined;
      r.state = "empty";
      return;
    }
    if (r.info?.code !== r.code.trim()) {
      this.lookupRows([i]);
    }
  }

  onPaste(e: ClipboardEvent, row: number, col: EditCol): void {
    const text = e.clipboardData?.getData("text") ?? "";
    // Giữ dòng trống ở giữa (ô trống trong cột Excel) để không lệch dòng; bỏ dòng trống cuối
    const lines = text.replace(/\r/g, "").split("\n");
    while (lines.length && !lines[lines.length - 1].trim()) {
      lines.pop();
    }
    if (!lines.length) {
      return;
    }
    // Cột SL: chỉ tách theo tab — "1 719" là 1 số, không tách theo khoảng trắng
    const grid = lines.map((l) =>
      l.includes("\t") || col === 1
        ? l.split("\t")
        : l.trim().split(/\s{2,}|\s+(?=[\d.,]+$)/),
    );
    // Dán 1 ô đơn → để trình duyệt tự xử lý như input thường
    if (grid.length === 1 && grid[0].length === 1) {
      return;
    }
    e.preventDefault();
    this.applyPaste(grid, row, col);
  }

  onKeydown(e: KeyboardEvent, row: number, col: EditCol): void {
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      if (row === this.rows.length - 1) {
        this.addRows(1);
      }
      this.focusCell(row + 1, col);
    } else if (e.key === "ArrowUp" && row > 0) {
      e.preventDefault();
      this.focusCell(row - 1, col);
    }
  }

  cellId(row: number, col: EditCol): string {
    return `mrc-${row}-${col}`;
  }

  stockLow(r: GridRow): boolean {
    return r.info?.stockIssue != null && !!r.qty && r.qty > r.info.stockIssue;
  }

  trackIndex(i: number): number {
    return i;
  }

  // ---------- nguồn khác ----------
  /** Đã lấy phiếu SAP → chỉ xem (khoá sửa) */
  get isSap(): boolean {
    return this.sapDocEntry != null;
  }

  /** Nút "Lấy phiếu SAP": mở / đóng thanh nhập mã yêu cầu */
  toggleSap(): void {
    this.sapOpen = !this.sapOpen;
    this.sapError = "";
  }

  /** Nhập mã yêu cầu SAP → lấy phiếu (OWTQ) → điền form chỉ xem */
  fetchSap(): void {
    const code = this.sapCode.trim();
    if (!/^\d+$/.test(code)) {
      this.sapError = "Nhập mã yêu cầu SAP (số)";
      return;
    }
    const run = (): void => {
      this.sapLoading = true;
      this.sapError = "";
      this.service.getSapRequest(code).subscribe({
        next: (d) => {
          this.sapLoading = false;
          this.applySap(d);
        },
        error: (e: { message?: string; status?: number }) => {
          this.sapLoading = false;
          this.sapError =
            e.status !== undefined
              ? `Không lấy được phiếu SAP ${code}`
              : (e.message ?? `Không lấy được phiếu SAP ${code}`);
        },
      });
    };
    if (!this.filledCount || this.isSap) {
      run();
      return;
    }
    this.confirm
      .ask({
        title: "Thay bằng phiếu SAP?",
        message:
          "Dữ liệu đã nhập trong đề nghị này sẽ được thay bằng phiếu SAP.",
        confirmText: "Thay",
        cancelText: "Giữ lại",
      })
      .subscribe((ok) => ok && run());
  }

  openSource(kind: "bom" | "wo"): void {
    this.dialog
      .open<
        MaterialRequestSourceDialogComponent,
        MaterialRequestSourceDialogData,
        SourceLine[]
      >(MaterialRequestSourceDialogComponent, {
        width: "1300px",
        maxWidth: "96vw",
        autoFocus: false,
        data: {
          kind,
          fromWarehouse: this.form.fromWarehouse,
          toWarehouse: this.form.toWarehouse,
        },
      })
      .afterClosed()
      .subscribe((lines) => lines?.length && this.appendLines(lines));
  }

  downloadTemplate(): void {
    const ws = XLSX.utils.aoa_to_sheet([
      ["Mã vật tư", "SL yêu cầu"],
      ["00066027", 1719],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "De nghi linh");
    XLSX.writeFile(wb, "mau-de-nghi-linh-vat-tu.xlsx");
  }

  importExcel(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = "";
    if (!file) {
      return;
    }
    file
      .arrayBuffer()
      .then((buf) => {
        const wb = XLSX.read(buf);
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          raw: true,
        });
        const grid = aoa
          .map((r) => [String(r[0] ?? "").trim(), String(r[1] ?? "").trim()])
          .filter((r) => r[0] && /\d/.test(r[0]) && !/^mã/i.test(r[0]));
        if (!grid.length) {
          this.notify.warning(
            "File không có dòng nào (cột A = Mã vật tư, cột B = SL yêu cầu)",
          );
          return;
        }
        const start = this.firstEmptyRow();
        this.applyPaste(grid, start, 0);
        this.notify.success(`Đã nhập ${grid.length} dòng từ ${file.name}`);
      })
      .catch(() => this.notify.error("Không đọc được file Excel"));
  }

  // ---------- lưu ----------
  get headerErrors(): string[] {
    const e: string[] = [];
    // Phiếu SAP: chỉ xem — đơn vị lĩnh / ngày yêu cầu lấy theo SAP, có thể trống
    if (!this.isSap && !this.form.unit.trim()) {
      e.push("đơn vị lĩnh");
    }
    if (!this.form.fromWarehouse) {
      e.push("kho xuất");
    }
    if (!this.form.toWarehouse) {
      e.push("kho nhận");
    }
    if (!this.isSap && !this.form.requiredDate) {
      e.push("ngày yêu cầu");
    }
    return e;
  }

  get canSubmit(): boolean {
    return (
      !this.saving &&
      !this.loadingCount &&
      !this.headerErrors.length &&
      this.filledCount > 0 &&
      this.errorCount === 0 &&
      !!this.approver
    );
  }

  /** Lý do khoá nút gửi duyệt (hiện ở chân dialog) */
  get blockReason(): string {
    if (this.loadingCount) {
      return "Đang tải thông tin vật tư...";
    }
    if (this.headerErrors.length) {
      return `Chưa nhập ${this.headerErrors.join(", ")}`;
    }
    if (!this.filledCount) {
      return "Chưa có vật tư nào";
    }
    if (this.errorCount) {
      return `${this.errorCount} dòng lỗi cần xử lý`;
    }
    if (this.form.toWarehouse && !this.approver) {
      return `Kho ${this.form.toWarehouse} chưa có kịch bản người duyệt — chỉ lưu nháp được`;
    }
    return "";
  }

  save(send: boolean): void {
    // Phiếu SAP: chỉ có Xác nhận lưu → PENDING (chờ duyệt)
    send = send || this.isSap;
    this.submitted = true;
    if (send && !this.canSubmit) {
      this.notify.error(this.blockReason || "Đề nghị chưa hợp lệ");
      return;
    }
    if (!send && (!this.form.fromWarehouse || !this.form.toWarehouse)) {
      this.notify.error("Chọn kho xuất và kho nhận trước khi lưu nháp");
      return;
    }
    const items = this.rows
      .filter((r) => r.code.trim() && r.state === "ok" && r.info)
      .map((r) => ({ ...r.info!, qty: r.qty ?? 0 }));
    const request: MaterialRequest = {
      id: this.data.request?.id ?? null,
      oldItemIds: this.data.request?.oldItemIds,
      raw:
        this.data.request?.raw ??
        (this.isSap ? { docDate: this.sapDocDate || null } : undefined),
      code: this.form.code,
      docEntry: this.sapDocEntry,
      source: this.isSap ? "SAP" : "WMS",
      requesterCode: this.form.requesterCode,
      requesterName: this.form.requesterName,
      unit: this.form.unit.trim(),
      fromWarehouse: this.form.fromWarehouse!,
      toWarehouse: this.form.toWarehouse!,
      createdAt: this.form.createdAt,
      requiredDate: this.form.requiredDate
        ? toDisplayDate(new Date(this.form.requiredDate))
        : "",
      description: this.form.description.trim(),
      status: send ? "pending" : "draft",
      scenarioId: this.form.scenarioId,
      items,
    };
    this.saving = true;
    this.service.save(request).subscribe({
      next: (saved) => {
        this.saving = false;
        this.notify.success(
          send ? `Đã gửi duyệt ${saved.code}` : `Đã lưu nháp ${saved.code}`,
        );
        this.dialogRef.close(true);
      },
      error: () => {
        this.saving = false;
        this.notify.error("Không lưu được đề nghị");
      },
    });
  }

  close(): void {
    if (!this.filledCount) {
      this.dialogRef.close(false);
      return;
    }
    this.confirm
      .ask({
        title: "Đóng mà không lưu?",
        message: "Dữ liệu đã nhập trong đề nghị này sẽ mất.",
        confirmText: "Đóng",
        cancelText: "Ở lại",
        danger: true,
      })
      .subscribe((ok) => ok && this.dialogRef.close(false));
  }

  // ---------- nội bộ ----------
  private applyPaste(grid: string[][], row: number, col: EditCol): void {
    const touched: number[] = [];
    grid.forEach((cells, k) => {
      const i = row + k;
      while (i >= this.rows.length) {
        this.rows.push(emptyRow());
      }
      const r = this.rows[i];
      if (col === 0) {
        r.code = (cells[0] ?? "").trim();
        if (cells.length > 1) {
          r.qty = parseQty(cells[1]);
        }
        touched.push(i);
      } else {
        r.qty = parseQty(cells[0]);
      }
    });
    this.padRows();
    if (touched.length) {
      this.lookupRows(touched);
    }
  }

  /** Dòng từ BOM / WO đã có sẵn thông tin vật tư → ghi thẳng, không tra lại */
  /** Điền form + bảng vật tư từ phiếu SAP; dòng chỉ xem (không chọn part, không thêm dòng trống) */
  private applySap(d: SapRequestDraft): void {
    this.sapDocEntry = d.docEntry;
    this.sapDocDate = d.docDate;
    this.sapOpen = false;
    this.form.code = String(d.docEntry);
    if (d.requesterName) {
      this.form.requesterName = d.requesterName;
    }
    this.form.unit = d.unit;
    this.form.fromWarehouse = d.fromWarehouse || null;
    this.form.toWarehouse = d.toWarehouse || null;
    this.form.requiredDate = d.requiredDate;
    this.form.description = d.description;
    if (d.docDate) {
      this.form.createdAt = toDisplayDate(new Date(d.docDate));
    }
    this.rows = d.items.map((i) => ({
      code: i.code,
      qty: i.qty,
      state: "ok" as const,
      partOptions: [],
      info: { ...i },
    }));
    // Kịch bản duyệt theo kho nhận + tồn kho (onToWarehouseChange gọi refreshStock)
    this.onToWarehouseChange();
    this.notify.success(
      `Đã lấy phiếu SAP ${d.docEntry} (${d.items.length} mã) — kiểm tra rồi bấm Xác nhận lưu.`,
    );
  }

  private appendLines(lines: SourceLine[]): void {
    let i = this.firstEmptyRow();
    for (const l of lines) {
      while (i >= this.rows.length) {
        this.rows.push(emptyRow());
      }
      this.rows[i++] = {
        code: l.code,
        qty: l.expectQty,
        state: "ok",
        partOptions: l.partOptions,
        info: {
          code: l.code,
          name: l.name,
          partNumber: l.partNumber,
          unit: l.unit ?? "",
          stockTotal: null,
          stockIssue: l.stockIssue,
          stockReceive: l.stockReceive,
        },
      };
    }
    this.padRows();
    this.refreshStock();
    this.notify.success(`Đã thêm ${lines.length} mã vào đề nghị`);
  }

  private firstEmptyRow(): number {
    let i = this.rows.length;
    while (i > 0 && !this.rows[i - 1].code.trim() && !this.rows[i - 1].qty) {
      i--;
    }
    return i;
  }

  /** 1 lần gọi tra cứu cho cả lô dòng */
  private lookupRows(indexes: number[]): void {
    const targets = indexes
      .map((i) => this.rows[i])
      .filter((r) => r.code.trim());
    for (const r of this.rows.filter((x) => !x.code.trim())) {
      r.info = undefined;
      r.state = "empty";
    }
    if (!targets.length) {
      return;
    }
    targets.forEach((r) => (r.state = "loading"));
    const codes = [...new Set(targets.map((r) => r.code.trim()))];
    this.service.lookup(codes).subscribe((found) => {
      for (const r of targets) {
        const hit = found[r.code.trim()];
        // OITM có thể trả nhiều part "A, B" → tách ra cho chọn, 1 part thì chọn sẵn
        const parts = splitParts(hit?.partNumber);
        r.partOptions = parts;
        r.info = hit
          ? { ...hit, partNumber: parts.length === 1 ? parts[0] : "" }
          : undefined;
        r.state = hit ? "ok" : "notfound";
      }
      this.refreshStock();
    });
  }

  /** Luôn còn ít nhất vài dòng trống cuối bảng để nhập tiếp */
  private padRows(): void {
    const minRows = Math.max(START_ROWS, this.filledCount + 1);
    while (this.rows.length < minRows) {
      this.rows.push(emptyRow());
    }
  }

  private focusCell(row: number, col: EditCol): void {
    setTimeout(() =>
      (
        document.getElementById(
          this.cellId(row, col),
        ) as HTMLInputElement | null
      )?.focus(),
    );
  }
}

function emptyRow(): GridRow {
  return { code: "", qty: null, state: "empty" };
}

/** "1.719" / "1,719" / "1719" → 1719; "12,5" → 12.5 */
function parseQty(raw: string | undefined): number | null {
  const s = (raw ?? "").trim().replace(/\s/g, "");
  if (!s) {
    return null;
  }
  const normalized = /^\d{1,3}([.,]\d{3})+$/.test(s)
    ? s.replace(/[.,]/g, "")
    : s.replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function toDisplayDate(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** dd/mm/yyyy → yyyy-mm-dd cho input date */
function toIsoDate(display: string): string {
  const [d, m, y] = display.split("/");
  return d && m && y ? `${y}-${m}-${d}` : "";
}
