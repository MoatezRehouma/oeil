import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {finalize, Subject, takeUntil} from 'rxjs';
import {ToastrService} from 'ngx-toastr';
import {SiteService} from '../../services/site.service';

@Component({
  selector: 'app-add-edit-site',
  standalone: false,
  templateUrl: './add-edit-site.component.html',
  styleUrl: './add-edit-site.component.css'
})
export class AddEditSiteComponent implements OnInit, OnDestroy {
  addSiteForm: FormGroup;
  isEditMode: boolean = false;
  projectId: number | null = null;
  siteId: number | null = null;
  isSubmitting: boolean = false;
  breadcrumbPath: string[] = ['Dashboard', 'Project', 'Sites', 'Create'];
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly fb: FormBuilder,
    private readonly toastr: ToastrService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly siteService: SiteService,
  ) {
    this.addSiteForm = this.fb.group({
      siteName: ['', [Validators.required]],
      siteDescription: ['', [Validators.required]],
      addressStreet: ['', [Validators.required, Validators.maxLength(100)]],
      addressCity: ['', [Validators.required, Validators.maxLength(50)]],
      addressState: ['', [Validators.required, Validators.maxLength(50)]],
      addressPostalCode: ['', [Validators.required, Validators.pattern(/^\d+$/)]],
      addressCountry: ['', [Validators.required, Validators.maxLength(50)]]
    });
  }

  ngOnInit(): void {
    this.route.parent?.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.projectId = +params['projectId'];
    });
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      if (params['siteId']) {
        this.isEditMode = true;
        this.siteId = +params['siteId'];
        this.breadcrumbPath = ['Dashboard', 'Project', 'Sites', 'Edit'];
        this.loadSite();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadSite(): void {
    if (this.siteId) {
      this.siteService.getSiteById(this.siteId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (site: any) => {
            this.addSiteForm.patchValue({
              siteName: site.name,
              siteDescription: site.description,
              addressStreet: site.address.street,
              addressCity: site.address.city,
              addressState: site.address.state,
              addressPostalCode: site.address.postalCode,
              addressCountry: site.address.country
            });
          },
          error: () => {
            this.toastr.error('Failed to load site details. Please try again.');

          }
        });
    }
  }

  onSubmit(): void {
    if (this.addSiteForm.invalid) return;
    this.isSubmitting = true;
    const siteAction$ = this.isEditMode
      ? this.siteService.updateSite(this.siteId!, this.addSiteForm.value)
      : this.siteService.createSite(this.projectId!, this.addSiteForm.value);

    siteAction$
      .pipe(
        finalize(() => this.isSubmitting = false),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.toastr.success(this.isEditMode ? 'Site updated successfully!' : 'Site created successfully!');
          if (this.isEditMode) {
            this.router.navigate([`../../`], {relativeTo: this.route});
          } else {
            this.router.navigate([`../`], {relativeTo: this.route});
          }

        },
        error: () => {
          this.toastr.error(this.isEditMode ? 'Failed to update site.' : 'Failed to create site.');
        }
      });
  }

  cancel(): void {
    if (this.isEditMode) {
      this.router.navigate([`../../`], {relativeTo: this.route});
    } else {
      this.router.navigate([`../`], {relativeTo: this.route});
    }
  }
}
