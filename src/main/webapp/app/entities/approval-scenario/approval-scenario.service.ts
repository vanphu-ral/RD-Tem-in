import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { forkJoin, from, Observable, of, throwError } from "rxjs";
import {
  catchError,
  concatMap,
  last,
  map,
  shareReplay,
  switchMap,
  take,
  tap,
} from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { AuthServerProvider } from "app/core/auth/auth-session.service";
import { MaterialRequestApiService } from "app/entities/material-request/material-request-api.service";
import { MR_API } from "app/entities/material-request/material-request-api.config";
import {
  AppUser,
  ResolvedApprover,
  SignGroup,
  SsoGroup,
  Warehouse,
  WarehouseGroup,
  WarehouseRole,
  WarehouseScenario,
} from "./approval-scenario.models";

/** Danh sách kho ERP (10/2026) — bỏ các kho "Không sử dụng" (04, 16, 23–26) */
const WAREHOUSES: Warehouse[] = [
  { code: "01", name: "Kho linh kiện điện tử" },
  { code: "02", name: "Kho vật tư LED" },
  { code: "03", name: "Kho vật tư TBCS" },
  { code: "05", name: "Kho ngành ĐTTĐ" },
  { code: "06", name: "Kho ngành LRSP LED 1" },
  { code: "07", name: "Kho ngành SMART" },
  { code: "08", name: "Kho ngành LED2" },
  { code: "09", name: "Kho thành phẩm công ty" },
  { code: "10", name: "Kho cơ khí xưởng" },
  { code: "11", name: "Kho ngành CNPT" },
  { code: "12", name: "Kho vật tư Smart" },
  { code: "13", name: "Kho ngành CNPT 2" },
  { code: "14", name: "Kho chị Hòa 2" },
  { code: "15", name: "Kho Pilot TTRD" },
  { code: "17", name: "Kho vật tư SKD" },
  { code: "18", name: "Kho trung tâm RD" },
  { code: "19", name: "Kho LKDT thủ công" },
  { code: "20", name: "Kho xuất khẩu" },
  { code: "27", name: "Kho xuất khẩu 02" },
  { code: "IQC", name: "IQC" },
];

/** Lấy hết 1 lần (dữ liệu cấu hình, ít bản ghi) */
const PAGE_ALL = { page: 0, size: 1000 };

interface GroupDto {
  id?: number;
  name: string;
  printTitle: string;
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string | null;
  updatedBy?: string | null;
}
interface MemberDto {
  id?: number;
  userId: string;
  userName?: string | null;
  approvalGroup?: { id?: number } | null;
}
interface ScenarioDto {
  id?: number;
  name: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string | null;
  updatedBy?: string | null;
}
/** Kho nhận ↔ IMPORT, kho xuất ↔ EXPORT */
type ApplyAs = "IMPORT" | "EXPORT";

interface AreaDto {
  id?: number;
  areaId: number;
  applyAs?: ApplyAs | null;
  approvalScenario?: { id?: number } | null;
}
/** Keycloak Admin API — /admin/realms/{realm}/users (briefRepresentation) */
interface KeycloakUserDto {
  username: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  enabled?: boolean;
}

interface KeycloakGroupDto extends SsoGroup {
  subGroups?: KeycloakGroupDto[];
}

/** Số user tối đa mỗi lần tìm (autocomplete) */
const USER_SEARCH_MAX = 20;

/** Body POST /approval-scenarios/full, PUT /approval-scenarios/{id}/full */
interface ScenarioFullDto {
  id?: number;
  name: string;
  status: "ACTIVE" | "INACTIVE";
  areas: {
    areaId: number;
    applyAs: ApplyAs;
    /** thứ tự trong mảng = thứ tự ký */
    steps: {
      approvalGroupId: number;
      /** null = cả nhóm duyệt được */
      approverUserId: string | null;
      approverUserName?: string;
    }[];
  }[];
}

interface StepDto {
  id?: number;
  stepOrder: number;
  approverUserId?: string | null;
  approverUserName?: string | null;
  approvalGroup?: { id?: number } | null;
  approvalScenarioArea?: { id?: number } | null;
}

/**
 * Kho trong kịch bản: BE lưu areaId (số). Tạm quy ước areaId = mã kho ERP dạng số
 * ("05" → 5); kho không phải số (IQC) chưa lưu được. Đổi quy ước chỉ cần sửa 2 hàm này.
 */
