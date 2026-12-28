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
  WarehouseGroup,
  WarehouseRole,
  WarehouseScenario,
  foldText,
} from "../approval-scenario.models";
import {
  ScenarioEditDialogComponent,
  ScenarioEditDialogData,
} from "../scenario-edit-dialog/scenario-edit-dialog.component";

type ColumnKey = "warehouse" | WarehouseRole | "updated";

/** Kịch bản người duyệt: mỗi kho 1 dòng, gọi các nhóm ký duyệt vào từng vai trò */
@Component({
  selector: "jhi-approval-scenario-list",
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatIconModule],
  templateUrl: "./approval-scenario-list.component.html",
  styleUrls: ["./approval-scenario-list.component.scss"],
})
export class ApprovalScenarioListComponent implements OnInit {
  filters: Record<ColumnKey, string> = {
    warehouse: "",
    receive: "",
    issue: "",
    updated: "",
  };
  readonly columns: { key: ColumnKey; title: string; placeholder: string }[] = [
    { key: "warehouse", title: "Kho nhận", placeholder: "Mã, tên kho..." },
    {
      key: "receive",
      title: "Nhóm duyệt đề nghị",
      placeholder: "Nhóm, mã NV, họ tên...",
    },
    {
      key: "issue",
      title: "Nhóm ký trên phiếu",
      placeholder: "Nhóm, mã NV, họ tên...",
    },
    { key: "updated", title: "Cập nhật", placeholder: "Người, ngày..." },
  ];
  rows: WarehouseScenario[] = [];
  readonly roles: WarehouseRole[] = ["receive", "issue"];
  /** Chỉ ROLE_ADMIN_TEM được sửa; tài khoản khác chỉ xem */
  readonly canEdit = inject(AccountService).hasAnyAuthority(
    Authority.ADMIN_TEM,
  );

  constructor(
    public service: ApprovalScenarioService,
    private dialog: MatDialog,
    private router: Router,
    private location: Location,
    private notify: NotificationService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.service.getWarehouseScenarios().subscribe({
      next: (list) => (this.rows = list),
      error: (e: unknown) =>
        this.notify.error(apiErrorText(e, "Không tải được kịch bản")),
    });
  }

  /** Lọc theo ô tìm ở header từng cột (không phân biệt hoa thường, dấu) */
  get filteredRows(): WarehouseScenario[] {
    return this.rows.filter((r) =>
      this.columns.every((c) =>
        foldText(this.cellText(r, c.key)).includes(
          foldText(this.filters[c.key]),
        ),
      ),
    );
  }

  /** Cấu hình đang ngừng dùng coi như chưa gọi nhóm nào */
  groupsOf(r: WarehouseScenario, role: WarehouseRole): WarehouseGroup[] {
    return r.active ? r[role] : [];
  }

  userNames(g: WarehouseGroup): string {
    return this.service
      .usersOf(g)
      .map((u) => this.service.knownLabel(u.code))
      .join("\n");
  }

  updatedText(r: WarehouseScenario): string {
    return r.active ? `${r.updatedBy} · ${r.updatedAt}` : "";
  }

  back(): void {
    this.location.back();
  }

  openGroups(): void {
    void this.router.navigate(["/approval-scenario/sign-groups"]);
  }

  edit(scenario: WarehouseScenario): void {
    this.dialog
      .open<ScenarioEditDialogComponent, ScenarioEditDialogData, boolean>(
        ScenarioEditDialogComponent,
        {
          width: "760px",
          maxWidth: "96vw",
          autoFocus: false,
          disableClose: true,
          data: { scenario },
        },
      )
      .afterClosed()
      .subscribe((saved) => saved && this.load());
  }

  private cellText(r: WarehouseScenario, key: ColumnKey): string {
    if (key === "warehouse") {
      return this.service.warehouseLabel(r.warehouseCode);
    }
    if (key === "updated") {
      return this.updatedText(r);
    }
    const groups = this.groupsOf(r, key);
    if (!groups.length) {
      return key === "receive" ? "Chưa có nhóm duyệt" : "";
    }
    return groups
      .map((g) => `${this.service.group(g.groupId)?.name} ${this.userNames(g)}`)
      .join(" ");
  }
}
