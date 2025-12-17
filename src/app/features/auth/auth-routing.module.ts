import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AuthComponent} from './auth.component';
import {LoginComponent} from './login/login.component';
import {ROUTES} from '../../shared/routes/routes.constants';

const routes: Routes = [{
    path: ROUTES.ROOT,
    component: AuthComponent,
    children: [
        {path: '', redirectTo: ROUTES.AUTH.LOGIN, pathMatch: 'full'},
        {path: ROUTES.AUTH.LOGIN, component: LoginComponent},
    ]
}];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class AuthRoutingModule {
}
