import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    numberAttribute,
    OnChanges,
    OnDestroy,
    Output,
    SimpleChanges,
    ViewChild
} from '@angular/core';
import {ToastrService} from 'ngx-toastr';
import {MapDto} from '../../../payload/dto/MapDto';
import {Point} from '../../../payload/dto/Point';
import {InputOutputDto} from '../../../payload/dto/InputOutputDto';
import {UpdateMapZonesRequest} from '../../../payload/dto/UpdateMapZonesRequest';
import {PointManagementService} from '../../../../../shared/services/point-management.service';
import {TransformationService} from '../../../services/transformation.service';
import {MapService} from '../../../services/map.service';
import {MapPreviewComponent} from '../../../../../shared/components/map-preview/map-preview.component';
import {FormsModule} from '@angular/forms';
import {NgClass, NgIf} from '@angular/common';
import {HttpClient} from "@angular/common/http";
import {environment} from "../../../../../../environments/environment";

interface SplitZonePoints {
    inPoints: Point[];
    outPoints: Point[];
}

interface FrameResponse {
    frame_base64: string;
}

@Component({
    selector: 'app-zone-in-out-creation',
    templateUrl: './zone-in-out-creation.component.html',
    styleUrls: ['./zone-in-out-creation.component.css'],
    standalone: true,
    imports: [MapPreviewComponent, FormsModule, NgIf, NgClass]
})
export class ZoneInOutCreationComponent implements AfterViewInit, OnChanges, OnDestroy {
    @Input() previewMap!: MapDto;
    @Input({transform: numberAttribute}) selectedCameraId!: number;
    @Output() previewMapChange = new EventEmitter<MapDto>();
    @ViewChild('canvasElement') canvasElement?: ElementRef<HTMLCanvasElement>;
    @ViewChild('staticImageRef') staticImageRef?: ElementRef<HTMLImageElement>;  // Référence pour l'image statique
    frameBase64: string | null = null;  // Nouveau : Stockage du base64
    tempZonePoints: Point[] = [];
    projectedZonePoints: Point[] = [];
    tempZoneName = '';
    isZoneSplit = false;
    splitZonePoints: SplitZonePoints = {inPoints: [], outPoints: []};
    selectedInZone: 'left' | 'right' | null = null;
    isProcessing = false;
    isSaving = false;
    private ctx: CanvasRenderingContext2D | null = null;
    private resizeObserver: ResizeObserver | null = null;
    isLoadingImage = false;
    private readonly EMIT_API_BASE = environment.API_IA;

