/**
 * Cấu hình API của Đề nghị lĩnh vật tư + Kịch bản người duyệt — MỘT chỗ duy nhất để đổi địa chỉ.
 *
 * GATEWAY = ""   → gọi thẳng từng hệ thống như hiện tại (cột `direct`).
 * GATEWAY = "https://gateway.xxx" → mọi API đi qua gateway: `${GATEWAY}${gatewayRoute}`.
 *
 * Danh sách API + route gateway (bàn giao): Documents/RD-Tem-in API Gateway/Danh-sach-API.xlsx
 * Thêm / đổi API ở đây thì cập nhật luôn file Excel đó.
 */
import { environment } from "app/environments/environment";

export const GATEWAY: string = "";

export interface ApiDef {
  /** URL gọi thẳng. Bắt đầu bằng "/" = API backend RD-Tem-in (qua SERVER_API_URL) */
  direct: string;
  /** Route khi đi qua gateway — dự kiến, chốt khi cấu hình gateway */
  gatewayRoute: string;
}

export const MR_API = {
  /**
   * QMS eBOM — chi tiết BOM chính thức theo mã TP/BTP + version. Đi qua gateway (gateway tự gắn X-API-Key).
   * Dùng gateway nội bộ: https://ral-imes-gateway.rangdong.com.vn:59008/e-bom hiện chưa route tới eBOM
   * (thử 26/12: trả status của gateway) — sửa route xong thì đổi địa chỉ ở đây.
   */
  qmsBomDetails: {
    direct: "http://192.168.68.110:9008/e-bom/api/integrations/qms/bom-details",
    gatewayRoute: "/qms/api/integrations/qms/bom-details",
  },
  /** tem-in-info — thông tin Work Order + danh sách vật tư: GET .../{woId} */
  workOrders: {
    direct: "http://192.168.68.86:9090/tem-in-info/api/work-orders",
    gatewayRoute: "/tem-in-info/api/work-orders",
  },
  /** tem-in-info — phiếu yêu cầu chuyển kho SAP (OWTQ): GET ...?page=&size= / .../{docEntry} (kèm dòng WTQ1) */
  owtq: {
    direct: `${environment.planningSapApiUrl}/owtq`,
    gatewayRoute: "/tem-in-info/api/owtq",
  },
  /** RD-Tem-in BE — SAP OITM theo mã SAP (tên, part, ĐVT): GET .../{itemCode} */
  sapOitmByItemCode: {
    direct: "/api/sap-oitms/itemCode",
    gatewayRoute: "/rd-tem-in/api/sap-oitms/itemCode",
  },
  /** RD-Tem-in BE — tìm vật tư SAP theo tên: GET ...?name= */
  sapOitmSearch: {
    direct: "/api/sap-oitms/search",
    gatewayRoute: "/rd-tem-in/api/sap-oitms/search",
  },
  /** RD-Tem-in BE — tồn WMS theo mã SAP × kho ERP, tách theo part trong kho */
  stockBySaps: {
    direct: "/api/inventory/stock-by-saps",
    gatewayRoute: "/rd-tem-in/api/inventory/stock-by-saps",
  },
  /** Keycloak Admin API — danh sách user (Nhóm ký duyệt › chọn user). Cần Bearer token người đăng nhập */
  keycloakUsers: {
    direct: "http://192.168.68.110:9008/apisix/gateway/keycloak/users",
    gatewayRoute: "/apisix/gateway/keycloak/users",
  },
  /**
   * RD-Tem-in BE (gọi hộ Planning, tránh CORS) — group SSO: GET → [{ id, name }];
   * user của 1 group: GET .../{groupId}/members
   */
  ssoGroups: {
    direct: "/api/sso/groups",
    gatewayRoute: "/rd-tem-in/api/sso/groups",
  },
  /** Tem-in BE (environment.baseInTemApiUrl) — phiếu đề nghị lĩnh vật tư (mã đề nghị = id) */
  materialRequisitions: {
    direct: `${environment.baseInTemApiUrl}/material-requisitions`,
    gatewayRoute: "/rd-tem-in/api/material-requisitions",
  },
  /** Tem-in BE — dòng vật tư của phiếu đề nghị lĩnh */
  materialRequisitionItems: {
    direct: `${environment.baseInTemApiUrl}/material-requisition-items`,
    gatewayRoute: "/rd-tem-in/api/material-requisition-items",
  },
  /** Tem-in BE (environment.baseInTemApiUrl) — Kịch bản người duyệt: nhóm ký */
  approvalGroups: {
    direct: `${environment.baseInTemApiUrl}/approval-groups`,
    gatewayRoute: "/rd-tem-in/api/approval-groups",
  },
  /** RD-Tem-in BE — thành viên nhóm ký */
  approvalGroupMembers: {
    direct: `${environment.baseInTemApiUrl}/approval-group-members`,
    gatewayRoute: "/rd-tem-in/api/approval-group-members",
  },
  /** RD-Tem-in BE — kịch bản người duyệt */
  approvalScenarios: {
    direct: `${environment.baseInTemApiUrl}/approval-scenarios`,
    gatewayRoute: "/rd-tem-in/api/approval-scenarios",
  },
  /** RD-Tem-in BE — kho áp dụng kịch bản */
  approvalScenarioAreas: {
    direct: `${environment.baseInTemApiUrl}/approval-scenario-areas`,
    gatewayRoute: "/rd-tem-in/api/approval-scenario-areas",
  },
  /** RD-Tem-in BE — nhóm ký của từng kho (thứ tự ô ký) */
  approvalScenarioSteps: {
    direct: `${environment.baseInTemApiUrl}/approval-scenario-steps`,
    gatewayRoute: "/rd-tem-in/api/approval-scenario-steps",
  },
} satisfies Record<string, ApiDef>;
