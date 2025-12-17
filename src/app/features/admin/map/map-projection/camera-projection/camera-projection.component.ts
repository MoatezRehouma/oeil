import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    HostListener,
    Input,
    numberAttribute, OnChanges,
    OnDestroy,
    Output,
    SimpleChanges,
    ViewChild
} from '@angular/core';
import {HttpClient} from '@angular/common/http'; // Ajout pour le fetch
import {ToastrService} from 'ngx-toastr';
import {MapDto} from '../../../payload/dto/MapDto';
import {PointManagementService} from '../../../../../shared/services/point-management.service';
import {CameraService} from '../../../services/camera.service';
import {TransformationService} from '../../../services/transformation.service';
import {Point} from '../../../payload/dto/Point';
import {MapPreviewComponent} from '../../../../../shared/components/map-preview/map-preview.component';
import {NgIf} from '@angular/common';
import {environment} from "../../../../../../environments/environment";

interface CameraPoints {
    cameraId: number;
    videoPoints: { point: Point; color: string }[];
    svgPoints: { point: Point; color: string }[];
    testVideoPoints: { point: Point; color: string }[];
    testSvgPoints: { point: Point; color: string }[];
    transformationMatrix?: number[][];
}

interface FrameResponse {
    frame_base64: string;
}

@Component({
    selector: 'app-camera-projection',
    templateUrl: './camera-projection.component.html',
    standalone: true,
    imports: [MapPreviewComponent, NgIf],
})
export class CameraProjectionComponent implements AfterViewInit, OnChanges, OnDestroy {
    @Input() previewMap!: MapDto;
    @Input({transform: numberAttribute}) selectedCameraId!: number;
    @Output() previewMapChange = new EventEmitter<MapDto>();
    @ViewChild('canvasElement') canvasElement?: ElementRef<HTMLCanvasElement>;
    @ViewChild('staticImageRef') staticImageRef?: ElementRef<HTMLImageElement>;  // Référence pour l'image statique
    private readonly EMIT_API_BASE = environment.API_IA;
    isMatrixCalculated = false;
    isCalculating = false;
    isSaving = false;
    isLoadingImage = false;  // Nouveau : Loader pour le fetch

    get isProcessing(): boolean {
        return this.isCalculating || this.isSaving || this.isLoadingImage;
    }

    private ctx: CanvasRenderingContext2D | null = null;
    private resizeObserver: ResizeObserver | null = null;
    frameBase64: string | null = null;  // Nouveau : Stockage du base64

    constructor(
        private readonly http: HttpClient,  // Ajout pour fetch API
        private readonly toastr: ToastrService,
        private readonly pointService: PointManagementService,
        private readonly cameraService: CameraService,
        private readonly transformationService: TransformationService
    ) {
    }

    ngOnChanges(changes: SimpleChanges): void {
        this.loadStaticImage()
    }

    // Getters inchangés (cameraName, cameraUrl n'est plus utilisé, mais gardé pour compatibilité)
    get cameraName(): string {
        return this.selectedCameraId
            ? this.previewMap.cameras.find((c) => c.id === this.selectedCameraId)?.name ?? 'Camera'
            : 'Camera';
    }

    // Autres getters inchangés (canCalculateProjection, canConfirm, canUndo, svgPoints)
    get canCalculateProjection(): boolean {
        if (!this.selectedCameraId) return false;
        const points = this.pointService.getCameraPoints(this.selectedCameraId);
        return points.videoPoints.length >= 4 && points.svgPoints.length >= 4;
    }

    get canConfirm(): boolean {
        return this.isMatrixCalculated && !!this.selectedCameraId;
    }

    get canUndo(): boolean {
        if (!this.selectedCameraId) return false;
        const points = this.pointService.getCameraPoints(this.selectedCameraId);
        return points.videoPoints.length > 0 || points.testVideoPoints.length > 0;
    }

    get svgPoints(): { point: Point; color: string; isTestPoint?: boolean }[] {
        if (!this.selectedCameraId) return [];
        const cameraPoints = this.pointService.getCameraPoints(this.selectedCameraId);
        return [
            ...cameraPoints.svgPoints.map((p) => ({...p, isTestPoint: false})),
            ...cameraPoints.testSvgPoints.map((p) => ({...p, isTestPoint: true})),
        ];
    }

    ngAfterViewInit(): void {
        this.initializeCanvas();
        if (this.selectedCameraId) {
            this.loadStaticImage();  // Nouveau : Fetch et chargement de l'image statique
        }
    }

    ngOnDestroy(): void {
        this.resizeObserver?.disconnect();
    }

    get cameraUrl(): string | undefined {  // Inchangé, mais crucial pour le POST
        return this.selectedCameraId
            ? this.previewMap.cameras.find((c) => c.id === this.selectedCameraId)?.url
            : undefined;
    }

