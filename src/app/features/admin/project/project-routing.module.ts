import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {ProjectComponent} from './project.component';
import {AddEditProjectComponent} from './add-edit-project/add-edit-project.component';


const routes: Routes = [
  {
    path: '',
    component: ProjectComponent,
    pathMatch: 'full'
  },
  {
    path: 'create',
    component: AddEditProjectComponent
  },
  {
    path: 'edit/:id',
    component: AddEditProjectComponent
  }
];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProjectRoutingModule {
}
