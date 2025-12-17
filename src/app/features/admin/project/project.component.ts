import {Component, OnDestroy, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {Subject, takeUntil} from 'rxjs';
import {Page} from '../../../shared/payload/dto/Page';
import {PSPageDto} from '../payload/dto/PSPageDto';
import {ProjectService} from '../services/project.service';
import {UserService} from '../../../core/services/user.service';
import {ROUTES} from '../../../shared/routes/routes.constants';

@Component({
  selector: 'app-project',
  standalone: false,
  templateUrl: './project.component.html',
  styleUrl: './project.component.css'
})
export class ProjectComponent implements OnInit, OnDestroy {
  breadcrumbPath = ['Dashboard', 'Project', 'List'];
  projects!: Page<PSPageDto>;
  currentPage = 0;
  pageSize = 5;
  totalPage: number = 0;
  showDeleteModal = false;
  selectedProjectId: number | null = null;
  isLoading: boolean = false;
  errorMessage: string | null = null;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly projectService: ProjectService,
    private readonly toastr: ToastrService,
    private readonly router: Router,
    private readonly userService: UserService
  ) {
  }

  ngOnInit(): void {
    this.getProjects();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getProjects(): void {
    this.isLoading = true;
    this.errorMessage = null;
    this.projectService
      .getProjectsByAdmin(this.userService.currentUser.personId, this.currentPage, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.projects = res;
          this.totalPage = res ? res.totalPages : 0;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Failed to load projects. Please try again.';
          this.toastr.error(this.errorMessage);
          this.isLoading = false;
        }
      });
  }

  openCreateProject(): void {
    this.router.navigate(['/admin/project/create']);
  }

  openEditProject(projectId: number): void {
    this.router.navigate(['/admin/project/edit', projectId]);
  }

  openDeleteModal(projectId: number): void {
    this.selectedProjectId = projectId;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.selectedProjectId = null;
  }

  deleteProject(): void {
    if (this.selectedProjectId) {
      this.projectService.deleteProject(this.selectedProjectId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.toastr.success('Project deleted successfully!');
            this.getProjects();
            this.closeDeleteModal();
          },
          error: () => {
            this.toastr.error('Failed to delete project. Please try again.');
            this.closeDeleteModal();
          }
        });
    }
  }

  onPageChange(pageNumber: number): void {
    this.currentPage = pageNumber;
    this.getProjects();
  }

  onPageSizeChange(pageSizeNumber: number): void {
    this.pageSize = pageSizeNumber;
    this.currentPage = 0;
    this.getProjects();
  }

  viewSites(projectId: number): void {
    const path = ROUTES.ADMIN.SITE_FULL.replace(':projectId', projectId.toString());
    this.router.navigate([path]);
  }
}
