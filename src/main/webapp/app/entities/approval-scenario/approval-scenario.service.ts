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
  ApprovalScenario,
  ResolvedApprover,
  ResolvedRequestApprover,
  ScenarioGroup,
  SignGroup,
  Warehouse,
  WarehouseRole,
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
      approverUserId: string;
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
 * Người ký ở từng kho lưu theo bước (approverUserId); bước cũ chưa có người → coi là cả nhóm.
 */
@Injectable({ providedIn: "root" })
export class ApprovalScenarioService {
  readonly warehouses = WAREHOUSES;
  /** User đã biết (thành viên nhóm + kết quả tìm Keycloak) để tra họ tên theo mã */
  users: AppUser[] = [];

  private groups: SignGroup[] = [];
  private scenarios: ApprovalScenario[] = [];
  private groupDtos = new Map<number, GroupDto>();
  private scenarioDtos = new Map<number, ScenarioDto>();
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
      map((list) =>
        (list ?? [])
          .filter((u) => u.enabled !== false)
          // Gateway bỏ qua tham số max
          .slice(0, USER_SEARCH_MAX)
          .map((u) => ({
            code: u.username,
            // Keycloak công ty: họ ở firstName, tên đệm + tên ở lastName
            name:
              [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username,
            email: u.email,
          })),
      ),
      tap((list) => this.rememberUsers(list)),
    );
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

  /** Các kho (theo kịch bản đang dùng) có dùng nhóm này */
  warehousesUsingGroup(id: number): string[] {
    const codes: string[] = [];
    for (const s of this.scenarios) {
      for (const w of s.warehouses) {
        if (w.warehouseCode && w.groups.some((g) => g.groupId === id)) {
          codes.push(w.warehouseCode);
        }
      }
    }
    return codes;
  }

  getScenarios(): Observable<ApprovalScenario[]> {
    return this.ensureLoaded().pipe(
      map(() => this.scenarios.map((s) => clone(s))),
    );
  }

  /**
   * Lưu kịch bản 1 lần gọi (BE tự xử lý kho + bước ký): POST /full khi tạo, PUT /{id}/full khi sửa
   * (kho không còn trong body bị xoá, bước ký ghi lại theo thứ tự mới).
   * Mỗi người được chọn trong 1 nhóm = 1 bước (approverUserId); khi tải lại, các bước liền nhau
   * cùng nhóm được gộp lại thành 1 ô ký.
   */
  saveScenario(scenario: ApprovalScenario): Observable<ApprovalScenario> {
    const bad = scenario.warehouses.find(
      (w) => w.warehouseCode && toAreaId(w.warehouseCode) === null,
    );
    if (bad) {
      return throwError(
        () =>
          new Error(
            `Kho ${bad.warehouseCode} chưa lưu được (BE đang lưu mã kho dạng số).`,
          ),
      );
    }
    const body: ScenarioFullDto = {
      ...(scenario.id ? { id: scenario.id } : {}),
      name: scenario.name,
      status: scenario.active ? "ACTIVE" : "INACTIVE",
      areas: scenario.warehouses
        .filter((w) => !!w.warehouseCode)
        .map((w) => ({
          areaId: toAreaId(w.warehouseCode!)!,
          applyAs: w.role === "issue" ? "EXPORT" : "IMPORT",
          steps: w.groups
            .filter((g) => g.groupId != null)
            .flatMap((g) =>
              g.userCodes
                .filter((c): c is string => !!c)
                .map((c) => ({
                  approvalGroupId: g.groupId!,
                  approverUserId: c,
                  approverUserName: this.user(c)?.name ?? c,
                })),
            ),
        })),
    };
    const save$ = scenario.id
      ? this.http.put<ScenarioDto>(
          `${this.url("scenarios")}/${scenario.id}/full`,
          body,
        )
      : this.http.post<ScenarioDto>(`${this.url("scenarios")}/full`, body);
    return save$.pipe(
      switchMap((saved) => {
        const id = saved?.id ?? scenario.id;
        return this.reload().pipe(
          map(
            () =>
              this.scenarios.find((s) => s.id === id) ?? { ...scenario, id },
          ),
        );
      }),
    );
  }

  /** Xoá kịch bản: xoá bước → kho → kịch bản */
  deleteScenario(id: number): Observable<void> {
    const areas = this.areas.filter((a) => a.approvalScenario?.id === id);
    return this.runInOrder([
      ...this.removeAreaCalls(areas),
      this.http.delete(`${this.url("scenarios")}/${id}`),
    ]).pipe(switchMap(() => this.reload()));
  }

