import { Injectable } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { Observable, of, throwError } from "rxjs";
import { catchError, map } from "rxjs/operators";
import { ApplicationConfigService } from "app/core/config/application-config.service";
import { SapWarehouseStock } from "./material-request.models";
import { ApiDef, GATEWAY, MR_API } from "./material-request-api.config";

export interface QmsBomResponse {
  success: boolean;
  message?: string;
  data?: {
    header: { production_no: string; production_name: string; version: string };
    details: {
      item_code: string;
      item_name: string;
      item_group?: string | null;
      /** Thông số kỹ thuật */
      technical_name?: string | null;
      vendor?: string | null;
      part_number: string | null;
      alter_item: string | null;
      quantity: number;
      unit: string | null;
    }[];
  };
}

export interface WorkOrderResponse {
  workOrderId: string;
  productCode: string;
  statusName?: string;
  items: {
    itemCode: string;
    description: string;
    baseQty: number;
    planQty: number;
    issuedQty: number;
  }[];
}

/** Phiếu đề nghị lĩnh — /api/material-requisitions (chỉ các trường dùng tới) */
export interface MaterialRequisitionDto {
  /** Có ghi mã vật tư phát sinh (warehouse-export/transfer/extra-material.ts) */
  jrnlMemo?: string | null;
  id?: number;
  requestCode?: string | null;
  /** Phiếu lấy từ SAP: docEntry OWTQ */
  docEntry?: number | null;
  docDate?: string | null;
  docDueDate?: string | null;
  filler?: string | null;
  fromWhsCode?: string | null;
  toWhsCode?: string | null;
  /** Người đề nghị */
  uPurNvGiao?: string | null;
  /** Đơn vị lĩnh */
  uPurNvNhan?: string | null;
  itemCount?: number | null;
  totalQuantity?: number | null;
  source?: string | null;
  approverScenarioId?: number | null;
  approver?: string | null;
  /** Lý do từ chối */
  rejectReason?: string | null;
  rejectedAt?: string | null;
  description?: string | null;
  /** NEW / PENDING / APPROVED */
  status?: string | null;
  createdBy?: string | null;
  createdAt?: string | null;
  updatedBy?: string | null;
  updatedAt?: string | null;
  [key: string]: unknown;
}

/** Dòng vật tư — /api/material-requisition-items */
export interface MaterialRequisitionItemDto {
  id?: number;
  itemCode?: string | null;
  itemName?: string | null;
  partNumber?: string | null;
  uom?: string | null;
  quantity?: number | null;
  materialRequisition?: { id?: number } | null;
}

/** Phiếu yêu cầu chuyển kho SAP — GET /owtq, /owtq/{docEntry} (chỉ các trường dùng tới) */
export interface OwtqDto {
  docEntry: number;
  docDate?: string | null;
  docDueDate?: string | null;
  /** Kho xuất */
  filler?: string | null;
  /** Kho nhận */
  toWhsCode?: string | null;
  uPurNvGiao?: string | null;
  uPurNvNhan?: string | null;
  remark?: string | null;
  totalQuantity?: number | string | null;
  /** Chỉ có ở GET /owtq/{docEntry} */
  lines?: Array<{
    itemCode?: string | null;
    dscription?: string | null;
    uPartNumber?: string | null;
    quantity?: number | string | null;
    uomCode?: string | null;
  } | null> | null;
}

/** Spring Page của GET /owtq */
export interface OwtqPageDto {
  content?: OwtqDto[] | null;
  totalElements?: number;
  last?: boolean;
}

/** Số phiếu SAP mỗi lần tải — API /owtq giới hạn tối đa 200 */
const OWTQ_PAGE_SIZE = 200;

/** Số bản ghi tối đa lấy 1 lần cho danh sách đề nghị */
const REQUISITION_PAGE_SIZE = 1000;

