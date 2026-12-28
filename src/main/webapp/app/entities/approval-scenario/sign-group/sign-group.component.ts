import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { CommonModule, Location } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { Subject, of } from "rxjs";
import { catchError, debounceTime, map, switchMap, tap } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";
import { NotificationService } from "app/entities/list-material/services/notification.service";
import {
  ApprovalScenarioService,
  apiErrorText,
} from "../approval-scenario.service";
import {
  AppUser,
  SignGroup,
  SsoGroup,
  foldText,
  userInitials,
} from "../approval-scenario.models";
import { MrConfirmService } from "app/entities/material-request/shared/mr-confirm-dialog.component";

/** 1 dòng user: code = mã đã chọn, text = nội dung ô nhập */
interface MemberRow {
  code: string | null;
  text: string;
}

interface GroupForm {
  id: number;
  name: string;
  printTitle: string;
  members: MemberRow[];
}

/** Nhóm ký duyệt: chức danh + danh sách người có thể giữ chức danh (gán vào kho ở Kịch bản) */
@Component({
  selector: "jhi-sign-group",
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatAutocompleteModule],
  templateUrl: "./sign-group.component.html",
  styleUrls: ["./sign-group.component.scss"],
})
export class SignGroupComponent implements OnInit {
  groups: SignGroup[] = [];
  search = "";
  form: GroupForm | null = null;
  submitted = false;
  readonly userInitials = userInitials;
  /** Chỉ ROLE_ADMIN_TEM được thêm / sửa / xoá; tài khoản khác chỉ xem */
  readonly canEdit = inject(AccountService).hasAnyAuthority(
    Authority.ADMIN_TEM,
  );

  /** Gợi ý user cho ô đang nhập (chỉ 1 panel mở tại 1 thời điểm) */
  suggestions: AppUser[] = [];
  suggestRow = -1;
  searching = false;
  searchError = "";

  /** Group SSO: chọn → đổ user của group xuống bảng, ô chọn user chỉ gợi ý người trong group */
  ssoText = "";
  ssoGroups: SsoGroup[] | null = null;
  ssoLoading = false;
  ssoError = "";
  private ssoMembers: AppUser[] | null = null;

  private search$ = new Subject<string>();
  private destroyRef = inject(DestroyRef);

  constructor(
    public service: ApprovalScenarioService,
    private notify: NotificationService,
    private location: Location,
    private confirm: MrConfirmService,
  ) {}