    // Nouveau : Fetch de l'image depuis l'API
    private loadStaticImage(): void {
        if (!this.selectedCameraId) return;
        this.isLoadingImage = true;
        const apiUrl = this.EMIT_API_BASE + 'first_frame';
        this.http.post<FrameResponse>(apiUrl, {
            video_url: this.cameraUrl
        }).subscribe({
            next: (response) => {
                this.frameBase64 = response.frame_base64;
                this.isLoadingImage = false;
                // Attendre le load de l'image pour resize et redraw
                setTimeout(() => this.onStaticImageLoad(), 100);  // Petit délai pour que l'img se charge
                this.toastr.info(`Image loaded for camera ${this.cameraName}`);
            },
            error: (err) => {
                this.showError(`Failed to load static image: ${err.message}`);
                this.isLoadingImage = false;
            }
        });
    }

    // Nouveau : Callback sur load de l'image statique
    onStaticImageLoad(): void {
        this.resizeCanvas();
        this.loadStaticImageOnCanvas();  // Dessiner l'image sur le canvas
        this.redrawCanvas();  // Dessiner les points par-dessus
    }

    // Nouveau : Dessiner l'image statique sur le canvas (remplace drawFrameOnCanvas)
    private loadStaticImageOnCanvas(): void {
        if (!this.canvasElement || !this.ctx || !this.frameBase64) return;
        const canvas = this.canvasElement.nativeElement;
        const img = new Image();
        img.onload = () => {
            // Ajuster le canvas aux dimensions naturelles de l'image
            canvas.width = img.width;
            canvas.height = img.height;
            canvas.style.width = `${img.width}px`;
            canvas.style.height = `${img.height}px`;

            this.ctx!.clearRect(0, 0, canvas.width, canvas.height);
            this.ctx!.drawImage(img, 0, 0, canvas.width, canvas.height);
        };

    }

    // handleCanvasClick, handleSvgClick, undoLastPoint, calculateProjection, resetProjection, confirmAndSave : inchangés

    handleCanvasClick(event: MouseEvent): void {
        if (!this.validateCanvasClick() || this.isLoadingImage) return;  // Ajout : Bloquer pendant load
        const point = this.pointService.getCanvasPoint(event, this.canvasElement!.nativeElement);
        if (!point) return;
        this.addProjectionPoint(point);
    }

    handleSvgClick(point: { x: string; y: string }): void {
        if (!this.selectedCameraId || !this.validateSvgClick()) return;
        const result = this.pointService.addSvgPoint(this.selectedCameraId, point);
        if (!result.success) {
            this.showError(result.message);
            return;
        }
        this.previewMapChange.emit({...this.previewMap});
        this.redrawCanvas();
    }

    undoLastPoint(): void {
        if (!this.selectedCameraId) {
            this.showError('Please select a camera.');
            return;
        }
        this.pointService.undoLastPoint(this.selectedCameraId);
        this.previewMapChange.emit({...this.previewMap});
        this.redrawCanvas();
    }

    calculateProjection(): void {
        if (!this.selectedCameraId) {
            this.showError('No camera selected.');
            return;
        }
        const cameraPoints = this.pointService.getCameraPoints(this.selectedCameraId);
        if (cameraPoints.videoPoints.length < 4 || cameraPoints.svgPoints.length < 4) {
            this.showError('At least 4 points are required for both video and SVG.');
            return;
        }
        this.isCalculating = true;
        this.calculateTransformationMatrix(cameraPoints);
    }

    resetProjection(): void {
        if (!this.selectedCameraId) {
            this.showError('No camera selected.');
            return;
        }
        this.pointService.resetCameraProjection(this.selectedCameraId);
        this.isMatrixCalculated = false;
        this.previewMap = {
            ...this.previewMap,
            cameras: this.previewMap.cameras.map((c) =>
                c.id === this.selectedCameraId ? {...c, hasTransformation: false, transformationMatrix: undefined} : c
            ),
        };
        this.previewMapChange.emit(this.previewMap);
        this.redrawCanvas();
        this.toastr.info(`Projection reset for camera ${this.cameraName}`);
    }

    confirmAndSave(): void {
        if (!this.selectedCameraId || !this.isMatrixCalculated) {
            this.showError('No transformation matrix to save.');
            return;
        }
        const cameraPoints = this.pointService.getCameraPoints(this.selectedCameraId);
        if (!cameraPoints.transformationMatrix) {
            this.showError('No transformation matrix available.');
            return;
        }
        this.isSaving = true;
        this.saveCameraTransformation(this.selectedCameraId, cameraPoints.transformationMatrix);
    }

    private initializeCanvas(): void {
        if (!this.canvasElement) {
            this.showError('Canvas element not found.');
            return;
        }
        this.ctx = this.canvasElement.nativeElement.getContext('2d');
        if (!this.ctx) {
            this.showError('Failed to initialize canvas context.');
            return;
        }
        this.resizeObserver = new ResizeObserver(() => {
            this.resizeCanvas();
            if (this.frameBase64) this.redrawCanvas();  // Redessiner seulement si image chargée
        });
        this.resizeObserver.observe(this.canvasElement!.nativeElement);
    }

