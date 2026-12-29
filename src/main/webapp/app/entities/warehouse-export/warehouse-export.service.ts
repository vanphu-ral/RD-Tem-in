import { Injectable } from "@angular/core";
import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
} from "@angular/common/http";
import { forkJoin, from, Observable, of, throwError } from "rxjs";
import {
  catchError,
  concatMap,
  delay,
  map,
  mergeMap,
  shareReplay,
  switchMap,
  tap,
  toArray,
} from "rxjs/operators";
import { AuthServerProvider } from "app/core/auth/auth-session.service";
import { ApplicationConfigService } from "app/core/config/application-config.service";
import { environment } from "app/environments/environment";
import { ListMaterialService } from "app/entities/list-material/services/list-material.service";
import { extractReelIdFromScan } from "app/entities/list-material/services/scan-code.util";
import { PalletMngtService } from "app/entities/pallet-management/list/pallet-mngt.service";
import { fitParts } from "app/entities/material-request/material-request.service";
import {
  extraCodesOf,
  JRNL_MEMO_MAX,
  withExtraCodes,
} from "./transfer/extra-material";
import { toLabelDate } from "./rd-label/rd-label.model";
import {
  ExportHistoryFilter,
  ExportHistoryPage,
  ExportHistoryRecord,
  ExportPlannedReel,
  ExportReelInventory,
  ExportRequest,
  ExportRequestItem,
  ExportScannedBox,
  ExportScannedPallet,
} from "./warehouse-export.models";

/**
 * Dữ liệu cho màn Xuất kho.
 * TODO: chưa có API — đang trả dữ liệu mẫu; thay từng hàm bằng HTTP khi BE có API
 * (tra yêu cầu lĩnh vật tư, tra thùng theo ReelID, tra pallet, hoàn thành xuất kho).
 */
/** Lệnh sản xuất — GET /planning-work-orders, workOrder của /dnlnvl/full (chỉ các trường dùng tới) */
interface PlanningWorkOrderDto {
  woId?: string | null;
  sapWoId?: string | null;
  lotNumber?: string | null;
  productCode?: string | null;
  productName?: string | null;
  branchName?: string | null;
  groupName?: string | null;
  lineId?: string | null;
  createTime?: string | null;
  startTime?: string | null;
  scadaUserName?: string | null;
  scadaUserFullname?: string | null;
}

/** Trang Spring Data của GET /planning-work-orders (page tính từ 0) */
interface PlanningWorkOrderPageDto {
  content?: Array<PlanningWorkOrderDto | null> | null;
  totalElements?: number | null;
}

/** 1 cuộn được chỉ định trong 1 dòng đề nghị lĩnh (dnlnvl-detail-details) */
interface DnlnvlMaterialDto {
  dnlnvlDetailDetailId?: number | null;
  /** ReelID */
  materialName?: string | null;
  partNumberCode?: string | null;
  reserveQty?: number | string | null;
  deletedAt?: string | null;
  /** 1 = đã scan (khớp scannedCount / scannedQuantity của BE) */
  scanCheck?: number | string | null;
}

interface DnlnvlDetailDto {
  detail?: {
    partNumberCode?: string | null;
    /** Mã part (vd 1N4148W) — khoá nhóm dòng vật tư */
    partNumberName?: string | null;
    /** SL cần của dòng (requiredQuantity của đề nghị = tổng estReqdQty) */
    estReqdQty?: number | string | null;
    deletedAt?: string | null;
  } | null;
  materials?: Array<DnlnvlMaterialDto | null> | null;
}

interface DnlnvlEntryDto {
  dnlnvl?: {
    dnlnvlId?: number | null;
    /** "0" = nháp (chưa gửi) */
    status?: string | null;
    deletedAt?: string | null;
  } | null;
  details?: Array<DnlnvlDetailDto | null> | null;
}

/** 1 phần tử của GET /dnlnvl/full?woId= */
interface DnlnvlFullDto {
  workOrder?: PlanningWorkOrderDto | null;
  /** Tổng hợp cả WO (BE tính): SL cần / số cuộn đã scan / SL đã scan */
  requiredQuantity?: number | null;
  scannedCount?: number | null;
  scannedQuantity?: number | null;
  dnlnvls?: Array<DnlnvlEntryDto | null> | null;
}

/** Số thùng tra /api/inventory song song khi scan pallet */
const PALLET_LOOKUP_CONCURRENCY = 6;

/** Header phiếu yêu cầu chuyển kho SAP — GET /owtq, /owtq/{docEntry} */
interface OwtqDto {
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
  /** Tổng SL yêu cầu của phiếu */
  totalQuantity?: number | null;
  /** Dòng vật tư (WTQ1) — chỉ có ở GET /owtq/{docEntry} */
  lines?: Array<Wtq1Dto | null> | null;
}

/** 1 dòng vật tư của phiếu chuyển kho (WTQ1) */
interface Wtq1Dto {
  lineNum?: number | null;
  /** Mã vật tư SAP (vd 00103269) */
  itemCode?: string | null;
  dscription?: string | null;
  uPartNumber?: string | null;
  fromWhsCode?: string | null;
  whsCode?: string | null;
  quantity?: number | string | null;
  uomCode?: string | null;
}

/**
 * Phiếu ở bảng chung material_requisitions (Đề nghị lĩnh / Phê duyệt / Xuất chuyển kho).
 * Phiếu Tem-in: mã = id. Phiếu SAP: lưu khi tích chọn ở Xuất chuyển kho, khoá = docEntry.
 */
interface RequisitionDto {
  id?: number;
  /** Mã yêu cầu (BE) — chưa có thì: SAP = docEntry, Tem-in = id */
  requestCode?: string | null;
  docEntry?: number | null;
  source?: string | null;
  status?: string | null;
  docDate?: string | null;
  docDueDate?: string | null;
  filler?: string | null;
  fromWhsCode?: string | null;
  toWhsCode?: string | null;
  uPurNvGiao?: string | null;
  uPurNvNhan?: string | null;
  approver?: string | null;
  approverScenarioId?: number | null;
  updatedAt?: string | null;
  description?: string | null;
  /** Có ghi mã các vật tư phát sinh (transfer/extra-material.ts) */
  jrnlMemo?: string | null;
  totalQuantity?: number | null;
  /** GET /material-requisitions/{id}/full, chi tiết phiên: dòng vật tư của phiếu */
  items?: Array<RequisitionItemDto | null> | null;
}

/** Dòng vật tư của phiếu — /material-requisition-items */
interface RequisitionItemDto {
  id?: number;
  itemCode?: string | null;
  itemName?: string | null;
  partNumber?: string | null;
  uom?: string | null;
  quantity?: number | null;
}

/** Trạng thái phiếu ở bảng chung dùng bên Xuất chuyển kho */
export const REQUISITION_STATUS = {
  APPROVED: "APPROVED",
  EXPORTING: "EXPORTING",
  DONE: "DONE",
} as const;

/** Nhãn bên Xuất: APPROVED (đã duyệt) hiển thị "Chờ xuất" */
const REQUISITION_STATUS_LABEL: Record<string, string> = {
  APPROVED: "Chờ xuất",
  EXPORTING: "Đang xuất",
  DONE: "Hoàn thành",
};

/** Ghi chú ở hộp xác nhận hoàn thành phiếu SAP */
export const SAP_CLOSE_NOTE = "Phiếu SAP sẽ được đóng luôn bên SAP.";

/** Phiếu cần hoàn thành */
export interface RequisitionToComplete {
  code: string;
  requisitionId?: number;
  source?: "SAP" | "TEMIN" | "PLANNING";
  docEntry?: number;
}

/** Cột source của bảng chung: phiếu SAP / phiếu tạo trên Tem-in (WMS) */
const REQUISITION_SOURCE_SAP = "SAP";
const REQUISITION_SOURCE_TEMIN = "WMS";
/** Phiếu Planning gửi sang qua POST /material-requisitions/full (requestCode = WO) */
const REQUISITION_SOURCE_PLANNING = "PLANNING";

/** Cột source của bảng chung → nguồn của dòng bên Xuất (không phải SAP / PLANNING → Tem-in) */
function rowSourceOf(source?: string | null): "SAP" | "TEMIN" | "PLANNING" {
  const s = (source ?? "").trim().toUpperCase();
  return s === REQUISITION_SOURCE_SAP
    ? "SAP"
    : s === REQUISITION_SOURCE_PLANNING
      ? "PLANNING"
      : "TEMIN";
}

/** Mã yêu cầu của phiếu bảng chung: requestCode, chưa có thì SAP = docEntry, Tem-in = id */
function requisitionCode(d: RequisitionDto): string {
  const code = (d.requestCode ?? "").trim();
  if (code) {
    return code;
  }
  const isSap = (d.source ?? "").toUpperCase() === REQUISITION_SOURCE_SAP;
  return String((isSap ? d.docEntry : d.id) ?? "");
}

/** summary BE trả source (SAP / WMS / PLANNING) khớp nguồn của dòng; thiếu 1 trong 2 → coi là khớp */
function sameSource(
  source?: string | null,
  rowSource?: "SAP" | "TEMIN" | "PLANNING",
): boolean {
  const s = (source ?? "").trim().toUpperCase();
  if (!s || !rowSource) {
    return true;
  }
  return rowSourceOf(s) === rowSource;
}

/** Số request song song khi lưu dòng vật tư của phiếu SAP */
const REQUISITION_ITEM_CONCURRENCY = 6;

function requisitionStatusLabel(status?: string | null): string {
  return (
    REQUISITION_STATUS_LABEL[(status ?? "").trim().toUpperCase()] ?? "Chờ xuất"
  );
}

/** Đã duyệt trở đi (APPROVED / EXPORTING / DONE) — phiếu thuộc bên Xuất */
function isExportStatus(status?: string | null): boolean {
  return (status ?? "").trim().toUpperCase() in REQUISITION_STATUS_LABEL;
}

/** Trường của warehouse-transfer-details lấy nguyên từ /api/inventory (cùng tên) */
const TRANSFER_DETAIL_RAW_FIELDS = [
  "userData1",
  "userData2",
  "userData3",
  "userData4",
  "userData5",
  "msdLevel",
  "msdInitialFloorTime",
  "msdBagSealDate",
  "marketUsage",
  "shelfTime",
  "spMaterialName",
  "warningLimit",
  "maximumLimit",
  "comments",
  "warmupTime",
  "storageUnit",
  "subStorageUnit",
  "partClass",
  "vendorQrCode",
];

/** Đánh dấu mã tách trong cột comments: SPLIT_FROM:<ReelID thùng cha> */
const SPLIT_FROM_PREFIX = "SPLIT_FROM:";

/** Ghi chú lưu cho mã tách (cột comments) */
export function splitFromComment(parentReelId: string): string {
  return `${SPLIT_FROM_PREFIX}${parentReelId}`;
}

/** ReelID thùng cha của 1 bản ghi phiên: parentMaterialIdentifier, không có → đọc từ comments */
function parentReelOf(d: {
  parentMaterialIdentifier?: string | null;
  comments?: string | null;
}): string {
  const direct = (d.parentMaterialIdentifier ?? "").trim();
  if (direct) {
    return direct;
  }
  const comments = (d.comments ?? "").trim();
  return comments.startsWith(SPLIT_FROM_PREFIX)
    ? comments.slice(SPLIT_FROM_PREFIX.length).trim()
    : "";
}

/** SL / số thùng đã xuất của 1 phiếu ở các phiên khác, kèm theo từng mã vật tư */
export interface TransferPriorTotals {
  qty: number;
  boxes: number;
  /** Key = mã vật tư (sapCode) */
  items: Map<string, { qty: number; boxes: number }>;
  /** ReelID (chữ thường) → phiên + id bản ghi đang giữ thùng */
  reels: Map<string, { sessionId: number; detailId: number | null }>;
  /** Từng thùng / lần khai báo SL đã lưu ở các phiên khác */
  lines: TransferPriorLine[];
}

/** 1 thùng (reelId trống = khai báo SL) đã scan ở phiên khác của phiếu */
export interface TransferPriorLine {
  id: number;
  sessionId: number;
  reelId: string;
  materialCode: string;
  quantity: number;
  partNumber: string;
  lot: string;
  /** dd/MM/yyyy */
  mfgDate: string;
  /** dd/MM/yyyy */
  expirationDate: string;
}

/** Trạng thái phiên xuất chuyển kho (cột status) */
export const TRANSFER_SESSION_STATUS = {
  /** Vừa tạo, chưa scan thùng nào */
  NEW: "new",
  /** Đã scan thùng (đang xuất) */
  EXPORTING: "exporting",
  /** Xác nhận xuất khi đã đủ SL của mọi phiếu */
  COMPLETED: "completed",
} as const;

/** Nhãn hiển thị trạng thái phiên xuất chuyển kho */
export const TRANSFER_SESSION_STATUS_LABELS: Record<string, string> = {
  [TRANSFER_SESSION_STATUS.NEW]: "Mới tạo",
  [TRANSFER_SESSION_STATUS.EXPORTING]: "Đang xuất",
  [TRANSFER_SESSION_STATUS.COMPLETED]: "Hoàn thành",
};

/**
 * Lọc header danh sách phiên → query param JHipster Criteria (`<trường>.<toán tử>=giá trị`).
 * Gửi `status=new` trần sẽ bị BE báo 400 (không chuyển được sang StringFilter).
 * Ngày (yyyy-MM-dd, giờ địa phương) → khoảng [00:00, 00:00 hôm sau) của InstantFilter.
 * owtqDocEntry: Criteria của BE chưa có trường này → không gửi (lọc ở FE theo trang đang xem).
 */
function toSessionCriteria(
  filters: Record<string, string>,
): Record<string, string> {
  const params: Record<string, string> = {};
  const text = (key: string): string => (filters[key] ?? "").trim();
  const dayRange = (key: string): void => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(key));
    if (!m) {
      return;
    }
    const start = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    params[`${key}.greaterThanOrEqual`] = start.toISOString();
    params[`${key}.lessThan`] = end.toISOString();
  };
  if (text("status")) {
    params["status.equals"] = text("status");
  }
  for (const key of ["note", "createdBy"]) {
    if (text(key)) {
      params[`${key}.contains`] = text(key);
    }
  }
  dayRange("createdAt");
  dayRange("updatedAt");
  return params;
}

/** Phiên xuất chuyển kho — 1 phiên gom nhiều phiếu OWTQ */
export interface WarehouseTransferSessionDto {
  id?: number | null;
  status?: string | null;
  note?: string | null;
  createdAt?: string | null;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
  /** Tổng SL cần xuất của các phiếu trong phiên (BE bổ sung sau) */
  totalQuantity?: number | null;
  /** Tổng SL đã scan của phiên (BE bổ sung sau) */
  scannedQuantity?: number | null;
  /** id các phiếu (bảng chung material_requisitions) của phiên */
  materialRequisitionIds?: Array<number | null> | null;
  materialRequisitions?: Array<RequisitionDto | null> | null;
}

/** GET /warehouse-transfer-sessions — mảng hoặc trang Spring Data */
type WarehouseTransferSessionPageDto =
  | WarehouseTransferSessionDto[]
  | {
      content?: WarehouseTransferSessionDto[] | null;
      totalElements?: number | null;
    };

