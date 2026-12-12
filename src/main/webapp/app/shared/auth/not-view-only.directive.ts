import {
  Directive,
  OnDestroy,
  OnInit,
  TemplateRef,
  ViewContainerRef,
} from "@angular/core";
import { Subject } from "rxjs";
import { takeUntil } from "rxjs/operators";

import { AccountService } from "app/core/auth/account.service";
import { Authority } from "app/config/authority.constants";

/**
 * Ẩn phần tử (nút thêm / sửa / xoá / duyệt / scan / import...) với tài khoản chỉ xem
 * (có role ROLE_WMS_VIEW_ONLY).
 *
 * @howToUse
 * ```
 *     <button *jhiNotViewOnly (click)="delete(item)">Xoá</button>
 * ```
 */
@Directive({
  selector: "[jhiNotViewOnly]",
  standalone: true,
})
export class NotViewOnlyDirective implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();

  constructor(
    private accountService: AccountService,
    private templateRef: TemplateRef<any>,
    private viewContainerRef: ViewContainerRef,
  ) {}

  ngOnInit(): void {
    this.updateView();
    this.accountService
      .getAuthenticationState()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.updateView());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateView(): void {
    this.viewContainerRef.clear();
    if (!this.accountService.hasAnyAuthority(Authority.WMS_VIEW_ONLY)) {
      this.viewContainerRef.createEmbeddedView(this.templateRef);
    }
  }
}
