import { Injectable } from "@angular/core";
import { Observable, Subject, forkJoin, from, of, throwError } from "rxjs";
import { map, mergeMap, tap, toArray } from "rxjs/operators";
import {
  MaterialRequestApiService,
  MaterialRequisitionDto,
  MaterialRequisitionItemDto,
  OwtqDto,
} from "./material-request-api.service";
import {
  MaterialInfo,
  MaterialRequest,
  MaterialRequestItem,
  MaterialRequestStatus,
  STATUS_LABEL,
  SapWarehouseStock,
  SourceResult,
} from "./material-request.models";

/** Tách chuỗi nhiều part number — BOM dùng cả "," và "；" (full-width) */
export function splitParts(raw: string | null | undefined): string[] {
  return [
    ...new Set(
      (raw ?? "")
        .split(/[,;\uff0c\uff1b]/)
        .map((p) => p.trim())
        .filter(Boolean),
    ),
  ];
}

/** Cột part_number của phiếu tối đa 50 ký tự → giữ các part đầu còn vừa, không cắt giữa part */
export function fitParts(raw: string | null | undefined): string | null {
  let out = "";
  for (const p of splitParts(raw)) {
    const next = out ? `${out},${p}` : p;
    if (next.length > PART_NUMBER_MAX) {
      break;
    }
    out = next;
  }
  return out || null;
}

/** Tổng tồn của 1 mã SAP tại 1 kho ("ALL" = mọi kho); không có dòng → 0 */
export function stockQty(
  stock: SapWarehouseStock[],
  sapCode: string,
  warehouse: string,
): number {
  return stock
    .filter((s) => s.sapCode === sapCode && s.warehouseCode === warehouse)
    .reduce((sum, s) => sum + s.quantity, 0);
}

/** Các part của 1 mã SAP đang có trong kho, vd "A,B" */
export function stockParts(
  stock: SapWarehouseStock[],
  sapCode: string,
  warehouse: string,
): string {
  return stock
    .filter(
      (s) =>
        s.sapCode === sapCode && s.warehouseCode === warehouse && s.partNumber,
    )
    .sort((a, b) => b.quantity - a.quantity)
    .map((s) => s.partNumber)
    .join(",");
}

/** SL kế hoạch của lệnh: API WO chỉ trả planQty từng vật tư = SL kế hoạch × định mức */
function productPlanQty(items: { baseQty: number; planQty: number }[]): number {
  const i = items.find((x) => x.baseQty > 0);
  return i ? Math.round((i.planQty / i.baseQty) * 100) / 100 : 0;
}

@Injectable({ providedIn: "root" })
export class MaterialRequestService {
  /** Vừa duyệt / từ chối xong 1 phiếu → danh sách và chuông thông báo tải lại */
  readonly decided$ = new Subject<void>();

  constructor(private api: MaterialRequestApiService) {}

  /**
   * Danh sách đề nghị — GET /api/material-requisitions (mới nhất trước).
   * statuses → lọc theo trạng thái (màn Phê duyệt: PENDING + APPROVED). Dòng vật tư chưa tải (items rỗng).
   */
  getRequests(
    statuses?: MaterialRequestStatus[],
  ): Observable<MaterialRequest[]> {
    return this.api
      .getRequisitions(statuses?.map((s) => STATUS_TO_BE[s]))
      .pipe(map((list) => list.map((dto) => toRequest(dto, []))));
  }

  /** 1 đề nghị kèm dòng vật tư — GET /material-requisitions/{id} + /{id}/full (items) */
  getRequest(id: number): Observable<MaterialRequest> {
    return forkJoin([
      this.api.getRequisition(id),
      this.api.getRequisitionItems(id),
    ]).pipe(map(([dto, items]) => toRequest(dto, items)));
  }