/** GET /warehouse-transfer-sessions/{id}/detail (chỉ các trường dùng tới) */
interface WarehouseTransferSessionDetailDto {
  session?: WarehouseTransferSessionDto | null;
  /** Các phiếu của phiên (header + dòng vật tư, bảng chung material_requisitions) */
  materialRequisitions?: Array<RequisitionDto | null> | null;
  /** Các thùng đã scan trong phiên (bản ghi warehouse-transfer-details) */
  details?: Array<WarehouseTransferDetailDto | null> | null;
  /** Các pallet đã scan của phiên (POST /scan-pallets) + thùng trên pallet */
  scannedPallets?: Array<{
    id?: number | null;
    serialPallet?: string | null;
    boxes?: Array<WarehouseTransferDetailDto | null> | null;
  } | null> | null;
}

/** Nghiệp vụ của bản ghi scan-pallets */
export const SCAN_PALLET_BUSINESS_TYPE = { transfer: "Chuyển kho" } as const;

/** Bản ghi /scan-pallets */
interface ScanPalletDto {
  id?: number | null;
  serialPallet?: string | null;
  businessSourceId?: number | null;
  businessType?: string | null;
}

/** 1 pallet đã scan của phiên */
export interface TransferSessionPallet {
  /** id bản ghi scan-pallets (null = BE chưa trả, tra lại khi xoá) */
  id: number | null;
  palletCode: string;
  /** ReelID các thùng trên pallet */
  reelIds: string[];
}

/** Bản ghi warehouse-transfer-details (chỉ các trường dùng tới) */
interface WarehouseTransferDetailDto {
  id?: number | null;
  reelId?: string | null;
  partNumber?: string | null;
  lot?: string | null;
  /** SL xuất đã lưu */
  quantityOverride?: number | null;
  /** Vị trí chuyển đến đã chọn */
  locationOverride?: string | null;
  sapCode?: string | null;
  expirationDate?: string | null;
  manufacturingDate?: string | null;
  /** Phiếu + dòng vật tư (bảng chung) mà thùng được phân vào */
  materialRequisitionId?: number | null;
  materialRequisitionItemId?: number | null;
  initialQuantity?: number | null;
  /** Mã tách: ReelID thùng cha (BE bổ sung cột) */
  parentMaterialIdentifier?: string | null;
  /** Mã tách: "SPLIT_FROM:<ReelID cha>" — dự phòng khi BE chưa có parentMaterialIdentifier */
  comments?: string | null;
  lineNum?: number | null;
  spMaterialName?: string | null;
  createdBy?: string | null;
  createdAt?: string | null;
}

/** 1 thùng khai báo SL đã lưu (bản ghi warehouse-transfer-details, reelId trống) */
export interface TransferSessionDeclare {
  id: number | null;
  materialRequisitionId: number | null;
  /** Mã yêu cầu của phiếu (theo phiếu của phiên) */
  requestCode: string;
  lineNum: number | null;
  materialCode: string;
  materialName: string;
  /** SL của thùng */
  quantity: number;
  /** Các thùng cùng 1 lần khai báo có chung createdAt */
  group: string;
  /** Ghi chú (cột comments) */
  note: string;
  /** Lô (cột lot) */
  lot: string;
  /** Ngày sản xuất đã lưu (epoch giây như bản ghi tồn kho) */
  manufacturingDate: string;
  by: string;
  at: string;
}

/** 1 thùng đã lưu trong phiên */
export interface TransferSessionBox {
  /** id bản ghi warehouse-transfer-details — dùng khi xoá thùng */
  id: number | null;
  reelId: string;
  /** SL xuất đã lưu (quantityOverride) */
  quantity: number;
  /** Vị trí chuyển đến đã lưu (locationOverride) */
  location: string;
  lot: string;
  partNumber: string;
  /** Mã vật tư SAP */
  sapCode: string;
  /** Giá trị gốc đã lưu (epoch / chuỗi) */
  expirationDate: string;
  manufacturingDate: string;
  /** SL ban đầu (mã tách: SL phần tách ở lại kho) */
  initialQuantity: number;
  /** Mã tách: ReelID thùng cha ("" = thùng xuất bình thường) */
  parentReelId: string;
  /** id phiếu (bảng chung) mà thùng thuộc về */
  requisitionId: number | null;
}

/** Chi tiết 1 phiên xuất chuyển kho */
export interface WarehouseTransferSessionDetail {
  sessionId: number;
  /** Bản ghi phiên gốc — gửi lại khi PUT cập nhật trạng thái / xoá mềm */
  session: WarehouseTransferSessionDto | null;
  status: string;
  note: string;
  /** Mã yêu cầu các phiếu của phiên */
  requestCodes: string[];
  /** Các phiếu của phiên (dựng từ materialRequisitions của chi tiết phiên) */
  requests: ExportRequest[];
  /** ReelID các thùng đã scan */
  reelIds: string[];
  /** Các thùng đã lưu trong phiên (kèm id bản ghi) */
  boxes: TransferSessionBox[];
  /** Các pallet đã scan của phiên */
  pallets: TransferSessionPallet[];
  /** Các thùng khai báo SL của phiên */
  declares: TransferSessionDeclare[];
}

/** 1 dòng tab Đang xử lý — 1 phiên xuất chuyển kho */
export interface TransferSessionRow {
  id: number;
  status: string;
  note: string;
  /** Mã yêu cầu các phiếu của phiên */
  requestCodes: string[];
  /** id các phiếu (bảng chung) của phiên */
  requisitionIds: number[];
  createdBy: string;
  /** dd/MM/yyyy HH:mm */
  createdAt: string;
  updatedBy: string;
  /** dd/MM/yyyy HH:mm */
  updatedAt: string;
  /** ISO gốc — dùng để sắp xếp */
  createdAtRaw: string;
  updatedAtRaw: string;
}

export interface TransferSessionPage {
  rows: TransferSessionRow[];
  /** null khi BE trả mảng (chưa có totalElements) */
  total: number | null;
}

/** 1 dòng danh sách yêu cầu xuất kho (trang Xuất kho) */
export interface ExportRequestListRow {
  code: string;
  proposer: string;
  /** Đơn vị lĩnh */
  receivingUnit: string;
  /** Đơn vị xuất */
  issuingUnit: string;
  /** dd/MM/yyyy */
  createdDate: string;
  /** dd/MM/yyyy */
  requestDate: string;
  status: string;
  warehouse: string;
  description: string;
  /** Tiến độ xuất (%) */
  progress: number;
  /** Xuất chuyển kho: phiếu SAP (OWTQ) / phiếu đề nghị tạo trên Tem-in (mã = id) */
  source?: "SAP" | "TEMIN" | "PLANNING";
  /** Xuất chuyển kho: id phiếu ở bảng chung material_requisitions */
  requisitionId?: number;
  /** Phiếu SAP: docEntry OWTQ — dùng đóng phiếu bên SAP */
  docEntry?: number;
  /** Xuất chuyển kho: người phê duyệt + thời điểm duyệt ("" khi BE không còn giữ) */
  approver?: string;
  approvedAt?: string;
  /** Xuất chuyển kho: tổng SL yêu cầu của phiếu (OWTQ totalQuantity) */
  requiredQty?: number;
  /** Xuất chuyển kho: SL / số thùng đã scan (summary) — undefined khi chưa tải */
  scannedQty?: number;
  scannedBoxes?: number;
  /** Số lần xuất (phiên) của phiếu */
  sessionCount?: number;
}

/** GET /warehouse-transfer-details/summary/{requestCode} */
export interface TransferDetailSummary {
  requestCode: string;
  /** SAP / WMS */
  source?: string | null;
  /** Số thùng đã scan của phiếu */
  numberOfRecord: number;
  /** Tổng SL đã scan của phiếu */
  totalQuantity: number;
}

/** Tiến độ xuất 1 phiếu — GET /material-requisitions/progress (SL đã xuất: mỗi mã tối đa = SL yêu cầu) */
export interface RequisitionProgress {
  id: number;
  requiredQuantity: number;
  exportedQuantity: number;
  boxCount: number;
  sessionCount: number;
}

/** 1 phiên chưa xoá của phiếu, chỉ các dòng của phiếu đó — GET /material-requisitions/{id}/sessions */
export interface RequisitionSession {
  sessionId: number;
  status?: string | null;
  /** getRequisitionSessions đã đổi sang dd/MM/yyyy HH:mm */
  createdAt?: string | null;
  createdBy?: string | null;
  /** Mã các phiếu xuất chung trong phiên */
  requestCodes: string[];
  /** Đã bỏ mã tách */
  lines: {
    id: number;
    /** Trống = khai báo SL */
    reelId?: string | null;
    sapCode?: string | null;
    quantity?: number | null;
    partNumber?: string | null;
    lot?: string | null;
    manufacturingDate?: string | null;
    expirationDate?: string | null;
    /** null = dữ liệu cũ chưa gắn phiếu */
    materialRequisitionId?: number | null;
    onPallet: boolean;
  }[];
}

/** 1 trang danh sách yêu cầu xuất kho */
export interface ExportRequestListPage {
  rows: ExportRequestListRow[];
  total: number;
}

/** 1 cuộn đang có trong kho của 1 part — dùng gợi ý lấy hàng theo vị trí */
export interface ExportStockReel {
  reelId: string;
  partId: string;
  partNumber: string;
  availableQty: number;
  lot: string;
  location: string;
  /** id vị trí — tra kho (khu vực) chứa vị trí */
  locationId: number;
  /** Ngày nhận (epoch giây) — sắp FIFO */
  receivedAt: number;
  /** dd/MM/yyyy */
  receivedDate: string;
  /** dd/MM/yyyy */
  expirationDate: string;
}

/** Kho (khu vực) chứa 1 vị trí — theo dashboard Tổng hợp kho */
export interface ExportWarehouseArea {
  /** Mã khu vực (vd RD-LED-05) */
  areaCode: string;
  /** Tên kho (vd Kho Nganh DTTD) */
  areaName: string;
}

/**
 * Bảng map cố định mã kho SAP (/api/owhs whsCode) → mã area WMS (/api/location/area areaName),
 * đối chiếu theo tên kho / thủ kho. Mã không có ở đây → chưa có area tương ứng.
 */
const SAP_WHS_AREA: Record<string, string> = {
  "01": "RD-Warehouse", // Kho linh kiện điện tử ↔ Kho LKDT - C Ngọc Anh
  "02": "RD-LED-02", // Kho vật tư LED (Chị Hà) ↔ Kho C Ha
  "03": "RD-LED-03", // Kho vật tư TBCS
  "05": "RD-LED-05", // Kho ngành ĐTTĐ
  "11": "RD-LED-11", // Kho ngành CNPT
  "12": "RD-LED-12", // Kho vật tư Smart (Sỹ Hải) ↔ Kho A Hai
  "17": "RD-LED-17", // Kho vật tư SKD ↔ Kho C Huong-SKD
  "18": "RD-TT-18", // Kho trung tâm RD ↔ Kho TT R&D
  "19": "RD-LED-19", // Kho LKDT thủ công
  "20": "RD-LED-20", // Kho xuất khẩu ↔ Kho vật tư Xuất khẩu
};

/** Danh sách kho SAP dự phòng (whsCode → whsName) khi GET /api/owhs lỗi */
const SAP_WHS_FALLBACK: Array<[string, string]> = [
  ["01", "Kho linh kiện điện tử"],
  ["02", "Kho vật tư LED"],
  ["03", "Kho vật tư TBCS"],
  ["04", "Kho vật tư CLC"],
  ["05", "Kho ngành ĐTTĐ"],
  ["06", "Kho ngành LRSP LED 1"],
  ["07", "Kho ngành SMART"],
  ["08", "Kho ngành LED2"],
  ["09", "Kho thành phẩm công ty"],
  ["10", "Kho cơ khí xưởng"],
  ["11", "Kho ngành CNPT"],
  ["12", "Kho vật tư Smart"],
  ["13", "Kho ngành CNPT 2"],
  ["14", "Kho chị Hòa 2"],
  ["15", "Kho Pilot TTRD"],
  ["16", "Ngành LR Compact"],
  ["17", "Kho vật tư SKD"],
  ["18", "Kho trung tâm RD"],
  ["19", "Kho LKDT thủ công"],
  ["20", "Kho xuất khẩu"],
  ["23", "Kho nhập tận dụng"],
  ["24", "Kho đi đường"],
  ["25", "Kho bảo hành"],
  ["26", "Kho sửa chữa"],
  ["27", "Kho xuất khẩu 02"],
  ["IQC", "IQC"],
];

/** Mã kho SAP → mã area WMS theo bảng map ("01" → "RD-Warehouse"), không có → "" */
export function sapWhsAreaCode(whsCode: string | null | undefined): string {
  return SAP_WHS_AREA[(whsCode ?? "").trim().toUpperCase()] ?? "";
}

/**
 * Nhãn kho SAP dùng chung danh sách + chi tiết: "01 - Kho linh kiện điện tử · RD-Warehouse"
 * (không có tên SAP → giữ mã; không có area → bỏ phần area).
 */
export function sapWhsLabel(
  whsCode: string | null | undefined,
  names: Map<string, string>,
): string {
  const c = (whsCode ?? "").trim();
  if (!c) {
    return "";
  }
  const name = names.get(c.toLowerCase());
  const area = sapWhsAreaCode(c);
  return [name ? `${c} - ${name}` : c, area].filter(Boolean).join(" · ");
}

/** Tra kho theo vị trí: theo locationId và theo tên vị trí (chữ thường) */
export interface ExportLocationAreaIndex {
  byId: Record<string, ExportWarehouseArea>;
  byName: Record<string, ExportWarehouseArea>;
  builtAt: number;
}

/** Bảng vị trí → kho ít thay đổi: cache phiên 6 giờ */
const AREA_INDEX_TTL_MS = 6 * 60 * 60 * 1000;
const AREA_INDEX_KEY = "warehouse-export.location-areas";

/** Tồn kho theo part (gợi ý lấy hàng) + thời điểm tra */
export interface ExportStockResult {
  rows: ExportStockReel[];
  /** epoch ms lúc tra từ API */
  fetchedAt: number;
  /** Lấy từ cache (không gọi API) */
  fromCache: boolean;
}

/** 1 vị trí đang có 1 mã vật tư SAP (Xuất chuyển kho) */
export interface ExportSapLocation {
  areaCode: string;
  areaName: string;
  location: string;
  locationId: number;
  qty: number;
  reels: number;
}

export interface ExportSapLocationResult {
  locations: ExportSapLocation[];
  /** epoch ms lúc tra API */
  fetchedAt: number;
  fromCache: boolean;
  /** Số kho tra lỗi (kết quả có thể thiếu) */
  failedAreas: number;
}

/**
 * Bảng mã SAP → vị trí (mọi kho) — dựng 1 lần / phiên, nén khi lưu sessionStorage:
 * byCode[code] = [[chỉ số kho, locationName, locationId, SL, số cuộn], ...]
 */
interface SapLocationIndex {
  fetchedAt: number;
  failedAreas: number;
  areas: ExportWarehouseArea[];
  byCode: Record<string, Array<[number, string, number, number, number]>>;
}

