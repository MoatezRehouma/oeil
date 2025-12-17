import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {Subject, takeUntil} from 'rxjs';

import {UserService} from '../../../core/services/user.service';
import {Page} from '../../../shared/payload/dto/Page';
import {PSPageDto} from '../payload/dto/PSPageDto';
import {ProjectService} from '../services/project.service';
import {SiteService} from '../services/site.service';
import {ROUTES} from '../../../shared/routes/routes.constants';

@Component({
  selector: 'app-sites',
  standalone: false,
  templateUrl: './site.component.html',
  styleUrl: './site.component.css'
})
export class SiteComponent implements OnInit, OnDestroy {
  breadcrumbPath = ['Dashboard', 'Project', 'Sites'];
  sites!: Page<PSPageDto>;
  projectId: number | null = null;
  projectName: string = '';
  currentPage = 0;
  pageSize = 5;
  totalPage: number = 0;
  showDeleteModal = false;
  selectedSiteId: number | null = null;
  isLoading: boolean = false;
  errorMessage: string | null = null;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly projectService: ProjectService,
    private readonly toastr: ToastrService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly siteService: SiteService,
    private readonly userService: UserService
  ) {
  }

  ngOnInit(): void {
    this.route.parent?.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.projectId = +params['projectId'];
      this.getProjectName();
      this.getSites();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getProjectName(): void {
    if (this.projectId) {
      this.projectService.getProjectById(this.projectId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (project) => {
            this.projectName = project.name;
          },
          error: () => {
            this.toastr.error('Failed to load project details.');
          }
        });
    }
  }

  getSites(): void {
    if (this.projectId) {
      this.isLoading = true;
      this.errorMessage = null;
      this.siteService
        .getSitesByProject(this.projectId, this.currentPage, this.pageSize)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.sites = res;
            this.totalPage = res ? res.totalPages : 0;
            this.isLoading = false;
          },
          error: () => {
            this.errorMessage = 'Failed to load sites. Please try again.';
            this.toastr.error(this.errorMessage);
            this.isLoading = false;
          }
        });
    }
  }

  openCreateSite(): void {
    this.router.navigate(['create'], {relativeTo: this.route});
  }

  openEditSite(siteId: number): void {
    this.router.navigate(['edit', siteId], {relativeTo: this.route});
  }

  openDeleteModal(siteId: number): void {
    this.selectedSiteId = siteId;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.selectedSiteId = null;
  }

  deleteSite(): void {
    if (this.selectedSiteId) {
      this.siteService.deleteSite(this.selectedSiteId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.toastr.success('Site deleted successfully!');
            this.getSites();
            this.closeDeleteModal();
          },
          error: () => {
            this.toastr.error('Failed to delete site. Please try again.');
            this.closeDeleteModal();
          }
        });
    }
  }

  onPageChange(pageNumber: number): void {
    this.currentPage = pageNumber;
    this.getSites();
  }

  onPageSizeChange(pageSizeNumber: number): void {
    this.pageSize = pageSizeNumber;
    this.currentPage = 0;
    this.getSites();
  }


  viewSites(projectId: number): void {
    const path = ROUTES.ADMIN.MAP_LIST_FULL
      .replace(':projectId', this.projectId?.toString() || '')
      .replace(':siteId', projectId.toString());

    this.router.navigate([path]);
  }

}
