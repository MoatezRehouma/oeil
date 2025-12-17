import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';

import {UsersRoutingModule} from './users-routing.module';
import {UserListComponent} from './user-list/user-list.component';
import {PaginationComponent} from '../../../shared/components/pagination/pagination.component';
import { AddUserComponent } from './add-user/add-user.component';
import {ReactiveFormsModule} from '@angular/forms';
import {BreadcrumbComponent} from '../../../shared/components/breadcrumb/breadcrumb.component';


@NgModule({
  declarations: [
    UserListComponent,
    AddUserComponent
  ],
  imports: [
    CommonModule,
    UsersRoutingModule,
    PaginationComponent,
    ReactiveFormsModule,
    BreadcrumbComponent
  ]
})
export class UsersModule {
}