  /**
   * Tra thông tin nhiều mã 1 lần (sau khi dán / gõ) qua SAP OITM —
   * (API /api/sap-oitms — cùng API ô Mã SAP bên Nhập vật tư). Mã không có → không trả về.
   * Tồn kho chưa có API nên để null.
   */
  lookup(codes: string[]): Observable<Record<string, MaterialInfo>> {
    return from([...new Set(codes.map((c) => c.trim()).filter(Boolean))]).pipe(
      mergeMap(
        (code) =>
          this.api.getSapOitm(code).pipe(map((data) => ({ code, data }))),
        6,
      ),
      toArray(),
      map((results) => {
        const out: Record<string, MaterialInfo> = {};
        for (const { code, data } of results) {
          if (data) {
            out[code] = {
              code,
              name: (data.itemName ?? "").trim(),
              partNumber: (data.uPartNumber ?? "").trim(),
              unit: (data.buyUnitMsr ?? "").trim(),
              group: (data.uIGroupName ?? "").trim(),
              stockTotal: null,
              stockIssue: null,
              stockReceive: null,
            };
          }
        }
        return out;
      }),
    );
  }

  /** Danh sách vật tư theo BOM chính thức (QMS) của mã TP/BTP + version */
  getByBom(productCode: string, version: string): Observable<SourceResult> {
    return this.api.getQmsBom(productCode, version).pipe(
      map((res) => {
        if (!res.success || !res.data) {
          throw new Error(res.message ?? "Không lấy được BOM");
        }
        const { header, details } = res.data;
        return {
          productCode: header.production_no,
          productName: header.production_name,
          bomCode: header.production_no,
          version: header.version,
          quantity: 1,
          lines: details.map((d) => ({
            code: d.item_code,
            name: d.item_name,
            partNumber: splitParts(d.part_number).join(","),
            unit: d.unit ?? "",
            group: d.item_group ?? "",
            // BOM ngắt dòng bằng \r
            spec: (d.technical_name ?? "").replace(/\r\n?/g, "\n").trim(),
            vendor: d.vendor ?? "",
            norm: d.quantity,
            altCodes: d.alter_item
              ? d.alter_item.split(/[,;\s]+/).filter(Boolean)
              : [],
            // SL cần / dự kiến tính ở dialog theo SL sản xuất người dùng nhập
            needQty: 0,
            stockIssue: null,
            stockReceive: null,
            expectQty: 0,
          })),
        };
      }),
    );
  }

  /**
   * Danh sách vật tư theo Work Order (tem-in-info). WO không có part number
   * → tra OITM để lấy part và tên sản phẩm. SL cần = planQty − đã cấp.
   */
  getByWorkOrder(wo: string): Observable<SourceResult> {
    return this.api.getWorkOrder(wo).pipe(
      mergeMap((res) =>
        // tra OITM cả mã sản phẩm (lấy tên — API WO không trả) lẫn mã vật tư (lấy part)
        this.lookup([
          res.productCode,
          ...res.items.map((i) => i.itemCode),
        ]).pipe(
          map((info) => ({
            productCode: res.productCode,
            productName: info[res.productCode]?.name ?? "",
            bomCode: res.workOrderId,
            version: "",
            quantity: productPlanQty(res.items),
            lines: res.items.map((i) => {
              const needQty = Math.max(i.planQty - (i.issuedQty || 0), 0);
              return {
                code: i.itemCode,
                name: i.description,
                partNumber: splitParts(info[i.itemCode]?.partNumber).join(","),
                unit: info[i.itemCode]?.unit ?? "",
                group: info[i.itemCode]?.group,
                norm: i.baseQty,
                altCodes: [],
                needQty,
                stockIssue: null,
                stockReceive: null,
                expectQty: needQty,
              };
            }),
          })),
        ),
      ),
    );
  }

  /**
   * Tồn WMS nhiều mã SAP tại nhiều kho ERP — 1 lần gọi. Tra theo mã SAP (không theo part) vì
   * part khai ở BOM / SAP hay khác phiên bản với part trên thùng. Chỉ trả các dòng có tồn.
   * includeTotal → thêm dòng warehouseCode = "ALL": tổng tồn mọi vị trí.
   */
  getStock(
    sapCodes: string[],
    warehouseCodes: string[],
    includeTotal = false,
  ): Observable<SapWarehouseStock[]> {
    return this.api.getStockBySaps(
      [...new Set(sapCodes.map((c) => c.trim()).filter(Boolean))],
      [...new Set(warehouseCodes.filter(Boolean))],
      includeTotal,
    );
  }

  /**
   * 1 trang phiếu SAP để hiển thị "Chờ duyệt" ở màn Phê duyệt — chưa lưu (id = null), chưa có dòng vật tư.
   */
  getSapRequests(
    page: number,
    filters: Record<string, string>,
  ): Observable<{ rows: MaterialRequest[]; total: number; last: boolean }> {
    return this.api.getOwtqPage(page, filters).pipe(
      map((res) => ({
        rows: (res.content ?? []).map((dto) => fromOwtq(dto)),
        total: res.totalElements ?? 0,
        last: res.last ?? true,
      })),
    );
  }