    constructor(
        private readonly mapService: MapService,
        private readonly toastr: ToastrService,
        private readonly pointService: PointManagementService,
        private readonly transformationService: TransformationService,
        private readonly http: HttpClient,
    ) {
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['selectedCameraId']?.previousValue !== changes['selectedCameraId']?.currentValue) {
            this.reset();
            this.loadStaticImage()
        }
        if (changes['previewMap'] && !this.previewMap.cameras.some(c => c.id === this.selectedCameraId)) {
            this.toastr.error('Selected camera not found in map.');
            this.reset();
            this.loadStaticImage()
        }
    }

    ngAfterViewInit(): void {
        this.initializeCanvas();
        this.resetZone();
    }

    ngOnDestroy(): void {
        this.resizeObserver?.disconnect();
    }

    get canConfirm(): boolean {
        return this.tempZonePoints.length >= 3 && !!this.selectedInZone && !this.isProcessing && !this.isSaving;
    }

    get canUndo(): boolean {
        return (this.tempZonePoints.length > 0 || this.splitZonePoints.inPoints.length > 0) && !this.isProcessing && !this.isSaving;
    }

    get canSplit(): boolean {
        return this.tempZonePoints.length >= 3 && !this.isZoneSplit && !this.isProcessing && !this.isSaving;
    }

    get cameraName(): string {
        return this.getCamera()?.name ?? 'Camera';
    }

    get cameraUrl(): string | undefined {
        return this.getCamera()?.url;
    }

    async onCanvasClick(event: MouseEvent): Promise<void> {
        if (this.isProcessing || this.isSaving || !this.isCanvasValid()) return;
        const img = document.getElementById(`image`) as HTMLImageElement;
        if (!img || !img.complete || img.naturalWidth === 0) {
            this.toastr.error('Video frame not loaded.');
            return;
        }
        const point = this.pointService.getCanvasPoint(event, this.canvasElement!.nativeElement);
        if (point) await this.addZonePoint(point);
    }

    onSvgClick(): void {
        this.toastr.error('Draw zones on the video canvas.');
    }

    async undoLastPoint(): Promise<void> {
        if (this.isProcessing || this.isSaving || !this.selectedCameraId) {
            this.toastr.error('Select a camera.');
            return;
        }
        if (this.splitZonePoints.inPoints.length > 0) {
            this.splitZonePoints.inPoints.pop();
            this.selectedInZone = null;
        } else {
            this.tempZonePoints.pop();
            await this.projectZonePoints();
        }
        this.redrawCanvas();
    }

    splitZone(): void {
        if (this.isProcessing || this.isSaving || this.tempZonePoints.length < 3) {
            this.toastr.error('Zone needs at least 3 points to split.');
            return;
        }
        this.isZoneSplit = true;
        this.splitZonePoints = {inPoints: [], outPoints: []};
        this.selectedInZone = null;
        this.toastr.info('Click to define the splitting line.');
        this.redrawCanvas();
    }

    async selectInZone(side: 'left' | 'right'): Promise<void> {
        if (this.isProcessing || this.isSaving) return;
        this.isProcessing = true;
        this.selectedInZone = side;
        await this.performZoneSplit();
        this.redrawCanvas();
        this.toastr.info(`Selected ${side} side as IN zone.`);
        this.isProcessing = false;
    }

    confirmAndSave(): void {
        if (this.isProcessing || this.isSaving || !this.canConfirm) {
            this.toastr.error('Invalid zone configuration.');
            return;
        }
        this.isProcessing = this.isSaving = true;
        this.saveSplitZones();
    }

    drawFrameOnCanvas(frameDataUrl: string) {
        if (!this.canvasElement) return;
        const canvas = this.canvasElement.nativeElement;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const img = new Image();
        img.onload = () => {
            // Ajuster le canvas à la taille de l'image
            canvas.width = img.width;
            canvas.height = img.height;
            canvas.style.width = `${img.width}px`;
            canvas.style.height = `${img.height}px`;

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            // Dessiner les points existants par dessus
            this.redrawCanvas();
        };
        img.src = frameDataUrl;
    }

    private initializeCanvas(): void {
        if (!this.canvasElement) {
            this.toastr.error('Canvas element not found.');
            return;
        }
        this.ctx = this.canvasElement.nativeElement.getContext('2d');
        if (!this.ctx) {
            this.toastr.error('Failed to initialize canvas context.');
            return;
        }
        this.resizeCanvas();
        this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
        this.resizeObserver.observe(this.canvasElement.nativeElement);
    }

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

    private async addZonePoint(point: Point): Promise<void> {
        if (!this.isZoneSplit) {
            this.tempZonePoints.push(point);
            if (this.tempZonePoints.length >= 3) await this.projectZonePoints();
        } else if (this.splitZonePoints.inPoints.length < 2) {
            this.splitZonePoints.inPoints.push(point);
            if (this.splitZonePoints.inPoints.length === 2) this.toastr.info('Select IN zone side.');
        }
        this.redrawCanvas();
    }

    private async projectZonePoints(): Promise<void> {
        if (!this.isValidProjection()) return;
        const camera = this.getCamera();
        if (!camera?.transformationMatrix) {
            this.toastr.error('No transformation matrix.');
            return;
        }
        try {
            this.isProcessing = true;
            const points = this.pointService.normalizePoints(this.tempZonePoints).map(p => [p.x, p.y]);
            const response = await this.transformationService.applyTestProjection({
                points,
                homography_matrix: camera.transformationMatrix
            }).toPromise();
            this.projectedZonePoints = response!.transformed_points.map(([x, y]) => ({
                x: parseFloat((x * this.pointService.getSvgViewboxWidth()).toFixed(3)),
                y: parseFloat((y * this.pointService.getSvgViewboxHeight()).toFixed(3))
            }));
            this.toastr.success('Zone points projected.');
        } catch {
            this.toastr.error('Failed to project zone points.');
            this.projectedZonePoints = [];
            this.previewMapChange.emit({...this.previewMap});
        } finally {
            this.isProcessing = false;
        }
    }

    private async performZoneSplit(): Promise<void> {
        if (this.splitZonePoints.inPoints.length !== 2 || !this.selectedInZone) return;
        const [p1, p2] = this.splitZonePoints.inPoints;
        const points = [...this.tempZonePoints, this.tempZonePoints[0]];
        const inPoints: Point[] = [];
        const outPoints: Point[] = [];

        for (let i = 0; i < points.length - 1; i++) {
            (this.isPointLeftOfLine(points[i], p1, p2) === (this.selectedInZone === 'left') ?
                inPoints : outPoints).push(points[i]);
        }

        const intersections = this.findPolygonIntersections(points, p1, p2);
        inPoints.push(...intersections, p1, p2);
        outPoints.push(...intersections, p1, p2);
        this.splitZonePoints = {
            inPoints: this.sortPolygonPoints(inPoints),
            outPoints: this.sortPolygonPoints(outPoints)
        };
        await this.projectSplitZones();
        this.toastr.success('Zone split into IN and OUT.');
    }

    private async projectSplitZones(): Promise<void> {
        if (!this.isValidSplitProjection()) return;
        const camera = this.getCamera();
        if (!camera?.transformationMatrix) {
            this.toastr.error('No transformation matrix.');
            return;
        }
        try {
            this.isProcessing = true;
            const points = [
                ...this.pointService.normalizePoints(this.splitZonePoints.inPoints).map(p => [p.x, p.y]),
                ...this.pointService.normalizePoints(this.splitZonePoints.outPoints).map(p => [p.x, p.y])
            ];
            const response = await this.transformationService.applyTestProjection({
                points,
                homography_matrix: camera.transformationMatrix
            }).toPromise();
            this.projectedZonePoints = response!.transformed_points.map(([x, y]) => ({
                x: parseFloat((x * this.pointService.getSvgViewboxWidth()).toFixed(3)),
                y: parseFloat((y * this.pointService.getSvgViewboxHeight()).toFixed(3))
            }));
            this.toastr.success('Split zones projected.');
        } catch {
            this.toastr.error('Failed to project split zones.');
            this.projectedZonePoints = [];
            this.previewMapChange.emit({...this.previewMap});
        } finally {
            this.isProcessing = false;
        }
    }

    private saveSplitZones(): void {
        if (!this.selectedCameraId || !this.splitZonePoints.inPoints.length || !this.splitZonePoints.outPoints.length || !this.previewMap.id) {
            this.toastr.error('Invalid zones or map ID.');
            this.isProcessing = this.isSaving = false;
            return;
        }
        const inZone: InputOutputDto = {
            name: `${this.tempZoneName}_IN`,
            points: this.projectedZonePoints.slice(0, this.splitZonePoints.inPoints.length),
            pointsCamera: [...this.splitZonePoints.inPoints],
            type: 'IN'
        };
        const outZone: InputOutputDto = {
            name: `${this.tempZoneName}_OUT`,
            points: this.projectedZonePoints.slice(this.splitZonePoints.inPoints.length),
            pointsCamera: [...this.splitZonePoints.outPoints],
            type: 'OUT'
        };
        const zonesRequest: UpdateMapZonesRequest = {
            zoneIn: {
                name: inZone.name,
                points: inZone.points,
                pointsCamera: inZone.pointsCamera,
                type: 'IN',
                cameraId: this.selectedCameraId
            },
            zoneOut: {
                name: outZone.name,
                points: outZone.points,
                pointsCamera: outZone.pointsCamera,
                type: 'OUT',
                cameraId: this.selectedCameraId
            }
        };
        this.mapService.updateMapZones(this.previewMap.id, zonesRequest).subscribe({
            next: (updatedMap: MapDto) => {
                this.previewMap = updatedMap;
                this.previewMapChange.emit({...this.previewMap});
                this.resetZone();
                this.toastr.success(`Zones "${inZone.name}" and "${outZone.name}" saved.`);
                this.isProcessing = this.isSaving = false;
            },
            error: () => {
                this.toastr.error('Failed to save zones.');
                this.isProcessing = this.isSaving = false;
            }
        });
    }

    private findPolygonIntersections(points: Point[], lineStart: Point, lineEnd: Point): Point[] {
        const intersections: Point[] = [];
        for (let i = 0; i < points.length - 1; i++) {
            const intersection = this.getLineIntersection(points[i], points[i + 1], lineStart, lineEnd);
            if (intersection) intersections.push(intersection);
        }
        return intersections;
    }

    private getLineIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
        const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
        if (Math.abs(denom) < 1e-10) return null;
        const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / denom;
        const u = -((p1.x - p2.x) * (p1.y - p3.y) - (p1.y - p2.y) * (p1.x - p3.x)) / denom;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            return {x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y)};
        }
        return null;
    }

    private sortPolygonPoints(points: Point[]): Point[] {
        const centroid = points.reduce((acc, p) => ({
            x: acc.x + p.x / points.length,
            y: acc.y + p.y / points.length
        }), {x: 0, y: 0});
        return points.sort((a, b) => Math.atan2(a.y - centroid.y, a.x - centroid.x) - Math.atan2(b.y - centroid.y, b.x - centroid.x));
    }

    private isPointLeftOfLine(point: Point, lineStart: Point, lineEnd: Point): boolean {
        return ((lineEnd.x - lineStart.x) * (point.y - lineStart.y) - (lineEnd.y - lineStart.y) * (point.x - lineStart.x)) > 0;
    }

    private redrawCanvas(): void {
        if (this.ctx && this.canvasElement && this.selectedCameraId) {
            this.pointService.redrawPoints(this.ctx, this.canvasElement.nativeElement, this.selectedCameraId, this.tempZonePoints, this.splitZonePoints);
        }
    }

    private resetZone(): void {
        this.tempZonePoints = [];
        this.projectedZonePoints = [];
        this.splitZonePoints = {inPoints: [], outPoints: []};
        this.tempZoneName = `Zone_${this.selectedCameraId || 'unknown'}`;
        this.isZoneSplit = false;
        this.selectedInZone = null;
        this.isProcessing = false;
        this.isSaving = false;
        this.redrawCanvas();
    }

    private reset(): void {
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.ctx = null;
        this.resetZone();
        this.initializeCanvas();
    }

    private isCanvasValid(): boolean {
        if (!this.selectedCameraId || !this.canvasElement || !this.ctx) {
            this.toastr.error(!this.selectedCameraId ? 'Select a camera.' : 'Canvas not initialized.');
            return false;
        }
        return true;
    }

    private isValidProjection(): boolean {
        if (!this.selectedCameraId || this.tempZonePoints.length < 3) {
            this.projectedZonePoints = [];
            this.previewMapChange.emit({...this.previewMap});
            return false;
        }
        return true;
    }

    private isValidSplitProjection(): boolean {
        if (!this.selectedCameraId || !this.splitZonePoints.inPoints.length || !this.splitZonePoints.outPoints.length) {
            this.projectedZonePoints = [];
            this.previewMapChange.emit({...this.previewMap});
            return false;
        }
        return true;
    }

    private getCamera() {
        return this.previewMap.cameras.find(c => c.id === this.selectedCameraId);
    }

    getSvgPointsForCamera(): { point: Point; color: string; isTestPoint?: boolean }[] {
        return this.selectedCameraId ? this.projectedZonePoints.map(point => ({
            point,
            color: '#FFD700',
            isTestPoint: true
        })) : [];
    }

    onStaticImageLoad(): void {
        this.resizeCanvas();
        this.loadStaticImageOnCanvas();  // Dessiner l'image sur le canvas
        this.redrawCanvas();  // Dessiner les points par-dessus
    }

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

    private loadStaticImage(): void {
        if (!this.selectedCameraId) return;
        this.isLoadingImage = true;
        const apiUrl = this.EMIT_API_BASE + 'first_frame';  // Assumant un paramètre cameraId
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
                this.isLoadingImage = false;
            }
        });
    }
}