function toAreaId(code: string): number | null {
  return /^\d+$/.test(code) ? Number(code) : null;
}
function fromAreaId(id: number): string {
  return String(id).padStart(2, "0");
}

/**
 * Kịch bản người duyệt — API BE (/api/approval-*). Dữ liệu tải 1 lần vào bộ nhớ để các hàm tra
 * cứu đồng bộ (resolve, group, user…) dùng được ở mọi màn; mỗi lần lưu / xoá thì tải lại.
 *
 * Mỗi kho nhận 1 kịch bản (tên tự đặt "KB-Kho03"): area IMPORT = nhóm duyệt đề nghị, area EXPORT =
 * nhóm chỉ ký trên phiếu. Mỗi nhóm 1 bước, không ghi người (cả nhóm); bước cũ có ghi người gộp về nhóm.
 */
@Injectable({ providedIn: "root" })
export class ApprovalScenarioService {
  readonly warehouses = WAREHOUSES;
  /** User đã biết (thành viên nhóm + kết quả tìm Keycloak) để tra họ tên theo mã */
  users: AppUser[] = [];

  private groups: SignGroup[] = [];
  private groupDtos = new Map<number, GroupDto>();
  private scenarioDtos: ScenarioDto[] = [];
  private members: MemberDto[] = [];
  private areas: AreaDto[] = [];
  private steps: StepDto[] = [];
  private loading$: Observable<void> | null = null;

  constructor(
    private http: HttpClient,
    private api: MaterialRequestApiService,
    private accountService: AccountService,
    private authServer: AuthServerProvider,
  ) {
    // Tải sẵn để resolve() (tạo đề nghị, in phiếu) có dữ liệu
    this.reload().subscribe({ error: () => undefined });
  }

  user(code: string | null | undefined): AppUser | undefined {
    return this.users.find((u) => u.code === code);
  }

  /**
   * Tìm user Keycloak theo mã NV / họ tên / email (Keycloak tự so khớp).
   * Gọi qua gateway bằng token người đăng nhập.
   */
  searchUsers(q: string): Observable<AppUser[]> {
    return this.authServer.getToken().pipe(
      switchMap((token) =>
        this.http.get<KeycloakUserDto[]>(
          this.api.endpoint(MR_API.keycloakUsers),
          {
            headers: new HttpHeaders().set("Authorization", `Bearer ${token}`),
            params: new HttpParams()
              .set("search", q.trim())
              .set("max", USER_SEARCH_MAX)
              .set("briefRepresentation", true),
          },
        ),
      ),
      // Gateway bỏ qua tham số max
      map((list) => toAppUsers(list).slice(0, USER_SEARCH_MAX)),
      tap((list) => this.rememberUsers(list)),
    );
  }

  /** Mọi group trên SSO (kể cả group con) */
  ssoGroups(): Observable<SsoGroup[]> {
    const flat = (list: KeycloakGroupDto[]): SsoGroup[] =>
      list.flatMap((g) => [
        { id: g.id, name: g.name },
        ...flat(g.subGroups ?? []),
      ]);
    return this.http
      .get<KeycloakGroupDto[]>(this.api.endpoint(MR_API.ssoGroups))
      .pipe(map((list) => flat(list ?? [])));
  }

  /** User đang hoạt động của 1 group SSO */
  ssoGroupMembers(groupId: string): Observable<AppUser[]> {
    return this.http
      .get<
        KeycloakUserDto[]
      >(`${this.api.endpoint(MR_API.ssoGroups)}/${encodeURIComponent(groupId)}/members`)
      .pipe(
        map(toAppUsers),
        tap((list) => this.rememberUsers(list)),
      );
  }

  /** "mã - họ tên" của 1 tài khoản; chưa biết thì tra Keycloak, không có / lỗi → chỉ mã */
  userLabel(code: string): Observable<string> {
    const known = this.knownLabel(code);
    return known !== code
      ? of(known)
      : this.searchUsers(code).pipe(
          map(() => this.knownLabel(code)),
          catchError(() => of(code)),
        );
  }

  /** "mã - họ tên" nếu đã biết user, không thì chỉ mã */
  knownLabel(code: string): string {
    const u = this.users.find(
      (x) => x.code.toLowerCase() === code.toLowerCase(),
    );
    return u && u.name !== u.code ? `${code} - ${u.name}` : code;
  }

