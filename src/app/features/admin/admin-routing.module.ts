import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AdminComponent} from './admin.component';

const routes: Routes = [
  {
    path: '',
    component: AdminComponent,
    children: [
      {
        path: '',
        redirectTo: 'project',
        pathMatch: 'full'
      },
      {
        path: 'project',
        loadChildren: () => import('./project/project.module').then(m => m.ProjectModule).catch(err => {
          console.error('Failed to load UsersModule:', err);
          throw err;
        })
      },
      {
        path: 'emotions',
        loadChildren: () => import('./emotions/emotions.module').then(m => m.EmotionsModule).catch(err => {
          console.error('Failed to load UsersModule:', err);
          throw err;
        })
      },
      {
        path: 'project/:projectId/sites',
        loadChildren: () => import('./site/site.module').then(m => m.SiteModule).catch(err => {
          console.error('Failed to load SiteModule:', err);
          throw err;
        })
      },
      {
        path: 'project/:projectId/sites/:siteId/maps',
        loadChildren: () => import('./map/map.module').then(m => m.MapModule).catch(err => {
          console.error('Failed to load MapModule:', err);
          throw err;
        })
      },
    ]
  },

  {
    path: '',
    redirectTo: '/project',
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AdminRoutingModule {
}