const SAP_LOCATION_INDEX_KEY = "warehouse-export.sap-location-index";
/** Số kho tải song song khi dựng bảng mã SAP → vị trí */
const SAP_LOCATION_CONCURRENCY = 4;
/** Bấm tra lại liên tục: bảng mới dựng trong khoảng này thì dùng luôn, không gọi lại */
const SAP_LOCATION_MIN_REFRESH_MS = 60 * 1000;
/** previewLimit đủ lớn để 1 kho trả hết mọi mã (kho lớn nhất ~4.000 mã) */
const SAP_LOCATION_PREVIEW_LIMIT = 100000;

/** Cache tồn kho theo part trong phiên: hết hạn sau 15 phút / bấm Tải lại */
const STOCK_CACHE_TTL_MS = 15 * 60 * 1000;
const STOCK_CACHE_PREFIX = "warehouse-export.stock.";

/** Gợi ý lấy hàng: số dòng mỗi trang / số trang tối đa khi tra tồn kho theo part */
const STOCK_PAGE_SIZE = 500;
const STOCK_MAX_PAGES = 4;

@Injectable({ providedIn: "root" })
export class WarehouseExportService {
  /**
   * Cache danh sách theo "mode:tab" (Xuất chuyển kho / Khuyến nghị × tab) + tab đang mở,
   * số phiên đang xử lý — quay lại tab / trang không gọi lại API, chỉ tải lại khi Làm mới.
   */
  readonly listCache = new Map<
    string,
    { pageIndex: number; pageSize: number; total: number; rows: unknown[] }
  >();
  readonly lastListTab = new Map<string, string>();
  processingCountCache: number | null = null;
  /** docEntry đã đóng bên SAP trong lần mở trang này */
  private readonly sapClosedDocs = new Set<number>();

  private readonly mockRequests: ExportRequest[] = [
    {
      code: "YC2026100601",
      items: [
        {
          materialCode: "00058932",
          location: "A1-02-03",
          materialName: "Bu lông inox M8×40",
          requiredQty: 150,
          scannedQty: 0,
          warehouseCode: "02",
        },
        {
          materialCode: "00048945",
          location: "A1-02-04",
          materialName: "Vòng đệm phẳng M8",
          requiredQty: 300,
          scannedQty: 0,
          warehouseCode: "02",
        },
        {
          materialCode: "00002871",
          location: "B2-01-01",
          materialName: "Dây cáp điện 3×2.5mm",
          requiredQty: 120,
          scannedQty: 0,
          warehouseCode: "02",
        },
      ],
    },
    {
      code: "YC2026100602",
      items: [
        {
          materialCode: "00020081",
          location: "C1-05-02",
          materialName: "Thân nhôm máng M16-1.2m",
          requiredQty: 4000,
          scannedQty: 0,
          warehouseCode: "02",
        },
      ],
    },
  ];

  private readonly mockHistory: ExportHistoryRecord[] = this.buildMockHistory();

  /** Cache bảng vị trí → kho (bộ nhớ + sessionStorage) */
  private areaIndex: ExportLocationAreaIndex | null = null;
  private areaIndex$: Observable<ExportLocationAreaIndex> | null = null;

  /** Xuất chuyển kho — phiếu đang xử lý / đã xuất mẫu. TODO: thay bằng API (DB bên mình) */
  private readonly mockTrackingList: ExportRequestListRow[] = [
    {
      code: "124456",
      proposer: "Chị Ngọc Anh",
      receivingUnit: "PX Led - Ngành Điện tử tự động",
      issuingUnit: "01 - Kho linh kiện điện tử",
      createdDate: "12/10/2026",
      requestDate: "12/10/2026",
      status: "Đang scan",
      warehouse: "05 - Kho ngành ĐTTĐ",
      description: "",
      progress: 62,
    },
    {
      code: "124449",
      proposer: "Chị Ngọc Anh",
      receivingUnit: "PX Led - Ngành Điện tử tự động",
      issuingUnit: "01 - Kho linh kiện điện tử",
      createdDate: "12/10/2026",
      requestDate: "12/10/2026",
      status: "Đã gửi",
      warehouse: "05 - Kho ngành ĐTTĐ",
      description: "",
      progress: 100,
    },
    {
      code: "124431",
      proposer: "",
      receivingUnit: "",
      issuingUnit: "27 - Kho xuất khẩu 02",
      createdDate: "11/10/2026",
      requestDate: "11/10/2026",
      status: "Đang scan",
      warehouse: "08 - Kho ngành LED2",
      description: "",
      progress: 15,
    },
    {
      code: "124402",
      proposer: "Chị Ngọc Anh",
      receivingUnit: "PX Led - Ngành Điện tử tự động",
      issuingUnit: "01 - Kho linh kiện điện tử",
      createdDate: "10/10/2026",
      requestDate: "10/10/2026",
      status: "Đã xuất",
      warehouse: "05 - Kho ngành ĐTTĐ",
      description: "",
      progress: 100,
    },
    {
      code: "124388",
      proposer: "",
      receivingUnit: "",
      issuingUnit: "19 - Kho LKDT thủ công",
      createdDate: "09/10/2026",
      requestDate: "09/10/2026",
      status: "Đã xuất",
      warehouse: "IQC - IQC",
      description: "",
      progress: 100,
    },
  ];

  /** Tên kho SAP (GET /api/owhs) — dùng chung trong phiên */
  private sapWarehouseNames$: Observable<Map<string, string>> | null = null;
  /** Bảng chung đề nghị lĩnh (Đề nghị lĩnh / Phê duyệt / Xuất chuyển kho) */
  private readonly requisitionUrl = `${environment.baseInTemApiUrl}/material-requisitions`;
  /** Danh sách kho (GET /api/location/area) — dùng chung trong phiên */
  private warehouseAreas$: Observable<ExportWarehouseArea[]> | null = null;
  /** Bảng mã SAP → vị trí (mọi kho) + lần tải đang chạy (nhiều mã gọi cùng lúc chỉ tải 1 lần) */
  private sapLocationIndex: SapLocationIndex | null = null;
  private sapLocationIndex$: Observable<SapLocationIndex> | null = null;

  /** Cache tồn kho theo part (key = partNumber chữ thường) — kèm sessionStorage */
  private readonly stockCache = new Map<
    string,
    { fetchedAt: number; rows: ExportStockReel[] }
  >();

  constructor(
    private http: HttpClient,
    private listMaterialService: ListMaterialService,
    private palletMngtService: PalletMngtService,
    private applicationConfigService: ApplicationConfigService,
    private authServer: AuthServerProvider,
    private httpBackend: HttpBackend,
  ) {}

  /**
   * Tra yêu cầu chuyển kho theo mã ở bảng chung (Tem-in = id, SAP = docEntry) — null nếu không có.
   * Dùng khi chỉ có mã; có id phiếu thì gọi getRequisitionRequest.
   */
  getRequest(code: string): Observable<ExportRequest | null> {
    const key = code.trim().toLowerCase();
    const mock = this.mockRequests.find((r) => r.code.toLowerCase() === key);
    if (mock) {
      return of({
        ...mock,
        items: mock.items.map((i) => ({ ...i, scannedQty: 0 })),
      }).pipe(delay(150));
    }
    return this.findTeminRequisition(code).pipe(
      switchMap((temin) => (temin ? of(temin) : this.findSapRequisition(code))),
      switchMap((d) =>
        d?.id == null ? of(null) : this.getRequisitionRequest(d.id),
      ),
    );
  }

  /** Phiếu bảng chung theo id → yêu cầu xuất (GET /material-requisitions/{id}/full) */
  getRequisitionRequest(id: number): Observable<ExportRequest | null> {
    return this.http
      .get<RequisitionDto | null>(`${this.requisitionUrl}/${id}/full`)
      .pipe(
        map((d) => (d?.id != null ? this.toRequisitionRequest(d) : null)),
        catchError((err: HttpErrorResponse) =>
          err.status === 404 ? of(null) : throwError(() => err),
        ),
      );
  }

  /** Thêm vật tư phát sinh vào phiếu → phiếu sau khi lưu */
  addExtraItem(
    id: number,
    item: {
      code: string;
      name: string;
      partNumber: string;
      uom: string;
      qty: number;
    },
    user: string,
  ): Observable<ExportRequest> {
    return this.updateRequisitionItems(id, user, (items, extras) => {
      if (items.some((i) => (i.itemCode ?? "").trim() === item.code)) {
        throw new Error(`Mã ${item.code} đã có trong đề nghị.`);
      }
      return {
        items: [
          ...items,
          {
            itemCode: item.code,
            itemName: item.name || null,
            partNumber: fitParts(item.partNumber),
            uom: item.uom || null,
            quantity: item.qty,
          },
        ],
        extras: [...extras, item.code],
      };
    });
  }

  /** Bỏ vật tư phát sinh khỏi phiếu */
  removeExtraItem(
    id: number,
    code: string,
    user: string,
  ): Observable<ExportRequest> {
    return this.updateRequisitionItems(id, user, (items, extras) => ({
      items: items.filter((i) => (i.itemCode ?? "").trim() !== code),
      extras: extras.filter((c) => c !== code),
    }));
  }

  /**
   * Đổi trạng thái các phiếu của phiên (EXPORTING khi tạo phiên, DONE khi Hoàn thành) —
   * PATCH /material-requisitions/{id} theo id phiếu ở bảng chung. Trả số phiếu lỗi.
   */
  setRequisitionStatus(
    requisitionIds: number[],
    status: (typeof REQUISITION_STATUS)[keyof typeof REQUISITION_STATUS],
    user: string,
  ): Observable<number> {
    const ids = [...new Set(requisitionIds)];
    if (!ids.length) {
      return of(0);
    }
    return from(ids).pipe(
      mergeMap(
        (id) =>
          this.http
            .patch(
              `${this.requisitionUrl}/${id}`,
              {
                id,
                status,
                updatedBy: user,
                updatedAt: new Date().toISOString(),
              },
              { headers: { "Content-Type": "application/merge-patch+json" } },
            )
            .pipe(
              map(() => true),
              catchError(() => of(false)),
            ),
        REQUISITION_ITEM_CONCURRENCY,
      ),
      toArray(),
      map((results) => results.filter((ok) => !ok).length),
    );
  }

  /**
   * Khuyến nghị Planning — tổng hợp WO do BE tính (SL cần / số cuộn & SL đã scan đã ghi nhận):
   * GET /dnlnvl/full?woId= lấy lại sau khi Gửi. Không có → null.
   */
  getPlanningSummary(workOrder: string): Observable<{
    requiredQty: number;
    scannedCount: number;
    scannedQty: number;
  } | null> {
    return this.getDnlnvlFull(workOrder.trim()).pipe(
      map((full) => {
        const s = full?.find(
          (x) =>
            x.requiredQuantity !== null && x.requiredQuantity !== undefined,
        );
        return s
          ? {
              requiredQty: Number(s.requiredQuantity) || 0,
              scannedCount: Number(s.scannedCount) || 0,
              scannedQty: Number(s.scannedQuantity) || 0,
            }
          : null;
      }),
    );
  }

  /**
   * Khuyến nghị Planning theo Work Order: GET {planningSapApiUrl}/dnlnvl/full?woId=.
   * Lấy mọi đề nghị lĩnh chưa bị xoá (kể cả nháp status "0"), cuộn chưa bị xoá (deletedAt null).
   * Mỗi partNumberCode = 1 dòng vật tư; cuộn = thùng được chỉ định (materialName = ReelID,
   * reserveQty = SL). Cuộn trùng giữa các đề nghị chỉ tính 1 lần. Không có WO (404) → null.
   */
  getPlanningRequest(workOrder: string): Observable<ExportRequest | null> {
    const wo = workOrder.trim();
    return this.getDnlnvlFull(wo).pipe(
      map((full) => (full ? this.toPlanningRequest(full, wo) : null)),
    );
  }

  /**
   * Thùng đã lưu trong phiên nhưng không còn tra được trong kho (đã xuất / đã dùng) →
   * dựng lại từ bản ghi warehouse-transfer-details để vẫn hiện ở "Thông tin đã scan".
   * Tồn = 0, vị trí = vị trí chuyển đến đã lưu.
   */
  sessionBoxToScannedBox(b: TransferSessionBox): ExportScannedBox {
    return {
      reelId: b.reelId,
      materialCode: b.sapCode,
      quantity: b.quantity,
      lot: b.lot,
      mfgDate: this.formatInventoryDate(b.manufacturingDate),
      palletCode: "",
      location: b.location,
      inventoryQty: 0,
      expirationDate: this.formatInventoryDate(b.expirationDate),
      inventoryStatus: "Không còn trong kho",
      partNumber: b.partNumber || undefined,
      expirationRaw: b.expirationDate,
      sent: true,
      // Không biết vị trí trước khi xuất — đặt rỗng để không xoá ô vị trí chuyển đến
      sourceLocation: "",
    };
  }

  /**
   * Thông tin 1 thùng trong kho theo ReelID — GET /api/inventory/{reelId}
   * (API scan của Danh sách vật tư). Không có trong kho (404 / rỗng) → null.
   */
  getReelInventory(reelId: string): Observable<ExportReelInventory | null> {
    return this.listMaterialService
      .getInventoryScanById(reelId)
      .pipe(
        map((raw) =>
          raw
            ? this.toReelInventory(raw as unknown as Record<string, unknown>)
            : null,
        ),
      );
  }

  /**
   * Mã thùng (ReelID) trên 1 pallet — GET /api/pallet-mngts/serial-pallet/{serialPallet}
   * (cùng API chi tiết pallet của Quản lý pallet). Pallet không tồn tại (404) → null.
   */
  getPalletReelIds(serialPallet: string): Observable<string[] | null> {
    return this.palletMngtService.getBoxesBySerialPallet(serialPallet).pipe(
      map((boxes) => [
        ...new Set(boxes.map((b) => (b.reelId ?? "").trim()).filter(Boolean)),
      ]),
      catchError((err: unknown) =>
        err instanceof HttpErrorResponse && err.status === 404
          ? of(null)
          : throwError(() => err),
      ),
    );
  }

  /**
   * Cuộn đang có trong kho của 1 part (Available, tồn > 0) — dùng gợi ý lấy hàng theo vị trí.
   * POST /api/inventory (API tìm kiếm của Danh sách vật tư; pageNumber bắt đầu từ 1).
   * Lấy tối đa STOCK_MAX_PAGES trang × STOCK_PAGE_SIZE dòng, các trang sau tải song song.
   * Cache theo phiên (bộ nhớ + sessionStorage, 15 phút): part đã tra trả về ngay;
   * forceRefresh = true (nút Tải lại) → tra lại API.
   */
  getStockByPart(
    partNumber: string,
    forceRefresh = false,
  ): Observable<ExportStockResult> {
    const key = partNumber.trim().toLowerCase();
    const cached = forceRefresh ? null : this.readStockCache(key);
    if (cached) {
      return of({ ...cached, fromCache: true });
    }
    return this.fetchStock({ partNumber }).pipe(
      map((rows: ExportStockReel[]): ExportStockResult => {
        const entry = { fetchedAt: Date.now(), rows };
        this.writeStockCache(key, entry);
        return { ...entry, fromCache: false };
      }),
    );
  }

