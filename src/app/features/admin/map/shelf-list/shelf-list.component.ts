import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {Observable} from 'rxjs';
import {ShelvesService} from '../../services/shelves.service';
import {ShelvesDto} from "../../payload/dto/ShelvesDto";
import {ROUTES} from "../../../../shared/routes/routes.constants";


@Component({
    selector: 'app-shelf-list',
    standalone: false,
    templateUrl: './shelf-list.component.html',
    styleUrl: './shelf-list.component.css'
})
export class ShelfListComponent implements OnInit {
    breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Maps', 'Shelves', 'List'];
    siteId: number | null = null;
    shelves$!: Observable<ShelvesDto[]>;
    mapId!: number;
    loading = false;
    projectId!: number;

    constructor(
        private shelvesService: ShelvesService,
        private route: ActivatedRoute,
        private router: Router,
        private toastr: ToastrService
    ) {
    }

    trackByShelfId(index: number, shelf: ShelvesDto): number {
        return <number>shelf.id;
    }

    ngOnInit(): void {

        this.projectId = Number(this.route.snapshot.paramMap.get('projectId'));
        this.mapId = Number(this.route.snapshot.paramMap.get('mapId'));
        this.siteId = Number(this.route.snapshot.paramMap.get('siteId'));
        this.loadShelves();
    }

    loadShelves(): void {
        this.loading = true;
        this.shelves$ = this.shelvesService.getShelvesByMapId(this.mapId);
        this.shelves$.subscribe({
            error: (err) => {
                this.toastr.error('Erreur lors du chargement des shelves');
                console.error('Erreur shelves:', err);
                this.loading = false;
            }
        });
        this.loading = false;
    }

    // Add : Navigue vers création
    addShelf(): void {
        const shelvesRoute = ROUTES.ADMIN.SHELVES_CREATE
            .replace(':projectId', this.projectId.toString())
            .replace(':siteId', this.siteId!.toString())
            .replace(':mapId', this.mapId.toString());
        this.router.navigateByUrl(shelvesRoute);
    }

    // Edit : Navigue vers édition (mode edit sur ShelfCreationComponent)
    editShelf(shelf: ShelvesDto): void {
        const shelvesRoute = ROUTES.ADMIN.SHELVES_UPDATE
            .replace(':projectId', this.projectId.toString())
            .replace(':siteId', this.siteId!.toString())
            .replace(':mapId', this.mapId.toString())
            .replace(':shelfId', shelf.id!.toString());
        this.router.navigateByUrl(shelvesRoute);
    }

    // Delete : Confirmation + appel service + reload
    deleteShelf(shelf: ShelvesDto): void {
        if (confirm(`Confirmer la suppression de "${shelf.name}" ? (Points et associations seront perdus.)`)) {
            this.shelvesService.deleteShelf(shelf?.id).subscribe({
                next: () => {
                    this.toastr.success(`Shelf "${shelf.name}" supprimé avec succès.`);
                    this.loadShelves();  // Reload liste
                },
                error: (err) => {
                    this.toastr.error('Erreur lors de la suppression');
                    console.error('Erreur delete:', err);
                }
            });
        }
    }

    // Helper : Compte caméras/points pour affichage
    getCameraCount(shelf: ShelvesDto): number {
        return shelf.cameraShelves?.length || 0;
    }

    getTotalPoints(shelf: ShelvesDto): number {
        return shelf.cameraShelves?.reduce((sum, cs) => sum + (cs.points?.length || 0), 0) || 0;
    }
}
