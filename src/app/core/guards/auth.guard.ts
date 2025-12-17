import {Injectable} from '@angular/core';
import {ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree,} from '@angular/router';
import {TokenService} from '../services/token.service';
import {UserService} from '../services/user.service';
import {roles} from '../../shared/payload/enums/roles';
import {ROUTES} from '../../shared/routes/routes.constants';


@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly router: Router,
    private readonly userService: UserService,
  ) {
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): boolean | UrlTree {
    const requiresAuth = route.data['requiresAuth'] ?? true;
    const hasToken = this.tokenService.hasToken();
    if (requiresAuth && !hasToken) {
      return this.router.createUrlTree([ROUTES.AUTH.ROOT]);
    }

    if (!requiresAuth && hasToken) {
      const userRole = this.userService.currentUser?.roles;

      switch (userRole) {
        case roles.SUPER_ADMIN:
          return this.router.createUrlTree([ROUTES.SUPER_ADMIN.ROOT]);
        case roles.ADMIN:
          return this.router.createUrlTree([ROUTES.ADMIN.ROOT]);
        case roles.AGENT:
          return this.router.createUrlTree([ROUTES.AGENT.ROOT]);
        default:
          return this.router.createUrlTree([ROUTES.AUTH.ROOT]);
      }
    }

    return true;
  }
}