  /**
   * Vị trí đang có 1 mã vật tư SAP (Xuất chuyển kho) — tra trong bảng mã SAP → vị trí
   * dựng 1 lần cho mọi kho (xem getSapLocationIndex). Tra bao nhiêu mã cũng không gọi thêm API.
   * forceRefresh = true → dựng lại bảng (nhiều mã bấm cùng lúc vẫn chỉ dựng 1 lần).
   */
  getSapLocations(
    sapCode: string,
    forceRefresh = false,
  ): Observable<ExportSapLocationResult> {
    const key = sapCode.trim().toLowerCase();
    const wasCached = !forceRefresh && this.isSapLocationIndexFresh();
    return this.getSapLocationIndex(forceRefresh).pipe(
      map((index) => ({
        fetchedAt: index.fetchedAt,
        failedAreas: index.failedAreas,
        fromCache: wasCached,
        locations: (index.byCode[key] ?? [])
          .map(
            ([
              areaIdx,
              location,
              locationId,
              qty,
              reels,
            ]): ExportSapLocation => ({
              areaCode: index.areas[areaIdx]?.areaCode ?? "",
              areaName: index.areas[areaIdx]?.areaName ?? "",
              location,
              locationId,
              qty,
              reels,
            }),
          )
          .sort(
            (x, y) =>
              x.areaCode.localeCompare(y.areaCode) ||
              x.location.localeCompare(y.location),
          ),
      })),
    );
  }

  /**
   * Bảng vị trí → kho (khu vực), giống dashboard Tổng hợp kho:
   * GET /api/location/area (danh sách kho) → GET
   * /api/inventory/warehouse-summary/area-locations?areaCode=… cho từng kho (song song).
   * Cache theo phiên 6 giờ; nhiều nơi gọi cùng lúc chỉ tải 1 lần.
   */
  getLocationAreaIndex(): Observable<ExportLocationAreaIndex> {
    const fresh = (x: ExportLocationAreaIndex | null): boolean =>
      !!x && Date.now() - x.builtAt < AREA_INDEX_TTL_MS;
    if (this.areaIndex && fresh(this.areaIndex)) {
      return of(this.areaIndex);
    }
    try {
      const raw = sessionStorage.getItem(AREA_INDEX_KEY);
      const stored = raw ? (JSON.parse(raw) as ExportLocationAreaIndex) : null;
      if (stored && fresh(stored)) {
        this.areaIndex = stored;
        return of(stored);
      }
    } catch {
      // bỏ qua — tải lại từ API
    }
    if (!this.areaIndex$) {
      this.areaIndex$ = this.fetchLocationAreaIndex().pipe(
        map((index: ExportLocationAreaIndex): ExportLocationAreaIndex => {
          this.areaIndex = index;
          this.areaIndex$ = null;
          try {
            sessionStorage.setItem(AREA_INDEX_KEY, JSON.stringify(index));
          } catch {
            // đầy quota → chỉ cache bộ nhớ
          }
          return index;
        }),
        catchError((err: unknown) => {
          this.areaIndex$ = null;
          return throwError(() => err);
        }),
        shareReplay(1),
      );
    }
    return this.areaIndex$;
  }

  /**
   * Danh sách yêu cầu xuất kho, phân trang (pageIndex từ 0).
   * - Xuất chuyển kho: GET /material-requisitions (bảng chung: phiếu Tem-in đã duyệt + phiếu SAP
   *   đã tích chọn; Chờ xuất / Đang xuất / Hoàn thành), mới nhất trước. Phiếu SAP khác tra qua ô nhập mã.
   * - Xuất kho khuyến nghị: GET {planningSapApiUrl}/planning-work-orders?page=&size= (page từ 0).
   */
  getExportRequestList(
    search: string,
    pageIndex: number,
    pageSize: number,
    kind: "request" | "planning" = "request",
    /**
     * Xuất chuyển kho: ô lọc header (docEntry, docDate, docDueDate, filler, toWhsCode, uPurNvGiao,
     * uPurNvNhan, approver, status, source, remark) → Criteria của bảng chung. Ô trống không gửi; ngày dạng yyyy-MM-dd.
     */
    filters: Record<string, string> = {},
    /** Nguồn phiếu bảng chung cần lấy (source.in) — không truyền = mọi nguồn */
    sources?: string[],
  ): Observable<ExportRequestListPage> {
    if (kind === "request") {
      // Chỉ phiếu trong bảng chung (Tem-in đã duyệt + phiếu SAP đã tích chọn) — không tải cả OWTQ
      return forkJoin([
        this.getRequisitionPage(pageIndex, pageSize, filters, sources),
        this.getSapWarehouseNames(),
      ]).pipe(
        map(([page, names]) => ({
          rows: page.rows.map((d) => this.toRequisitionRow(d, names)),
          total: page.total,
        })),
      );
    }
    return this.http
      .get<PlanningWorkOrderPageDto>(
        `${environment.planningSapApiUrl}/planning-work-orders`,
        { params: { page: pageIndex, size: pageSize } },
      )
      .pipe(
        map((page) => ({
          rows: (page.content ?? [])
            .filter((wo): wo is PlanningWorkOrderDto => !!wo?.woId)
            .map((wo) => this.toWorkOrderRow(wo)),
          total: page.totalElements ?? 0,
        })),
      );
  }

  /**
   * Xuất chuyển kho — tab "Đang xử lý" / "Đã xuất": phiếu đã có dữ liệu scan lưu bên mình
   * (không phải SAP), phân trang (pageIndex từ 0).
   * TODO: chưa có API — đang trả dữ liệu mẫu; thay bằng API danh sách phiếu theo trạng thái.
   */
  getExportTrackingList(
    status: "processing" | "exported",
    pageIndex: number,
    pageSize: number,
  ): Observable<ExportRequestListPage> {
    const rows = this.mockTrackingList.filter((r) =>
      status === "exported"
        ? r.progress >= 100 && r.status === "Đã xuất"
        : r.status !== "Đã xuất",
    );
    return of({
      rows: rows
        .slice(pageIndex * pageSize, pageIndex * pageSize + pageSize)
        .map((r) => ({ ...r })),
      total: rows.length,
    }).pipe(delay(200));
  }

  /**
   * Tra 1 yêu cầu xuất theo mã — dùng cho ô nhập mã → Enter → chip ở trang danh sách.
   * null nếu không tìm thấy.
   * - Xuất chuyển kho: GET {planningSapApiUrl}/owtq/{docEntry}.
   * - Xuất kho khuyến nghị: GET {planningSapApiUrl}/dnlnvl/full?woId= (lấy workOrder).
   */
  findExportRequestByCode(
    code: string,
    kind: "request" | "planning" = "request",
  ): Observable<ExportRequestListRow | null> {
    if (kind === "request") {
      return forkJoin([this.getOwtq(code), this.getSapWarehouseNames()]).pipe(
        map(([dto, names]) => (dto ? this.toOwtqRow(dto, names) : null)),
      );
    }
    return this.getDnlnvlFull(code.trim()).pipe(
      map((full) => {
        const wo = full?.find((x) => x.workOrder?.woId)?.workOrder;
        return wo ? this.toWorkOrderRow(wo) : null;
      }),
    );
  }

  /**
   * Xuất chuyển kho — tạo phiên từ các phiếu đã tích (POST /warehouse-transfer-sessions,
   * materialRequisitionIds = id phiếu ở bảng chung). Trả về id phiên.
   */
  createTransferSession(
    requisitionIds: number[],
    user: string,
    note = "",
  ): Observable<number> {
    const now = new Date().toISOString();
    return this.http
      .post<WarehouseTransferSessionDto | WarehouseTransferSessionDetailDto>(
        // `${environment.testApiUrl}/warehouse-transfer-sessions`,
        `${environment.baseInTemApiUrl}/warehouse-transfer-sessions`,
        {
          status: "new",
          note,
          createdAt: now,
          createdBy: user,
          updatedAt: now,
          updatedBy: user,
          deletedAt: null,
          deletedBy: null,
          materialRequisitionIds: requisitionIds,
        },
      )
      .pipe(
        map((res) => {
          const id =
            (res as WarehouseTransferSessionDetailDto)?.session?.id ??
            (res as WarehouseTransferSessionDto)?.id;
          if (id == null) {
            throw new Error("Không nhận được id phiên xuất chuyển kho.");
          }
          return id;
        }),
      );
  }

  /**
   * Lưu 1 thùng đã scan vào phiên — POST {testApiUrl}/warehouse-transfer-details.
   * Thông tin thùng lấy từ bản ghi /api/inventory (cùng tên trường); SL xuất = quantityOverride.
   * Trả về id bản ghi vừa tạo (null nếu BE không trả).
   */
  saveTransferDetail(
    sessionId: number,
    box: ExportScannedBox,
    /** Phiếu + dòng vật tư (bảng chung) mà thùng được phân vào */
    link: {
      materialRequisitionId?: number;
      materialRequisitionItemId?: number;
      lineNum?: number;
    },
    user: string,
    /** Trường bổ sung (vd parentMaterialIdentifier của mã tách) */
    extra: Record<string, unknown> = {},
  ): Observable<number | null> {
    const raw = box.inventoryRaw ?? {};
    const str = (key: string): string | null => {
      const v = raw[key];
      return v === null || v === undefined || String(v).trim() === ""
        ? null
        : String(v).trim();
    };
    const sameName = Object.fromEntries(
      TRANSFER_DETAIL_RAW_FIELDS.map((key) => [key, str(key)]),
    );
    const now = new Date().toISOString();
    return (
      this.http
        // .post(`${environment.testApiUrl}/warehouse-transfer-details`, {
        .post(`${environment.baseInTemApiUrl}/warehouse-transfer-details`, {
          ...sameName,
          lineNum: link.lineNum ?? 0,
          materialRequisitionId: link.materialRequisitionId ?? null,
          materialRequisitionItemId: link.materialRequisitionItemId ?? null,
          reelId: box.reelId,
          partNumber: str("partNumber") ?? box.partNumber ?? null,
          vendor: str("vendor") ?? str("vendorName"),
          lot: box.lot || str("lotNumber"),
          initialQuantity: Number(raw["initialQuantity"]) || 0,
          quantityOverride: box.quantity,
          locationOverride: box.location || null,
          expirationDate: str("expirationDate") ?? box.expirationRaw ?? null,
          manufacturingDate: str("manufacturingDate"),
          sapCode: box.materialCode || null,
          // Giữ nguyên status của bản ghi tồn kho (3 / 6 / 19) — không ghi giá trị riêng
          status: str("status"),
          createdBy: user,
          createdAt: now,
          updatedBy: user,
          updatedAt: now,
          panaSendStatus: false,
          sapSendStatus: false,
          warehouseTransferSessionId: sessionId,
          warehouseTransferSession: { id: sessionId },
          ...extra,
        })
        .pipe(
          map((res) => {
            const id = Number((res as { id?: unknown } | null)?.id);
            return Number.isFinite(id) ? id : null;
          }),
        )
    );
  }

  /**
   * Lưu 1 thùng khai báo SL (hàng không có QR) vào phiên — POST /warehouse-transfer-details
   * với reelId trống (userData1-3 = "NO" như quy tắc chung). Các thùng cùng 1 lần khai báo
   * có chung createdAt. SL tính vào summary của phiếu như thùng scan.
   * Trả về id bản ghi (null nếu BE không trả).
   */
  saveTransferDeclare(
    sessionId: number,
    declare: {
      materialRequisitionId: number | null;
      materialRequisitionItemId: number | null;
      lineNum: number | null;
      materialCode: string;
      materialName: string;
      quantity: number;
      /** Thời điểm khai báo (ISO) — dùng chung cho mọi thùng của 1 lần khai */
      at: string;
      /** Ghi chú → cột comments (varchar 50) */
      note: string;
      /** Lô → cột lot */
      lot: string;
      /** Ngày sản xuất → cột manufacturingDate (epoch giây, cùng dạng bản ghi tồn kho) */
      manufacturingDate: string | null;
    },
    user: string,
  ): Observable<number | null> {
    return this.http
      .post(`${environment.baseInTemApiUrl}/warehouse-transfer-details`, {
        reelId: null,
        lineNum: declare.lineNum ?? 0,
        materialRequisitionId: declare.materialRequisitionId,
        materialRequisitionItemId: declare.materialRequisitionItemId,
        sapCode: declare.materialCode || null,
        spMaterialName: declare.materialName.slice(0, 255) || null,
        lot: declare.lot.trim() || null,
        manufacturingDate: declare.manufacturingDate,
        initialQuantity: declare.quantity,
        quantityOverride: declare.quantity,
        userData1: "NO",
        userData2: "NO",
        userData3: "NO",
        comments: declare.note.slice(0, 50) || null,
        createdBy: user,
        createdAt: declare.at,
        updatedBy: user,
        updatedAt: declare.at,
        panaSendStatus: false,
        sapSendStatus: false,
        warehouseTransferSessionId: sessionId,
        warehouseTransferSession: { id: sessionId },
      })
      .pipe(
        map((res) => {
          const id = Number((res as { id?: unknown } | null)?.id);
          return Number.isFinite(id) ? id : null;
        }),
      );
  }

  /**
   * SL / số thùng đã scan của 1 phiếu (gộp mọi phiên) —
   * GET /warehouse-transfer-details/summary/{requestCode}. Lỗi / không có / khác nguồn → null.
   */
  getTransferDetailSummary(
    requestCode: string,
    source?: "SAP" | "TEMIN" | "PLANNING",
  ): Observable<TransferDetailSummary | null> {
    return this.http
      .get<TransferDetailSummary | null>(
        `${environment.baseInTemApiUrl}/warehouse-transfer-details/summary/${encodeURIComponent(requestCode)}`,
      )
      .pipe(
        map((s) => (s && sameSource(s.source, source) ? s : null)),
        catchError(() => of(null)),
      );
  }

  /** Lưu pallet đã scan vào phiên — POST /scan-pallets → id bản ghi (BE không trả → null) */
  saveScanPallet(
    serialPallet: string,
    businessSourceId: number,
  ): Observable<number | null> {
    const body: ScanPalletDto = {
      serialPallet,
      businessSourceId,
      businessType: SCAN_PALLET_BUSINESS_TYPE.transfer,
    };
    return this.http
      .post<ScanPalletDto | null>(
        `${environment.baseInTemApiUrl}/scan-pallets`,
        body,
      )
      .pipe(map((res): number | null => res?.id ?? null));
  }

  /** id bản ghi scan-pallets của pallet trong phiên (chi tiết phiên chưa trả id) — GET /scan-pallets */
  findScanPalletId(
    serialPallet: string,
    businessSourceId: number,
  ): Observable<number | null> {
    const key = serialPallet.trim().toLowerCase();
    return this.http
      .get<
        ScanPalletDto[] | null
      >(`${environment.baseInTemApiUrl}/scan-pallets`)
      .pipe(
        map((list): number | null => {
          const found = (list ?? []).filter(
            (p) =>
              (p.serialPallet ?? "").trim().toLowerCase() === key &&
              p.businessSourceId === businessSourceId &&
              p.businessType === SCAN_PALLET_BUSINESS_TYPE.transfer,
          );
          return found.length ? (found[found.length - 1].id ?? null) : null;
        }),
      );
  }