  /** Lưu lại user đã thấy để user(code) trả được họ tên */
  rememberUsers(list: AppUser[]): void {
    const known = new Map(this.users.map((u) => [u.code, u]));
    for (const u of list) {
      known.set(u.code, { ...known.get(u.code), ...u });
    }
    this.users = [...known.values()];
  }

  warehouse(code: string | null | undefined): Warehouse | undefined {
    return WAREHOUSES.find((w) => w.code === code);
  }

  warehouseLabel(code: string | null | undefined): string {
    const w = this.warehouse(code);
    return w ? `${w.code} - ${w.name}` : (code ?? "");
  }

  group(id: number | null | undefined): SignGroup | undefined {
    return this.groups.find((g) => g.id === id);
  }

  getGroups(): Observable<SignGroup[]> {
    return this.ensureLoaded().pipe(
      map(() =>
        this.groups.map((g) => ({ ...g, memberCodes: [...g.memberCodes] })),
      ),
    );
  }

  /** Lưu nhóm: tạo / sửa nhóm rồi đồng bộ thành viên (thêm người mới, xoá người bị bỏ) */
  saveGroup(group: SignGroup): Observable<SignGroup> {
    return this.login().pipe(
      switchMap((login) => {
        const now = new Date().toISOString();
        const old = group.id ? this.groupDtos.get(group.id) : undefined;
        const body: GroupDto = old
          ? {
              ...old,
              name: group.name,
              printTitle: group.printTitle,
              updatedAt: now,
              updatedBy: login,
            }
          : {
              name: group.name,
              printTitle: group.printTitle,
              createdAt: now,
              createdBy: login,
            };
        return old
          ? this.http.put<GroupDto>(`${this.url("groups")}/${old.id}`, body)
          : this.http.post<GroupDto>(this.url("groups"), body);
      }),
      switchMap((saved) => {
        const id = saved.id!;
        const current = this.members.filter((m) => m.approvalGroup?.id === id);
        const removed = current.filter(
          (m) => !group.memberCodes.includes(m.userId),
        );
        const added = group.memberCodes.filter(
          (c) => !current.some((m) => m.userId === c),
        );
        const calls: Observable<unknown>[] = [
          ...removed.map((m) =>
            this.http.delete(`${this.url("members")}/${m.id}`),
          ),
          ...added.map((c) =>
            this.http.post<MemberDto>(this.url("members"), {
              userId: c,
              userName: this.user(c)?.name ?? null,
              approvalGroup: { id },
            }),
          ),
        ];
        return this.runInOrder(calls).pipe(
          switchMap(() => this.reload()),
          map(() => this.group(id) ?? { ...group, id }),
        );
      }),
    );
  }

  /** Xoá nhóm: xoá thành viên trước (BE không xoá dây chuyền) */
  deleteGroup(id: number): Observable<void> {
    const calls: Observable<unknown>[] = [
      ...this.members
        .filter((m) => m.approvalGroup?.id === id)
        .map((m) => this.http.delete(`${this.url("members")}/${m.id}`)),
      this.http.delete(`${this.url("groups")}/${id}`),
    ];
    return this.runInOrder(calls).pipe(switchMap(() => this.reload()));
  }

  /** Các kho đang gọi nhóm này */
  warehousesUsingGroup(id: number): string[] {
    const areaIds = this.steps
      .filter((st) => st.approvalGroup?.id === id)
      .map((st) => st.approvalScenarioArea?.id);
    return [
      ...new Set(
        this.areas
          .filter((a) => areaIds.includes(a.id))
          .map((a) => fromAreaId(a.areaId)),
      ),
    ];
  }

  /** Thành viên hiện tại của nhóm */
  usersOf(g: WarehouseGroup): AppUser[] {
    const codes = this.group(g.groupId)?.memberCodes ?? [];
    return codes.map((c) => this.user(c) ?? { code: c, name: c });
  }

  /** BE lưu mã kho dạng số → kho mã chữ (IQC) chưa gán được kịch bản */
  canAssign(warehouseCode: string): boolean {
    return toAreaId(warehouseCode) !== null;
  }

  /** Kịch bản của mọi kho, theo thứ tự danh sách kho */
  getWarehouseScenarios(): Observable<WarehouseScenario[]> {
    return this.ensureLoaded().pipe(
      map(() => WAREHOUSES.map((w) => this.scenarioOf(w.code))),
    );
  }

