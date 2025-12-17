import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {MapComponent} from './map.component';
import {AddEditMapComponent} from './add-edit-map/add-edit-map.component';
import {MapProjectionComponent} from './map-projection/map-projection.component';
import {WatchCameraComponent} from './watch-camera/watch-camera.component';
import {HeatMapComponent} from "./heat-map/heat-map.component";
import {ShelfListComponent} from "./shelf-list/shelf-list.component";
import {ShelfCreationComponent} from "./shelf-creation/shelf-creation.component";

const routes: Routes = [
    {
        path: '',
        component: MapComponent,
        pathMatch: 'full'
    },
    {
        path: 'create',
        component: AddEditMapComponent
    },
    {
        path: 'edit/:mapId',
        component: AddEditMapComponent
    },
    {
        path: ':mapId/projection',
        component: MapProjectionComponent
    }, {
        path: ':mapId/watch',
        component: WatchCameraComponent
    },
    {
        path: ':mapId/heatmap',
        component: HeatMapComponent
    },
    {
        path: ':mapId/shelves',
        component: ShelfListComponent,

    }, {path: ':mapId/shelves/create', component: ShelfCreationComponent}, {
        path: ':mapId/shelves/:shelfId/edit',
        component: ShelfCreationComponent
    }

];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class MapRoutingModule {
}