  /** docEntry các phiếu SAP đã lưu, từ docEntry cho trước trở đi */
  getSavedSapEntries(fromDocEntry: number): Observable<Set<number>> {
    return this.api
      .findRequisitions({
        "source.equals": "SAP",
        "docEntry.greaterThanOrEqual": String(fromDocEntry),
        size: String(SAVED_SAP_SIZE),
      })
      .pipe(
        map(
          (rows) =>
            new Set(
              rows.map((r) => r.docEntry).filter((x): x is number => x != null),
            ),
        ),
      );
  }

  /**
   * Chi tiết phiếu SAP kèm dòng vật tư (GET /owtq/{docEntry}) — chưa lưu, duyệt mới lưu (approve).
   * Phiếu đã có trong bảng / không có trên SAP → lỗi. Dòng trùng mã vật tư → gộp SL.
   */
  getSapRequest(docEntry: number): Observable<MaterialRequest> {
    return this.api
      .findRequisitions({
        "source.equals": "SAP",
        "docEntry.equals": String(docEntry),
      })
      .pipe(
        mergeMap(
          (found): Observable<OwtqDto | null> =>
            found.length
              ? throwError(
                  () =>
                    new Error(
                      `Phiếu SAP ${docEntry} đã được lưu (${STATUS_LABEL[fromBeStatus(found[0].status)]}) — bấm Làm mới.`,
                    ),
                )
              : this.api.getOwtq(String(docEntry)),
        ),
        map((dto) => {
          if (!dto) {
            throw new Error(`Không tìm thấy phiếu SAP ${docEntry}.`);
          }
          const items = new Map<string, MaterialRequestItem>();
          for (const l of dto.lines ?? []) {
            const itemCode = (l?.itemCode ?? "").trim();
            if (!l || !itemCode) {
              continue;
            }
            const qty = Number(l.quantity) || 0;
            const prev = items.get(itemCode);
            if (prev) {
              prev.qty += qty;
              continue;
            }
            items.set(itemCode, {
              code: itemCode,
              name: l.dscription ?? "",
              partNumber: (l.uPartNumber ?? "").trim(),
              unit: (l.uomCode ?? "").trim(),
              qty,
              stockTotal: null,
              stockIssue: null,
              stockReceive: null,
            });
          }
          return { ...fromOwtq(dto), items: [...items.values()] };
        }),
      );
  }

  /**
   * Lưu đề nghị: tạo mới → POST phiếu (mã = id BE trả) rồi POST từng dòng;
   * sửa → PUT phiếu, xoá dòng cũ, POST lại các dòng hiện có.
   */
  save(request: MaterialRequest): Observable<MaterialRequest> {
    const id = request.id ?? null;
    const header = toRequisitionDto(request);
    const header$: Observable<MaterialRequisitionDto> =
      id == null
        ? this.api.createRequisition(header)
        : this.api.updateRequisition({ ...request.raw, ...header, id });
    const oldItemIds = (request.oldItemIds ?? []).filter(
      (x): x is number => x != null,
    );
    return header$.pipe(
      mergeMap((saved) =>
        this.deleteItems(oldItemIds).pipe(
          mergeMap(() =>
            from(request.items).pipe(
              mergeMap(
                (i) =>
                  this.api.createRequisitionItem({
                    itemCode: i.code,
                    itemName: i.name,
                    partNumber: fitParts(i.partNumber),
                    uom: i.unit || null,
                    quantity: i.qty,
                    materialRequisition: { id: saved.id },
                  }),
                ITEM_CONCURRENCY,
              ),
              toArray(),
            ),
          ),
          map(() => ({ ...request, id: saved.id, code: String(saved.id) })),
        ),
      ),
    );
  }

