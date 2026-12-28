import { Injectable } from "@angular/core";
import { Observable, of } from "rxjs";
import { catchError, map, switchMap, tap } from "rxjs/operators";
import { saveAs } from "file-saver";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import {
  MaterialRequestService,
  stockQty,
} from "app/entities/material-request/material-request.service";
import { EXTRA_MATERIAL_NOTE } from "./extra-material";
import {
  printTransferRequests,
  TransferPrintDoc,
} from "../print/transfer-request-print.util";
import { buildTransferRequestXlsx } from "../print/transfer-request-excel.util";
import {
  ExportRequestListRow,
  RequisitionSession,
  TRANSFER_SESSION_STATUS,
  WarehouseExportService,
} from "../warehouse-export.service";
import { ExportRequest } from "../warehouse-export.models";
import {
  ExportMethod,
  TRANSFER_STATUS_LABEL,
  TransferItem,
  TransferRequest,
  TransferSession,
  TransferSessionLine,
} from "./transfer.models";

/**
 * Tổng hợp 1 phiếu xuất chuyển kho: GET /material-requisitions/{id}/full (vật tư) +
 * GET /material-requisitions/{id}/sessions (các phiên + dòng đã xuất của phiếu).
 * Danh sách chỉ lấy tiến độ gộp của cả trang (GET /material-requisitions/progress).
 */
@Injectable({ providedIn: "root" })
export class TransferService {
  constructor(
    private exportService: WarehouseExportService,
    private scenarios: ApprovalScenarioService,
    private materialRequests: MaterialRequestService,
  ) {}

  /** Tải phiếu + các phiên; cập nhật luôn tiến độ của dòng ở danh sách cho khớp */
  load(row: ExportRequestListRow): Observable<TransferRequest | null> {
    const req$ =
      row.requisitionId != null
        ? this.exportService.getRequisitionRequest(row.requisitionId)
        : this.exportService.getRequest(row.code);
    return req$.pipe(
      switchMap((req) =>
        req?.requisitionId == null
          ? of(null)
          : this.exportService
              .getRequisitionSessions(req.requisitionId)
              .pipe(map((sessions) => this.toRequest(row, req, sessions))),
      ),
      tap((r) => {
        if (r) {
          this.setProgress(
            row,
            this.required(r),
            this.exportedTotal(r),
            r.sessions.flatMap((s) => s.lines).reduce((n, l) => n + l.boxes, 0),
            r.sessions.length,
          );
          this.loadStock(r);
          this.loadUserLabels(r);
        }
      }),
    );
  }

  /**
   * Cột Tiến độ của danh sách: 1 request cho mọi dòng, BE tính cùng cách với Tổng hợp nhanh.
   * Điền thẳng vào các dòng; lỗi thì giữ nguyên.
   */
  fillProgress(rows: ExportRequestListRow[]): Observable<void> {
    const byId = new Map(
      rows
        .filter((r) => r.requisitionId != null)
        .map((r) => [r.requisitionId!, r]),
    );
    if (!byId.size) {
      return of(undefined);
    }
    return this.exportService.getRequisitionProgress([...byId.keys()]).pipe(
      map((list) => {
        for (const p of list) {
          const row = byId.get(p.id);
          if (row) {
            this.setProgress(
              row,
              p.requiredQuantity,
              p.exportedQuantity,
              p.boxCount,
              p.sessionCount,
            );
          }
        }
      }),
      catchError(() => of(undefined)),
    );
  }

  /** SL đã xuất của 1 mã: cộng các phiên (sessions = phạm vi cần cộng) */
  exported(sessions: TransferSession[], code: string): number {
    return sessions.reduce(
      (s, ss) =>
        s +
        ss.lines.filter((l) => l.code === code).reduce((a, l) => a + l.qty, 0),
      0,
    );
  }

  required(r: TransferRequest): number {
    return r.items.reduce((s, i) => s + i.requiredQty, 0);
  }

  /** Đã xuất theo phiếu (mỗi mã tính tối đa bằng SL yêu cầu) */
  exportedTotal(r: TransferRequest): number {
    return r.items.reduce(
      (s, i) => s + Math.min(this.exported(r.sessions, i.code), i.requiredQty),
      0,
    );
  }

  extraCount(r: TransferRequest): number {
    return r.items.filter((i) => i.extra).length;
  }

  percent(r: TransferRequest): number {
    return percentOf(this.exportedTotal(r), this.required(r));
  }

  print(r: TransferRequest): void {
    printTransferRequests(this.printDoc(r));
  }