  /** Xoá pallet khỏi phiên — DELETE /scan-pallets/{id} */
  deleteScanPallet(id: number): Observable<void> {
    return this.http
      .delete(`${environment.baseInTemApiUrl}/scan-pallets/${id}`)
      .pipe(map(() => undefined));
  }

  /** Xoá 1 thùng khỏi phiên — DELETE /warehouse-transfer-details/{id} */
  deleteTransferDetail(id: number): Observable<void> {
    return this.http
      .delete(`${environment.baseInTemApiUrl}/warehouse-transfer-details/${id}`)
      .pipe(map(() => undefined));
  }

  /** Danh sách kho (khu vực) — GET /api/location/area (1 lần / phiên) */
  /**
   * Hoàn thành đề nghị: phiếu SAP đóng bên SAP trước, thành công mới đổi DONE ở bảng chung;
   * phiếu Tem-in / Planning chỉ đổi DONE. Trả về lỗi của từng phiếu (rỗng = xong hết).
   */
  completeRequisitions(
    list: RequisitionToComplete[],
    user: string,
  ): Observable<string[]> {
    return from(list).pipe(
      concatMap((r) => {
        const id = r.requisitionId;
        if (id == null) {
          return of(`${r.code}: phiếu chưa có trong danh sách đề nghị`);
        }
        return this.closeSapRequest(r).pipe(
          switchMap((error) =>
            error
              ? of(`${r.code}: ${error}`)
              : this.setRequisitionStatus(
                  [id],
                  REQUISITION_STATUS.DONE,
                  user,
                ).pipe(
                  map((failed) =>
                    failed ? `${r.code}: chưa đổi được trạng thái` : "",
                  ),
                ),
          ),
        );
      }),
      toArray(),
      map((errors) => errors.filter(Boolean)),
    );
  }

  /** Các phiếu đã hoàn thành trong số id truyền vào (trạng thái mới nhất ở BE) */
  getDoneRequisitionCodes(ids: number[]): Observable<string[]> {
    return this.queryRequisitions({
      "id.in": ids.join(","),
      "status.equals": REQUISITION_STATUS.DONE,
    }).pipe(map((rows) => rows.map((d) => requisitionCode(d))));
  }

  getWarehouseAreaList(): Observable<ExportWarehouseArea[]> {
    return this.getWarehouseAreas();
  }

  /** Tên kho SAP theo mã — GET /api/owhs (1 lần / phiên) */
  getSapWarehouseNameMap(): Observable<Map<string, string>> {
    return this.getSapWarehouseNames();
  }

  /** Tiến độ xuất của nhiều phiếu trong 1 request */
  getRequisitionProgress(ids: number[]): Observable<RequisitionProgress[]> {
    return this.http.get<RequisitionProgress[]>(
      `${this.requisitionUrl}/progress`,
      { params: { ids: ids.join(",") } },
    );
  }

  /** Các phiên của 1 phiếu (cũ nhất trước) kèm dòng đã xuất, trong 1 request */
  getRequisitionSessions(id: number): Observable<RequisitionSession[]> {
    return this.http
      .get<RequisitionSession[]>(`${this.requisitionUrl}/${id}/sessions`)
      .pipe(
        map((list) =>
          list.map((s) => ({
            ...s,
            createdAt: this.formatDateTime(s.createdAt),
          })),
        ),
      );
  }

  /**
   * SL đã xuất của 1 phiếu ở các phiên khác (không tính phiên đang mở): thùng scan + khai báo SL
   * có materialRequisitionId = phiếu. Dùng khi summary BE chưa có dữ liệu.
   */
  getPriorTransferTotals(
    requisitionId: number,
    excludeSessionId?: number,
  ): Observable<TransferPriorTotals> {
    return this.getRequisitionSessions(requisitionId).pipe(
      map((sessions) => {
        const totals: TransferPriorTotals = {
          qty: 0,
          boxes: 0,
          items: new Map(),
          reels: new Map(),
          lines: [],
        };
        const dmy = (value: unknown): string =>
          toLabelDate(value).split("-").reverse().join("/");
        for (const s of sessions) {
          if (s.sessionId === excludeSessionId) {
            continue;
          }
          for (const l of s.lines) {
            if (l.materialRequisitionId !== requisitionId) {
              continue;
            }
            const code = (l.sapCode ?? "").trim();
            const qty = Number(l.quantity) || 0;
            const cur = totals.items.get(code) ?? { qty: 0, boxes: 0 };
            cur.qty += qty;
            cur.boxes += 1;
            totals.items.set(code, cur);
            totals.qty += qty;
            totals.boxes += 1;
            const reelId = (l.reelId ?? "").trim();
            totals.lines.push({
              id: l.id,
              sessionId: s.sessionId,
              reelId,
              materialCode: code,
              quantity: qty,
              partNumber: (l.partNumber ?? "").trim(),
              lot: (l.lot ?? "").trim(),
              mfgDate: dmy(l.manufacturingDate),
              expirationDate: dmy(l.expirationDate),
            });
            if (reelId) {
              totals.reels.set(reelId.toLowerCase(), {
                sessionId: s.sessionId,
                detailId: l.id,
              });
            }
          }
        }
        return totals;
      }),
    );
  }

  /** Tab Đang xử lý: danh sách phiên, phân trang (pageIndex từ 0) — GET /warehouse-transfer-sessions */
  getTransferSessionList(
    pageIndex: number,
    pageSize: number,
    /** Lọc theo header (tên param → giá trị); giá trị rỗng không gửi */
    filters: Record<string, string> = {},
  ): Observable<TransferSessionPage> {
    const params: Record<string, string | number | boolean> = {
      page: pageIndex,
      size: pageSize,
      // Bỏ phiên đã xoá mềm ngay ở BE để phân trang / tổng số đúng
      "deletedAt.specified": false,
      ...toSessionCriteria(filters),
    };
    return this.http
      .get<WarehouseTransferSessionPageDto>(
        `${environment.baseInTemApiUrl}/warehouse-transfer-sessions`,
        // `${environment.testApiUrl}/warehouse-transfer-sessions`,
        { params },
      )
      .pipe(
        map((res) => {
          const list = Array.isArray(res) ? res : (res?.content ?? []);
          return {
            rows: list
              .filter((s) => s?.id != null && !s.deletedAt)
              .map((s) => this.toSessionRow(s)),
            total: Array.isArray(res) ? null : (res?.totalElements ?? null),
          };
        }),
      );
  }

  /**
   * Cập nhật phiên — PUT /warehouse-transfer-sessions/{id}: gửi lại bản ghi phiên + các thay đổi
   * (trạng thái, hoặc deletedAt/deletedBy để xoá mềm), kèm updatedAt/updatedBy.
   */
  updateTransferSession(
    session: WarehouseTransferSessionDto,
    changes: Partial<WarehouseTransferSessionDto>,
    user: string,
  ): Observable<WarehouseTransferSessionDto> {
    const body: WarehouseTransferSessionDto = {
      ...session,
      ...changes,
      updatedAt: new Date().toISOString(),
      updatedBy: user,
    };
    return this.http
      .put<WarehouseTransferSessionDto | null>(
        `${environment.baseInTemApiUrl}/warehouse-transfer-sessions/${session.id}`,
        body,
      )
      .pipe(map((res) => (res?.id != null ? res : body)));
  }

  /** Chi tiết phiên: các phiếu (bảng chung) + các thùng đã scan (GET /warehouse-transfer-sessions/{id}/detail) */
  getTransferSessionDetail(
    sessionId: number,
  ): Observable<WarehouseTransferSessionDetail> {
    return this.http
      .get<WarehouseTransferSessionDetailDto>(
        `${environment.baseInTemApiUrl}/warehouse-transfer-sessions/${sessionId}/detail`,
        // `${environment.testApiUrl}/warehouse-transfer-sessions/${sessionId}/detail`,
      )
      .pipe(
        map((dto): WarehouseTransferSessionDetail => {
          const requisitions = (dto.materialRequisitions ?? []).filter(
            (d): d is RequisitionDto => d?.id != null,
          );
          const codes = new Map(
            requisitions.map((d) => [d.id as number, requisitionCode(d)]),
          );
          const codeOfRequisition = (id?: number | null): string =>
            id != null ? (codes.get(id) ?? "") : "";
          return {
            sessionId: dto.session?.id ?? sessionId,
            session: dto.session ?? null,
            status: dto.session?.status ?? "",
            note: dto.session?.note ?? "",
            requestCodes: [...new Set(codes.values())],
            requests: requisitions.map((d) => this.toRequisitionRequest(d)),
            // Mã tách (có thùng cha / SL xuất đúng bằng 0) chỉ để tham chiếu — không khôi phục thành thùng xuất
            reelIds: [
              ...new Set(
                (dto.details ?? [])
                  .filter(
                    (d) =>
                      !parentReelOf(d ?? {}) &&
                      // quantityOverride null = thùng chưa lưu SL riêng (vẫn là thùng xuất); chỉ đúng 0 mới là mã tách
                      d?.quantityOverride !== 0,
                  )
                  .map((d) => (d?.reelId ?? "").trim())
                  .filter(Boolean),
              ),
            ],
            boxes: (dto.details ?? [])
              .map(
                (d): TransferSessionBox => ({
                  id: d?.id ?? null,
                  reelId: (d?.reelId ?? "").trim(),
                  quantity: Number(d?.quantityOverride) || 0,
                  location: (d?.locationOverride ?? "").trim(),
                  lot: (d?.lot ?? "").trim(),
                  partNumber: (d?.partNumber ?? "").trim(),
                  sapCode: (d?.sapCode ?? "").trim(),
                  expirationDate: (d?.expirationDate ?? "").trim(),
                  manufacturingDate: (d?.manufacturingDate ?? "").trim(),
                  initialQuantity: Number(d?.initialQuantity) || 0,
                  parentReelId: parentReelOf(d ?? {}),
                  requisitionId: d?.materialRequisitionId ?? null,
                }),
              )
              .filter((d) => !!d.reelId),
            pallets: (dto.scannedPallets ?? [])
              .map(
                (p): TransferSessionPallet => ({
                  id: p?.id ?? null,
                  palletCode: (p?.serialPallet ?? "").trim(),
                  reelIds: (p?.boxes ?? [])
                    .map((b) => (b?.reelId ?? "").trim())
                    .filter(Boolean),
                }),
              )
              .filter((p) => !!p.palletCode),
            declares: (dto.details ?? [])
              .filter(
                (d): d is WarehouseTransferDetailDto =>
                  !!d && !(d.reelId ?? "").trim(),
              )
              .map(
                (d): TransferSessionDeclare => ({
                  id: d.id ?? null,
                  materialRequisitionId: d.materialRequisitionId ?? null,
                  requestCode: codeOfRequisition(d.materialRequisitionId),
                  lineNum: d.lineNum ?? null,
                  materialCode: (d.sapCode ?? "").trim(),
                  materialName: (d.spMaterialName ?? "").trim(),
                  quantity: Number(d.quantityOverride) || 0,
                  group: d.createdAt ?? String(d.id),
                  note: (d.comments ?? "").trim(),
                  lot: (d.lot ?? "").trim(),
                  manufacturingDate: (d.manufacturingDate ?? "").trim(),
                  by: (d.createdBy ?? "").trim(),
                  at: d.createdAt ?? "",
                }),
              ),
          };
        }),
      );
  }

  /**
   * Tra thùng theo ReelID — GET /api/inventory/{reelId}. null nếu không có trong kho.
   * materialCode = mã SAP (phần đầu userData4) → đối chiếu với itemCode của phiếu SAP.
   * SL xuất mặc định = tồn khả dụng (availableQuantity).
   */
  /**
   * Scan thùng (giống Danh sách vật tư): tra tồn kho theo ReelID = phần trước dấu # đầu tiên;
   * không có → tra tem NCC theo nguyên chuỗi scan (vendor-label-infos/qrcode) rồi tra theo ReelID của tem.
   * reelId = ReelID tìm thấy (hoặc ReelID trước dấu # nếu không thấy).
   */
  getBoxByScan(
    rawScan: string,
  ): Observable<{ box: ExportScannedBox | null; reelId: string }> {
    const raw = (rawScan ?? "").trim();
    const reelId = extractReelIdFromScan(raw);
    const first$: Observable<ExportScannedBox | null> = reelId
      ? this.getBox(reelId)
      : of(null);
    return first$.pipe(
      switchMap((box) => {
        if (box !== null || !raw || raw === reelId) {
          return of({ box, reelId });
        }
        return this.listMaterialService.findReelIdsByVendorQr(raw).pipe(
          switchMap((ids) => {
            const labelReel = ids.find(
              (id) => id.toLowerCase() !== reelId.toLowerCase(),
            );
            return labelReel
              ? this.getBox(labelReel).pipe(
                  map((found) => ({ box: found, reelId: labelReel })),
                )
              : of({ box: null, reelId });
          }),
        );
      }),
    );
  }

  getBox(reelId: string, palletCode = ""): Observable<ExportScannedBox | null> {
    return this.getReelInventory(reelId).pipe(
      map((inv) => (inv ? this.toScannedBox(reelId, inv, palletCode) : null)),
    );
  }

  /**
   * Tra pallet: GET /api/pallet-mngts/serial-pallet/{serialPallet} lấy ReelID trên pallet,
   * rồi tra từng ReelID qua /api/inventory (song song tối đa PALLET_LOOKUP_CONCURRENCY).
   * Pallet không tồn tại → null; thùng không có trong kho bị bỏ qua (reelCount vẫn đếm).
   */
  getPallet(palletCode: string): Observable<ExportScannedPallet | null> {
    const code = palletCode.trim();
    return this.getPalletReelIds(code).pipe(
      switchMap((ids) => {
        if (ids === null) {
          return of(null);
        }
        if (!ids.length) {
          return of({
            palletCode: code,
            location: "",
            boxes: [],
            reelCount: 0,
          });
        }
        return from(ids).pipe(
          mergeMap(
            (id) => this.getBox(id, code).pipe(catchError(() => of(null))),
            PALLET_LOOKUP_CONCURRENCY,
          ),
          toArray(),
          map((found) => {
            const order = new Map(
              ids.map((id, idx) => [id.toLowerCase(), idx]),
            );
            const boxes = found
              .filter((b): b is ExportScannedBox => b !== null)
              .sort(
                (x, y) =>
                  (order.get(x.reelId.toLowerCase()) ?? 0) -
                  (order.get(y.reelId.toLowerCase()) ?? 0),
              );
            return {
              palletCode: code,
              location: boxes.find((b) => b.location)?.location ?? "",
              boxes,
              reelCount: ids.length,
            };
          }),
        );
      }),
    );
  }

