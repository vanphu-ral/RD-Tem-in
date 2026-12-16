export enum Authority {
  ADMIN = "ROLE_ADMIN",
  ROLE_PANACIM_VIEW = "ROLE_PANACIM_VIEW",
  ROLE_PANACIM_UPDATE = "ROLE_PANACIM_UPDATE",
  ROLE_PANACIM_APPROVE = "ROLE_PANACIM_APPROVE",
  ROLE_PANACIM_ADMIN = "ROLE_PANACIM_ADMIN",
  /** Tài khoản chỉ xem: ẩn nút thao tác (*jhiNotViewOnly), chặn route có data.blockViewOnly */
  WMS_VIEW_ONLY = "ROLE_WMS_VIEW_ONLY",
  USER = "",
}
