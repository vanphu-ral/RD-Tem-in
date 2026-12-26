export enum Authority {
  ADMIN = "ROLE_ADMIN",
  ROLE_PANACIM_VIEW = "ROLE_PANACIM_VIEW",
  ROLE_PANACIM_UPDATE = "ROLE_PANACIM_UPDATE",
  ROLE_PANACIM_APPROVE = "ROLE_PANACIM_APPROVE",
  ROLE_PANACIM_ADMIN = "ROLE_PANACIM_ADMIN",
  /** Quản trị Tem-in: thêm / sửa / xoá Kịch bản phê duyệt, Nhóm ký duyệt */
  ADMIN_TEM = "ROLE_ADMIN_TEM",
  /** Tài khoản chỉ xem: ẩn nút thao tác (*jhiNotViewOnly), chặn route có data.blockViewOnly */
  WMS_VIEW_ONLY = "ROLE_WMS_VIEW_ONLY",
  USER = "",
}
