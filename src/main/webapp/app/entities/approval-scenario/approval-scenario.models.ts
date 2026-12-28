export interface AppUser {
  code: string;
  name: string;
  email?: string;
}

export interface Warehouse {
  code: string;
  name: string;
}

/** Nhóm ký duyệt = chức danh + danh sách người có thể giữ chức danh đó */
export interface SignGroup {
  id: number;
  name: string;
  /** Tiêu đề ô ký trên bản in */
  printTitle: string;
  memberCodes: string[];
}

/** Group có sẵn trên SSO (Keycloak) */
export interface SsoGroup {
  id: string;
  name: string;
}

/** receive = nhóm duyệt đề nghị; issue = nhóm chỉ ký trên phiếu. Cả hai đều của kho nhận */
export type WarehouseRole = "receive" | "issue";

/**
 * 1 nhóm ký của kho = 1 ô ký trên bản in (thứ tự trong mảng = thứ tự ô). Người ký = cả nhóm;
 * ai duyệt được kho nào thì do quyền kho trên Keycloak (whsCode) quyết định.
 */
export interface WarehouseGroup {
  groupId: number;
}

/** Kịch bản của 1 kho nhận: quyết định người duyệt và các ô ký của phiếu đề nghị về kho này */
export interface WarehouseScenario
  extends Record<WarehouseRole, WarehouseGroup[]> {
  warehouseCode: string;
  /** Kịch bản riêng của kho đã có trên BE (kể cả đang ngừng dùng); null = chưa có */
  id: number | null;
  active: boolean;
  updatedBy: string;
  updatedAt: string;
}

/** Người duyệt đề nghị về 1 kho nhận */
export interface ResolvedApprover {
  scenarioId: number | null;
  warehouseCode: string;
  groups: { group: SignGroup; users: AppUser[] }[];
}

/** Chữ cái đầu của tên (tiếng Việt: lấy tên, không lấy họ) cho avatar gợi ý */
export function userInitials(u: AppUser): string {
  const words = u.name.trim().split(/\s+/);
  const last = words[words.length - 1] ?? "";
  return (last[0] ?? u.code[0] ?? "?").toUpperCase();
}

/** Chuẩn hoá để tìm không phân biệt hoa thường / dấu */
export function foldText(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}
