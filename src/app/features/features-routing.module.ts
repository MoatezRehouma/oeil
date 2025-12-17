import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AuthGuard} from '../core/guards/auth.guard';
import {ROUTES} from '../shared/routes/routes.constants';
import {roles} from '../shared/payload/enums/roles';

const routes: Routes = [
  {
    path: ROUTES.ROOT,
    redirectTo: ROUTES.AUTH.ROOT,
    pathMatch: 'full'
  },
  {
    path: ROUTES.AUTH.ROOT,
    canActivate: [AuthGuard],
    data: {requiresAuth: false},
    loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
  },
  {
    path: ROUTES.SUPER_ADMIN.ROOT,
    canActivate: [AuthGuard],
    data: {
      roles: [roles.SUPER_ADMIN],
    },
    loadChildren: () =>
      import('./super-admin/super-admin.module').then(
        (m) => m.SuperAdminModule,
      ),
  },
  {
    path: ROUTES.ADMIN.ROOT,
    canActivate: [AuthGuard],
    data: {
      roles: [roles.ADMIN],
    },
    loadChildren: () =>
      import('./admin/admin.module').then(
        (m) => m.AdminModule,
      ),
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FeaturesRoutingModule {
}
