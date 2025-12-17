import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {SpinnerComponent} from './components/spinner/spinner.component';
import {SideBarComponent} from './components/side-bar/side-bar.component';
import {RouterLink, RouterLinkActive} from '@angular/router';


@NgModule({
  declarations: [
    SpinnerComponent,
    SideBarComponent


  ],
  exports: [
    SpinnerComponent,
    SideBarComponent
  ],
  imports: [
    CommonModule,
    RouterLinkActive,
    RouterLink
  ]
})
export class SharedModule {
}
