import { Component, Inject, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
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
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import {
  ApprovalScenarioService,
  apiErrorText,
} from "../approval-scenario.service";
import {
  AppUser,
  ApprovalScenario,
  ScenarioGroup,
  ScenarioWarehouse,
  SignGroup,
  foldText,
  userInitials,
} from "../approval-scenario.models";

export interface ScenarioEditDialogData {
  scenario?: ApprovalScenario;
}

interface RowErrors {
  warehouse?: string;
  groups?: string;
  /** lỗi theo nhóm: index nhóm → thông báo */
  group: Record<number, string>;
}

@Component({
  selector: "jhi-scenario-edit-dialog",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DragDropModule,
    MatDialogModule,
    MatIconModule,
    MatAutocompleteModule,
  ],
  templateUrl: "./scenario-edit-dialog.component.html",
  styleUrls: ["./scenario-edit-dialog.component.scss"],
})
export class ScenarioEditDialogComponent {
  model: ApprovalScenario;
  selected = 0;
  groups: SignGroup[] = [];
  submitted = false;
  nameError = "";
  errors: (RowErrors | undefined)[] = [];
  readonly userInitials = userInitials;
  /** Chỉ ROLE_ADMIN_TEM được thêm / sửa / xoá; tài khoản khác chỉ xem */
  readonly canEdit = inject(AccountService).hasAnyAuthority(
    Authority.ADMIN_TEM,
  );

  /**
   * Chữ đang gõ để lọc ở ô nhóm / ô người. Chưa gõ (undefined) = hiện nhãn đã chọn + đủ danh sách;
   * đóng panel thì xoá → ô trở lại nhãn đã chọn (gõ bừa không làm mất lựa chọn cũ).
   */
  private groupQuery = new Map<ScenarioGroup, string>();
  private userQuery = new Map<ScenarioGroup, Record<number, string>>();

