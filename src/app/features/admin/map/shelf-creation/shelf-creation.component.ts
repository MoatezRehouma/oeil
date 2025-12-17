import {AfterViewInit, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {MapDto} from '../../payload/dto/MapDto';
import {Point} from '../../payload/dto/Point';
import {MapService} from '../../services/map.service';
import {PointManagementService} from '../../../../shared/services/point-management.service';
import {ShelvesService} from "../../services/shelves.service";
import {PendingShelf} from "../../payload/dto/PendingShelf";
import {ShelvesWithCamerasRequest} from "../../payload/dto/ShelvesWithCamerasRequest";
import {MapConstantsService} from "../../../../shared/services/map-constants.service";
import {environment} from "../../../../../environments/environment";
import {HttpClient} from "@angular/common/http";
interface FrameResponse {
    frame_base64: string;
}

@Component({
    selector: 'app-shelf-creation',
    standalone: false,
    templateUrl: './shelf-creation.component.html',
    styleUrls: ['./shelf-creation.component.css'],
})
export class ShelfCreationComponent implements OnInit, AfterViewInit, OnDestroy {
    breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Maps', 'Shelves'];
    @Input() previewMap!: MapDto;
    @ViewChild('canvasElement') canvasElement?: ElementRef<HTMLCanvasElement>;
    @ViewChild('staticImageRef') staticImageRef?: ElementRef<HTMLImageElement>;  // Référence pour l'image statique
    private readonly EMIT_API_BASE = environment.API_IA;
    isLoadingImage = false;  // Nouveau : Loader pour le fetch
    isLoadingNewImage: boolean = false;
    mapId!: number;
    shelfName = '';
    shelfDescription = '';
    selectedCameraId: number | null = null;
    isSaving = false;
    pendingShelves: PendingShelf[] = [];  // Liste des shelves in progress
    selectedPendingShelf: PendingShelf | null = null;  // Shelf courant pour points
    currentStep: 'create' | 'assign' = 'create';  // Switch steps
    shelfPointsByCamera: Record<number, Point[]> = {};
    private ctx: CanvasRenderingContext2D | null = null;
    private resizeObserver: ResizeObserver | null = null;
    frameBase64: string | null = null;  // Nouveau : Stockage du base64

    constructor(
        private readonly mapService: MapService,
        private readonly route: ActivatedRoute,
        private readonly toastr: ToastrService,
        private readonly pointService: PointManagementService,
        private readonly shelvesService: ShelvesService,
        private readonly mapConstantService: MapConstantsService,
        private readonly http: HttpClient,  // Ajout pour fetch API
    ) {
    }

    ngOnInit(): void {
        // 1️⃣ Récupérer mapId depuis l’URL
        this.mapId = Number(this.route.snapshot.paramMap.get('mapId'));

        // 2️⃣ Charger la map correspondante
        this.loadMap();
    }

    ngAfterViewInit(): void {
        this.initializeCanvas();
        this.resetForm();
    }

    ngOnDestroy(): void {
        this.resizeObserver?.disconnect();
    }

    get cameras() {
        return this.previewMap?.cameras?.filter(camera =>
            camera.cameraFunction?.includes('near_shelves')
        ) ?? [];
    }

// Bonus : Getter pour count (optionnel, pour template)
    get filteredCamerasCount() {
        return this.cameras.length;
    }

    // Récupérer l’URL d’une caméra par ID
    getCameraUrl(id: number | undefined): string | undefined {
        return this.cameras.find((c) => c.id === id)?.url;
    }

    // Charger la map via service
    loadMap(): void {
        this.mapService.getMapById(this.mapId).subscribe({
            next: (map) => {
                this.previewMap = map;
            },
            error: (err) => {
                console.error('Erreur de chargement de la map', err);
                this.toastr.error('Erreur de chargement de la carte');
            },
        });
    }

    // Lorsqu'une caméra est sélectionnée
    onCameraSelect(cameraId: number): void {
        this.selectedCameraId = cameraId;
        this.isLoadingNewImage = true;
        this.initializeCanvas();  // Resize + observer
        this.loadStaticImage();
        // Nouveau : Queue redraw après DOM/resize pour affichage instant
        setTimeout(() => {
            // Si points déjà pour cette caméra, redraw direct (sans attendre clic)
            if (this.shelfPointsByCamera[cameraId]?.length > 0) {
                console.log(`Auto-redrawing ${this.shelfPointsByCamera[cameraId].length} existing points for camera ${cameraId}`);
            }
            this.onStaticImageLoad()
            this.redrawCanvas();
        }, 0);  // Micro-task pour post-DOM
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

    async onCanvasClick(event: MouseEvent): Promise<void> {
        if (!this.selectedCameraId || !this.canvasElement) {
            this.toastr.error('Sélectionnez une caméra avant de dessiner.');
            return;
        }
        const img = document.getElementById(`image`) as HTMLImageElement;
        if (!img || !img.complete || img.naturalWidth === 0) {
            this.toastr.error('Video frame not loaded.');
            return;
        }
        const point = this.pointService.getCanvasPoint(event, this.canvasElement!.nativeElement);
        if (point && this.selectedPendingShelf) {
            await this.addPoint(point);
            // Sync back to shelf
            if (!this.selectedPendingShelf.cameraPoints[this.selectedCameraId!]) {
                this.selectedPendingShelf.cameraPoints[this.selectedCameraId!] = [];
            }
            this.selectedPendingShelf.cameraPoints[this.selectedCameraId!].push(point);
        }
        this.redrawCanvas();
        console.log(point);
    }

    private async addPoint(point: Point): Promise<void> {
        if (this.selectedCameraId && !this.shelfPointsByCamera[this.selectedCameraId]) {
            this.shelfPointsByCamera[this.selectedCameraId] = [];
        }
        this.shelfPointsByCamera[this.selectedCameraId!]?.push(point);
    }

    goToStep2(): void {
        if (this.pendingShelves.length === 0) {
            this.toastr.warning('No shelves to assign points to.');
            return;
        }
        this.currentStep = 'assign';
        this.selectShelfForPoints(this.pendingShelves[0]);
    }

    // Annuler le dernier point
    undoLastPoint() {
        if (!this.selectedCameraId || !this.shelfPointsByCamera[this.selectedCameraId]?.length) return;
        this.shelfPointsByCamera[this.selectedCameraId].pop();
        // Sync back
        if (this.selectedPendingShelf) {
            this.selectedPendingShelf.cameraPoints[this.selectedCameraId].pop();
        }
        this.redrawCanvas();
    }


    // Initialise le canvas (comme dans zone)
    private initializeCanvas(): void {
        if (!this.canvasElement) {
            return;
        }
        this.ctx = this.canvasElement.nativeElement.getContext('2d');
        if (!this.ctx) {
            this.toastr.error('Failed to initialize canvas context.');
            return;
        }
        this.resizeCanvas();  // Resize initial
        this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());  // Observer pour changements
        this.resizeObserver.observe(this.canvasElement.nativeElement);
    }


    private redrawCanvas(): void {
        if (!this.canvasElement || !this.ctx || !this.selectedCameraId) return;

        const canvas = this.canvasElement.nativeElement;
        const zonePoints: Point[] = this.shelfPointsByCamera[this.selectedCameraId] || [];

        // Passe les points locaux comme zonePoints : le service les dessine comme polygone
        this.pointService.redrawPoints(this.ctx, canvas, this.selectedCameraId, zonePoints);
    }

    // Réinitialiser le formulaire
    private resetForm() {
        this.shelfName = '';
        this.shelfDescription = '';
        this.shelfPointsByCamera = {};
        this.selectedCameraId = null;

        // Clear overlay
        if (this.ctx && this.canvasElement) {
            this.ctx.clearRect(0, 0, this.canvasElement.nativeElement.width, this.canvasElement.nativeElement.height);
        }
    }

    addShelf(): void {
        if (!this.shelfName.trim()) {
            this.toastr.error('Shelf name is required.');
            return;
        }
        const newShelf: PendingShelf = {
            tempId: Date.now().toString(),  // Ou UUID pour unique key
            name: this.shelfName,
            description: this.shelfDescription,
            cameraPoints: {}
        };
        this.pendingShelves.push(newShelf);
        this.resetShelfForm();  // Clear inputs
        this.currentStep = 'assign';
        this.toastr.success(`Shelf "${newShelf.name}" added. Now assign points.`);
    }

    selectShelfForPoints(shelf: PendingShelf): void {
        this.selectedPendingShelf = shelf;
        this.shelfPointsByCamera = {...shelf.cameraPoints};  // Load current points
        this.selectedCameraId = null;  // Reset caméra
        const firstCamWithPoints = Object.keys(shelf.cameraPoints).length > 0 ? Number(Object.keys(shelf.cameraPoints)[0]) : null;
        if (firstCamWithPoints) {
            this.selectedCameraId = firstCamWithPoints;
            this.onCameraSelect(firstCamWithPoints);  // Trigger init + redraw
        }
        this.initializeCanvas();
        this.redrawCanvas();
    }

    nextShelf(): void {
        if (!this.pendingShelves.length) return;
        const currentIndex = this.pendingShelves.findIndex(s => s === this.selectedPendingShelf);
        const nextIndex = (currentIndex + 1) % this.pendingShelves.length;
        this.selectShelfForPoints(this.pendingShelves[nextIndex]);
    }

    // Previous step
    previousStep(): void {
        this.currentStep = 'create';
        this.resetShelfForm();
    }

    private normalizeToPercent(num: number): number {
        return parseFloat((num / this.mapConstantService.VIEWBOX_WIDTH).toFixed(3));
    }

    async submitAllShelves(): Promise<void> {
        if (this.pendingShelves.length === 0) {
            this.toastr.error('No shelves to submit.');
            return;
        }
        // Valider : au moins un point par shelf ? (optionnel)
        const invalidShelves = this.pendingShelves.filter(s => Object.keys(s.cameraPoints).length === 0);
        if (invalidShelves.length > 0) {
            this.toastr.warning(`Assign points to ${invalidShelves.length} shelves first.`);
            return;
        }

        this.isSaving = true;
        const requests: ShelvesWithCamerasRequest[] = [];

        this.pendingShelves.forEach(shelf => {
            const cameraPointsMap: Record<number, { x: number, y: number }[]> = {};
            Object.entries(shelf.cameraPoints).forEach(([camIdStr, points]) => {
                const camId = Number(camIdStr);
                cameraPointsMap[camId] = points.map(p => ({
                    x: this.normalizeToPercent(p.x,),  // Ex. (x / 1000) * 100
                    y: this.normalizeToPercent(p.y)
                }));
            });

            requests.push({
                name: shelf.name,
                description: shelf.description,
                cameraPoints: cameraPointsMap,
                notifications: []  // Optionnel, vide par défaut
            });
        });

        try {
            console.log(requests)
            // Appel batch (ajoute dans ShelvesService)
            this.shelvesService.createShelfWithCamerasWithBatch(requests).subscribe({
                next: (savedShelves) => {
                    this.toastr.success(`${savedShelves.length} shelves created successfully.`);
                    this.resetAll();
                },
                error: (err) => {
                    this.toastr.error('Failed to create shelves batch.');
                }
            });
        } finally {
            this.isSaving = false;
        }

    }

    private resetShelfForm() {
        this.shelfName = '';
        this.shelfDescription = '';
    }

    private resetAll() {
        this.pendingShelves = [];
        this.selectedPendingShelf = null;
        this.shelfPointsByCamera = {};
        this.selectedCameraId = null;
        this.currentStep = 'create';
        if (this.ctx && this.canvasElement) {
            this.ctx.clearRect(0, 0, this.canvasElement.nativeElement.width, this.canvasElement.nativeElement.height);
        }
    }

    protected readonly Object = Object;

    onStaticImageLoad(): void {
        this.resizeCanvas();
        this.loadStaticImageOnCanvas();  // Dessiner l'image sur le canvas
        this.redrawCanvas();  // Dessiner les points par-dessus
        this.isLoadingImage = false;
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
        const apiUrl = this.EMIT_API_BASE + 'first_frame';
        this.http.post<FrameResponse>(apiUrl, {
            video_url: this.cameraUrl
        }).subscribe({
            next: (response) => {
                this.frameBase64 = response.frame_base64;
                this.isLoadingImage = false;
                this.isLoadingNewImage = false;
                // Attendre le load de l'image pour resize et redraw
                setTimeout(() => this.onStaticImageLoad(), 100);  // Petit délai pour que l'img se charge

            },
            error: (err) => {

                this.isLoadingImage = false;
            }
        });
    }
    get cameraUrl(): string | undefined {  // Inchangé, mais crucial pour le POST
        return this.selectedCameraId
            ? this.previewMap.cameras.find((c) => c.id === this.selectedCameraId)?.url
            : undefined;
    }
}