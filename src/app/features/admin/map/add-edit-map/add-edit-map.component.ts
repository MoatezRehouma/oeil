import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, Validators} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {finalize, Subject, takeUntil} from 'rxjs';
import {MapService} from '../../services/map.service';
import {MapConstantsService} from '../../../../shared/services/map-constants.service';
import {ZoneDto} from '../../payload/dto/ZoneDto';
import {CameraDto} from '../../payload/dto/CameraDto';
import {MapDto} from '../../payload/dto/MapDto';
import {Point} from '../../payload/dto/Point';

@Component({
    selector: 'app-add-edit-map',
    templateUrl: './add-edit-map.component.html',
    styleUrls: ['./add-edit-map.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class AddEditMapComponent implements OnInit, OnDestroy {
    mapForm: FormGroup;
    previewMap: MapDto = {name: '', points: [], cameras: [], zones: [], inputOutputs: []};
    isEditMode = false;
    siteId: number | null = null;
    mapId: number | null = null;
    isSubmitting = false;
    clickMode: 'none' | 'mapPoint' | 'zonePoint' | 'camera' = 'mapPoint';
    selectedZoneIndex = 0;
    currentStep = 1;
    totalSteps = 3;
    breadcrumbPath: string[] = ['Dashboard', 'Project', 'Sites', 'Maps', 'Create'];
    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly fb: FormBuilder,
        private readonly mapService: MapService,
        private readonly mapConstants: MapConstantsService,
        private readonly toastr: ToastrService,
        private readonly router: Router,
        private readonly route: ActivatedRoute
    ) {
        this.mapForm = this.fb.group({
            name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
            points: this.fb.array([], Validators.minLength(1)),
            zones: this.fb.array([]),
            cameras: this.fb.array([]),
        });

    }

    cameraFunctions = [
        {value: 'count_people', label: '👥 Count People'},
        {value: 'draw_midpoints', label: '➖ Draw Midpoints'},
        {value: 'draw_trajectory', label: '📈 Draw Trajectory'},
        {value: 'save_trajectory', label: '💾 Heat Map'},
        {value: 'roof_notifier', label: '📦 Empty shelves detection'},
        {value: 'near_shelves', label: '📦 near shelves'}
    ];

    dropdownOpen: boolean[] = [];

    toggleDropdown(i: number) {
        this.dropdownOpen[i] = !this.dropdownOpen[i];
    }

    toggleFunction(cameraIndex: number, func: string) {
        const control = this.cameras.at(cameraIndex).get('cameraFunction');
        const current = control?.value || [];
        if (current.includes(func)) {
            control?.setValue(current.filter((f: string) => f !== func));
        } else {
            control?.setValue([...current, func]);
        }
    }

    removeFunction(cameraIndex: number, func: string) {
        const control = this.cameras.at(cameraIndex).get('cameraFunction');
        control?.setValue(control.value.filter((f: string) => f !== func));
    }

    getFunctionLabel(value: string) {
        return this.cameraFunctions.find(f => f.value === value)?.label || value;
    }

    ngOnInit(): void {
        this.route.parent?.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
            this.siteId = +params['siteId'];
        });
        this.route.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
            if (params['mapId']) {
                this.isEditMode = true;
                this.mapId = +params['mapId'];
                this.breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Maps', 'Edit'];
                this.loadMap();
            } else if (history.state.map) {
                this.isEditMode = true;
                this.mapId = history.state.map.id;
                this.breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Maps', 'Edit'];
                this.patchForm(history.state.map);
            }
        });
        this.subscribeToFormChanges();
        this.updatePreview();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    get nameControl(): FormControl {
        return this.mapForm.get('name') as FormControl;
    }

    get points(): FormArray {
        return this.mapForm.get('points') as FormArray;
    }

    get zones(): FormArray {
        return this.mapForm.get('zones') as FormArray;
    }

    get cameras(): FormArray {
        return this.mapForm.get('cameras') as FormArray;
    }

    createPointFormGroup(x = '', y = '', id?: number): FormGroup {
        return this.fb.group({
            id: [id], // ajout de l'id si existant
            x: [x, [Validators.required, Validators.pattern(this.mapConstants.POINT_REGEX), Validators.min(0), Validators.max(this.mapConstants.VIEWBOX_WIDTH)]],
            y: [y, [Validators.required, Validators.pattern(this.mapConstants.POINT_REGEX), Validators.min(0), Validators.max(this.mapConstants.VIEWBOX_HEIGHT)]],
        });
    }

    createZoneFormGroup(zone: ZoneDto = {name: '', type: '', points: []}): FormGroup {
        return this.fb.group({
            id: [zone.id], // garder l'id si présent
            name: [zone.name, [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
            type: [zone.type, [Validators.required]],
            color: [zone.color || '#FF0000'],
            points: this.fb.array(
                zone.points.map(p => this.createPointFormGroup(p.x.toString(), p.y.toString(), p.id)),
                Validators.minLength(1)
            )
        });
    }


    createCameraFormGroup(camera: CameraDto = {
        name: '',
        url: '',
        cameraFunction: [],
        points: {x: 0, y: 0}
    }): FormGroup {
        return this.fb.group({
            id: [camera.id], // id caméra
            name: [camera.name, [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
            url: [camera.url, Validators.required],
            points: this.fb.group({
                id: [camera.points?.id], // id du point caméra
                x: [camera.points?.x?.toString() ?? '0', [Validators.required, Validators.pattern(this.mapConstants.POINT_REGEX), Validators.min(0), Validators.max(this.mapConstants.VIEWBOX_WIDTH)]],
                y: [camera.points?.y?.toString() ?? '0', [Validators.required, Validators.pattern(this.mapConstants.POINT_REGEX), Validators.min(0), Validators.max(this.mapConstants.VIEWBOX_HEIGHT)]],
            }),
            cameraFunction: [camera.cameraFunction, [Validators.required, Validators.minLength(1)]],
        });
    }

    loadMap(): void {
        if (!this.mapId) return;
        this.mapService.getMapById(this.mapId).pipe(takeUntil(this.destroy$)).subscribe({
            next: (map) => this.patchForm(map),
            error: () => {
                this.toastr.error('Failed to load map.');
                this.router.navigate(['../'], {relativeTo: this.route});
            },
        });
    }

    patchForm(map: MapDto): void {
        this.mapForm.patchValue({name: map.name});
        this.points.clear();
        const points = map.points?.length ? map.points : [{x: 0, y: 0}]; // Ensure at least one point
        points.forEach((p) => this.points.push(this.createPointFormGroup(p.x.toString(), p.y.toString())));
        this.zones.clear();
        map.zones?.forEach((z) => this.zones.push(this.createZoneFormGroup(z)));
        this.cameras.clear();
        map.cameras?.forEach((c) => this.cameras.push(this.createCameraFormGroup(c)));
        this.updatePreview();
    }

    addPoint(x = '0', y = '0'): void {
        const newPoint = this.createPointFormGroup(x, y);
        this.points.push(newPoint);
        this.updatePreview();
    }

    removePoint(index: number): void {
        if (this.points.length <= 1) {
            this.toastr.warning('At least one point is required.', 'Cannot Remove');
            return;
        }
        this.points.removeAt(index);
        if (this.points.length === 0) {
            this.addPoint('0', '0'); // Ensure at least one point remains
        }
        this.updatePreview();
    }

    addZone(): void {
        this.zones.push(this.createZoneFormGroup());
        this.selectedZoneIndex = this.zones.length - 1;
        this.updatePreview();
    }

    removeZone(index: number): void {
        this.zones.removeAt(index);
        if (this.selectedZoneIndex >= this.zones.length) {
            this.selectedZoneIndex = this.zones.length - 1;
        }
        this.updatePreview();
    }

    getZonePoints(zoneIndex: number): FormArray {
        return this.zones.at(zoneIndex).get('points') as FormArray;
    }

    addZonePoint(zoneIndex: number, x = '0', y = '0'): void {
        this.getZonePoints(zoneIndex).push(this.createPointFormGroup(x, y));
        this.updatePreview();
    }

    removeZonePoint(zoneIndex: number, pointIndex: number): void {
        const zonePoints = this.getZonePoints(zoneIndex);
        if (zonePoints.length <= 1) {
            this.toastr.warning('At least one point is required for a zone.', 'Cannot Remove');
            return;
        }
        zonePoints.removeAt(pointIndex);
        this.updatePreview();
    }

    addCamera(x = '0', y = '0'): void {
        const camera = this.createCameraFormGroup({name: '', url: '', cameraFunction: [], points: {x: +x, y: +y}});
        this.cameras.push(camera);
        this.updatePreview();
    }

    removeCamera(index: number): void {
        this.cameras.removeAt(index);
        this.updatePreview();
    }

    isPointEmpty(pointGroup: FormGroup): boolean {
        const {x, y} = pointGroup.value;
        return x === '' || y === '' || x === null || y === null;
    }

    isPointInvalid(pointGroup: FormGroup): boolean {
        return pointGroup.invalid || this.isPointEmpty(pointGroup);
    }

    updatePointValue(index: number): void {
        const point = this.points.at(index) as FormGroup;
        if (point.valid) {
            const x = point.get('x')?.value;
            const y = point.get('y')?.value;
            if (x !== '' && y !== '' && x !== null && y !== null) {
                point.patchValue({x: Number(x).toFixed(3), y: Number(y).toFixed(3)});
                this.updatePreview();
            }
        }
    }

    updateZonePointValue(zoneIndex: number, pointIndex: number): void {
        const point = this.getZonePoints(zoneIndex).at(pointIndex) as FormGroup;
        if (point.valid) {
            const x = point.get('x')?.value;
            const y = point.get('y')?.value;
            if (x !== '' && y !== '' && x !== null && y !== null) {
                point.patchValue({x: Number(x).toFixed(3), y: Number(y).toFixed(3)});
                this.updatePreview();
            }
        }
    }

    updateCameraPointValue(cameraIndex: number): void {
        const camera = this.cameras.at(cameraIndex) as FormGroup;
        const point = camera.get('points') as FormGroup;
        if (point.valid) {
            const x = point.get('x')?.value;
            const y = point.get('y')?.value;
            if (x !== '' && y !== '' && x !== null && y !== null) {
                point.patchValue({x: Number(x).toFixed(3), y: Number(y).toFixed(3)});
                this.updatePreview();
            }
        }
    }

    onSvgClick(coords: { x: string; y: string }): void {
        const {x, y} = coords;
        if (!this.mapConstants.POINT_REGEX.test(x) || !this.mapConstants.POINT_REGEX.test(y)) {
            this.toastr.warning('Invalid coordinates format (e.g., 1.23, 123, or .123).', 'Invalid Input');
            return;
        }
        if (this.clickMode === 'mapPoint' && this.currentStep === 1) {
            const firstPoint = this.points.at(0) as FormGroup;
            if (this.points.length === 1 && this.isPointEmpty(firstPoint)) {
                firstPoint.patchValue({x: Number(x).toFixed(3), y: Number(y).toFixed(3)});
            } else {
                this.addPoint(Number(x).toFixed(3), Number(y).toFixed(3));
            }
        } else if (this.clickMode === 'zonePoint' && this.currentStep === 2 && this.zones.length > 0) {
            this.addZonePoint(this.selectedZoneIndex, Number(x).toFixed(3), Number(y).toFixed(3));
        } else if (this.clickMode === 'camera' && this.currentStep === 3) {
            this.addCamera(Number(x).toFixed(3), Number(y).toFixed(3));
        }
        this.updatePreview();
    }

    validateStep(step: number, showAlerts: boolean = false): boolean {
        let valid = true;
        if (step === 1) {
            this.mapForm.get('name')?.markAsTouched();
            this.points.controls.forEach((control) => control.markAllAsTouched());
            valid = !this.mapForm.get('name')?.invalid && !this.points.invalid;
            if (!valid && showAlerts) {
                this.toastr.error('Map name and at least one valid point are required.', 'Validation Error');
            }
        } else if (step === 2) {
            this.zones.controls.forEach((control) => control.markAllAsTouched());
            valid = !this.zones.invalid;
            if (!valid && showAlerts) {
                this.toastr.error('All zones must have valid data and at least one point.', 'Validation Error');
            }
        } else if (step === 3) {
            this.cameras.controls.forEach((control) => control.markAllAsTouched());
            valid = !this.cameras.invalid;
            if (!valid && showAlerts) {
                this.toastr.error('All cameras must have valid data.', 'Validation Error');
            }
        }
        return valid;
    }

    nextStep(): void {
        if (this.currentStep < this.totalSteps && this.validateStep(this.currentStep, true)) {
            this.currentStep++;
            this.clickMode = this.getClickModeForStep();
        }
    }

    previousStep(): void {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.clickMode = this.getClickModeForStep();
        }
    }

    private getClickModeForStep(): 'none' | 'mapPoint' | 'zonePoint' | 'camera' {
        switch (this.currentStep) {
            case 1:
                return 'mapPoint';
            case 2:
                return 'zonePoint';
            case 3:
                return 'camera';
            default:
                return 'none';
        }
    }

    onSubmit(): void {
        if (this.currentStep !== this.totalSteps) {
            this.toastr.error('Please complete all steps before submitting.', 'Submission Error');
            return;
        }
        this.mapForm.markAllAsTouched();
        if (!this.validateStep(this.currentStep, true)) {
            return;
        }
        this.isSubmitting = true;
        const mapData = this.buildMapData();
        const operation = this.isEditMode ? this.mapService.updateMap(this.mapId!, mapData) : this.mapService.createMap(this.siteId!, mapData);
        operation
            .pipe(
                finalize(() => (this.isSubmitting = false)),
                takeUntil(this.destroy$)
            )
            .subscribe({
                next: () => {
                    this.toastr.success(this.isEditMode ? 'Map updated successfully!' : 'Map created successfully!');
                    if (this.isEditMode) {
                        this.router.navigate(['../../'], {relativeTo: this.route});
                    } else {
                        this.router.navigate(['../'], {relativeTo: this.route});
                    }

                },
                error: () => this.toastr.error(this.isEditMode ? 'Failed to update map.' : 'Failed to create map.', 'Error'),
            });
    }

    private subscribeToFormChanges(): void {
        this.mapForm.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
            if (this.mapForm.valid) {
                this.updatePreview();
            }
        });
    }

    private updatePreview(): void {
        const formValue = this.mapForm.value;
        this.previewMap = {
            id: this.mapId ?? undefined,
            name: formValue.name ?? '',
            points: formValue.points
                .map((p: any) => ({
                    id: p.id, // garder l'id
                    x: parseFloat(p.x),
                    y: parseFloat(p.y)
                }))
                .filter((p: Point) => !isNaN(p.x) && !isNaN(p.y)),
            zones: formValue.zones.map((z: any) => ({
                id: z.id, // id de la zone
                name: z.name,
                type: z.type,
                color: z.color,
                points: z.points
                    .map((p: any) => ({
                        id: p.id, // id du point de zone
                        x: parseFloat(p.x),
                        y: parseFloat(p.y)
                    }))
                    .filter((p: Point) => !isNaN(p.x) && !isNaN(p.y)),
            })),
            inputOutputs: [],
            cameras: formValue.cameras
                .map((c: any) => ({
                    id: c.id, // id de la caméra
                    name: c.name,
                    url: c.url,
                    points: c.points?.x && c.points?.y
                        ? {id: c.points?.id, x: parseFloat(c.points.x), y: parseFloat(c.points.y)}
                        : undefined,
                    cameraFunction: c.cameraFunction ?? [],
                }))
                .filter((c: CameraDto) => c.points?.x !== undefined && c.points?.y !== undefined),
        };
    }


    private buildMapData(): Partial<MapDto> {
        return {
            name: this.mapForm.value.name,
            points: this.previewMap.points,
            zones: this.previewMap.zones,
            inputOutputs: [],
            cameras: this.previewMap.cameras,
        };
    }

    trackByIndex(index: number): number {
        return index;
    }
}