  ngOnInit(): void {
    this.search$
      .pipe(
        debounceTime(250),
        map((q) => q.trim()),
        tap(() => {
          this.searching = true;
          this.searchError = "";
        }),
        switchMap((q) =>
          (this.ssoMembers
            ? of(filterUsers(this.ssoMembers, q))
            : this.service.searchUsers(q)
          ).pipe(
            catchError((e: { status?: number }) => {
              this.searchError =
                e?.status === 401 || e?.status === 403
                  ? "Tài khoản không có quyền xem danh sách user (Keycloak)"
                  : "Không tải được danh sách user";
              return of([] as AppUser[]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        this.searching = false;
        this.suggestions = list;
      });
    this.load();
  }

  /** Nhãn ghi vào ô ngay khi chọn (giá trị option là AppUser) */
  readonly userLabel = (u: AppUser | string | null): string =>
    !u ? "" : typeof u === "string" ? u : this.label(u.code);

  load(selectId?: number): void {
    this.service.getGroups().subscribe({
      next: (list) => {
        this.groups = list;
        const pick =
          list.find((g) => g.id === (selectId ?? this.form?.id)) ?? list[0];
        if (pick) {
          this.select(pick);
        }
      },
      error: (e: unknown) =>
        this.notify.error(apiErrorText(e, "Không tải được danh sách nhóm")),
    });
  }

  get filtered(): SignGroup[] {
    const q = this.search.trim().toLowerCase();
    if (!q) {
      return this.groups;
    }
    return this.groups.filter((g) =>
      [
        g.name,
        ...g.memberCodes,
        ...g.memberCodes.map((c) => this.service.user(c)?.name ?? ""),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }

  usedIn(g: SignGroup): number {
    return this.service.warehousesUsingGroup(g.id).length;
  }

  select(g: SignGroup): void {
    this.submitted = false;
    this.form = {
      id: g.id,
      name: g.name,
      printTitle: g.printTitle,
      members: g.memberCodes.map((c) => ({ code: c, text: this.label(c) })),
    };
    this.resetSso();
    if (this.canEdit && !this.form.members.length) {
      this.form.members.push({ code: null, text: "" });
    }
  }

  add(): void {
    this.submitted = false;
    this.form = {
      id: 0,
      name: "",
      printTitle: "",
      members: [{ code: null, text: "" }],
    };
    this.resetSso();
  }

  addMember(): void {
    this.form?.members.push({ code: null, text: "" });
  }

  onSsoFocus(): void {
    if (!!this.ssoGroups || this.ssoLoading) {
      return;
    }
    this.ssoLoading = true;
    this.ssoError = "";
    this.service.ssoGroups().subscribe({
      next: (list) => {
        this.ssoGroups = list;
        this.ssoLoading = false;
      },
      error: (e: unknown) => {
        this.ssoError = ssoErrorText(e, "Không tải được group SSO");
        this.ssoLoading = false;
      },
    });
  }

  /** Gõ lại / xoá ô group → ô chọn user tìm trên toàn SSO như cũ, bảng user giữ nguyên */
  onSsoInput(v: string | SsoGroup): void {
    if (typeof v === "string") {
      this.ssoText = v;
      this.ssoMembers = null;
    }
  }

  readonly ssoLabel = (g: SsoGroup | string | null): string =>
    !g ? "" : typeof g === "string" ? g : g.name;

  get ssoOptions(): SsoGroup[] {
    const q = foldText(this.ssoText);
    return (this.ssoGroups ?? []).filter((g) => foldText(g.name).includes(q));
  }

  onSsoSelected(e: MatAutocompleteSelectedEvent): void {
    const g = e.option.value as SsoGroup;
    const form = this.form;
    this.ssoText = g.name;
    this.ssoLoading = true;
    this.service.ssoGroupMembers(g.id).subscribe({
      next: (list) => {
        this.ssoLoading = false;
        // Đã chuyển sang nhóm / group khác trong lúc chờ
        if (!form || this.form !== form || this.ssoText !== g.name) {
          return;
        }
        if (!list.length) {
          this.notify.warning(`Group ${g.name} chưa có user nào`);
          return;
        }
        this.ssoMembers = list;
        this.suggestRow = -1;
        form.members = list.map((u) => ({
          code: u.code,
          text: this.label(u.code),
        }));
        if (!form.name.trim()) {
          this.onNameChange(form.name, g.name);
          form.name = g.name;
        }
        this.notify.success(`Đã lấy ${list.length} người từ group ${g.name}`);
      },
      error: (e2: unknown) => {
        this.ssoLoading = false;
        this.notify.error(
          ssoErrorText(e2, `Không lấy được user của group ${g.name}`),
        );
      },
    });
  }

  removeMember(i: number): void {
    this.form?.members.splice(i, 1);
  }

  /** "mã - họ tên" hiển thị trong ô sau khi chọn */
  label(code: string): string {
    const u = this.service.user(code);
    return u && u.name !== u.code ? `${u.code} - ${u.name}` : code;
  }

  /** Mở / gõ ở ô dòng i → tìm user (gõ lại sau khi đã chọn = bỏ chọn) */
  onMemberInput(i: number, text: string): void {
    const row = this.form?.members[i];
    if (!row) {
      return;
    }
    row.text = text;
    row.code = null;
    this.queryFor(i, text);
  }

  onMemberFocus(i: number): void {
    const row = this.form?.members[i];
    this.queryFor(i, row?.code ? "" : (row?.text ?? ""));
  }

  onMemberSelected(i: number, e: MatAutocompleteSelectedEvent): void {
    const row = this.form?.members[i];
    const u = e.option.value as AppUser;
    if (row) {
      row.code = u.code;
      row.text = this.label(u.code);
    }
  }

  /** Gợi ý cho dòng i, bỏ người đã chọn ở dòng khác */
  options(i: number): AppUser[] {
    const taken = (this.form?.members ?? [])
      .filter((m, k) => k !== i && m.code)
      .map((m) => m.code);
    return this.suggestions.filter((u) => !taken.includes(u.code));
  }

  trackUser(_: number, u: AppUser): string {
    return u.code;
  }

  trackIndex(i: number): number {
    return i;
  }

  memberError(i: number): string {
    if (!this.submitted || !this.form) {
      return "";
    }
    const row = this.form.members[i];
    if (row.code) {
      return "";
    }
    return row.text.trim()
      ? "Chọn user trong danh sách gợi ý"
      : "Chưa chọn user";
  }

  get nameError(): string {
    return this.submitted && !this.form?.name.trim()
      ? "Chưa nhập tên nhóm"
      : "";
  }

  /** Tiêu đề in mặc định theo tên nhóm khi chưa sửa riêng */
  onNameChange(prev: string, next: string): void {
    if (this.form && (!this.form.printTitle || this.form.printTitle === prev)) {
      this.form.printTitle = next;
    }
  }

  save(): void {
    if (!this.form) {
      return;
    }
    this.submitted = true;
    const f = this.form;
    if (!f.name.trim() || f.members.some((m) => !m.code)) {
      this.notify.error("Còn ô chưa hợp lệ, kiểm tra các ô báo đỏ");
      return;
    }
    const dup = this.groups.find(
      (g) =>
        g.id !== f.id &&
        g.name.trim().toLowerCase() === f.name.trim().toLowerCase(),
    );
    if (dup) {
      this.notify.error(`Đã có nhóm "${dup.name}"`);
      return;
    }
    this.service
      .saveGroup({
        id: f.id,
        name: f.name.trim(),
        printTitle: f.printTitle.trim() || f.name.trim(),
        memberCodes: f.members
          .map((m) => m.code)
          .filter((c): c is string => !!c),
      })
      .subscribe({
        next: (saved) => {
          this.notify.success(`Đã lưu nhóm ${saved.name}`);
          this.load(saved.id);
        },
        error: (e: unknown) =>
          this.notify.error(apiErrorText(e, "Không lưu được nhóm")),
      });
  }

  cancel(): void {
    const g = this.groups.find((x) => x.id === this.form?.id) ?? this.groups[0];
    if (g) {
      this.select(g);
    } else {
      this.form = null;
    }
  }

  remove(g: SignGroup): void {
    const used = this.service.warehousesUsingGroup(g.id);
    if (used.length) {
      this.notify.error(
        `Nhóm ${g.name} đang dùng ở kho ${used.join(", ")}, bỏ khỏi kịch bản trước khi xoá`,
      );
      return;
    }
    this.confirm
      .ask({
        title: `Xoá nhóm ${g.name}?`,
        message: "Nhóm và danh sách người trong nhóm sẽ bị xoá.",
        confirmText: "Xoá",
        danger: true,
      })
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.service.deleteGroup(g.id).subscribe({
          next: () => {
            this.notify.success(`Đã xoá nhóm ${g.name}`);
            if (this.form?.id === g.id) {
              this.form = null;
            }
            this.load();
          },
          error: (e: unknown) =>
            this.notify.error(apiErrorText(e, "Không xoá được nhóm")),
        });
      });
  }

  back(): void {
    this.location.back();
  }

  private resetSso(): void {
    this.ssoText = "";
    this.ssoMembers = null;
  }

  private queryFor(i: number, text: string): void {
    if (this.suggestRow !== i) {
      this.suggestRow = i;
      this.suggestions = [];
    }
    this.search$.next(text);
  }
}

function filterUsers(list: AppUser[], q: string): AppUser[] {
  const key = foldText(q);
  return list.filter((u) =>
    foldText(`${u.code} ${u.name} ${u.email ?? ""}`).includes(key),
  );
}

function ssoErrorText(e: unknown, fallback: string): string {
  const status = (e as { status?: number }).status;
  return status === 401 || status === 403
    ? "Tài khoản không có quyền xem group SSO"
    : fallback;
}
