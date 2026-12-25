import { Routes } from "@angular/router";
import { UserRouteAccessService } from "app/core/auth/user-route-access.service";

export const MATERIAL_REQUEST_ROUTES: Routes = [
  {
    path: "",
    canActivate: [UserRouteAccessService],
    loadComponent: () =>
      import("./list/material-request-list.component").then(
        (m) => m.MaterialRequestListComponent,
      ),
  },
  {
    path: "approval",
    canActivate: [UserRouteAccessService],
    data: { pageTitle: "Phê duyệt đề nghị lĩnh", mode: "approve" },
    loadComponent: () =>
      import("./list/material-request-list.component").then(
        (m) => m.MaterialRequestListComponent,
      ),
  },
];
