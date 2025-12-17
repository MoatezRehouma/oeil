import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';

import {MapRoutingModule} from './map-routing.module';
import {MapComponent} from './map.component';
import {AddEditMapComponent} from './add-edit-map/add-edit-map.component';
import {BreadcrumbComponent} from '../../../shared/components/breadcrumb/breadcrumb.component';
import {MapPreviewComponent} from '../../../shared/components/map-preview/map-preview.component';
import {PaginationComponent} from '../../../shared/components/pagination/pagination.component';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {MapProjectionComponent} from './map-projection/map-projection.component';
import {CameraProjectionComponent} from './map-projection/camera-projection/camera-projection.component';
import {ZoneInOutCreationComponent} from './map-projection/zone-in-out-creation/zone-in-out-creation.component';
import {WatchCameraComponent} from './watch-camera/watch-camera.component';
import {CameraStreamComponent} from '../../../shared/components/camera-stream/camera-stream.component';
import {HeatMapComponent} from './heat-map/heat-map.component';
import {ShelfCreationComponent} from './shelf-creation/shelf-creation.component';
import { ShelfListComponent } from './shelf-list/shelf-list.component';


@NgModule({
    declarations: [
        MapComponent,
        AddEditMapComponent,
        MapProjectionComponent,
        WatchCameraComponent,
        HeatMapComponent,
        ShelfCreationComponent,
        ShelfListComponent
    ],
    imports: [
        CommonModule,
        MapRoutingModule,
        BreadcrumbComponent,
        MapPreviewComponent,
        PaginationComponent,
        ReactiveFormsModule,
        FormsModule,
        CameraProjectionComponent,
        ZoneInOutCreationComponent,
        CameraStreamComponent
    ]
})
export class MapModule {
}
