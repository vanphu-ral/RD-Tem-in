import { Routes } from "@angular/router";
import { UserRouteAccessService } from "app/core/auth/user-route-access.service";

export const APPROVAL_SCENARIO_ROUTES: Routes = [
  {
    path: "",
    canActivate: [UserRouteAccessService],
    loadComponent: () =>
      import("./list/approval-scenario-list.component").then(
        (m) => m.ApprovalScenarioListComponent,
      ),
  },
  {
    path: "sign-groups",
    canActivate: [UserRouteAccessService],
    data: { pageTitle: "Nhóm ký duyệt" },
    loadComponent: () =>
      import("./sign-group/sign-group.component").then(
        (m) => m.SignGroupComponent,
      ),
  },
];
