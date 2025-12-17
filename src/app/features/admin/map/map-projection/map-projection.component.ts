import {Component, OnDestroy, OnInit, Output, EventEmitter, ChangeDetectorRef} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {Subject, takeUntil} from 'rxjs';
import {MapDto} from '../../payload/dto/MapDto';
import {MapService} from '../../services/map.service';
import {ToastrService} from 'ngx-toastr';
import {PointManagementService} from '../../../../shared/services/point-management.service';
import {ProjectionStep} from "../../payload/enums/ProjectionStep";

@Component({
    selector: 'app-map-projection',
    templateUrl: './map-projection.component.html',
    styleUrls: ['./map-projection.component.css'],
    standalone: false
})
export class MapProjectionComponent implements OnInit, OnDestroy {
    breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Maps', 'Projection'];

    previewMap: MapDto = {id: 0, name: '', points: [], cameras: [], zones: [], inputOutputs: []};
    selectedCameraId: number | null = null;
    currentStep: ProjectionStep = ProjectionStep.CameraProjection;
    currentCameraIndex = 0;
    isLoading: boolean = true;

    readonly ProjectionStep = ProjectionStep;
    private readonly destroy$ = new Subject<void>();
    @Output() previewMapChange = new EventEmitter<MapDto>();

    constructor(
        private readonly mapService: MapService,
        private readonly route: ActivatedRoute,
        private readonly toast: ToastrService,
        private readonly pointService: PointManagementService,
        private readonly cdr: ChangeDetectorRef
    ) {
    }

    ngOnInit(): void {
        this.loadMapData();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    // --- Getters ---

    get allCamerasProjected(): boolean {
        return this.previewMap.cameras.every(c => c.hasTransformation);
    }

    get isCameraTransformed(): boolean {
        return !!this.previewMap.cameras.find(c => c.id === this.selectedCameraId)?.hasTransformation;
    }

    get progressLabel(): string {
        return this.currentStep === ProjectionStep.CameraProjection
            ? `Step ${this.currentCameraIndex + 1}: Camera ${this.currentCameraIndex + 1} Projection`
            : `Step ${this.previewMap.cameras.length + 1}: Zone Creation`;
    }

    get filteredCameras() {
        if (this.currentStep === ProjectionStep.ZoneCreation) {
            return this.previewMap.cameras.filter(c => c.cameraFunction?.includes('count_people'));
        } else {
            return this.previewMap.cameras;
        }
    }

    // --- Step Navigation ---

    selectStep(step: ProjectionStep, cameraIndex?: number): void {
        if (step === ProjectionStep.ZoneCreation && !this.allCamerasProjected) {
            this.toast.error('Complete all camera projections before creating zones.');
            return;
        }

        if (step === ProjectionStep.CameraProjection && cameraIndex !== undefined) {
            this.currentCameraIndex = cameraIndex;
            this.currentStep = ProjectionStep.CameraProjection;
            this.selectCamera(this.previewMap.cameras[cameraIndex].id!);
        } else if (step === ProjectionStep.ZoneCreation) {
            this.currentStep = ProjectionStep.ZoneCreation;
            const filtered = this.filteredCameras;
            if (filtered.length > 0 && !this.selectedCameraId) {
                this.selectedCameraId = filtered[0].id!;
                this.selectCamera(this.selectedCameraId);
            } else if (this.selectedCameraId && !this.filteredCameras.some(c => c.id === this.selectedCameraId)) {
                this.selectedCameraId = filtered[0]?.id || null;
                if (this.selectedCameraId) this.selectCamera(this.selectedCameraId);
            }
        }
    }

    nextStep(): void {
        if (this.currentStep !== ProjectionStep.CameraProjection) return;

        if (!this.isCameraTransformed) {
            this.toast.error('Complete camera projection before proceeding.');
            return;
        }

        if (this.currentCameraIndex < this.previewMap.cameras.length - 1) {
            this.currentCameraIndex++;
            this.selectCamera(this.previewMap.cameras[this.currentCameraIndex].id!);
        } else {
            this.currentStep = ProjectionStep.ZoneCreation;
        }
    }

    previousStep(): void {
        if (this.currentStep === ProjectionStep.ZoneCreation) {
            this.currentStep = ProjectionStep.CameraProjection;
            this.currentCameraIndex = this.previewMap.cameras.length - 1;
        } else if (this.currentCameraIndex > 0) {
            this.currentCameraIndex--;
        }
        this.selectCamera(this.previewMap.cameras[this.currentCameraIndex].id!);
    }

    // --- Camera Handling ---

    selectCamera(cameraId: number): void {
        this.selectedCameraId = cameraId;
        this.pointService.initializeCameraPoints([this.previewMap.cameras.find(c => c.id == cameraId)!]);
        this.previewMapChange.emit({...this.previewMap});
        this.cdr.detectChanges();
    }

    // --- Map Initialization ---

    private loadMapData(): void {
        this.isLoading = true;
        this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
            const mapId = +params['mapId'];
            this.previewMap = {id: mapId, name: '', points: [], cameras: [], zones: [], inputOutputs: []};

            this.mapService.getMapById(mapId).subscribe({
                next: mapData => {
                    this.previewMap = {
                        ...mapData,
                        cameras: mapData.cameras.map(c => ({
                            ...c,
                            hasTransformation: !!c.transformationMatrix
                        })),
                        inputOutputs: mapData.inputOutputs || []
                    };

                    this.pointService.initializeCameraPoints(this.previewMap.cameras);
                    this.selectedCameraId = this.previewMap.cameras[0]?.id || null;
                    if (this.selectedCameraId) this.selectCamera(this.selectedCameraId);
                    this.isLoading = false;
                    this.cdr.detectChanges();
                },
                error: () => {
                    this.toast.error('Failed to load map data.');
                    this.isLoading = false;
                }
            });
        });
    }

    // --- Event Handlers ---

    previewMapChangeHandler(updatedMap: MapDto): void {
        this.previewMap = updatedMap;
        if (this.currentStep === ProjectionStep.ZoneCreation && this.selectedCameraId) {
            const validCamera = this.filteredCameras.find(c => c.id === this.selectedCameraId);
            if (!validCamera && this.filteredCameras.length > 0) {
                this.selectedCameraId = this.filteredCameras[0].id!;
                this.selectCamera(this.selectedCameraId);
            }
        }
        this.cdr.detectChanges();
    }

    // --- Utils ---

    trackByCameraId = (_: number, camera: { id?: number }) => camera.id ?? _;
}