  /**
   * Lưu kịch bản của 1 kho (BE tự xử lý kho + bước ký): POST /full khi chưa có, PUT /{id}/full khi sửa.
   * Bỏ hết nhóm → chuyển ngừng dùng, giữ cấu hình cũ. Kịch bản khác còn gắn kho này (dữ liệu cũ:
   * 1 kịch bản nhiều kho) → bỏ kho này ra để mỗi kho chỉ còn 1 kịch bản.
   */
  saveWarehouse(w: WarehouseScenario): Observable<void> {
    const areaId = toAreaId(w.warehouseCode);
    if (areaId === null) {
      return throwError(
        () => new Error(`Kho ${w.warehouseCode} chưa lưu được kịch bản`),
      );
    }
    const own = this.scenarioDtos.find((s) => s.id === w.id);
    const areas = (["receive", "issue"] as const)
      .filter((role) => w[role].length)
      .map((role) => this.areaBody(areaId, role, w[role]));
    const calls: Observable<unknown>[] = [];
    if (own) {
      calls.push(
        areas.length
          ? this.putScenario(own, "ACTIVE", areas)
          : this.putScenario(own, "INACTIVE", this.savedAreas(own.id!)),
      );
    } else if (areas.length) {
      calls.push(
        this.http.post(`${this.url("scenarios")}/full`, {
          name: this.newName(w.warehouseCode),
          status: "ACTIVE",
          areas,
        }),
      );
    }
    for (const s of this.scenarioDtos) {
      const all = this.savedAreas(s.id!);
      const rest = all.filter((a) => a.areaId !== areaId);
      if (
        s.id === w.id ||
        s.status !== "ACTIVE" ||
        rest.length === all.length
      ) {
        continue;
      }
      calls.push(
        rest.length
          ? this.putScenario(s, "ACTIVE", rest)
          : this.putScenario(s, "INACTIVE", all),
      );
    }
    return this.runInOrder(calls).pipe(
      catchError((e: unknown) =>
        this.reload().pipe(switchMap(() => throwError(() => e))),
      ),
      switchMap(() => this.reload()),
    );
  }

  /** Các nhóm duyệt đề nghị về kho nhận; kho chưa gọi nhóm nào → null (kho xuất không duyệt đề nghị) */
  resolveRequest(
    toWarehouse: string | null | undefined,
  ): ResolvedApprover | null {
    const warehouseCode = (toWarehouse ?? "").trim();
    const groups = this.groupsOf(warehouseCode, "receive");
    return groups.length
      ? {
          scenarioId: this.scenarioOf(warehouseCode).id,
          warehouseCode,
          groups,
        }
      : null;
  }

  /**
   * Ô ký trên bản in, đều theo kịch bản của kho nhận: nhóm duyệt đề nghị rồi đến nhóm ký trên phiếu.
   * Chỉ ghi tên người đã duyệt, các ô khác để trống ký tay.
   * Chưa cấu hình gì → undefined (bản in dùng ô ký mặc định).
   */
  printSigners(
    toWarehouse: string,
    approvedBy: string | undefined,
  ): { title: string; name: string }[] | undefined {
    const approver = this.resolveRequest(toWarehouse);
    const signed = approver && this.signedGroup(approver, approvedBy);
    const boxes = new Map<number, { title: string; name: string }>();
    for (const { group } of [
      ...(approver?.groups ?? []),
      ...this.groupsOf(toWarehouse.trim(), "issue"),
    ]) {
      boxes.set(group.id, {
        title: group.printTitle,
        name: signed?.groupId === group.id ? signed.name : "",
      });
    }
    return boxes.size ? [...boxes.values()] : undefined;
  }

  /** Nhóm mà người đã duyệt thuộc về (đầu tiên) + họ tên; chưa duyệt / không thuộc nhóm nào → null */
  signedGroup(
    approver: ResolvedApprover,
    approvedBy: string | undefined,
  ): { groupId: number; name: string } | null {
    const login = approvedBy?.toLowerCase();
    for (const { group, users } of approver.groups) {
      const u = users.find((x) => x.code.toLowerCase() === login);
      if (u) {
        return { groupId: group.id, name: u.name };
      }
    }
    return null;
  }