  /** Gửi thông tin đã scan cho người duyệt — TODO: chưa có API, đang trả dữ liệu mẫu */
  /**
   * Xuất chuyển kho — tách tem trên PanaCIM (transaction SplitQuantity qua BE proxy
   * POST /api/panacim/split-quantity). Tra lại tồn thùng gốc ngay trước khi tách;
   * phần tách (splitQty) sinh ReelID newReelId ở lại vị trí hiện tại, thùng gốc giữ phần còn lại.
   * Tách xong tra lại ReelID mới để xác nhận đã có trong kho.
   */
  splitReelOnPana(params: {
    reelId: string;
    splitQty: number;
    newReelId: string;
    comment: string;
  }): Observable<{
    newBox: ExportScannedBox | null;
    error: string | null;
    /** true = đã gửi tách thành công nhưng chưa tra được mã mới (có thể đã tách) */
    uncertain?: boolean;
  }> {
    const fail = (
      error: string,
    ): Observable<{ newBox: ExportScannedBox | null; error: string | null }> =>
      of({ newBox: null, error });
    return this.listMaterialService.getInventoryScanById(params.reelId).pipe(
      switchMap((rawInv) => {
        const raw = (rawInv ?? null) as unknown as Record<
          string,
          unknown
        > | null;
        if (!raw) {
          return fail(`Không tra được thùng "${params.reelId}" trong kho.`);
        }
        const text = (k: string): string =>
          raw[k] === null || raw[k] === undefined ? "" : String(raw[k]).trim();
        const available = Number(raw["availableQuantity"]) || 0;
        const status = text("calculatedStatus") || "Available";
        if (status.toLowerCase() !== "available") {
          return fail(`Thùng "${params.reelId}" không khả dụng (${status}).`);
        }
        if (params.splitQty <= 0 || params.splitQty >= available) {
          return fail(
            `SL tách (${params.splitQty}) phải nhỏ hơn tồn hiện tại của thùng (${available}).`,
          );
        }
        const qty = params.splitQty;
        const partId = text("partId");
        const nv = (
          name: string,
          value: unknown,
        ): { name: string; value: unknown } => ({
          name,
          value,
        });
        const payload = {
          entityType: 1451,
          transaction: "SplitQuantity",
          parameters: [
            nv("materials", [
              nv("material", [
                nv("inventoryId", text("inventoryId")),
                nv("partId", partId),
                nv("partNumber", text("partNumber")),
                nv("locationId", text("locationId")),
                nv("locationName", text("locationName")),
                nv(
                  "materialIdentifier",
                  text("materialIdentifier") || params.reelId,
                ),
                nv("materialTraceId", text("materialTraceId")),
                nv("materialTraceKey", ""),
                nv("status", status),
                // Phần tách ở lại đúng vị trí hiện tại
                nv("toLocationId", text("locationId")),
                nv("toLocationName", text("locationName")),
                nv("toCarrierId", 0),
                nv("toCarrierName", ""),
                nv("toCarrierSlot", ""),
                nv("quantity", qty),
                nv("reasonCode", "OTHER"),
                nv("printerName", ""),
                nv("comment", params.comment),
                nv("partSpecificData", [nv("materialTraceDataList", [])]),
                nv("splicedMaterialIdentifier", ""),
                // Giữ 2 phần tử như bản test đã chạy được
                nv("splitInstanceQuantity", [
                  nv("splitInstanceQuantity", String(qty)),
                  nv("splitInstanceQuantity", String(qty)),
                ]),
                nv("partquantityData", `${partId}#${qty}`),
                nv("materialIdsToSplit", params.newReelId),
              ]),
            ]),
            nv("disableRecordHistory", false),
          ],
        };
        return this.http
          .post(
            this.applicationConfigService.getEndpointFor(
              "/api/panacim/split-quantity",
            ),
            payload,
            { responseType: "text" },
          )
          .pipe(
            switchMap((body: string) => {
              // PanaCIM có thể trả 200 kèm errorCode (vd 100061 "User Name is mandatory") → chưa tách
              const panaError = this.panaErrorOf(body);
              if (panaError) {
                return fail(`Tách tem thất bại: ${panaError}`);
              }
              return this.getBox(params.newReelId).pipe(
                map((newBox) => ({
                  newBox,
                  error: newBox
                    ? null
                    : `Đã gửi tách nhưng chưa tra được mã mới "${params.newReelId}" trong kho — kiểm tra lại trên PanaCIM.`,
                  uncertain: !newBox,
                })),
              );
            }),
            catchError((err: unknown) =>
              fail(
                `Tách tem thất bại: ${
                  err instanceof HttpErrorResponse
                    ? typeof err.error === "string" && err.error.trim()
                      ? err.error.trim().slice(0, 200)
                      : err.message
                    : "lỗi không xác định"
                }`,
              ),
            ),
          );
      }),
      catchError(() =>
        fail(`Không tra được thùng "${params.reelId}" trong kho.`),
      ),
    );
  }

  /**
   * Xuất chuyển kho — đưa tem tách vào hàng chờ in (in hàng loạt sau ở khu máy in).
   * TODO: chưa có API hàng chờ in — đang trả kết quả giả (luôn thành công).
   */
  queueSplitLabel(payload: {
    reelId: string;
    originalReelId: string;
    quantity: number;
    location: string;
    materialCode: string;
  }): Observable<boolean> {
    return of(!!payload.reelId).pipe(delay(150));
  }

  send(
    requests: ExportRequest[],
    boxes: ExportScannedBox[],
  ): Observable<boolean> {
    return of(requests.length > 0 && boxes.length > 0).pipe(delay(300));
  }

  /**
   * Khuyến nghị Planning — Gửi: cập nhật 1 thùng đã scan.
   * PATCH {planningGatewayUrl}/dnlnvl-detail-details (Bearer token người dùng).
   * Gọi qua HttpBackend (bỏ interceptor): gateway trả 401 không được đẩy người dùng ra đăng nhập.
   * body [{ dnlnvlDetailDetailId, scanCheck: 1, warehouseStatus: 0 }]
   */
  markPlanningReelScanned(detailDetailId: number): Observable<void> {
    return this.authServer.getToken().pipe(
      switchMap((token) =>
        new HttpClient(this.httpBackend).patch(
          `${environment.planningGatewayUrl}/dnlnvl-detail-details`,
          [
            {
              dnlnvlDetailDetailId: detailDetailId,
              scanCheck: 1,
              warehouseStatus: 0,
            },
          ],
          { headers: { Authorization: `Bearer ${token}` } },
        ),
      ),
      map(() => undefined),
    );
  }

  /**
   * Lịch sử xuất kho theo bộ lọc + phân trang (page bắt đầu từ 0).
   * TODO: API lịch sử xuất kho — đang lọc trên dữ liệu mẫu.
   */
  getHistory(
    filter: ExportHistoryFilter,
    page: number,
    size: number,
  ): Observable<ExportHistoryPage> {
    const term = filter.requestCode.trim().toLowerCase();
    const filtered = this.mockHistory.filter((h) => {
      const day = h.exportedAt.slice(0, 10);
      return (
        (!term || h.requestCode.toLowerCase().includes(term)) &&
        (!filter.fromDate || day >= filter.fromDate) &&
        (!filter.toDate || day <= filter.toDate) &&
        (!filter.warehouse || h.warehouse === filter.warehouse) &&
        (!filter.operator || h.operator === filter.operator)
      );
    });
    const qty = (h: ExportHistoryRecord): number =>
      h.items.reduce((sum, i) => sum + i.exportedQty, 0);
    return of({
      items: filtered.slice(page * size, page * size + size),
      total: filtered.length,
      slipCount: filtered.length,
      requestCount: new Set(filtered.map((h) => h.requestCode)).size,
      totalQty: filtered.reduce((sum, h) => sum + qty(h), 0),
    }).pipe(delay(150));
  }

  /** Danh sách kho / người thực hiện cho bộ lọc */
  getHistoryOptions(): Observable<{
    warehouses: string[];
    operators: string[];
  }> {
    const uniq = (values: string[]): string[] => [...new Set(values)].sort();
    return of({
      warehouses: uniq(this.mockHistory.map((h) => h.warehouse)),
      operators: uniq(this.mockHistory.map((h) => h.operator)),
    });
  }

  /** GET /dnlnvl/full?woId= — null nếu WO không tồn tại (404) */
  private getDnlnvlFull(woId: string): Observable<DnlnvlFullDto[] | null> {
    if (!woId) {
      return of(null);
    }
    return this.http
      .get<
        DnlnvlFullDto[] | null
      >(`${environment.planningSapApiUrl}/dnlnvl/full`, { params: { woId } })
      .pipe(
        map((res) => (res?.length ? res : null)),
        catchError((err: unknown) =>
          err instanceof HttpErrorResponse && err.status === 404
            ? of(null)
            : throwError(() => err),
        ),
      );
  }

  /**
   * Lệnh → dòng danh sách. API chưa có trạng thái / tiến độ xuất kho → mặc định Chờ xuất, 0%.
   */
  private toWorkOrderRow(wo: PlanningWorkOrderDto): ExportRequestListRow {
    return {
      code: wo.woId ?? "",
      proposer: wo.scadaUserFullname ?? wo.scadaUserName ?? "",
      receivingUnit: wo.groupName ?? "",
      issuingUnit: wo.branchName ?? "",
      createdDate: this.formatSapDate(wo.createTime),
      requestDate: this.formatSapDate(wo.startTime),
      status: "Chờ xuất",
      warehouse: wo.lineId ?? "",
      description: [wo.productCode, wo.productName].filter(Boolean).join(" - "),
      progress: 0,
    };
  }

  /**
   * dnlnvl/full → yêu cầu xuất của WO. Nhóm dòng vật tư theo detail.partNumberName (mã part,
   * vd 1N4148W); dòng thiếu name → theo partNumberCode như cũ (màn Xuất kho thay bằng
   * partNumber của kho khi tra tồn). partNumberCode vẫn giữ để đối chiếu partId của kho.
   */
  private toPlanningRequest(
    full: DnlnvlFullDto[],
    workOrder: string,
  ): ExportRequest | null {
    const text = (v: unknown): string =>
      v === null || v === undefined ? "" : String(v).trim();
    const items = new Map<string, ExportRequestItem>();
    const seenReels = new Set<string>();
    const wo = full.find((x) => x.workOrder)?.workOrder ?? null;
    for (const entry of full) {
      for (const dn of entry.dnlnvls ?? []) {
        // Bỏ đề nghị đã xoá (đề nghị nháp status "0" vẫn lấy như bình thường)
        if (!dn || dn.dnlnvl?.deletedAt) {
          continue;
        }
        for (const d of dn.details ?? []) {
          // Mỗi mã part của dòng đề nghị (detail.partNumberName) = 1 dòng vật tư;
          // SL cần = tổng estReqdQty (khớp requiredQuantity của BE)
          const code = text(d?.detail?.partNumberCode);
          const name = text(d?.detail?.partNumberName);
          const key = name || code;
          if (!d || !key || d.detail?.deletedAt) {
            continue;
          }
          const item = items.get(key.toLowerCase()) ?? {
            materialCode: key,
            materialName: "",
            partCode: code || undefined,
            altPartCodes: [] as string[],
            requiredQty: 0,
            scannedQty: 0,
            warehouseCode: "",
            reels: [] as ExportPlannedReel[],
          };
          // Cùng mã part nhưng khác partNumberCode → giữ làm code thay thế để đối chiếu kho
          if (code && !item.partCode) {
            item.partCode = code;
          } else if (
            code &&
            code !== item.partCode &&
            !item.altPartCodes!.includes(code)
          ) {
            item.altPartCodes!.push(code);
          }
          item.requiredQty += Number(d.detail?.estReqdQty) || 0;
          items.set(key.toLowerCase(), item);
          for (const mat of d.materials ?? []) {
            const reelId = text(mat?.materialName);
            if (
              !mat ||
              !!mat.deletedAt ||
              !reelId ||
              seenReels.has(reelId.toLowerCase())
            ) {
              continue;
            }
            seenReels.add(reelId.toLowerCase());
            // Cuộn có thể là part thay thế (partNumberCode khác part của dòng)
            const reelPart = text(mat.partNumberCode) || code;
            if (
              reelPart &&
              reelPart !== item.partCode &&
              !item.altPartCodes!.includes(reelPart)
            ) {
              item.altPartCodes!.push(reelPart);
            }
            const scannedBefore = Number(mat.scanCheck) === 1;
            item.reels!.push({
              reelId,
              detailDetailId: Number(mat.dnlnvlDetailDetailId) || undefined,
              partCode: reelPart,
              quantity: Number(mat.reserveQty) || 0,
              scanned: scannedBefore,
              scannedBefore,
            });
          }
        }
      }
    }
    if (!items.size) {
      return null;
    }
    // Tổng hợp WO do BE tính (requiredQuantity / scannedCount / scannedQuantity)
    const summary = full.find(
      (x) => x.requiredQuantity !== null && x.requiredQuantity !== undefined,
    );
    return {
      code: text(wo?.woId) || workOrder,
      // Mã SAP thành phẩm (vd 00059486)
      sapCode: text(wo?.productCode),
      lotNumber: text(wo?.lotNumber),
      sapWo: text(wo?.sapWoId),
      planningSummary: summary
        ? {
            requiredQty: Number(summary.requiredQuantity) || 0,
            scannedCount: Number(summary.scannedCount) || 0,
            scannedQty: Number(summary.scannedQuantity) || 0,
          }
        : undefined,
      items: [...items.values()],
    };
  }

  /** Tra tồn kho theo partNumber (equals) */
  private fetchStock(filter: {
    partNumber: string;
  }): Observable<ExportStockReel[]> {
    const page$ = (
      pageNumber: number,
    ): Observable<{ totalItems: number; rows: ExportStockReel[] }> =>
      this.http
        .post<{
          totalItems?: number;
          inventories?: Array<Record<string, unknown>>;
        } | null>(
          this.applicationConfigService.getEndpointFor("/api/inventory"),
          this.stockSearchBody(filter, pageNumber),
        )
        .pipe(
          map((res) => ({
            totalItems: Number(res?.totalItems) || 0,
            rows: (res?.inventories ?? []).map((raw) => this.toStockReel(raw)),
          })),
        );
    return page$(1).pipe(
      switchMap((first) => {
        const pages = Math.min(
          STOCK_MAX_PAGES,
          Math.ceil(first.totalItems / STOCK_PAGE_SIZE),
        );
        if (pages <= 1) {
          return of(first.rows);
        }
        const rest = Array.from({ length: pages - 1 }, (_, k) => page$(k + 2));
        return forkJoin(rest).pipe(
          map((more) => [...first.rows, ...more.flatMap((m) => m.rows)]),
        );
      }),
      map((rows) =>
        rows.filter(
          (r) =>
            r.availableQty > 0 &&
            r.partNumber.toLowerCase() ===
              filter.partNumber.trim().toLowerCase(),
        ),
      ),
    );
  }

  /** Danh sách kho — GET /api/location/area (1 lần / phiên) */
  private getWarehouseAreas(): Observable<ExportWarehouseArea[]> {
    if (!this.warehouseAreas$) {
      const text = (v: unknown): string =>
        v === null || v === undefined ? "" : String(v).trim();
      this.warehouseAreas$ = this.http
        .get<Array<
          Record<string, unknown>
        > | null>(this.applicationConfigService.getEndpointFor("/api/location/area"))
        .pipe(
          map((areas) =>
            (areas ?? [])
              .map(
                (a): ExportWarehouseArea => ({
                  areaCode: text(a["areaName"]),
                  areaName: text(a["areaDescription"]) || text(a["areaName"]),
                }),
              )
              .filter((a) => !!a.areaCode),
          ),
          catchError((err: unknown) => {
            this.warehouseAreas$ = null;
            return throwError(() => err);
          }),
          shareReplay(1),
        );
    }
    return this.warehouseAreas$;
  }

