import {Component} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {AuthService} from '../../../core/services/auth.service';
import {Router} from '@angular/router';
import {UserService} from '../../../core/services/user.service';
import {finalize} from 'rxjs';
import {TokenResponse} from '../../../shared/payload/response/token-response';
import {UserConnected} from '../../../shared/payload/dto/user-connected';
import {HttpErrorResponse} from '@angular/common/http';
import {roles} from '../../../shared/payload/enums/roles';
import {ROUTES} from '../../../shared/routes/routes.constants';
import {ToastrService} from 'ngx-toastr';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  isSubmitting: boolean = false;
  showPassword = false;

  loginForm: FormGroup = new FormGroup({
    username: new FormControl('', [Validators.email, Validators.required]),
    password: new FormControl('', [Validators.required]),
  });

  constructor(
    private readonly toaster: ToastrService,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly userService: UserService,
  ) {
  }

  get email() {
    return this.loginForm.get('username');
  }

  get password() {
    return this.loginForm.get('password');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.isSubmitting = true;
    this.authService
      .login(this.loginForm.value)
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
        }),
      )
      .subscribe({
        next: (response: TokenResponse) => {
          const currentUser: UserConnected = this.userService.currentUser;
          const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
          this.redirectUserBasedOnRole().then(() =>
            this.toaster.success(`Hello ${fullName}`),
          );
        },
        error: (error: HttpErrorResponse) => {
          this.handleLoginError(error);
        },
      });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  private handleLoginError(error: HttpErrorResponse): void {
    const httpStatusCode = error.status;
    if (httpStatusCode === 400) {
      this.toaster.error('Your Account not verified!');
    } else if (httpStatusCode === 401) {
      this.toaster.error('Invalid credentials!');
    } else if (httpStatusCode === 404) {
      this.toaster.error('No account found!');
    } else {
      this.toaster.error('An error occurred during authentication!');
    }
  }

  private redirectUserBasedOnRole(): Promise<boolean> {
    const userRoles = this.userService.currentUser?.roles;
    switch (userRoles) {
      case roles.AGENT:
        return this.router.navigate([ROUTES.AGENT.ROOT]);
      case roles.SUPER_ADMIN:
        return this.router.navigate([ROUTES.SUPER_ADMIN.ROOT]);
      case roles.ADMIN: {
        return this.router.navigate([ROUTES.ADMIN.PROJECT_FULL]);
      }
      default:
        return this.router.navigate([ROUTES.ADMIN.ROOT]);
    }
  }
}
