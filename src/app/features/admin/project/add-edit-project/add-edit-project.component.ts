import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {finalize, Subject, takeUntil} from 'rxjs';
import {ProjectService} from '../../services/project.service';
import {UserService} from '../../../../core/services/user.service';

@Component({
  selector: 'app-add-edit-project',
  standalone: false,
  templateUrl: './add-edit-project.component.html',
  styleUrl: './add-edit-project.component.css'
})
export class AddEditProjectComponent implements OnInit, OnDestroy {
  addProjectForm: FormGroup;
  isEditMode: boolean = false;
  projectId: number | null = null;
  isSubmitting: boolean = false;
  breadcrumbPath: string[] = ['Dashboard', 'Project', 'Create'];
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly projectService: ProjectService,
    private readonly toastr: ToastrService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly userService: UserService
  ) {
    this.addProjectForm = this.fb.group({
      name: ['', [Validators.required]],
      description: ['', [Validators.required]],
      addressStreet: ['', [Validators.required, Validators.maxLength(100)]],
      addressCity: ['', [Validators.required, Validators.maxLength(50)]],
      addressState: ['', [Validators.required, Validators.maxLength(50)]],
      addressPostalCode: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
      addressCountry: ['', [Validators.required, Validators.maxLength(50)]]
    });
  }

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      if (params['id']) {
        this.isEditMode = true;
        this.projectId = +params['id'];
        this.breadcrumbPath = ['Dashboard', 'Project', 'Edit'];
        this.loadProject();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProject(): void {
    if (this.projectId) {
      this.projectService.getProjectById(this.projectId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (project: any) => {
            this.addProjectForm.patchValue({
              name: project.name,
              description: project.description,
              addressStreet: project.address.street,
              addressCity: project.address.city,
              addressState: project.address.state,
              addressPostalCode: project.address.postalCode,
              addressCountry: project.address.country
            });
          },
          error: () => {
            this.toastr.error('Failed to load project details. Please try again.');
            this.router.navigate(['/admin/project']);
          }
        });
    }
  }

  onSubmit(): void {
    if (this.addProjectForm.invalid) return;
    this.isSubmitting = true;
    const projectAction$ = this.isEditMode
      ? this.projectService.updateProject(this.projectId!, this.addProjectForm.value)
      : this.projectService.createProject(this.userService.currentUser.personId, this.addProjectForm.value);

    projectAction$
      .pipe(
        finalize(() => this.isSubmitting = false),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.toastr.success(this.isEditMode ? 'Project updated successfully!' : 'Project created successfully!');
          this.router.navigate(['/admin/project']);
        },
        error: () => {
          this.toastr.error(this.isEditMode ? 'Failed to update project.' : 'Failed to create project.');
        }
      });
  }

  cancel(): void {
    this.router.navigate(['/admin/project']);
  }
}