  private isSapLocationIndexFresh(): boolean {
    const index = this.sapLocationIndex ?? this.readSapLocationIndex();
    return !!index && Date.now() - index.fetchedAt < STOCK_CACHE_TTL_MS;
  }

  /**
   * Bảng mã SAP → vị trí của mọi kho: GET /api/inventory/warehouse-summary/area-material-groups
   * ?areaCode=…&materialSearch=&searchField=sap cho từng kho (mỗi kho 1 request, trả mọi mã +
   * locationSummaries). ~20 request / ~5 s / phiên thay vì 20 request cho mỗi mã.
   * Cache bộ nhớ + sessionStorage 15 phút; nhiều nơi gọi cùng lúc chỉ tải 1 lần.
   */
  private getSapLocationIndex(
    forceRefresh = false,
  ): Observable<SapLocationIndex> {
    if (this.sapLocationIndex$) {
      return this.sapLocationIndex$;
    }
    const current = this.sapLocationIndex ?? this.readSapLocationIndex();
    const age = current ? Date.now() - current.fetchedAt : Infinity;
    if (
      current &&
      (forceRefresh
        ? age < SAP_LOCATION_MIN_REFRESH_MS
        : age < STOCK_CACHE_TTL_MS)
    ) {
      this.sapLocationIndex = current;
      return of(current);
    }
    this.sapLocationIndex$ = this.getWarehouseAreas().pipe(
      switchMap((areas) =>
        from(areas.map((area, idx) => ({ area, idx }))).pipe(
          mergeMap(
            ({ area, idx }) =>
              this.http
                .get<{
                  groups?: Array<{
                    itemCode?: string | null;
                    locationSummaries?: Array<{
                      locationId?: number | null;
                      locationName?: string | null;
                      quantity?: number | null;
                      materialIdentifierCount?: number | null;
                    } | null> | null;
                  } | null> | null;
                } | null>(
                  this.applicationConfigService.getEndpointFor(
                    "/api/inventory/warehouse-summary/area-material-groups",
                  ),
                  {
                    params: {
                      areaCode: area.areaCode,
                      areaName: "",
                      materialSearch: "",
                      searchField: "sap",
                      // Lấy đủ mọi mã của kho (mặc định chỉ 100)
                      previewLimit: SAP_LOCATION_PREVIEW_LIMIT,
                    },
                  },
                )
                .pipe(
                  map((res) => ({ idx, groups: res?.groups ?? [] })),
                  catchError(() => of(null)),
                ),
            SAP_LOCATION_CONCURRENCY,
          ),
          toArray(),
          map((parts): SapLocationIndex => {
            const byCode: SapLocationIndex["byCode"] = {};
            for (const part of parts) {
              for (const g of part?.groups ?? []) {
                const code = (g?.itemCode ?? "").trim().toLowerCase();
                if (!code || !part) {
                  continue;
                }
                for (const l of g?.locationSummaries ?? []) {
                  const qty = Number(l?.quantity) || 0;
                  if (!l || qty <= 0) {
                    continue;
                  }
                  (byCode[code] ??= []).push([
                    part.idx,
                    (l.locationName ?? "").trim(),
                    Number(l.locationId) || 0,
                    qty,
                    Number(l.materialIdentifierCount) || 0,
                  ]);
                }
              }
            }
            const failedAreas = parts.filter((p) => p === null).length;
            if (parts.length && failedAreas === parts.length) {
              throw new Error("Không tra được vị trí");
            }
            return { fetchedAt: Date.now(), failedAreas, areas, byCode };
          }),
        ),
      ),
      tap((index) => {
        this.sapLocationIndex = index;
        this.sapLocationIndex$ = null;
        if (!index.failedAreas) {
          this.writeSapLocationIndex(index);
        }
      }),
      catchError((err: unknown) => {
        this.sapLocationIndex$ = null;
        return throwError(() => err);
      }),
      shareReplay(1),
    );
    return this.sapLocationIndex$;
  }

  private readSapLocationIndex(): SapLocationIndex | null {
    try {
      const raw = sessionStorage.getItem(SAP_LOCATION_INDEX_KEY);
      const stored = raw ? (JSON.parse(raw) as SapLocationIndex) : null;
      return stored && Array.isArray(stored.areas) && stored.byCode
        ? stored
        : null;
    } catch {
      return null;
    }
  }

  private writeSapLocationIndex(index: SapLocationIndex): void {
    try {
      sessionStorage.setItem(SAP_LOCATION_INDEX_KEY, JSON.stringify(index));
    } catch {
      // Đầy quota / bị chặn → vẫn còn cache bộ nhớ
    }
  }

  private fetchLocationAreaIndex(): Observable<ExportLocationAreaIndex> {
    const text = (v: unknown): string =>
      v === null || v === undefined ? "" : String(v).trim();
    return this.http
      .get<Array<
        Record<string, unknown>
      > | null>(this.applicationConfigService.getEndpointFor("/api/location/area"))
      .pipe(
        switchMap((areas) => {
          const list = (areas ?? [])
            .map(
              (a): ExportWarehouseArea => ({
                areaCode: text(a["areaName"]),
                areaName: text(a["areaDescription"]) || text(a["areaName"]),
              }),
            )
            .filter((a) => !!a.areaCode);
          const calls = list.map((area) =>
            this.http
              .get<{ locations?: Array<Record<string, unknown>> } | null>(
                this.applicationConfigService.getEndpointFor(
                  "/api/inventory/warehouse-summary/area-locations",
                ),
                {
                  params: {
                    areaCode: area.areaCode,
                    // areaName phải là tên kho hoặc rỗng (truyền mã → không ra vị trí)
                    areaName: "",
                    materialType: "",
                    locationSearch: "",
                  },
                },
              )
              .pipe(
                map((res) => ({ area, locations: res?.locations ?? [] })),
                catchError(() =>
                  of({ area, locations: [] as Array<Record<string, unknown>> }),
                ),
              ),
          );
          return calls.length ? forkJoin(calls) : of([]);
        }),
        map((rows): ExportLocationAreaIndex => {
          const index: ExportLocationAreaIndex = {
            byId: {},
            byName: {},
            builtAt: Date.now(),
          };
          for (const { area, locations } of rows) {
            for (const loc of locations) {
              const id = text(loc["locationId"]);
              if (id) {
                index.byId[id] = area;
              }
              for (const name of [
                text(loc["locationName"]),
                text(loc["locationFullName"]),
              ]) {
                if (name) {
                  index.byName[name.toLowerCase()] = area;
                }
              }
            }
          }
          return index;
        }),
      );
  }

  private readStockCache(
    key: string,
  ): { fetchedAt: number; rows: ExportStockReel[] } | null {
    const fresh = (entry: { fetchedAt: number } | null | undefined): boolean =>
      !!entry && Date.now() - entry.fetchedAt < STOCK_CACHE_TTL_MS;
    const mem = this.stockCache.get(key);
    if (mem && fresh(mem)) {
      return mem;
    }
    try {
      const raw = sessionStorage.getItem(STOCK_CACHE_PREFIX + key);
      const stored = raw
        ? (JSON.parse(raw) as { fetchedAt: number; rows: ExportStockReel[] })
        : null;
      if (stored && fresh(stored) && Array.isArray(stored.rows)) {
        this.stockCache.set(key, stored);
        return stored;
      }
    } catch {
      // sessionStorage không dùng được → chỉ cache bộ nhớ
    }
    return null;
  }

  private writeStockCache(
    key: string,
    entry: { fetchedAt: number; rows: ExportStockReel[] },
  ): void {
    this.stockCache.set(key, entry);
    try {
      sessionStorage.setItem(STOCK_CACHE_PREFIX + key, JSON.stringify(entry));
    } catch {
      // Đầy quota / bị chặn → vẫn còn cache bộ nhớ
    }
  }

  /** Body tìm kiếm tồn kho theo part (cùng cấu trúc với Danh sách vật tư) */
  private stockSearchBody(
    filter: { partNumber: string },
    pageNumber: number,
  ): Record<string, unknown> {
    const textKeys = [
      "materialIdentifier",
      "status",
      "lotNumber",
      "userData4",
      "userData5",
      "locationName",
      "expirationDate",
      "updatedDate",
      "trackingType",
      "updatedBy",
      "manufacturingDate",
      "materialType",
      "checkinDate",
      "receivedDate",
      "rankAp",
      "rankQuang",
      "rankMau",
      "materialName",
    ];
    const body: Record<string, unknown> = {};
    for (const key of textKeys) {
      body[key] = "";
      body[`${key}Mode`] = "contains";
    }
    return {
      ...body,
      partNumber: filter.partNumber.trim(),
      partNumberMode: "equals",
      calculatedStatus: "Available",
      calculatedStatusMode: "equals",
      quantity: null,
      quantityMode: "contains",
      availableQuantity: null,
      availableQuantityMode: "contains",
      pageNumber,
      itemPerPage: STOCK_PAGE_SIZE,
    };
  }

  private toStockReel(raw: Record<string, unknown>): ExportStockReel {
    const text = (v: unknown): string =>
      v === null || v === undefined ? "" : String(v).trim();
    const received = Number(raw["receivedDate"]);
    return {
      reelId: text(raw["materialIdentifier"]),
      partId: text(raw["partId"]),
      partNumber: text(raw["partNumber"]),
      availableQty: Number(raw["availableQuantity"]) || 0,
      lot: text(raw["lotNumber"]),
      location: text(raw["locationName"]) || "Chưa có vị trí",
      locationId: Number(raw["locationId"]) || 0,
      receivedAt: Number.isFinite(received) ? received : 0,
      receivedDate: this.formatInventoryDate(text(raw["receivedDate"])),
      expirationDate: this.formatInventoryDate(text(raw["expirationDate"])),
    };
  }

  /** Body PanaCIM MesApi có errorCode khác 0 → message lỗi; ngược lại null */
  private panaErrorOf(body: string): string | null {
    try {
      const res = JSON.parse(body) as {
        errorCode?: number | string | null;
        message?: string | null;
      } | null;
      const code = Number(res?.errorCode ?? 0);
      if (res && Number.isFinite(code) && code !== 0) {
        return `${res.message ?? "lỗi PanaCIM"} (mã ${code})`;
      }
    } catch {
      // Body không phải JSON → coi như thành công, kiểm tra bằng tra tồn kho mã mới
    }
    return null;
  }

  private toScannedBox(
    reelId: string,
    inv: ExportReelInventory,
    palletCode: string,
  ): ExportScannedBox {
    const stock = inv.availableQty || inv.quantity;
    return {
      reelId,
      materialCode: inv.sapCode,
      quantity: stock,
      lot: inv.lot,
      mfgDate: inv.manufacturingDate,
      palletCode,
      location: inv.location,
      inventoryQty: stock,
      expirationDate: inv.expirationDate,
      inventoryStatus: inv.status,
      partNumber: inv.partNumber,
      inventoryId: inv.inventoryId ?? undefined,
      expirationRaw: inv.expirationRaw,
      inventoryRaw: inv.raw,
    };
  }

  private toReelInventory(raw: Record<string, unknown>): ExportReelInventory {
    const text = (v: unknown): string =>
      v === null || v === undefined ? "" : String(v).trim();
    const num = (v: unknown): number => {
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    };
    return {
      partId: text(raw["partId"]),
      partNumber: text(raw["partNumber"]),
      availableQty: num(raw["availableQuantity"]),
      quantity: num(raw["quantity"]),
      initialQty: num(raw["initialQuantity"]),
      status: text(raw["calculatedStatus"]) || text(raw["status"]),
      location: text(raw["locationFullName"]) || text(raw["locationName"]),
      locationId: Number(raw["locationId"]) || 0,
      sapCode: text(raw["userData4"]).split("-")[0].trim(),
      lot: text(raw["lotNumber"]),
      expirationDate: this.formatInventoryDate(text(raw["expirationDate"])),
      manufacturingDate: this.formatInventoryDate(
        text(raw["manufacturingDate"]),
      ),
      inventoryId: Number(raw["inventoryId"]) || null,
      expirationRaw: text(raw["expirationDate"]),
      raw,
    };
  }

  /** HSD từ /inventory là epoch (giây hoặc mili giây) → dd/MM/yyyy; dạng khác giữ nguyên */
  private formatInventoryDate(value: string): string {
    if (!/^\d{9,13}$/.test(value)) {
      return value;
    }
    const n = Number(value);
    const d = new Date(value.length > 11 ? n : n * 1000);
    if (Number.isNaN(d.getTime())) {
      return value;
    }
    const pad = (x: number): string => String(x).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  /** GET /owtq/{docEntry} — null nếu mã không phải số hoặc không tồn tại (404) */
  private getOwtq(code: string): Observable<OwtqDto | null> {
    const docEntry = code.trim();
    if (!/^\d+$/.test(docEntry)) {
      return of(null);
    }
    return this.http
      .get<OwtqDto | null>(`${environment.planningSapApiUrl}/owtq/${docEntry}`)
      .pipe(
        map((dto) => (dto?.docEntry ? dto : null)),
        catchError((err: HttpErrorResponse) =>
          err.status === 404 ? of(null) : throwError(() => err),
        ),
      );
  }

  private toSessionRow(s: WarehouseTransferSessionDto): TransferSessionRow {
    return {
      id: s.id as number,
      status: s.status ?? "",
      note: s.note ?? "",
      requisitionIds: [
        ...new Set(
          [
            ...(s.materialRequisitionIds ?? []),
            ...(s.materialRequisitions ?? []).map((d) => d?.id),
          ].filter((id): id is number => id != null),
        ),
      ],
      requestCodes: [
        ...new Set(
          (s.materialRequisitions ?? [])
            .filter((d): d is RequisitionDto => d?.id != null)
            .map((d) => requisitionCode(d))
            .filter(Boolean),
        ),
      ],
      createdBy: s.createdBy ?? "",
      createdAt: this.formatDateTime(s.createdAt),
      updatedBy: s.updatedBy ?? "",
      updatedAt: this.formatDateTime(s.updatedAt),
      createdAtRaw: s.createdAt ?? "",
      updatedAtRaw: s.updatedAt ?? "",
    };
  }

  /** ISO → dd/MM/yyyy HH:mm (giờ máy) */
  private formatDateTime(iso: string | null | undefined): string {
    const d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) {
      return "";
    }
    const pad = (n: number): string => String(n).padStart(2, "0");
    return (
      `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ` +
      `${pad(d.getHours())}:${pad(d.getMinutes())}`
    );
  }