  /** Tra nhóm ký + người duyệt theo kho (mặc định theo kho nhận) */
  resolve(
    warehouseCode: string | null | undefined,
    role: WarehouseRole = "receive",
    scenarioId?: number | null,
  ): ResolvedApprover | null {
    if (!warehouseCode) {
      return null;
    }
    const scenario = this.scenarios.find(
      (s) =>
        s.active &&
        (scenarioId == null || s.id === scenarioId) &&
        s.warehouses.some(
          (w) => w.warehouseCode === warehouseCode && w.role === role,
        ),
    );
    const row = scenario?.warehouses.find(
      (w) => w.warehouseCode === warehouseCode && w.role === role,
    );
    if (!scenario || !row) {
      return null;
    }
    return {
      scenario: clone(scenario),
      groups: row.groups
        .map((g) => ({
          group: this.group(g.groupId)!,
          users: g.userCodes
            .map((c) => this.user(c))
            .filter((u): u is AppUser => !!u),
        }))
        .filter((g) => !!g.group),
    };
  }

  /** Người duyệt của 1 đề nghị: kịch bản của kho nhận, không có thì kịch bản của kho xuất */
  resolveRequest(
    fromWarehouse: string | null | undefined,
    toWarehouse: string | null | undefined,
    scenarioId?: number | null,
  ): ResolvedRequestApprover | null {
    return (
      this.resolveRequests(fromWarehouse, toWarehouse, scenarioId)[0] ?? null
    );
  }

  /** Như resolveRequest nhưng trả mọi kịch bản khớp (nhiều kịch bản có thể dùng chung 1 kho) */
  resolveRequests(
    fromWarehouse: string | null | undefined,
    toWarehouse: string | null | undefined,
    scenarioId?: number | null,
  ): ResolvedRequestApprover[] {
    const sides: [WarehouseRole, string][] = [
      ["receive", (toWarehouse ?? "").trim()],
      ["issue", (fromWarehouse ?? "").trim()],
    ];
    for (const [role, warehouseCode] of sides) {
      const hits = this.scenarios
        .filter((s) => scenarioId == null || s.id === scenarioId)
        .map((s) => this.resolve(warehouseCode, role, s.id))
        .filter((hit): hit is ResolvedApprover => !!hit)
        .map((hit) => ({ ...hit, role, warehouseCode }));
      if (hits.length) {
        return hits;
      }
    }
    return [];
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
    this.scenarioDtos = new Map((scenarios ?? []).map((s) => [s.id!, s]));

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

    this.scenarios = (scenarios ?? []).map((s) => ({
      id: s.id!,
      name: s.name,
      active: s.status === "ACTIVE",
      updatedBy: s.updatedBy ?? s.createdBy ?? "",
      updatedAt: formatTime(s.updatedAt ?? s.createdAt),
      warehouses: this.areas
        .filter((a) => a.approvalScenario?.id === s.id)
        .map((a) => ({
          warehouseCode: fromAreaId(a.areaId),
          role: (a.applyAs === "EXPORT" ? "issue" : "receive") as WarehouseRole,
          groups: this.stepsToGroups(
            this.steps
              .filter((st) => st.approvalScenarioArea?.id === a.id)
              .sort((x, y) => x.stepOrder - y.stepOrder),
          ),
        })),
    }));
  }

  /** Gộp các bước liền nhau cùng nhóm thành 1 ô ký; bước chưa có người (dữ liệu cũ) = cả nhóm */
  private stepsToGroups(steps: StepDto[]): ScenarioGroup[] {
    const out: ScenarioGroup[] = [];
    for (const st of steps) {
      const groupId = st.approvalGroup?.id ?? null;
      const prev = out[out.length - 1];
      const codes = st.approverUserId
        ? [st.approverUserId]
        : [...(this.group(groupId)?.memberCodes ?? [])];
      if (prev && prev.groupId === groupId) {
        prev.userCodes.push(
          ...codes.filter((c) => !prev.userCodes.includes(c)),
        );
      } else {
        out.push({ groupId, userCodes: codes });
      }
    }
    return out;
  }

  /** Xoá các bước rồi tới kho (BE không xoá dây chuyền) */
  private removeAreaCalls(areas: AreaDto[]): Observable<unknown>[] {
    const ids = new Set(areas.map((a) => a.id));
    return [
      ...this.steps
        .filter((st) => ids.has(st.approvalScenarioArea?.id))
        .map((st) => this.http.delete(`${this.url("steps")}/${st.id}`)),
      ...areas.map((a) => this.http.delete(`${this.url("areas")}/${a.id}`)),
    ];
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

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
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
