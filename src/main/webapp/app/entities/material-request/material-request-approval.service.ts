import { Injectable } from "@angular/core";
import { Observable, forkJoin, of } from "rxjs";
import { catchError, map, mergeMap, take, tap } from "rxjs/operators";
import { AccountService } from "app/core/auth/account.service";
import { SsoUserService } from "app/entities/info-tem-ncc/services/sso-user.service";
import { ApprovalScenarioService } from "app/entities/approval-scenario/approval-scenario.service";
import { ResolvedApprover } from "app/entities/approval-scenario/approval-scenario.models";
import { MaterialRequestService } from "./material-request.service";
import { MaterialRequest, ApproveCheck } from "./material-request.models";

/** Chuông thông báo: chỉ tính phiếu SAP chưa lưu tạo trong số ngày này */
export const SAP_RECENT_DAYS = 7;
/** Giới hạn số trang SAP (200 phiếu / trang) tải cho 1 lần đếm */
const SAP_MAX_PAGES = 5;

export interface PendingApprovals {
  rows: MaterialRequest[];
  /** Không tải được phiếu SAP → rows chỉ có phiếu Tem-in / Planning */
  sapFailed: boolean;
}

/** Tài khoản đang đăng nhập được duyệt đề nghị nào — dùng chung cho màn Phê duyệt và chuông thông báo */
@Injectable({ providedIn: "root" })
export class MaterialRequestApprovalService {
  /** Kho tài khoản được quản lý (claim whsCode trong token) — chỉ duyệt phiếu của kho thuộc đây */
  private myWarehouses: string[] = [];
  private myLogin = "";

  constructor(
    private service: MaterialRequestService,
    private scenarios: ApprovalScenarioService,
    private ssoUser: SsoUserService,
    private account: AccountService,
  ) {}

  /** Đọc tài khoản + quyền kho; gọi trước khi dùng check() / canApprove() */
  loadAccount(): Observable<void> {
    return forkJoin([
      this.account.identity().pipe(take(1)),
      this.ssoUser.getCurrentSapProfile().pipe(take(1)),
    ]).pipe(
      tap(([account, profile]) => {
        this.myLogin = (account?.login ?? "").toLowerCase();
        this.myWarehouses = profile.whsCodes;
      }),
      map(() => undefined),
    );
  }

  canApprove(r: MaterialRequest): boolean {
    return r.status === "pending" && !this.check(r).blockedReason;
  }

  /** Người bất kỳ trong các nhóm duyệt đề nghị của kho nhận là duyệt được */
  check(r: MaterialRequest): ApproveCheck {
    const approver = this.scenarios.resolveRequest(r.toWarehouse);
    return { approver, blockedReason: this.approveBlock(r, approver) };
  }

  /** Các đề nghị đang chờ mà tài khoản duyệt được: phiếu đã lưu + phiếu SAP gần đây chưa lưu */
  pending(): Observable<PendingApprovals> {
    return forkJoin([this.loadAccount(), this.scenarios.ensureLoaded()]).pipe(
      mergeMap(() =>
        forkJoin([
          this.service.getRequests(["pending"]),
          this.pendingSap().pipe(catchError(() => of(null))),
        ]),
      ),
      map(([saved, sap]) => ({
        rows: [...saved.filter((r) => this.canApprove(r)), ...(sap ?? [])],
        sapFailed: !sap,
      })),
    );
  }

  /** Đề nghị đã duyệt, chờ / đang xuất từ kho tài khoản quản lý (whsCode) — việc của bên kho xuất */
  toExport(): Observable<MaterialRequest[]> {
    return this.loadAccount().pipe(
      mergeMap(() => this.service.getRequests(["approved", "exporting"])),
      map((rows) =>
        rows.filter((r) => this.myWarehouses.includes(r.fromWarehouse)),
      ),
    );
  }

  private pendingSap(): Observable<MaterialRequest[]> {
    const from = new Date();
    from.setDate(from.getDate() - SAP_RECENT_DAYS);
    from.setHours(0, 0, 0, 0);
    return this.recentSap(0, from).pipe(
      mergeMap((rows) => {
        const mine = new Map(
          rows
            .filter((r) => this.canApprove(r))
            .map((r): [number, MaterialRequest] => [r.docEntry!, r]),
        );
        if (!mine.size) {
          return of([]);
        }
        // Phiếu đã lưu (đã duyệt / từ chối...) thì không còn chờ ở SAP
        return this.service
          .getSavedSapEntries(Math.min(...mine.keys()))
          .pipe(
            map((saved) =>
              [...mine.values()].filter((r) => !saved.has(r.docEntry!)),
            ),
          );
      }),
    );
  }

  /** API SAP chỉ lọc đúng 1 ngày → tải từ mới nhất đến khi gặp phiếu cũ hơn mốc */
  private recentSap(page: number, from: Date): Observable<MaterialRequest[]> {
    return this.service.getSapRequests(page, {}).pipe(
      mergeMap((res) => {
        const recent = res.rows.filter((r) => createdDate(r) >= from);
        const more =
          !res.last &&
          recent.length === res.rows.length &&
          page + 1 < SAP_MAX_PAGES;
        return more
          ? this.recentSap(page + 1, from).pipe(
              map((next) => [...recent, ...next]),
            )
          : of(recent);
      }),
    );
  }

  /**
   * Lý do tài khoản không duyệt được phiếu theo kịch bản của kho nhận ("" = duyệt được): phải quản lý kho mà
   * kịch bản áp dụng và nằm trong nhóm duyệt; phiếu chưa có kịch bản → chỉ xét kho nhận.
   */
  private approveBlock(
    r: MaterialRequest,
    res: ResolvedApprover | null,
  ): string {
    const warehouse = res?.warehouseCode ?? r.toWarehouse.trim();
    if (!this.myWarehouses.includes(warehouse)) {
      return `Tài khoản không quản lý kho ${warehouse} nên không duyệt được.`;
    }
    const inGroup = res?.groups.some((g) =>
      g.users.some((u) => u.code.toLowerCase() === this.myLogin),
    );
    return res && !inGroup
      ? `Tài khoản không thuộc nhóm duyệt đề nghị của kho ${warehouse}.`
      : "";
  }
}

/** Ngày tạo dd/MM/yyyy → Date (không có → rất cũ) */
function createdDate(r: MaterialRequest): Date {
  const [d, m, y] = r.createdAt.split("/").map(Number);
  return y ? new Date(y, m - 1, d) : new Date(0);
}