    // resizeCanvas adapté pour image statique
    resizeCanvas() {
        if (!this.canvasElement || !this.selectedCameraId) return;

        const img = document.getElementById(`image`) as HTMLImageElement;
        if (!img) return;

        // Vérifier que l'image est vraiment chargée
        if (!img.complete || img.naturalWidth === 0) return;

        const rect = img.getBoundingClientRect();
        const canvas = this.canvasElement.nativeElement;

        canvas.width = rect.width;
        canvas.height = rect.height;

        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;

    }

    @HostListener('window:resize')
    onWindowResize() {
        this.resizeCanvas();
    }

    private validateCanvasClick(): boolean {
        if (!this.selectedCameraId) {
            this.showError('Please select a camera.');
            return false;
        }
        if (!this.canvasElement || !this.ctx || this.isLoadingImage) {
            this.showError('Canvas or image not ready.');
            return false;
        }
        return true;
    }

    private validateSvgClick(): boolean {
        if (!this.selectedCameraId) {
            this.showError('Please select a camera.');
            return false;
        }
        if (this.pointService.getCameraPoints(this.selectedCameraId).videoPoints.length === 0) {
            this.showError('Click on the video first.');
            return false;
        }
        return true;
    }

    private redrawCanvas(): void {
        if (!this.canvasElement || !this.ctx || !this.selectedCameraId) return;
        // D'abord re-charger l'image de fond si nécessaire
        if (this.frameBase64) this.loadStaticImageOnCanvas();
        this.pointService.redrawPoints(this.ctx, this.canvasElement.nativeElement, this.selectedCameraId);
    }


    private calculateTransformationMatrix(cameraPoints: CameraPoints): void {
        const apiPayload = this.pointService.prepareTransformationPayload(cameraPoints);
        this.transformationService.calculateTransformationMatrix(apiPayload).subscribe({
            next: (response: { homography_matrix: number[][] }) => {
                this.pointService.updateTransformationMatrix(this.selectedCameraId!, response.homography_matrix);
                this.isMatrixCalculated = true;
                this.previewMap = {
                    ...this.previewMap,
                    cameras: this.previewMap.cameras.map((c) =>
                        c.id === this.selectedCameraId ? {...c, transformationMatrix: response.homography_matrix} : c
                    ),
                };
                this.previewMapChange.emit(this.previewMap);
                this.toastr.success(`Transformation matrix calculated for camera ${this.cameraName}`);
                this.isCalculating = false;
            },
            error: () => {
                this.showError('Failed to calculate transformation matrix.');
                this.isCalculating = false;
            }
        });
    }

    private addProjectionPoint(point: Point): void {
        if (!this.selectedCameraId) return;
        const cameraPoints = this.pointService.getCameraPoints(this.selectedCameraId);
        const result = cameraPoints.transformationMatrix
            ? this.pointService.addTestVideoPoint(this.selectedCameraId, point)
            : this.pointService.addVideoPoint(this.selectedCameraId, point);
        if (!result.success) {
            this.showError(result.message);
            return;
        }
        if (cameraPoints.transformationMatrix) {
            this.applyTestProjection([point]);
        } else {
            this.redrawCanvas();
        }
    }

    private applyTestProjection(points: Point[]): void {
        if (!this.selectedCameraId) return;
        const cameraPoints = this.pointService.getCameraPoints(this.selectedCameraId);
        if (!cameraPoints.transformationMatrix) {
            this.showError('No transformation matrix available.');
            return;
        }
        const normalizedPoints = this.pointService.normalizePoints(points);
        const apiPayload = {
            points: normalizedPoints.map((p) => [p.x, p.y]),
            homography_matrix: cameraPoints.transformationMatrix,
        };
        this.transformationService.applyTestProjection(apiPayload).subscribe({
            next: (response: { transformed_points: number[][] }) => {
                const transformedPoints = response.transformed_points.map(([x, y]) => ({
                    x: parseFloat((x * this.pointService.getSvgViewboxWidth()).toFixed(3)),
                    y: parseFloat((y * this.pointService.getSvgViewboxHeight()).toFixed(3)),
                }));
                this.pointService.addTestSvgPoints(this.selectedCameraId!, transformedPoints);
                this.previewMapChange.emit({...this.previewMap});
                this.redrawCanvas();
                this.toastr.success('Test points projected successfully.');
            },
            error: () => this.showError('Failed to apply test projection.')
        });
    }

    private saveCameraTransformation(cameraId: number, matrix: number[][]): void {
        this.cameraService.saveCameraTransformation(cameraId, matrix).subscribe({
            next: () => {
                this.toastr.success(`Camera ${this.cameraName} updated successfully.`);
                this.pointService.resetCameraPoints(cameraId);
                this.isMatrixCalculated = false;
                this.previewMap = {
                    ...this.previewMap,
                    cameras: this.previewMap.cameras.map((c) =>
                        c.id === cameraId ? {...c, hasTransformation: true} : c
                    ),
                };
                this.previewMapChange.emit(this.previewMap);
                this.redrawCanvas();
                this.isSaving = false;
            },
            error: () => {
                this.showError('Failed to update camera.');
                this.isSaving = false;
            }
        });
    }

    private showError(message: string | undefined): void {
        this.toastr.error(message, 'Error', {timeOut: 3000});
    }
}