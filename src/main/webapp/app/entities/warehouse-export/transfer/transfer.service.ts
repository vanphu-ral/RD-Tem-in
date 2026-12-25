import { Injectable } from "@angular/core";
import { forkJoin, from, Observable, of } from "rxjs";
import {
  catchError,
  map,
  mergeMap,
  shareReplay,
  switchMap,
  toArray,
} from "rxjs/operators";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import {
  printTransferRequests,
  TransferPrintSigner,
} from "../print/transfer-request-print.util";
import {
  ExportRequestListRow,
  TransferSessionPage,
  TRANSFER_SESSION_STATUS,
  WarehouseExportService,
  WarehouseTransferSessionDetail,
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

/** Số phiên mới nhất dùng để tìm các phiên của 1 phiếu (BE chưa lọc phiên theo phiếu) */
const SESSION_SCAN_LIMIT = 500;

/** Số phiếu tính tiến độ song song (danh sách Xuất chuyển kho) */
const PROGRESS_CONCURRENCY = 4;

/**
 * Tổng hợp 1 phiếu xuất chuyển kho từ API hiện có:
 * GET /material-requisitions/{id}/full (vật tư) + GET /warehouse-transfer-sessions (phiên) +
 * GET /warehouse-transfer-sessions/{id}/detail (thùng đã xuất của từng phiên).
 */
@Injectable({ providedIn: "root" })
export class TransferService {
  constructor(
    private exportService: WarehouseExportService,
    private scenarios: ApprovalScenarioService,
  ) {}

  load(row: ExportRequestListRow): Observable<TransferRequest | null> {
    return this.loadWith(
      row,
      this.sessionPage().pipe(catchError(() => of({ rows: [], total: null }))),
      (id) => this.exportService.getTransferSessionDetail(id),
    );
  }

  /**
   * Cột Tiến độ của danh sách: cùng cách tính với Tổng hợp nhanh (cộng thùng + khai báo của các
   * phiên, mỗi mã tối đa bằng SL yêu cầu) để 2 nơi luôn khớp. Điền thẳng vào các dòng; phiếu
   * chưa có phiên = 0, phiếu tải lỗi giữ nguyên.
   */
  fillProgress(rows: ExportRequestListRow[]): Observable<void> {
    return this.sessionPage().pipe(
      switchMap((page) => {
        // 1 phiên có thể gom nhiều phiếu → chi tiết phiên chỉ tải 1 lần
        const details = new Map<
          number,
          Observable<WarehouseTransferSessionDetail>
        >();
        const detail = (
          id: number,
        ): Observable<WarehouseTransferSessionDetail> => {
          const d$ =
            details.get(id) ??
            this.exportService
              .getTransferSessionDetail(id)
              .pipe(shareReplay(1));
          details.set(id, d$);
          return d$;
        };
        return from(rows).pipe(
          mergeMap((row): Observable<void> => {
            if (!page.rows.some((s) => this.hasRequest(s, row))) {
              row.scannedQty = 0;
              row.scannedBoxes = 0;
              row.progress = 0;
              return of(undefined);
            }
            return this.loadWith(row, of(page), detail).pipe(
              map((r) => {
                if (r) {
                  row.requiredQty = this.required(r);
                  row.scannedQty = this.exportedTotal(r);
                  row.scannedBoxes = r.sessions
                    .flatMap((s) => s.lines)
                    .reduce((n, l) => n + l.boxes, 0);
                  row.progress = this.percent(r);
                }
              }),
              catchError(() => of(undefined)),
            );
          }, PROGRESS_CONCURRENCY),
        );
      }),
      toArray(),
      map(() => undefined),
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
    return r.sessions.reduce((s, ss) => s + ss.extras.length, 0);
  }

  percent(r: TransferRequest): number {
    const req = this.required(r);
    return req ? Math.round((this.exportedTotal(r) / req) * 100) : 0;
  }

  /** In phiếu Đề nghị lĩnh: ô ký lấy theo kịch bản của kho nhận */
  print(r: TransferRequest): void {
    const resolved = this.scenarios.resolve(r.toWhs);
    const signers: TransferPrintSigner[] | undefined = resolved?.groups.map(
      (g) => ({
        title: g.group.printTitle,
        name: g.users.map((u) => u.name).join(", "),
      }),
    );
    printTransferRequests({
      deliveryDate: r.requestDate,
      signers,
      lines: r.items.map((i) => ({
        requestCode: r.code,
        itemCode: i.code,
        itemName: i.name,
        partNumber: i.partNumber,
        batches: [],
        uom: i.uom,
        requestedQty: i.requiredQty,
        stockQty: i.stockIssue,
        issuedQty: this.exported(r.sessions, i.code),
        fromLabel: r.fromArea,
        toLabel: r.toArea,
        note: r.note,
      })),
    });
  }

  private sessionPage(): Observable<TransferSessionPage> {
    return this.exportService.getTransferSessionList(0, SESSION_SCAN_LIMIT);
  }

  /** Phiếu bảng chung: phiên chứa đúng id phiếu (phiếu SAP / Tem-in có thể trùng mã) */
  private hasRequest(
    s: TransferSessionPage["rows"][number],
    row: ExportRequestListRow,
  ): boolean {
    return row.requisitionId != null
      ? s.requisitionIds.includes(row.requisitionId)
      : s.requestCodes.includes(row.code);
  }

  private loadWith(
    row: ExportRequestListRow,
    page$: Observable<TransferSessionPage>,
    detail: (id: number) => Observable<WarehouseTransferSessionDetail>,
  ): Observable<TransferRequest | null> {
    return forkJoin([
      row.requisitionId != null
        ? this.exportService.getRequisitionRequest(row.requisitionId)
        : this.exportService.getRequest(row.code),
      page$,
    ]).pipe(
      switchMap(([req, page]) => {
        if (!req) {
          return of(null);
        }
        const ids = page.rows
          .filter((s) => this.hasRequest(s, row))
          .sort((a, b) => a.createdAtRaw.localeCompare(b.createdAtRaw))
          .map((s) => s.id);
        const details$ = ids.length
          ? forkJoin(
              ids.map((id) => detail(id).pipe(catchError(() => of(null)))),
            )
          : of([] as (WarehouseTransferSessionDetail | null)[]);
        return details$.pipe(
          map((details) => {
            const metas = new Map(page.rows.map((s) => [s.id, s]));
            return this.toRequest(
              row,
              req,
              details
                .filter((d): d is WarehouseTransferSessionDetail => !!d)
                .map((d) => ({
                  d,
                  meta: metas.get(d.sessionId),
                  requisitionId: row.requisitionId,
                })),
            );
          }),
        );
      }),
    );
  }

  private toRequest(
    row: ExportRequestListRow,
    req: ExportRequest,
    sessions: {
      d: WarehouseTransferSessionDetail;
      meta?: { createdAt: string; createdBy: string };
      requisitionId?: number;
    }[],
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
      sessions: sessions.map(({ d, meta, requisitionId }) =>
        this.toSession(d, meta, items, requisitionId),
      ),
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

  /** Thùng của phiên → dòng theo mã vật tư (chỉ các mã thuộc phiếu này) */
  private toSession(
    d: WarehouseTransferSessionDetail,
    meta: { createdAt: string; createdBy: string } | undefined,
    items: Map<string, TransferItem>,
    /** Chỉ cộng thùng của phiếu này (phiên có thể gom nhiều phiếu cùng mã vật tư) */
    requisitionId?: number,
  ): TransferSession {
    const onPallet = new Set(d.pallets.flatMap((p) => p.reelIds));
    const lines = new Map<string, TransferSessionLine>();
    for (const b of d.boxes) {
      if (
        !items.has(b.sapCode) ||
        b.parentReelId ||
        (requisitionId != null &&
          b.requisitionId != null &&
          b.requisitionId !== requisitionId)
      ) {
        continue;
      }
      const method: ExportMethod = onPallet.has(b.reelId) ? "pallet" : "box";
      const key = `${b.sapCode}|${method}`;
      const cur = lines.get(key) ?? {
        code: b.sapCode,
        method,
        qty: 0,
        detail: "",
        boxes: 0,
      };
      cur.qty += b.quantity;
      cur.boxes++;
      cur.detail = `${cur.boxes} thùng`;
      lines.set(key, cur);
    }
    // Khai báo SL (hàng chưa có tem, reelId trống) — cộng như thùng, diễn giải theo quy cách "2 × 100"
    const declareSpecs = new Map<string, Map<number, number>>();
    for (const x of d.declares) {
      if (
        !items.has(x.materialCode) ||
        (requisitionId != null &&
          x.materialRequisitionId != null &&
          x.materialRequisitionId !== requisitionId)
      ) {
        continue;
      }
      const key = `${x.materialCode}|declare`;
      const cur = lines.get(key) ?? {
        code: x.materialCode,
        method: "declare" as ExportMethod,
        qty: 0,
        detail: "",
        boxes: 0,
      };
      cur.qty += x.quantity;
      cur.boxes++;
      const spec = declareSpecs.get(key) ?? new Map<number, number>();
      spec.set(x.quantity, (spec.get(x.quantity) ?? 0) + 1);
      declareSpecs.set(key, spec);
      cur.detail = [...spec]
        .map(([qty, count]) => `${count} × ${qty}`)
        .join(" + ");
      lines.set(key, cur);
    }
    return {
      code: `#${d.sessionId}`,
      at: meta?.createdAt ?? "",
      by: meta?.createdBy ?? "",
      closing: d.status.toLowerCase() === TRANSFER_SESSION_STATUS.COMPLETED,
      lines: [...lines.values()],
      extras: [],
    };
  }
}