  /** OWTQ → dòng danh sách. SAP không có trạng thái / tiến độ xuất → mặc định Chờ xuất, 0% */
  /**
   * Tên kho SAP theo mã (whsCode → whsName) — GET /api/owhs, tải 1 lần / phiên.
   * Lỗi → danh sách kho dự phòng SAP_WHS_FALLBACK, lần sau gọi lại API.
   */
  private getSapWarehouseNames(): Observable<Map<string, string>> {
    if (!this.sapWarehouseNames$) {
      this.sapWarehouseNames$ = this.http
        .get<Array<{
          whsCode?: string | null;
          whsName?: string | null;
        } | null> | null>(
          this.applicationConfigService.getEndpointFor("/api/owhs"),
        )
        .pipe(
          map(
            (rows) =>
              new Map(
                (rows ?? [])
                  .filter((r) => !!r?.whsCode?.trim())
                  .map((r): [string, string] => [
                    (r?.whsCode ?? "").trim().toLowerCase(),
                    (r?.whsName ?? "").trim(),
                  ]),
              ),
          ),
          catchError(() => {
            this.sapWarehouseNames$ = null;
            return of(
              new Map(
                SAP_WHS_FALLBACK.map(([code, name]): [string, string] => [
                  code.toLowerCase(),
                  name,
                ]),
              ),
            );
          }),
          shareReplay(1),
        );
    }
    return this.sapWarehouseNames$;
  }

  private toOwtqRow(
    dto: OwtqDto,
    names: Map<string, string>,
  ): ExportRequestListRow {
    return {
      code: String(dto.docEntry),
      proposer: dto.uPurNvGiao ?? "",
      receivingUnit: dto.uPurNvNhan ?? "",
      issuingUnit: sapWhsLabel(dto.filler, names),
      createdDate: this.formatSapDate(dto.docDate),
      requestDate: this.formatSapDate(dto.docDueDate),
      status: "Chờ xuất",
      warehouse: sapWhsLabel(dto.toWhsCode, names),
      description: dto.remark ?? "",
      // Tiến độ điền sau (TransferService.fillProgress)
      progress: 0,
      requiredQty: Number(dto.totalQuantity) || 0,
      source: "SAP",
    };
  }

  /** Phiếu nguồn SAP → đóng bên SAP (qua BE Tem-in). Trả về lỗi, "" = xong / không phải phiếu SAP */
  private closeSapRequest(r: RequisitionToComplete): Observable<string> {
    if (r.source !== "SAP") {
      return of("");
    }
    const docEntry = r.docEntry;
    if (docEntry == null) {
      return of("thiếu docEntry nên chưa đóng được bên SAP");
    }
    // Đã đóng SAP nhưng đổi trạng thái lỗi → bấm lại không gửi SAP lần 2
    if (this.sapClosedDocs.has(docEntry)) {
      return of("");
    }
    return this.http
      .post(
        this.applicationConfigService.getEndpointFor(
          `/api/sap/inventory-transfer-request-close/${docEntry}`,
        ),
        null,
      )
      .pipe(
        map(() => {
          this.sapClosedDocs.add(docEntry);
          return "";
        }),
        catchError((err: HttpErrorResponse) => {
          const message = (err.error as { message?: string } | null)?.message;
          return of(
            `chưa đóng được bên SAP (${err.status === 502 && message ? message : `HTTP ${err.status}`})`,
          );
        }),
      );
  }

  /** Phiếu bảng chung → dòng danh sách Xuất (mã: Tem-in = id, SAP = docEntry) */
  private toRequisitionRow(
    d: RequisitionDto,
    names: Map<string, string>,
  ): ExportRequestListRow {
    return {
      code: requisitionCode(d),
      requisitionId: d.id,
      docEntry: d.docEntry ?? undefined,
      proposer: d.uPurNvGiao ?? "",
      receivingUnit: d.uPurNvNhan ?? "",
      issuingUnit: sapWhsLabel(d.fromWhsCode ?? d.filler, names),
      createdDate: this.formatSapDate(d.docDate),
      requestDate: this.formatSapDate(d.docDueDate),
      status: requisitionStatusLabel(d.status),
      approver: d.approver ?? "",
      // BE chưa có trường ngày duyệt: updatedAt chỉ đúng khi phiếu còn APPROVED
      approvedAt:
        d.status === REQUISITION_STATUS.APPROVED
          ? this.formatDateTime(d.updatedAt)
          : "",
      warehouse: sapWhsLabel(d.toWhsCode, names),
      description: d.description ?? "",
      progress: 0,
      requiredQty: Number(d.totalQuantity) || 0,
      source: rowSourceOf(d.source),
    };
  }

  /**
   * Trang phiếu bên Xuất từ bảng chung (APPROVED / EXPORTING / DONE). Lọc Mã đề nghị: phiếu Tem-in
   * theo id + phiếu SAP theo docEntry (2 lần gọi, không phân trang). Ô khác → Criteria tương ứng.
   */
  private getRequisitionPage(
    pageIndex: number,
    pageSize: number,
    filters: Record<string, string>,
    sources?: string[],
  ): Observable<{ rows: RequisitionDto[]; total: number }> {
    const v = (key: string): string => (filters[key] ?? "").trim();
    const criteria: Record<string, string> = {
      "status.in": v("status") || Object.values(REQUISITION_STATUS).join(","),
    };
    // Lọc nguồn theo trang (Xuất chuyển kho / Xuất kho khuyến nghị); lọc Mã đề nghị bên dưới
    // thêm source.equals → BE AND 2 điều kiện, nguồn ngoài trang trả rỗng
    const sourceIn = v("source") || (sources ?? []).join(",");
    if (sourceIn) {
      criteria["source.in"] = sourceIn;
    }
    const fields: Array<[string, string]> = [
      ["docDate", "docDate.equals"],
      ["docDueDate", "docDueDate.equals"],
      ["filler", "fromWhsCode.contains"],
      ["toWhsCode", "toWhsCode.contains"],
      ["uPurNvGiao", "uPurNvGiao.contains"],
      ["uPurNvNhan", "uPurNvNhan.contains"],
      ["approver", "approver.contains"],
      ["remark", "description.contains"],
    ];
    for (const [key, param] of fields) {
      if (v(key)) {
        criteria[param] = v(key);
      }
    }
    // Chỉ phiếu thuộc các kho được phân quyền, theo whsScope: both = kho xuất HOẶC kho nhận
    // (Criteria whsCode), from / to = chỉ kho xuất / kho nhận. BE có .in thì bỏ qua .contains
    // → ô lọc Kho xuất / Kho nhận áp luôn vào danh sách kho
    if (v("whsCodes")) {
      const scope = v("whsScope") || "from";
      if (scope === "both") {
        criteria["whsCode.in"] = v("whsCodes");
      } else {
        const [field, key] =
          scope === "to"
            ? ["toWhsCode", "toWhsCode"]
            : ["fromWhsCode", "filler"];
        const whs = v("whsCodes")
          .split(",")
          .filter((c) => c.toLowerCase().includes(v(key).toLowerCase()));
        if (!whs.length) {
          return of({ rows: [], total: 0 });
        }
        delete criteria[`${field}.contains`];
        criteria[`${field}.in`] = whs.join(",");
      }
    }
    const code = v("docEntry");
    if (code) {
      // Tem-in theo id, SAP theo docEntry (chỉ mã số); Planning theo requestCode (= WO)
      const numeric = /^\d+$/.test(code);
      const none = of<RequisitionDto[]>([]);
      return forkJoin([
        numeric
          ? this.queryRequisitions({
              ...criteria,
              "source.equals": REQUISITION_SOURCE_TEMIN,
              "id.equals": code,
            })
          : none,
        numeric
          ? this.queryRequisitions({
              ...criteria,
              "source.equals": REQUISITION_SOURCE_SAP,
              "docEntry.equals": code,
            })
          : none,
        this.queryRequisitions({
          ...criteria,
          "source.equals": REQUISITION_SOURCE_PLANNING,
          "requestCode.equals": code,
        }),
      ]).pipe(
        map(([temin, sap, planning]) => ({
          rows: [...temin, ...sap, ...planning],
          total: temin.length + sap.length + planning.length,
        })),
      );
    }
    return this.http
      .get<RequisitionDto[] | null>(this.requisitionUrl, {
        params: {
          ...criteria,
          page: pageIndex,
          size: pageSize,
          sort: "id,desc",
        },
        observe: "response",
      })
      .pipe(
        map((res) => ({
          rows: res.body ?? [],
          total: Number(res.headers.get("X-Total-Count")) || 0,
        })),
      );
  }

  /** GET /material-requisitions theo Criteria (tối đa 1000 bản ghi, mới nhất trước) */
  private queryRequisitions(
    criteria: Record<string, string>,
  ): Observable<RequisitionDto[]> {
    return this.http
      .get<RequisitionDto[] | null>(this.requisitionUrl, {
        params: { ...criteria, page: 0, size: 1000, sort: "id,desc" },
      })
      .pipe(map((rows) => rows ?? []));
  }

  /**
   * Phiếu Tem-in theo mã (= id), đã duyệt trở đi. Mã trùng docEntry của phiếu SAP đã lưu
   * → coi là phiếu SAP (null). Không phải số / không có / lỗi → null.
   */
  private findTeminRequisition(
    code: string,
  ): Observable<RequisitionDto | null> {
    const id = code.trim();
    if (!/^\d+$/.test(id)) {
      return of(null);
    }
    return forkJoin([
      this.queryRequisitions({
        "id.equals": id,
        "source.equals": REQUISITION_SOURCE_TEMIN,
      }),
      this.queryRequisitions({
        "docEntry.equals": id,
        "source.equals": REQUISITION_SOURCE_SAP,
      }),
    ]).pipe(
      map(([temin, sap]) => {
        const d = temin.at(0);
        return d && !sap.length && isExportStatus(d.status) ? d : null;
      }),
      catchError(() => of(null)),
    );
  }

  /** Phiếu SAP ở bảng chung theo docEntry (lấy từ SAP ở màn Đề nghị lĩnh); không có → null */
  private findSapRequisition(code: string): Observable<RequisitionDto | null> {
    const docEntry = code.trim();
    if (!/^\d+$/.test(docEntry)) {
      return of(null);
    }
    return this.queryRequisitions({
      "docEntry.equals": docEntry,
      "source.equals": REQUISITION_SOURCE_SAP,
    }).pipe(map((rows) => rows.at(0) ?? null));
  }

  /**
   * Sửa danh sách vật tư của phiếu — PUT /material-requisitions/{id}/full (PUT /{id} chỉ lưu đầu
   * phiếu, không lưu dòng vật tư). Đọc lại phiếu ngay trước khi ghi vì dòng không gửi sẽ bị BE xoá;
   * trường đầu phiếu không gửi thì BE giữ nguyên, itemCount / totalQuantity BE tự tính.
   */
  private updateRequisitionItems(
    id: number,
    user: string,
    change: (
      items: RequisitionItemDto[],
      extras: string[],
    ) => { items: RequisitionItemDto[]; extras: string[] },
  ): Observable<ExportRequest> {
    const url = `${this.requisitionUrl}/${id}/full`;
    return this.http.get<RequisitionDto>(url).pipe(
      switchMap((d) => {
        const { items, extras } = change(
          (d.items ?? []).filter((i): i is RequisitionItemDto => !!i),
          extraCodesOf(d.jrnlMemo),
        );
        const jrnlMemo = withExtraCodes(d.jrnlMemo, extras);
        if (jrnlMemo.length > JRNL_MEMO_MAX) {
          throw new Error("Phiếu đã có quá nhiều vật tư phát sinh.");
        }
        return this.http.put<RequisitionDto>(url, {
          id,
          items,
          jrnlMemo,
          updatedBy: user,
        });
      }),
      map((d) => this.toRequisitionRequest(d)),
    );
  }

  /** Phiếu bảng chung (kèm items) → yêu cầu xuất; lineNum = vị trí dòng */
  private toRequisitionRequest(d: RequisitionDto): ExportRequest {
    const extras = extraCodesOf(d.jrnlMemo);
    return {
      code: requisitionCode(d),
      requisitionId: d.id,
      docEntry: d.docEntry ?? undefined,
      source: rowSourceOf(d.source),
      items: (d.items ?? [])
        .filter((i): i is RequisitionItemDto => !!i)
        .map(
          (i, idx): ExportRequestItem => ({
            materialCode: (i.itemCode ?? "").trim(),
            materialName: i.itemName ?? "",
            requiredQty: Number(i.quantity) || 0,
            scannedQty: 0,
            warehouseCode: d.fromWhsCode ?? d.filler ?? "",
            partNumbers: i.partNumber ?? undefined,
            uom: i.uom ?? undefined,
            lineNum: idx,
            requisitionItemId: i.id,
            toWhsCode: (d.toWhsCode ?? "").trim() || undefined,
            extra: extras.includes((i.itemCode ?? "").trim()),
          }),
        ),
      transferInfo: {
        deliveryDate: this.formatUsDate(d.docDueDate ?? d.docDate),
        fromLabel: (d.uPurNvGiao ?? "").trim() || (d.fromWhsCode ?? ""),
        toLabel: (d.uPurNvNhan ?? "").trim() || (d.toWhsCode ?? ""),
      },
    };
  }

  private formatUsDate(value?: string | null): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
    return m ? `${m[2]}/${m[3]}/${m[1]}` : "";
  }

  /** "2026-10-12T00:00:00" → "12/10/2026" */
  private formatSapDate(value?: string | null): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
    return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
  }

  private buildMockHistory(): ExportHistoryRecord[] {
    const people = ["Nguyễn Văn A", "Trần Thị B", "Lê Văn C", "Phạm Thị D"];
    const names = [
      "Bu lông inox M8×40",
      "Vòng đệm phẳng M8",
      "Dây cáp điện 3×2.5mm",
      "Thân nhôm máng M16-1.2m",
      "Ốc vít M4×12",
      "Tụ điện 10uF",
    ];
    const list: ExportHistoryRecord[] = [];
    for (let n = 0; n < 28; n++) {
      const day = 6 - Math.floor(n / 3);
      const date = new Date(
        2026,
        9,
        Math.max(1, day),
        9 + (n % 8),
        (n * 17) % 60,
      );
      const itemCount = 1 + (n % 4);
      const items = Array.from({ length: itemCount }, (_, k) => {
        const code = String(58932 + n * 7 + k).padStart(8, "0");
        const boxCount = 1 + ((n + k) % 3);
        const perBox = 20 * (1 + ((n + k) % 5));
        const boxes: ExportScannedBox[] = Array.from(
          { length: boxCount },
          (__, b) => ({
            reelId: `2026100500${String(n * 10 + k).padStart(3, "0")}${b + 1}${code}`,
            materialCode: code,
            quantity: perBox,
            lot: `2026100${(b % 9) + 1}`,
            mfgDate: "14/08/2026",
            palletCode:
              b < 2 && k === 0
                ? `P0001202609${String(20 + n).padStart(2, "0")}`
                : "",
            location: `0${(n % 3) + 1}-A0${b + 1}`,
          }),
        );
        const exported = boxes.reduce((sum, b) => sum + b.quantity, 0);
        return {
          materialCode: code,
          materialName: names[(n + k) % names.length],
          requiredQty: exported,
          exportedQty: exported,
          warehouseCode: `0${(n % 3) + 1}`,
          boxes,
        };
      });
      list.push({
        id: n + 1,
        requestCode: `YC202610${String(601 - n * 3).padStart(4, "0")}`,
        exportedAt: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:00`,
        operator: people[n % people.length],
        warehouse: `Kho 0${(n % 3) + 1}`,
        items,
      });
    }
    return list;
  }
}
