import { Component, OnInit, inject } from "@angular/core";
import { CommonModule, Location } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import {
  ApprovalScenarioService,
  apiErrorText,
} from "../approval-scenario.service";
import {
  ApprovalScenario,
  ROLE_LABEL,
  WarehouseRole,
} from "../approval-scenario.models";
import {
  ScenarioEditDialogComponent,
  ScenarioEditDialogData,
} from "../scenario-edit-dialog/scenario-edit-dialog.component";
import { ClampTipDirective } from "app/shared/clamp-tip/clamp-tip.directive";
import { FULL_DIALOG } from "app/entities/material-request/shared/full-dialog";
import { MrConfirmService } from "app/entities/material-request/shared/mr-confirm-dialog.component";

interface WarehouseLookupRow {
  warehouse: string;
  role: WarehouseRole;
  scenario: ApprovalScenario | null;
  groups: { name: string; users: string[] }[];
}

@Component({
  selector: "jhi-approval-scenario-list",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatIconModule,
    ClampTipDirective,
  ],
  templateUrl: "./approval-scenario-list.component.html",
  styleUrls: ["./approval-scenario-list.component.scss"],
})
export class ApprovalScenarioListComponent implements OnInit {
  tab: "scenario" | "warehouse" = "scenario";
  search = "";
  scenarios: ApprovalScenario[] = [];
  readonly roleLabel = ROLE_LABEL;
  /** Chỉ ROLE_ADMIN_TEM được thêm / sửa / xoá; tài khoản khác chỉ xem */
  readonly canEdit = inject(AccountService).hasAnyAuthority(
    Authority.ADMIN_TEM,
  );

  constructor(
    private service: ApprovalScenarioService,
    private dialog: MatDialog,
    private router: Router,
    private location: Location,
    private notify: NotificationService,
    private confirm: MrConfirmService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getScenarios().subscribe({
      next: (list) => (this.scenarios = list),
      error: (e: unknown) =>
        this.notify.error(apiErrorText(e, "Không tải được danh sách kịch bản")),
    });
  }

  get filteredScenarios(): ApprovalScenario[] {
    const q = this.search.trim().toLowerCase();
    if (!q) {
      return this.scenarios;
    }
    return this.scenarios.filter((s) =>
      [s.name, ...this.warehouseLabels(s), this.groupNames(s)]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }

  /** Tab Tra theo kho: mọi kho, kho chưa có kịch bản để cuối */
  get lookupRows(): WarehouseLookupRow[] {
    const rows: WarehouseLookupRow[] = [];
    for (const w of this.service.warehouses) {
      const hits = this.scenarios.flatMap((s) =>
        s.active
          ? s.warehouses
              .filter((x) => x.warehouseCode === w.code)
              .map((x) => ({ s, x }))
          : [],
      );
      if (!hits.length) {
        rows.push({
          warehouse: this.service.warehouseLabel(w.code),
          role: "receive",
          scenario: null,
          groups: [],
        });
        continue;
      }
      for (const { s, x } of hits) {
        rows.push({
          warehouse: this.service.warehouseLabel(w.code),
          role: x.role,
          scenario: s,
          groups: x.groups.map((g) => ({
            name: this.service.group(g.groupId)?.name ?? "?",
            users: g.userCodes.map((c) => {
              const u = this.service.user(c);
              return u ? `${u.code} - ${u.name}` : (c ?? "");
            }),
          })),
        });
      }
    }
    const q = this.search.trim().toLowerCase();
    const filtered = q
      ? rows.filter((r) =>
          [
            r.warehouse,
            r.scenario?.name ?? "",
            ...r.groups.flatMap((g) => [g.name, ...g.users]),
          ]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : rows;
    return filtered.sort((a, b) => Number(!a.scenario) - Number(!b.scenario));
  }

  warehouseLabels(s: ApprovalScenario): string[] {
    return s.warehouses.map((w) =>
      this.service.warehouseLabel(w.warehouseCode),
    );
  }

  /** Các nhóm dùng trong kịch bản, giữ thứ tự xuất hiện */
  groupNames(s: ApprovalScenario): string {
    const ids: number[] = [];
    for (const w of s.warehouses) {
      for (const g of w.groups) {
        if (g.groupId != null && !ids.includes(g.groupId)) {
          ids.push(g.groupId);
        }
      }
    }
    return ids.map((id) => this.service.group(id)?.name ?? "").join(", ");
  }

  roleOf(s: ApprovalScenario): string {
    const roles = new Set(s.warehouses.map((w) => w.role));
    return roles.size === 1
      ? `(${ROLE_LABEL[[...roles][0]].toLowerCase()})`
      : "";
  }

  back(): void {
    this.location.back();
  }

  openGroups(): void {
    void this.router.navigate(["/approval-scenario/sign-groups"]);
  }

  edit(scenario?: ApprovalScenario): void {
    this.dialog
      .open<ScenarioEditDialogComponent, ScenarioEditDialogData, boolean>(
        ScenarioEditDialogComponent,
        {
          ...FULL_DIALOG,
          autoFocus: false,
          disableClose: true,
          data: { scenario },
        },
      )
      .afterClosed()
      .subscribe((saved) => saved && this.load());
  }

  remove(s: ApprovalScenario): void {
    this.confirm
      .ask({
        title: `Xoá kịch bản ${s.name}?`,
        message: "Đề nghị về các kho của kịch bản này sẽ không gửi duyệt được.",
        confirmText: "Xoá",
        danger: true,
      })
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.service.deleteScenario(s.id).subscribe({
          next: () => {
            this.notify.success(`Đã xoá kịch bản ${s.name}`);
            this.load();
          },
          error: (e: unknown) => {
            this.notify.error(apiErrorText(e, "Không xoá được kịch bản"));
            this.load();
          },
        });
      });
  }
}
