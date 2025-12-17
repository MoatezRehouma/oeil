import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {NotFoundComponent} from './shared/components/not-found/not-found.component';
import {TestCameraComponent} from './shared/components/test-camera/test-camera.component';

const routes: Routes = [
  {path: '', loadChildren: () => import('./features/features.module').then(m => m.FeaturesModule)},
  {
    path: 'testcamera',
    component: TestCameraComponent
  },
  {path: '**', component: NotFoundComponent},
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
