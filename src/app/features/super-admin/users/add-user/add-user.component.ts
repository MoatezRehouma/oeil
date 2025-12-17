import {Component, OnDestroy} from '@angular/core';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {finalize, Subject, takeUntil} from 'rxjs';
import {UsersAdminService} from '../../services/users.service';
import {AdminPageDto} from '../../payload/dto/AdminPageDto';
import {HttpErrorResponse} from '@angular/common/http';

@Component({
  selector: 'app-add-user',
  standalone: false,
  templateUrl: './add-user.component.html',
  styleUrl: './add-user.component.css'
})
export class AddUserComponent implements OnDestroy {
  userForm: FormGroup;
  isSubmitting: boolean = false;
  errorMessage: string | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private toastr: ToastrService,
    private userService: UsersAdminService
  ) {
    this.userForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      birthDate: ['', [Validators.required]],
      vaultKey: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/)
      ]],
      authorities: [[{authority: 'ADMIN'}], [Validators.required]],
      name: ['', [Validators.required]],
      description: ['', [Validators.required]],
      addressStreet: ['', [Validators.required, Validators.maxLength(100)]],
      addressCity: ['', [Validators.required, Validators.maxLength(50)]],
      addressState: ['', [Validators.required, Validators.maxLength(50)]],
      addressPostalCode: ['', [Validators.required, Validators.min(1)]],
      addressCountry: ['', [Validators.required, Validators.maxLength(50)]]
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.errorMessage = 'Please fill out all required fields correctly.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    const userData: AdminPageDto = {
      ...this.userForm.value,
      birthDate: new Date(this.userForm.value.birthDate).toISOString().split('T')[0],
      addressPostalCode: Number(this.userForm.value.addressPostalCode)
    };

    this.userService.createAdmin(userData)
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: () => {
          this.toastr.success('Admin created successfully!');
          this.router.navigate(['/super-admin/users']);
        },
        error: (err: HttpErrorResponse) => {
          this.errorMessage = err.message || 'Failed to create admin. Please try again.';
          this.toastr.error(this.errorMessage);
        }
      });
  }

  cancel(): void {
    this.router.navigate(['/super-admin/users']);
  }
}
