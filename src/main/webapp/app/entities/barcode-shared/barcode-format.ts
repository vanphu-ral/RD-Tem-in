/**
 * Định dạng dùng chung cho các màn hình Quản lý barcode
 * (lệnh sản xuất, giám sát sản xuất, profile, nhóm thiết bị).
 */

export type NzTagStatus =
  | "default"
  | "processing"
  | "success"
  | "warning"
  | "error";

export interface WorkOrderStatusInfo {
  value: number;
  label: string;
  tag: NzTagStatus;
}

// Mã trạng thái lưu ở cột Scan_workOrder.working
export const WORK_ORDER_STATUS = {
  WAITING: 0,
  RUNNING: 1,
  FINISH: 2,
  PAUSED: 3,
} as const;

export const WORK_ORDER_STATUSES: WorkOrderStatusInfo[] = [
  { value: WORK_ORDER_STATUS.WAITING, label: "Chờ chạy", tag: "default" },
  { value: WORK_ORDER_STATUS.RUNNING, label: "Đang chạy", tag: "processing" },
  { value: WORK_ORDER_STATUS.PAUSED, label: "Tạm dừng", tag: "warning" },
  { value: WORK_ORDER_STATUS.FINISH, label: "Hoàn thành", tag: "success" },
];

export function workOrderStatus(
  value: number | null | undefined,
): WorkOrderStatusInfo {
  return (
    WORK_ORDER_STATUSES.find((s) => s.value === value) ?? {
      value: -1,
      label: "Không xác định",
      tag: "default",
    }
  );
}

const pad = (n: number): string => n.toString().padStart(2, "0");

/**
 * Chấp nhận Date, timestamp, chuỗi "yyyy-MM-dd HH:mm:ss(.SSS)" của SQL Server
 * hoặc chuỗi ISO có múi giờ.
 */
export function parseServerDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    return new Date(value);
  }
  const text = String(value).trim();
  const local =
    /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?$/.exec(
      text,
    );
  if (local) {
    const [, y, mo, d, h = "0", mi = "0", s = "0"] = local;
    return new Date(+y, +mo - 1, +d, +h, +mi, +s);
  }
  const parsed = new Date(text);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/** dd/MM/yyyy HH:mm (hoặc dd/MM/yyyy khi withTime = false) */
export function formatDateTime(value: unknown, withTime = true): string {
  const date = parseServerDate(value);
  if (!date) {
    return "";
  }
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return withTime
    ? `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    : day;
}

/** yyyy-MM-dd theo giờ địa phương — định dạng backend nhận cho bộ lọc ngày */
export function toApiDate(date: Date | null | undefined): string | null {
  if (!date) {
    return null;
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** yyyy-MM-dd HH:mm:ss — định dạng các cột thời gian kiểu chuỗi ở backend */
export function nowForApi(): string {
  const d = new Date();
  return `${toApiDate(d)!} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const numberFormatter = new Intl.NumberFormat("vi-VN");

/** 36000 -> "36.000" */
export function formatNumber(value: unknown, fractionDigits?: number): string {
  if (value === null || value === undefined || value === "") {
    return "0";
  }
  const n = Number(value);
  if (isNaN(n)) {
    return String(value);
  }
  if (fractionDigits === undefined) {
    return numberFormatter.format(n);
  }
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(n);
}

/** Số giây -> HH:mm:ss */
export function formatDuration(
  totalSeconds: number | null | undefined,
): string {
  const s = Math.max(0, Math.floor(totalSeconds ?? 0));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
