import {Component, OnDestroy, OnInit} from '@angular/core';
import {Subject, takeUntil} from 'rxjs';
import {Page} from '../../../shared/payload/dto/Page';
import {MapDto} from '../payload/dto/MapDto';
import {ActivatedRoute, Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {SiteService} from '../services/site.service';
import {MapService} from '../services/map.service';
import {ROUTES} from '../../../shared/routes/routes.constants';

@Component({
    selector: 'app-map',
    standalone: false,
    templateUrl: './map.component.html',
    styleUrl: './map.component.css'
})
export class MapComponent implements OnInit, OnDestroy {
    breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Maps'];
    maps!: Page<MapDto>;
    siteId: number | null = null;
    siteName: string = '';
    projectId: number | null = null;
    currentPage = 0;
    pageSize = 5;
    totalPages: number = 0;
    showEnlargeModal = false;
    showDeleteModal = false;
    selectedMap: MapDto | null = null;
    selectedMapId: number | null = null;
    isLoading: boolean = false;
    errorMessage: string | null = null;
    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly mapService: MapService,
        private readonly SiteService: SiteService,
        private readonly route: ActivatedRoute,
        private readonly router: Router,
        private readonly toastr: ToastrService
    ) {
    }

    ngOnInit(): void {
        this.route.parent?.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
            this.projectId = +params['projectId'];
            this.siteId = +params['siteId'];
            this.getSiteName();
            this.loadMaps();
        });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    getSiteName(): void {
        if (this.siteId) {
            this.SiteService.getSiteById(this.siteId)
                .pipe(takeUntil(this.destroy$))
                .subscribe({
                    next: (site) => {
                        this.siteName = site.name;
                    },
                    error: () => {
                        this.toastr.error('Failed to load site details.');
                    }
                });
        }
    }

    loadMaps(): void {
        if (this.siteId) {
            this.isLoading = true;
            this.errorMessage = null;
            this.mapService.getPageMapBySite(this.siteId, this.currentPage, this.pageSize)
                .pipe(takeUntil(this.destroy$))
                .subscribe({
                    next: (data: Page<MapDto>) => {
                        this.maps = data;
                        this.totalPages = data ? data.totalPages : 0;
                        this.isLoading = false;
                    },
                    error: () => {
                        this.errorMessage = 'Failed to load maps. Please try again.';
                        this.toastr.error(this.errorMessage);
                        this.isLoading = false;
                    }
                });
        }
    }

    createMap(): void {
        if (this.siteId) {
            this.router.navigate(['create'], {relativeTo: this.route});
        }
    }

    editMap(map: MapDto): void {
        if (this.siteId) {
            this.router.navigate(['edit', map.id], {relativeTo: this.route, state: {map}});
        }
    }

    projectionMap(map: MapDto): void {
        if (map.id) {
            this.router.navigate([ROUTES.ADMIN.MAP_PROJECTION_FULL.replace(':mapId', map.id.toString()).replace(':projectId', this.projectId?.toString() || '')
                .replace(':siteId', this.siteId?.toString() || '')], {state: {map}});
        }
    }

    openEnlargeModal(map: MapDto): void {
        this.selectedMap = map;
        this.showEnlargeModal = true;
    }

    closeEnlargeModal(): void {
        this.showEnlargeModal = false;
        this.selectedMap = null;
    }

    openDeleteModal(mapId: number | undefined): void {
        if (mapId)
            this.selectedMapId = mapId;
        this.showDeleteModal = true;
    }

    closeDeleteModal(): void {
        this.showDeleteModal = false;
        this.selectedMapId = null;
    }

    deleteMap(): void {
        if (this.selectedMapId && this.siteId) {
            this.mapService.deleteMap(this.selectedMapId)
                .pipe(takeUntil(this.destroy$))
                .subscribe({
                    next: () => {
                        this.toastr.success('Map deleted successfully!');
                        this.closeDeleteModal();
                        this.loadMaps();
                    },
                    error: () => {
                        this.toastr.error('Failed to delete map. Please try again.');
                        this.closeDeleteModal();
                    }
                });
        }
    }

    onPageChange(pageNumber: number): void {
        this.currentPage = pageNumber;
        this.loadMaps();
    }

    onPageSizeChange(pageSizeNumber: number): void {
        this.pageSize = pageSizeNumber;
        this.currentPage = 0;
        this.loadMaps();
    }

    heatmap(map: MapDto): void {
        if (map.id) {
            this.router.navigate([
                ROUTES.ADMIN.HEATMAP.replace(':mapId', map.id.toString())
                    .replace(':projectId', this.projectId?.toString() || '')
                    .replace(':siteId', this.siteId?.toString() || '')
            ], {state: {map}});
        }
    }

    createShelvesForMap(map: MapDto): void {
        if (map.id && this.projectId && this.siteId) {
            const shelvesRoute = ROUTES.ADMIN.SHELVES
                .replace(':projectId', this.projectId.toString())
                .replace(':siteId', this.siteId.toString())
                .replace(':mapId', map.id.toString());
            this.router.navigateByUrl(shelvesRoute, {state: {map}});
        } else {
            this.toastr.warning('Map ou contexte invalide. Rechargez la page.');
        }
    }

    watch(map: MapDto) {
        if (map.id) {
            this.router.navigate([ROUTES.ADMIN.WATCH.replace(':mapId', map.id.toString()).replace(':projectId', this.projectId?.toString() || '')
                .replace(':siteId', this.siteId?.toString() || '')], {state: {map}});
        }
    }
}
