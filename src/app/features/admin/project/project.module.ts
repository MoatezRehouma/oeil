import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ProjectRoutingModule } from './project-routing.module';
import { ProjectComponent } from './project.component';
import {PaginationComponent} from '../../../shared/components/pagination/pagination.component';
import {BreadcrumbComponent} from '../../../shared/components/breadcrumb/breadcrumb.component';
import { AddEditProjectComponent } from './add-edit-project/add-edit-project.component';
import {ReactiveFormsModule} from '@angular/forms';


@NgModule({
  declarations: [
    ProjectComponent,
    AddEditProjectComponent
  ],
  imports: [
    CommonModule,
    ProjectRoutingModule,
    PaginationComponent,
    BreadcrumbComponent,
    ReactiveFormsModule
  ]
})
export class ProjectModule { }