  /**
   * Duyệt / từ chối: PENDING → APPROVED | REJECTED — PATCH /material-requisitions/{id}.
   * Phiếu SAP chưa lưu (id = null) → lưu phiếu + dòng vật tư với trạng thái đó (APPROVED hiện ở Xuất chuyển kho).
   */
  decide(
    request: MaterialRequest,
    status: "approved" | "rejected",
    by: string,
    reason?: string,
  ): Observable<void> {
    // Chỉ gửi khi từ chối
    const now = new Date().toISOString();
    const refuse =
      status === "rejected" ? { rejectReason: reason, rejectedAt: now } : {};
    if (request.id == null) {
      return this.api
        .createRequisitionFull({
          ...toRequisitionDto({ ...request, status }),
          createdBy: by,
          approver: by,
          ...refuse,
          items: request.items.map((i) => ({
            itemCode: i.code,
            itemName: i.name,
            partNumber: fitParts(i.partNumber),
            uom: i.unit || null,
            quantity: i.qty,
          })),
        })
        .pipe(
          map(() => undefined),
          tap(() => this.decided$.next()),
        );
    }
    return this.api
      .patchRequisition({
        id: request.id!,
        status: STATUS_TO_BE[status],
        approver: by,
        approverScenarioId: request.scenarioId,
        ...refuse,
        updatedBy: by,
        updatedAt: now,
      })
      .pipe(
        map(() => undefined),
        tap(() => this.decided$.next()),
      );
  }

  /** Xoá đề nghị: xoá các dòng vật tư trước rồi xoá phiếu */
  delete(request: MaterialRequest): Observable<void> {
    const id = request.id!;
    return this.api.getRequisitionItems(id).pipe(
      mergeMap((items) =>
        this.deleteItems(
          items.map((i) => i.id).filter((x): x is number => x != null),
        ),
      ),
      mergeMap(() => this.api.deleteRequisition(id)),
    );
  }

  private deleteItems(ids: number[]): Observable<unknown> {
    return ids.length
      ? from(ids).pipe(
          mergeMap((x) => this.api.deleteRequisitionItem(x), ITEM_CONCURRENCY),
          toArray(),
        )
      : of(null);
  }
}

/** Độ dài tối đa cột part_number ở BE */
const PART_NUMBER_MAX = 50;

/** Số request song song khi lưu / xoá dòng vật tư */
const ITEM_CONCURRENCY = 6;

/** Số phiếu SAP đã lưu lấy về 1 lần để đối chiếu */
const SAVED_SAP_SIZE = 1000;

/** Trạng thái FE ↔ BE (BE: NEW / PENDING / APPROVED) */
const STATUS_TO_BE: Record<MaterialRequestStatus, string> = {
  draft: "NEW",
  pending: "PENDING",
  approved: "APPROVED",
  rejected: "REJECTED",
  exporting: "EXPORTING",
  done: "DONE",
};

function fromBeStatus(s: string | null | undefined): MaterialRequestStatus {
  switch ((s ?? "").trim().toUpperCase()) {
    case "PENDING":
      return "pending";
    case "APPROVED":
      return "approved";
    case "REJECTED":
      return "rejected";
    case "EXPORTING":
      return "exporting";
    case "DONE":
      return "done";
    default:
      return "draft";
  }
}

/** Phiếu SAP (OWTQ) → MaterialRequest chờ duyệt, chưa lưu */
function fromOwtq(dto: OwtqDto): MaterialRequest {
  return {
    id: null,
    code: String(dto.docEntry),
    docEntry: dto.docEntry,
    source: "SAP",
    requesterCode: "",
    requesterName: (dto.uPurNvGiao ?? "").trim(),
    unit: (dto.uPurNvNhan ?? "").trim(),
    fromWarehouse: (dto.filler ?? "").trim(),
    toWarehouse: (dto.toWhsCode ?? "").trim(),
    createdAt: toDisplay(dto.docDate),
    requiredDate: toDisplay(dto.docDueDate),
    description: (dto.remark ?? "").trim(),
    status: "pending",
    scenarioId: null,
    totalQuantity: Number(dto.totalQuantity) || 0,
    items: [],
    raw: { docDate: dto.docDate?.slice(0, 10) ?? null },
  };
}

