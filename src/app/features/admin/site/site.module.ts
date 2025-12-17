import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { SiteRoutingModule } from './site-routing.module';
import { SiteComponent } from './site.component';
import {PaginationComponent} from '../../../shared/components/pagination/pagination.component';
import {BreadcrumbComponent} from '../../../shared/components/breadcrumb/breadcrumb.component';
import { AddEditSiteComponent } from './add-edit-site/add-edit-site.component';
import {ReactiveFormsModule} from '@angular/forms';


@NgModule({
  declarations: [
    SiteComponent,
    AddEditSiteComponent
  ],
  imports: [
    CommonModule,
    SiteRoutingModule,
    PaginationComponent,
    BreadcrumbComponent,
    ReactiveFormsModule
  ]
})
export class SiteModule { }
