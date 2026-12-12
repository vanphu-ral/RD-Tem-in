import { Injectable, isDevMode } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
} from "@angular/router";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

import { AccountService } from "app/core/auth/account.service";
import { LoginService } from "app/login/login.service";
import { StateStorageService } from "./state-storage.service";
import { Authority } from "app/config/authority.constants";

@Injectable({ providedIn: "root" })
export class UserRouteAccessService {
  constructor(
    private router: Router,
    private loginService: LoginService,
    private accountService: AccountService,
    private stateStorageService: StateStorageService,
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): Observable<boolean> {
    return this.accountService.identity().pipe(
      map((account) => {
        if (account) {
          if (
            route.data["blockViewOnly"] &&
            this.accountService.hasAnyAuthority(Authority.WMS_VIEW_ONLY)
          ) {
            this.router.navigate(["accessdenied"]);
            return false;
          }

          const authorities = route.data["authorities"];

          if (
            !authorities ||
            authorities.length === 0 ||
            this.accountService.hasAnyAuthority(authorities)
          ) {
            return true;
          }

          if (isDevMode()) {
            console.error(
              "User has not any of required authorities: ",
              authorities,
            );
          }
          this.router.navigate(["accessdenied"]);
          return false;
        }

        this.stateStorageService.storeUrl(state.url);
        this.loginService.login();
        return false;
      }),
    );
  }
}