export interface SapOitmRow {
  itemCode?: string;
  itemName?: string;
  uPartNumber?: string | null;
  /** ĐVT (OITM.BuyUnitMsr) */
  buyUnitMsr?: string | null;
  /** Nhóm vật tư (OITM.U_IGroupName) */
  uIGroupName?: string | null;
}

/**
 * Mọi lời gọi HTTP của Đề nghị lĩnh vật tư. Địa chỉ lấy từ material-request-api.config.ts
 * — đổi GATEWAY là toàn bộ API chuyển sang gateway.
 */
@Injectable({ providedIn: "root" })
export class MaterialRequestApiService {
  constructor(
    private http: HttpClient,
    private appConfig: ApplicationConfigService,
  ) {}

  getQmsBom(productCode: string, version: string): Observable<QmsBomResponse> {
    const params = new HttpParams()
      .set("production_no", productCode.trim())
      .set("version", version.trim());
    return this.http.get<QmsBomResponse>(this.url(MR_API.qmsBomDetails), {
      params,
    });
  }

  getWorkOrder(woId: string): Observable<WorkOrderResponse> {
    return this.http.get<WorkOrderResponse>(
      `${this.url(MR_API.workOrders)}/${encodeURIComponent(woId.trim())}`,
    );
  }

  /** Bản ghi OITM đầu tiên của mã SAP; không có / lỗi → null */
  getSapOitm(itemCode: string): Observable<SapOitmRow | null> {
    return this.http
      .get<
        SapOitmRow[]
      >(`${this.url(MR_API.sapOitmByItemCode)}/${encodeURIComponent(itemCode.trim())}`)
      .pipe(
        map((rows) => (Array.isArray(rows) && rows.length ? rows[0] : null)),
        catchError(() => of(null)),
      );
  }

  /** Vật tư SAP có tên chứa các từ đã gõ (tối đa 100) */
  searchSapOitm(
    name: string,
  ): Observable<{ itemCode: string; itemName: string }[]> {
    return this.http.get<{ itemCode: string; itemName: string }[]>(
      this.url(MR_API.sapOitmSearch),
      { params: { name: name.trim() } },
    );
  }

  /** Tồn WMS nhiều mã SAP × kho ERP; includeTotal → thêm dòng warehouseCode = "ALL" */
  getStockBySaps(
    sapCodes: string[],
    warehouseCodes: string[],
    includeTotal: boolean,
  ): Observable<SapWarehouseStock[]> {
    return this.http.post<SapWarehouseStock[]>(this.url(MR_API.stockBySaps), {
      sapCodes,
      warehouseCodes,
      includeTotal,
    });
  }

  /** Danh sách phiếu (mới nhất trước); statuses → lọc status.in */
  getRequisitions(statuses?: string[]): Observable<MaterialRequisitionDto[]> {
    let params = new HttpParams()
      .set("page", 0)
      .set("size", REQUISITION_PAGE_SIZE)
      .set("sort", "id,desc");
    if (statuses?.length) {
      params = params.set("status.in", statuses.join(","));
    }
    return this.http
      .get<
        MaterialRequisitionDto[] | null
      >(this.url(MR_API.materialRequisitions), { params })
      .pipe(map((rows) => rows ?? []));
  }

  /** Phiếu theo Criteria bất kỳ (vd source.equals + docEntry.equals) */
  findRequisitions(
    criteria: Record<string, string>,
  ): Observable<MaterialRequisitionDto[]> {
    return this.http
      .get<
        MaterialRequisitionDto[] | null
      >(this.url(MR_API.materialRequisitions), { params: { page: 0, size: 20, ...criteria } })
      .pipe(map((rows) => rows ?? []));
  }

  /** 1 trang phiếu SAP, mới nhất trước (page từ 0); filters: docEntry, docDate, filler, toWhsCode, remark */
  getOwtqPage(
    page: number,
    filters: Record<string, string>,
  ): Observable<OwtqPageDto> {
    return this.http.get<OwtqPageDto>(this.url(MR_API.owtq), {
      params: { ...filters, page, size: OWTQ_PAGE_SIZE },
    });
  }