  /** Tải lại toàn bộ cấu hình từ BE */
  reload(): Observable<void> {
    this.loading$ = forkJoin([
      this.http.get<GroupDto[]>(this.url("groups"), { params: PAGE_ALL }),
      this.http.get<MemberDto[]>(this.url("members")),
      this.http.get<ScenarioDto[]>(this.url("scenarios"), { params: PAGE_ALL }),
      this.http.get<AreaDto[]>(this.url("areas")),
      this.http.get<StepDto[]>(this.url("steps")),
    ]).pipe(
      tap(([groups, members, scenarios, areas, steps]) =>
        this.apply(groups, members, scenarios, areas, steps),
      ),
      map(() => undefined),
      catchError((err: unknown) => {
        this.loading$ = null;
        throw err;
      }),
      shareReplay(1),
    );
    return this.loading$;
  }

  /** Chờ cấu hình tải xong; lần tải trước lỗi → tải lại */
  ensureLoaded(): Observable<void> {
    return this.loading$ ?? this.reload();
  }

  private apply(
    groups: GroupDto[],
    members: MemberDto[],
    scenarios: ScenarioDto[],
    areas: AreaDto[],
    steps: StepDto[],
  ): void {
    this.members = members ?? [];
    this.areas = areas ?? [];
    this.steps = steps ?? [];
    this.groupDtos = new Map((groups ?? []).map((g) => [g.id!, g]));
    this.scenarioDtos = scenarios ?? [];

    // Người trong các nhóm (họ tên lưu ở BE) để tra tên theo mã
    const users = new Map(this.users.map((u) => [u.code, u]));
    for (const m of this.members) {
      if (!users.has(m.userId)) {
        users.set(m.userId, { code: m.userId, name: m.userName ?? m.userId });
      }
    }
    for (const st of this.steps) {
      if (st.approverUserId && !users.has(st.approverUserId)) {
        users.set(st.approverUserId, {
          code: st.approverUserId,
          name: st.approverUserName ?? st.approverUserId,
        });
      }
    }
    this.users = [...users.values()];

    this.groups = (groups ?? []).map((g) => ({
      id: g.id!,
      name: g.name,
      printTitle: g.printTitle,
      memberCodes: this.members
        .filter((m) => m.approvalGroup?.id === g.id)
        .map((m) => m.userId),
    }));
  }

  /**
   * Kịch bản riêng của kho: đang dùng → không có thì bản ngừng dùng (để dùng lại).
   * Dữ liệu cũ có kịch bản khác đang gắn kho này → gộp nhóm của chúng vào.
   */
  private scenarioOf(warehouseCode: string): WarehouseScenario {
    const areaId = toAreaId(warehouseCode);
    const own = this.scenarioDtos
      .filter((s) => {
        const areas = this.areasOf(s.id!);
        return areas.length > 0 && areas.every((a) => a.areaId === areaId);
      })
      .sort(
        (a, b) => Number(b.status === "ACTIVE") - Number(a.status === "ACTIVE"),
      )[0] as ScenarioDto | undefined;
    const active = this.scenarioDtos.filter(
      (s) =>
        s.status === "ACTIVE" &&
        this.areasOf(s.id!).some((a) => a.areaId === areaId),
    );
    const used = active.length ? active : own ? [own] : [];
    const groups = (role: WarehouseRole): WarehouseGroup[] => {
      const out: WarehouseGroup[] = [];
      for (const s of used) {
        for (const a of this.areasOf(s.id!)) {
          if (a.areaId === areaId && roleOf(a) === role) {
            out.push(
              ...this.areaGroups(a).filter(
                (g) => !out.some((x) => x.groupId === g.groupId),
              ),
            );
          }
        }
      }
      return out;
    };
    const latest = used[0] as ScenarioDto | undefined;
    return {
      warehouseCode,
      id: own?.id ?? null,
      active: active.length > 0,
      receive: groups("receive"),
      issue: groups("issue"),
      updatedBy: latest?.updatedBy ?? latest?.createdBy ?? "",
      updatedAt: formatTime(latest?.updatedAt ?? latest?.createdAt),
    };
  }

  /** Nhóm + người ký đang dùng của kho ở 1 vai trò */
  private groupsOf(
    warehouseCode: string,
    role: WarehouseRole,
  ): ResolvedApprover["groups"] {
    const s = this.scenarioOf(warehouseCode);
    return s.active
      ? s[role]
          .map((g) => ({
            group: this.group(g.groupId)!,
            users: this.usersOf(g),
          }))
          .filter((g) => !!g.group)
      : [];
  }