  constructor(
    private dialogRef: MatDialogRef<ScenarioEditDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) data: ScenarioEditDialogData,
    public service: ApprovalScenarioService,
    private notify: NotificationService,
  ) {
    this.model = data.scenario
      ? (JSON.parse(JSON.stringify(data.scenario)) as ApprovalScenario)
      : {
          id: 0,
          name: "",
          active: true,
          warehouses: [],
          updatedBy: "",
          updatedAt: "",
        };
    if (this.canEdit && !this.model.warehouses.length) {
      this.addWarehouse();
    }
    this.service.getGroups().subscribe((g) => (this.groups = g));
  }

  /** Nhãn ghi vào ô ngay khi chọn (giá trị option là id nhóm / mã user) */
  /** Nhận id (khi chọn option) hoặc chuỗi nhãn (khi ngModel ghi vào ô) */
  readonly groupLabel = (v: number | string | null): string =>
    typeof v === "string" ? v : (this.service.group(v)?.name ?? "");
  readonly userLabel = (code: string | null): string => {
    const u = code ? this.service.user(code) : undefined;
    return code ? (u && u.name !== code ? `${code} - ${u.name}` : code) : "";
  };

  get title(): string {
    if (!this.canEdit) {
      return `Kịch bản người duyệt: ${this.model.name}`;
    }
    return this.model.id
      ? `Chỉnh sửa kịch bản người duyệt: ${this.model.name}`
      : "Thêm kịch bản người duyệt";
  }

  get current(): ScenarioWarehouse | undefined {
    return this.model.warehouses[this.selected];
  }

  addWarehouse(): void {
    this.model.warehouses.push({
      warehouseCode: null,
      role: "receive",
      groups: [],
    });
    this.selected = this.model.warehouses.length - 1;
  }

  removeWarehouse(i: number): void {
    this.model.warehouses.splice(i, 1);
    if (this.selected >= this.model.warehouses.length) {
      this.selected = Math.max(0, this.model.warehouses.length - 1);
    }
    this.revalidate();
  }

  addGroup(): void {
    this.current?.groups.push({ groupId: null, userCodes: [null] });
  }

  removeGroup(i: number): void {
    this.current?.groups.splice(i, 1);
    this.revalidate();
  }

  dropGroup(e: CdkDragDrop<ScenarioGroup[]>): void {
    if (this.current) {
      moveItemInArray(this.current.groups, e.previousIndex, e.currentIndex);
      this.revalidate();
    }
  }

  /** Đổi nhóm → bỏ người không thuộc nhóm mới */
  onGroupChange(g: ScenarioGroup): void {
    const members = this.service.group(g.groupId)?.memberCodes ?? [];
    g.userCodes = g.userCodes.map((c) => (c && members.includes(c) ? c : null));
    if (!g.userCodes.length) {
      g.userCodes = [null];
    }
    this.revalidate();
  }

  addUser(g: ScenarioGroup): void {
    g.userCodes.push(null);
  }

  removeUser(g: ScenarioGroup, j: number): void {
    this.userQuery.delete(g);
    g.userCodes.splice(j, 1);
    this.revalidate();
  }

  /** Nhóm chưa dùng ở kho này (giữ nhóm đang chọn của chính dòng), lọc theo chữ đang gõ */
  groupOptions(current: ScenarioGroup): SignGroup[] {
    const used = (this.current?.groups ?? [])
      .filter((x) => x !== current)
      .map((x) => x.groupId);
    const q = foldText(this.groupQuery.get(current));
    return this.groups.filter(
      (g) =>
        !used.includes(g.id) &&
        (!q || foldText(`${g.name} ${g.printTitle}`).includes(q)),
    );
  }

  /** Người trong nhóm, bỏ người đã chọn ở ô khác cùng nhóm, lọc theo chữ đang gõ */
  userOptions(g: ScenarioGroup, j: number): AppUser[] {
    const members = this.service.group(g.groupId)?.memberCodes ?? [];
    const taken = g.userCodes.filter((c, k) => k !== j);
    const q = foldText(this.userQuery.get(g)?.[j]);
    return members
      .filter((c) => !taken.includes(c))
      .map((c) => this.service.user(c) ?? { code: c, name: c })
      .filter((u) => !q || foldText(`${u.code} ${u.name}`).includes(q));
  }

  groupText(g: ScenarioGroup): string {
    return this.groupQuery.get(g) ?? this.groupName(g);
  }

  onGroupType(g: ScenarioGroup, text: string): void {
    this.groupQuery.set(g, text);
  }

  onGroupPicked(g: ScenarioGroup, e: MatAutocompleteSelectedEvent): void {
    this.groupQuery.delete(g);
    const id = e.option.value as number;
    if (g.groupId !== id) {
      g.groupId = id;
      this.onGroupChange(g);
    }
  }

  onGroupClosed(g: ScenarioGroup): void {
    this.groupQuery.delete(g);
  }

  userText(g: ScenarioGroup, j: number): string {
    const q = this.userQuery.get(g)?.[j];
    if (q !== undefined) {
      return q;
    }
    return this.userLabel(g.userCodes[j]);
  }

  onUserType(g: ScenarioGroup, j: number, text: string): void {
    this.userQuery.set(g, { ...this.userQuery.get(g), [j]: text });
  }

  onUserPicked(
    g: ScenarioGroup,
    j: number,
    e: MatAutocompleteSelectedEvent,
  ): void {
    this.userQuery.delete(g);
    g.userCodes[j] = e.option.value as string;
    this.revalidate();
  }

  onUserClosed(g: ScenarioGroup): void {
    this.userQuery.delete(g);
  }

  /** Bấm vào ô → bôi đen nhãn cũ để gõ đè ngay */
  selectAll(e: FocusEvent): void {
    (e.target as HTMLInputElement | null)?.select();
  }

  trackIndex(i: number): number {
    return i;
  }

  groupSize(g: ScenarioGroup): number {
    return this.service.group(g.groupId)?.memberCodes.length ?? 0;
  }

  groupName(g: ScenarioGroup): string {
    return this.service.group(g.groupId)?.name ?? "";
  }

  rowHasError(i: number): boolean {
    const e = this.errors[i];
    return (
      !!e && (!!e.warehouse || !!e.groups || Object.keys(e.group).length > 0)
    );
  }

  revalidate(): void {
    if (this.submitted) {
      this.validate();
    }
  }

  save(): void {
    this.submitted = true;
    if (!this.validate()) {
      const first = this.errors.findIndex((_, i) => this.rowHasError(i));
      if (first >= 0) {
        this.selected = first;
      }
      this.notify.error("Còn dòng chưa hợp lệ, kiểm tra các ô báo đỏ");
      return;
    }
    // Bỏ ô người trống trước khi lưu
    for (const w of this.model.warehouses) {
      for (const g of w.groups) {
        g.userCodes = g.userCodes.filter((c) => !!c);
      }
    }
    this.model.name = this.model.name.trim();
    this.service.saveScenario(this.model).subscribe({
      next: () => {
        this.notify.success(`Đã lưu kịch bản ${this.model.name}`);
        this.dialogRef.close(true);
      },
      error: (e: unknown) =>
        this.notify.error(apiErrorText(e, "Không lưu được kịch bản")),
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }

  private validate(): boolean {
    this.nameError = this.model.name.trim() ? "" : "Chưa nhập tên kịch bản";
    this.errors = this.model.warehouses.map((w, i) => {
      const e: RowErrors = { group: {} };
      if (!w.warehouseCode) {
        e.warehouse = "Chưa chọn kho";
      } else {
        const dupIdx = this.model.warehouses.findIndex(
          (x, k) =>
            k < i && x.warehouseCode === w.warehouseCode && x.role === w.role,
        );
        if (dupIdx >= 0) {
          e.warehouse = `Trùng với dòng ${dupIdx + 1}`;
        }
      }
      if (!w.groups.length) {
        e.groups = "Chưa có nhóm ký nào";
      }
      w.groups.forEach((g, gi) => {
        if (!g.groupId) {
          e.group[gi] = "Chưa chọn nhóm";
        } else if (!g.userCodes.some((c) => !!c)) {
          e.group[gi] = "Chưa chọn người duyệt";
        }
      });
      return e;
    });
    return !this.nameError && this.errors.every((_, i) => !this.rowHasError(i));
  }
}
