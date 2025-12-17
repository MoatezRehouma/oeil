import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AddEditSiteComponent} from './add-edit-site/add-edit-site.component';
import {SiteComponent} from './site.component';


const routes: Routes = [
  {
    path: '',
    component: SiteComponent,
    pathMatch: 'full'
  },
  {
    path: 'create',
    component: AddEditSiteComponent
  },
  {
    path: 'edit/:siteId',
    component: AddEditSiteComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SiteRoutingModule {
}
