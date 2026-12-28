import { Component, Inject, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
} from "@angular/cdk/drag-drop";
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import {
  ApprovalScenarioService,
  apiErrorText,
} from "../approval-scenario.service";
import {
  SignGroup,
  WarehouseGroup,
  WarehouseRole,
  WarehouseScenario,
} from "../approval-scenario.models";

export interface ScenarioEditDialogData {
  scenario: WarehouseScenario;
}

/**
 * Kịch bản của 1 kho nhận: gọi nhóm vào 2 phần (duyệt đề nghị / chỉ ký trên phiếu).
 * Mỗi nhóm 1 ô ký, kéo để đổi thứ tự; người ký = cả nhóm, quyền theo kho do Keycloak quyết định.
 */
@Component({
  selector: "jhi-scenario-edit-dialog",
  standalone: true,
  imports: [CommonModule, DragDropModule, MatDialogModule, MatIconModule],
  templateUrl: "./scenario-edit-dialog.component.html",
  styleUrls: ["./scenario-edit-dialog.component.scss"],
})
export class ScenarioEditDialogComponent {
  model: WarehouseScenario;
  groups: SignGroup[] = [];
  saving = false;
  readonly sections: { role: WarehouseRole; title: string; hint: string }[] = [
    {
      role: "receive",
      title: "Nhóm duyệt đề nghị",
      hint: "1 người trong nhóm có quyền kho này duyệt là xong; in tên người đã duyệt",
    },
    {
      role: "issue",
      title: "Nhóm ký trên phiếu",
      hint: "chỉ in ô ký để ký tay, ví dụ Thủ kho xuất, Vật tư ngành",
    },
  ];
  /** Chỉ ROLE_ADMIN_TEM được sửa; tài khoản khác chỉ xem */
  readonly canEdit = inject(AccountService).hasAnyAuthority(
    Authority.ADMIN_TEM,
  );

  constructor(
    private dialogRef: MatDialogRef<ScenarioEditDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) data: ScenarioEditDialogData,
    public service: ApprovalScenarioService,
    private notify: NotificationService,
  ) {
    this.model = {
      ...data.scenario,
      receive: [...data.scenario.receive],
      issue: [...data.scenario.issue],
    };
    this.service.getGroups().subscribe((g) => (this.groups = g));
  }

  /** Nhóm chưa gọi ở kho này (1 nhóm chỉ 1 ô ký) */
  freeGroups(): SignGroup[] {
    return this.groups.filter(
      (g) =>
        ![...this.model.receive, ...this.model.issue].some(
          (x) => x.groupId === g.id,
        ),
    );
  }

  addGroup(role: WarehouseRole, select: HTMLSelectElement): void {
    this.model[role].push({ groupId: Number(select.value) });
    select.value = "";
  }

  removeGroup(role: WarehouseRole, i: number): void {
    this.model[role].splice(i, 1);
  }

  dropGroup(role: WarehouseRole, e: CdkDragDrop<unknown>): void {
    moveItemInArray(this.model[role], e.previousIndex, e.currentIndex);
  }

  /** Số ô ký đứng trước phần này trên bản in */
  offset(role: WarehouseRole): number {
    return role === "issue" ? this.model.receive.length : 0;
  }

  userNames(g: WarehouseGroup): string {
    return this.service
      .usersOf(g)
      .map((u) => this.service.knownLabel(u.code))
      .join("\n");
  }

  save(): void {
    if (this.model.issue.length && !this.model.receive.length) {
      this.notify.error("Cần ít nhất 1 nhóm duyệt đề nghị");
      return;
    }
    this.saving = true;
    this.service.saveWarehouse(this.model).subscribe({
      next: () => {
        this.notify.success(
          `Đã lưu kịch bản kho ${this.service.warehouseLabel(this.model.warehouseCode)}`,
        );
        this.dialogRef.close(true);
      },
      error: (e: unknown) => {
        this.saving = false;
        this.notify.error(apiErrorText(e, "Không lưu được kịch bản"));
      },
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }
}