/** Phiếu BE → MaterialRequest (map như OWTQ: người đề nghị = uPurNvGiao, đơn vị lĩnh = uPurNvNhan) */
function toRequest(
  dto: MaterialRequisitionDto,
  items: MaterialRequisitionItemDto[],
): MaterialRequest {
  const status = fromBeStatus(dto.status);
  const approvedIso =
    (status === "rejected" ? dto.rejectedAt : null) ??
    dto.updatedAt ??
    (dto.source === "SAP" ? dto.createdAt : null);
  return {
    id: dto.id,
    // Mã yêu cầu = request_code (BE: Tem-in mặc định = id, SAP = giá trị FE gửi); chưa có → docEntry / id
    code:
      (dto.requestCode ?? "").trim() ||
      String(dto.source === "SAP" && dto.docEntry ? dto.docEntry : dto.id),
    docEntry: dto.docEntry ?? null,
    source:
      dto.source === "SAP" || dto.source === "PLANNING" ? dto.source : "WMS",
    requesterCode: dto.createdBy ?? "",
    // Phiếu SAP: createdBy là người duyệt (lưu lúc duyệt), không phải người đề nghị
    requesterName:
      (dto.uPurNvGiao ?? "").trim() ||
      (dto.source === "SAP" ? "" : (dto.createdBy ?? "")),
    unit: dto.uPurNvNhan ?? "",
    fromWarehouse: (dto.fromWhsCode ?? "").trim() || (dto.filler ?? ""),
    toWarehouse: dto.toWhsCode ?? "",
    createdAt: toDisplay(dto.docDate ?? dto.createdAt),
    requiredDate: toDisplay(dto.docDueDate),
    description: dto.description ?? "",
    status,
    scenarioId: dto.approverScenarioId ?? null,
    // Đã qua bước duyệt (APPROVED / EXPORTING / DONE) → có người duyệt
    approvedBy:
      status !== "draft" && status !== "pending"
        ? (dto.approver ?? "")
        : undefined,
    // Thời điểm duyệt = updatedAt khi còn APPROVED (sang EXPORTING / DONE updatedAt đổi theo);
    // phiếu SAP lưu thẳng APPROVED nên chưa có updatedAt → lấy createdAt
    approvedAt:
      (status === "approved" || status === "rejected") && approvedIso
        ? toShort(approvedIso)
        : undefined,
    refuseReason:
      status === "rejected" ? (dto.rejectReason ?? "").trim() : undefined,
    itemCount: dto.itemCount ?? items.length,
    totalQuantity: Number(dto.totalQuantity) || 0,
    items: items.map((i) => ({
      code: i.itemCode ?? "",
      name: i.itemName ?? "",
      partNumber: i.partNumber ?? "",
      unit: i.uom ?? "",
      qty: Number(i.quantity) || 0,
      stockTotal: null,
      stockIssue: null,
      stockReceive: null,
    })),
    oldItemIds: items.map((i) => i.id ?? null),
    raw: dto,
  };
}

/** MaterialRequest → trường phiếu gửi BE */
function toRequisitionDto(r: MaterialRequest): MaterialRequisitionDto {
  const now = new Date().toISOString();
  const isNew = r.id == null;
  return {
    // Phiếu SAP: giữ ngày chứng từ của SAP (raw.docDate)
    docDate: r.raw?.docDate ?? now.slice(0, 10),
    docEntry: r.docEntry ?? null,
    // Phiếu SAP: gửi request_code = mã yêu cầu SAP (docEntry); Tem-in để BE tự gán = id
    ...(r.source === "SAP" && r.docEntry != null
      ? { requestCode: String(r.docEntry) }
      : {}),
    docDueDate: toIso(r.requiredDate),
    filler: r.fromWarehouse,
    fromWhsCode: r.fromWarehouse,
    toWhsCode: r.toWarehouse,
    uPurNvGiao: r.requesterName,
    uPurNvNhan: r.unit,
    itemCount: r.items.length,
    totalQuantity: r.items.reduce((s, i) => s + i.qty, 0),
    source: r.source,
    approverScenarioId: r.scenarioId,
    description: r.description,
    status: STATUS_TO_BE[r.status],
    createdBy: isNew ? r.requesterCode : (r.raw?.createdBy ?? r.requesterCode),
    createdAt: isNew ? now : (r.raw?.createdAt ?? now),
    ...(isNew ? {} : { updatedBy: r.requesterCode, updatedAt: now }),
  };
}

/** "2026-12-24" / ISO → "24/12/2026" */
function toDisplay(v: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** "24/12/2026" → "2026-12-24" */
function toIso(v: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v.trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

/** ISO → "24/12 09:30" */
function toShort(iso: string): string {
  const d = new Date(iso);
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
