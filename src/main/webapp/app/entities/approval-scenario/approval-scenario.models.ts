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

export type WarehouseRole = "receive" | "issue";

/** 1 nhóm trong 1 kho: thứ tự trong mảng = thứ tự ô ký trên bản in */
export interface ScenarioGroup {
  groupId: number | null;
  /** Người được duyệt ở kho này, chọn trong memberCodes của nhóm */
  userCodes: (string | null)[];
}

export interface ScenarioWarehouse {
  warehouseCode: string | null;
  role: WarehouseRole;
  groups: ScenarioGroup[];
}

export interface ApprovalScenario {
  id: number;
  name: string;
  active: boolean;
  warehouses: ScenarioWarehouse[];
  updatedBy: string;
  updatedAt: string;
}

/** Kết quả tra người duyệt theo kho */
export interface ResolvedApprover {
  scenario: ApprovalScenario;
  groups: { group: SignGroup; users: AppUser[] }[];
}

/** Người duyệt của 1 đề nghị + kho / vai trò mà kịch bản áp dụng */
export interface ResolvedRequestApprover extends ResolvedApprover {
  warehouseCode: string;
  role: WarehouseRole;
}

export const ROLE_LABEL: Record<WarehouseRole, string> = {
  receive: "Kho nhận",
  issue: "Kho xuất",
};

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