  /** Excel cùng mẫu bản in; có session → chỉ các mã + SL thực xuất của phiên đó */
  exportExcel(r: TransferRequest, session?: TransferSession | null): void {
    saveAs(
      new Blob([buildTransferRequestXlsx(this.printDoc(r, session))], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      `De-nghi-linh-${r.code}${session ? `-phien-${session.code.replace("#", "")}` : ""}.xlsx`,
    );
  }

  /** Tồn thật tại kho xuất lúc mở phiếu; lỗi → để trống */
  private loadStock(r: TransferRequest): void {
    if (!r.fromWhs || !r.items.length) {
      return;
    }
    r.stockLoading = true;
    this.materialRequests
      .getStock(
        r.items.map((i) => i.code),
        [r.fromWhs],
      )
      .subscribe({
        next: (stock) => {
          r.items.forEach(
            (i) => (i.stockIssue = stockQty(stock, i.code, r.fromWhs)),
          );
          r.stockLoading = false;
        },
        error: () => (r.stockLoading = false),
      });
  }

  private loadUserLabels(r: TransferRequest): void {
    const codes = new Set(
      [r.approver, ...r.sessions.map((s) => s.by)].filter(Boolean),
    );
    codes.forEach((code) =>
      this.scenarios
        .userLabel(code)
        .subscribe((label) => (r.userLabels[code] = label)),
    );
  }

  /** Phiếu Đề nghị lĩnh: ô ký theo kịch bản của kho nhận */
  private printDoc(
    r: TransferRequest,
    session?: TransferSession | null,
  ): TransferPrintDoc {
    const sessions = session ? [session] : r.sessions;
    return {
      deliveryDate: r.requestDate,
      signers: this.scenarios.printSigners(r.toWhs, r.approver),
      lines: r.items
        .filter((i) => !session || this.exported(sessions, i.code) > 0)
        .map((i) => ({
          requestCode: r.code,
          itemCode: i.code,
          itemName: i.name,
          partNumber: i.partNumber,
          batches: [],
          uom: i.uom,
          requestedQty: i.requiredQty,
          stockQty: i.stockIssue,
          issuedQty: this.exported(sessions, i.code),
          fromLabel: r.fromArea,
          toLabel: r.toArea,
          note: i.extra ? EXTRA_MATERIAL_NOTE : r.note,
        })),
    };
  }

  private setProgress(
    row: ExportRequestListRow,
    required: number,
    exported: number,
    boxes: number,
    sessions: number,
  ): void {
    row.requiredQty = required;
    row.scannedQty = exported;
    row.scannedBoxes = boxes;
    row.sessionCount = sessions;
    row.progress = percentOf(exported, required);
  }

  private toRequest(
    row: ExportRequestListRow,
    req: ExportRequest,
    sessions: RequisitionSession[],
  ): TransferRequest {
    // Gộp các dòng cùng mã vật tư
    const items = new Map<string, TransferItem>();
    for (const i of req.items) {
      const cur = items.get(i.materialCode);
      if (cur) {
        cur.requiredQty += i.requiredQty;
      } else {
        items.set(i.materialCode, {
          code: i.materialCode,
          name: i.materialName,
          partNumber: i.partNumbers ?? "",
          uom: i.uom ?? "",
          requiredQty: i.requiredQty,
          stockIssue: null,
          extra: !!i.extra,
        });
      }
    }
    const first = req.items[0];
    const r: TransferRequest = {
      code: row.code,
      note: row.description,
      unit: row.receivingUnit,
      fromWhs: first?.warehouseCode ?? "",
      fromArea: row.issuingUnit,
      toWhs: first?.toWhsCode ?? "",
      toArea: row.warehouse,
      approver: row.approver ?? "",
      approvedAt: row.approvedAt ?? "",
      requestDate: row.requestDate,
      source:
        row.source === "TEMIN"
          ? "WMS"
          : row.source === "PLANNING"
            ? "PLANNING"
            : "ERP",
      status: "waiting",
      sapClosed: false,
      items: [...items.values()],
      sessions: sessions.map((s) => this.toSession(s, items)),
      stockLoading: false,
      userLabels: {},
    };
    // Đủ SL không tự hoàn thành — theo trạng thái người dùng đã chốt ở phiếu
    r.status =
      row.status === TRANSFER_STATUS_LABEL.done
        ? "done"
        : r.sessions.length
          ? "exporting"
          : "waiting";
    return r;
  }

  /** Dòng đã xuất của phiên → dòng theo mã vật tư + cách xuất (chỉ các mã thuộc phiếu này) */
  private toSession(
    s: RequisitionSession,
    items: Map<string, TransferItem>,
  ): TransferSession {
    const lines = new Map<string, TransferSessionLine>();
    // Khai báo SL (hàng chưa có tem, reelId trống) — cộng như thùng, diễn giải theo quy cách "2 × 100"
    const declareSpecs = new Map<string, Map<number, number>>();
    for (const l of s.lines) {
      const code = (l.sapCode ?? "").trim();
      if (!items.has(code)) {
        continue;
      }
      const qty = Number(l.quantity) || 0;
      const method: ExportMethod = !(l.reelId ?? "").trim()
        ? "declare"
        : l.onPallet
          ? "pallet"
          : "box";
      const key = `${code}|${method}`;
      const cur = lines.get(key) ?? {
        code,
        method,
        qty: 0,
        detail: "",
        boxes: 0,
      };
      cur.qty += qty;
      cur.boxes++;
      if (method === "declare") {
        const spec = declareSpecs.get(key) ?? new Map<number, number>();
        spec.set(qty, (spec.get(qty) ?? 0) + 1);
        declareSpecs.set(key, spec);
        cur.detail = [...spec]
          .map(([q, count]) => `${count} × ${q}`)
          .join(" + ");
      } else {
        cur.detail = `${cur.boxes} thùng`;
      }
      lines.set(key, cur);
    }
    return {
      code: `#${s.sessionId}`,
      at: s.createdAt ?? "",
      by: s.createdBy ?? "",
      closing:
        (s.status ?? "").toLowerCase() === TRANSFER_SESSION_STATUS.COMPLETED,
      requestCodes: s.requestCodes,
      lines: [...lines.values()],
      extras: [],
    };
  }
}

function percentOf(done: number, required: number): number {
  return required ? Math.round((done / required) * 100) : 0;
}