  private areasOf(scenarioId: number): AreaDto[] {
    return this.areas.filter((a) => a.approvalScenario?.id === scenarioId);
  }

  /** Các nhóm của area theo thứ tự bước; bước cũ ghi từng người cùng nhóm → gộp 1 nhóm */
  private areaGroups(area: AreaDto): WarehouseGroup[] {
    const ids = this.steps
      .filter((st) => st.approvalScenarioArea?.id === area.id)
      .sort((x, y) => x.stepOrder - y.stepOrder)
      .map((st) => st.approvalGroup?.id)
      .filter((id): id is number => id != null);
    return [...new Set(ids)].map((groupId) => ({ groupId }));
  }

  /** Các kho đang lưu của kịch bản, dạng body để PUT lại */
  private savedAreas(scenarioId: number): ScenarioFullDto["areas"] {
    return this.areasOf(scenarioId).map((a) =>
      this.areaBody(a.areaId, roleOf(a), this.areaGroups(a)),
    );
  }

  private areaBody(
    areaId: number,
    role: WarehouseRole,
    groups: WarehouseGroup[],
  ): ScenarioFullDto["areas"][number] {
    return {
      areaId,
      applyAs: role === "issue" ? "EXPORT" : "IMPORT",
      steps: groups.map((g) => ({
        approvalGroupId: g.groupId,
        approverUserId: null,
      })),
    };
  }

  private putScenario(
    s: ScenarioDto,
    status: ScenarioDto["status"],
    areas: ScenarioFullDto["areas"],
  ): Observable<unknown> {
    const body: ScenarioFullDto = { id: s.id, name: s.name, status, areas };
    return this.http.put(`${this.url("scenarios")}/${s.id}/full`, body);
  }

  /** Tên kịch bản là duy nhất ở BE → trùng thì thêm số */
  private newName(warehouseCode: string): string {
    const base = `KB-Kho${warehouseCode}`;
    let name = base;
    for (let i = 2; this.scenarioDtos.some((s) => s.name === name); i++) {
      name = `${base} (${i})`;
    }
    return name;
  }

  /** Gọi lần lượt (giữ thứ tự xoá → tạo); rỗng thì xong ngay */
  private runInOrder(calls: Observable<unknown>[]): Observable<void> {
    if (!calls.length) {
      return of(undefined);
    }
    return from(calls).pipe(
      concatMap((c) => c),
      last(),
      map(() => undefined),
    );
  }

  private login(): Observable<string> {
    return this.accountService.identity().pipe(
      take(1),
      map((a) => a?.login ?? "unknown"),
    );
  }

  private url(
    key: "groups" | "members" | "scenarios" | "areas" | "steps",
  ): string {
    const api = {
      groups: MR_API.approvalGroups,
      members: MR_API.approvalGroupMembers,
      scenarios: MR_API.approvalScenarios,
      areas: MR_API.approvalScenarioAreas,
      steps: MR_API.approvalScenarioSteps,
    }[key];
    return this.api.endpoint(api);
  }
}

/** Thông báo lỗi gọn từ lỗi HTTP / Error */
export function apiErrorText(e: unknown, fallback: string): string {
  const err = e as {
    status?: number;
    message?: string;
    error?: { title?: string; detail?: string; message?: string } | null;
  };
  if (err?.status === 0) {
    return "Không kết nối được máy chủ";
  }
  return (
    err?.error?.detail ??
    err?.error?.title ??
    err?.error?.message ??
    (err?.status ? fallback : err?.message) ??
    fallback
  );
}

function toAppUsers(list: KeycloakUserDto[] | null): AppUser[] {
  return (list ?? [])
    .filter((u) => u.enabled !== false)
    .map((u) => ({
      code: u.username,
      // Keycloak công ty: họ ở firstName, tên đệm + tên ở lastName
      name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username,
      email: u.email,
    }));
}

function roleOf(a: AreaDto): WarehouseRole {
  return a.applyAs === "EXPORT" ? "issue" : "receive";
}

/** ISO → dd/MM/yyyy HH:mm */
function formatTime(iso: string | null | undefined): string {
  if (!iso) {
    return "";
  }
  const d = new Date(iso);
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