  /** Phiếu SAP theo docEntry — không có (404) → null */
  getOwtq(docEntry: string): Observable<OwtqDto | null> {
    return this.http
      .get<OwtqDto | null>(
        `${this.url(MR_API.owtq)}/${encodeURIComponent(docEntry.trim())}`,
      )
      .pipe(
        map((dto) => (dto?.docEntry ? dto : null)),
        catchError((err: { status?: number }) =>
          err.status === 404 ? of(null) : throwError(() => err),
        ),
      );
  }

  getRequisition(id: number): Observable<MaterialRequisitionDto> {
    return this.http.get<MaterialRequisitionDto>(
      `${this.url(MR_API.materialRequisitions)}/${id}`,
    );
  }

  createRequisition(
    body: MaterialRequisitionDto,
  ): Observable<MaterialRequisitionDto> {
    return this.http.post<MaterialRequisitionDto>(
      this.url(MR_API.materialRequisitions),
      body,
    );
  }

  updateRequisition(
    body: MaterialRequisitionDto & { id: number },
  ): Observable<MaterialRequisitionDto> {
    return this.http.put<MaterialRequisitionDto>(
      `${this.url(MR_API.materialRequisitions)}/${body.id}`,
      body,
    );
  }

  patchRequisition(
    body: MaterialRequisitionDto & { id: number },
  ): Observable<MaterialRequisitionDto> {
    return this.http.patch<MaterialRequisitionDto>(
      `${this.url(MR_API.materialRequisitions)}/${body.id}`,
      body,
      { headers: { "Content-Type": "application/merge-patch+json" } },
    );
  }

  deleteRequisition(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.url(MR_API.materialRequisitions)}/${id}`,
    );
  }

  /**
   * Dòng vật tư của 1 phiếu — GET /material-requisitions/{id}/full (items).
   * Không dùng /material-requisition-items?materialRequisitionId.equals=: BE bỏ qua bộ lọc này,
   * trả dòng của mọi phiếu (đã thử 25/12: lọc 1 / 2 / 999 đều ra 37 dòng).
   */
  getRequisitionItems(
    requisitionId: number,
  ): Observable<MaterialRequisitionItemDto[]> {
    return this.http
      .get<
        | (MaterialRequisitionDto & {
            items?: MaterialRequisitionItemDto[] | null;
          })
        | null
      >(`${this.url(MR_API.materialRequisitions)}/${requisitionId}/full`)
      .pipe(map((full) => full?.items ?? []));
  }

  /** Tạo phiếu kèm dòng vật tư trong 1 lần gọi — POST /material-requisitions/full */
  createRequisitionFull(
    body: MaterialRequisitionDto & { items: MaterialRequisitionItemDto[] },
  ): Observable<MaterialRequisitionDto> {
    return this.http.post<MaterialRequisitionDto>(
      `${this.url(MR_API.materialRequisitions)}/full`,
      body,
    );
  }

  createRequisitionItem(
    body: MaterialRequisitionItemDto,
  ): Observable<MaterialRequisitionItemDto> {
    return this.http.post<MaterialRequisitionItemDto>(
      this.url(MR_API.materialRequisitionItems),
      body,
    );
  }

  deleteRequisitionItem(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.url(MR_API.materialRequisitionItems)}/${id}`,
    );
  }

  /** URL đầy đủ của 1 API trong MR_API (theo GATEWAY) — dùng chung cho các service khác */
  endpoint(api: ApiDef): string {
    return this.url(api);
  }

  private url(api: ApiDef): string {
    if (GATEWAY) {
      return `${GATEWAY.replace(/\/+$/, "")}${api.gatewayRoute}`;
    }
    return api.direct.startsWith("/")
      ? this.appConfig.getEndpointFor(api.direct)
      : api.direct;
  }
}
