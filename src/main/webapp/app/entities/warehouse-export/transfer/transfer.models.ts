/**
 * Xuất chuyển kho theo giỏ / phiên (thiết kế mới). Dữ liệu lấy từ API hiện có qua TransferService;
 * khi BE có API thì giữ nguyên các kiểu này để nối vào.
 */

/** Trạng thái xuất của phiếu */
export type TransferStatus = "waiting" | "exporting" | "done";

export const TRANSFER_STATUS_LABEL: Record<TransferStatus, string> = {
  waiting: "Chờ xuất",
  exporting: "Đang xuất",
  done: "Hoàn thành",
};

/** Nguồn tạo phiếu: ERP/SAP, WMS (tạo trên Tem-in) hoặc Planning gửi sang */
export type TransferSource = "ERP" | "WMS" | "PLANNING";

export const TRANSFER_SOURCE_LABEL: Record<TransferSource, string> = {
  ERP: "ERP / SAP",
  WMS: "WMS",
  PLANNING: "Planning",
};

/** Cách xuất 1 dòng trong phiên */
export type ExportMethod = "box" | "pallet" | "declare";

export const EXPORT_METHOD_LABEL: Record<ExportMethod, string> = {
  box: "Scan thùng",
  pallet: "Scan pallet",
  declare: "Khai báo",
};

/** 1 vật tư của phiếu */
export interface TransferItem {
  code: string;
  name: string;
  partNumber: string;
  uom: string;
  requiredQty: number;
  /** Tồn kho xuất (null = chưa có số liệu) */
  stockIssue: number | null;
  /** Vật tư phát sinh, thêm lúc đang xuất */
  extra: boolean;
}

/** 1 dòng đã xuất trong 1 phiên */
export interface TransferSessionLine {
  code: string;
  method: ExportMethod;
  qty: number;
  /** Diễn giải quy cách, vd "20×20 thùng" */
  detail: string;
  /** Số thùng (khai báo SL: 1 bản ghi = 1 thùng) */
  boxes: number;
}

/** Vật tư phát sinh (ngoài phiếu) xuất trong phiên */
export interface TransferExtraLine {
  code: string;
  name: string;
  qty: number;
  note: string;
}

/** 1 lần bấm Lưu phiên / Hoàn thành = 1 phiên */
export interface TransferSession {
  code: string;
  at: string;
  by: string;
  /** Phiên bấm Hoàn thành (đóng phiếu) */
  closing: boolean;
  /** Mã các phiếu xuất chung trong phiên */
  requestCodes: string[];
  lines: TransferSessionLine[];
  extras: TransferExtraLine[];
}

export interface TransferRequest {
  code: string;
  note: string;
  unit: string;
  fromWhs: string;
  /** Mã - tên kho */
  fromArea: string;
  toWhs: string;
  toArea: string;
  approver: string;
  approvedAt: string;
  requestDate: string;
  source: TransferSource;
  status: TransferStatus;
  /** Phiếu ERP đã đóng trên SAP */
  sapClosed: boolean;
  items: TransferItem[];
  sessions: TransferSession[];
  /** Đang tra tồn kho xuất */
  stockLoading: boolean;
  /** Mã nhân viên → "mã - họ tên" (người phê duyệt, người thực hiện) */
  userLabels: Record<string, string>;
}
