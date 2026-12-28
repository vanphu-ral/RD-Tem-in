import type { ResolvedApprover } from "app/entities/approval-scenario/approval-scenario.models";
import type { MaterialRequisitionDto } from "./material-request-api.service";

/**
 * Trạng thái BE: NEW (nháp) → PENDING (chờ duyệt) → APPROVED (đã duyệt — bên Xuất hiện "Chờ xuất")
 * → EXPORTING (đang xuất) → DONE (hoàn thành); PENDING → REJECTED (từ chối). Đề nghị lĩnh / Phê duyệt / Xuất chuyển kho chung 1 bảng.
 */
export type MaterialRequestStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "exporting"
  | "done";

export const STATUS_LABEL: Record<MaterialRequestStatus, string> = {
  draft: "Nháp",
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  exporting: "Đang xuất",
  done: "Hoàn thành",
};

/** Thông tin vật tư tra theo mã */
export interface MaterialInfo {
  code: string;
  name: string;
  partNumber: string;
  unit: string;
  /** Nhóm vật tư — OITM / BOM; chỉ để xem, không lưu */
  group?: string;
  /** Thông số kỹ thuật, nhà cung cấp — chỉ BOM có; chỉ để xem, không lưu */
  spec?: string;
  vendor?: string;
  /** Các part đang có trong kho xuất, vd "A,B"; chỉ để xem, không lưu */
  stockParts?: string;
  /** Tổng tồn kho (mọi kho) — null: chưa có dữ liệu tồn */
  stockTotal: number | null;
  /** Tồn kho xuất */
  stockIssue: number | null;
  /** Tồn kho nhận */
  stockReceive: number | null;
}

export interface MaterialRequestItem extends MaterialInfo {
  qty: number;
}

export interface MaterialRequest {
  /** id phiếu BE (/api/material-requisitions) — null khi chưa lưu (vd phiếu SAP chờ duyệt) */
  id?: number | null;
  /** Mã đề nghị: phiếu tạo trên Tem-in = id, phiếu lấy từ SAP = docEntry */
  code: string;
  /** Phiếu lấy từ SAP: docEntry của OWTQ */
  docEntry?: number | null;
  source: "WMS" | "SAP" | "PLANNING";
  requesterCode: string;
  requesterName: string;
  unit: string;
  fromWarehouse: string;
  toWarehouse: string;
  createdAt: string;
  requiredDate: string;
  description: string;
  status: MaterialRequestStatus;
  scenarioId: number | null;
  /** Người duyệt / từ chối */
  approvedBy?: string;
  approvedAt?: string;
  /** Lý do từ chối */
  refuseReason?: string;
  /** Số mã / tổng SL theo phiếu — dùng ở danh sách (chưa tải dòng vật tư) */
  itemCount?: number;
  totalQuantity?: number;
  items: MaterialRequestItem[];
  /** id các dòng vật tư đã lưu — xoá khi lưu lại đề nghị */
  oldItemIds?: (number | null)[];
  /** Bản ghi phiếu gốc từ BE — giữ các trường không sửa khi PUT */
  raw?: MaterialRequisitionDto;
}

/** Dòng preview vật tư theo BOM / Work Order */
export interface SourceLine {
  code: string;
  name: string;
  /** Part theo BOM / SAP, nhiều part cách nhau dấu phẩy: "A,B" */
  partNumber: string;
  /** Các part đang có trong kho xuất, vd "A,B" */
  stockParts?: string;
  /** ĐVT — có khi lấy từ BOM QMS */
  unit?: string;
  group?: string;
  spec?: string;
  vendor?: string;
  /** Định mức / 1 sản phẩm */
  norm: number;
  altCodes: string[];
  needQty: number;
  /** null: chưa có dữ liệu tồn */
  stockIssue: number | null;
  stockReceive: number | null;
  /** Dự kiến SL cần nhận — sửa được */
  expectQty: number;
}

/** Tồn WMS của 1 mã SAP tại 1 kho ERP, tách theo part trong kho — POST /api/inventory/stock-by-saps */
export interface SapWarehouseStock {
  sapCode: string;
  /** "ALL" = tổng mọi kho (không tách part) */
  warehouseCode: string;
  /** "" = thùng không khai part */
  partNumber: string;
  quantity: number;
}

export interface SourceResult {
  productCode: string;
  productName: string;
  bomCode: string;
  version: string;
  quantity: number;
  lines: SourceLine[];
}

/** Tài khoản đang đăng nhập có duyệt được phiếu không */
export interface ApproveCheck {
  /** null: kho nhận chưa có kịch bản */
  approver: ResolvedApprover | null;
  /** Lý do tài khoản không duyệt được ("" = duyệt được) */
  blockedReason: string;
}
