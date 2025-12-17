import {Component, OnDestroy, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {ToastrService} from 'ngx-toastr';
import {Subject, takeUntil} from 'rxjs';
import {AdminPageDto} from '../../payload/dto/AdminPageDto';
import {UsersAdminService} from '../../services/users.service';
import {Page} from '../../../../shared/payload/dto/Page';

@Component({
  selector: 'app-user-list',
  standalone: false,
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.css'
})
export class UserListComponent implements OnInit, OnDestroy {
  breadcrumbPath = ['Dashboard', 'Super Admin', 'List'];
  users!: Page<AdminPageDto>;
  currentPage = 0;
  pageSize = 5;
  totalPage: number = 0;
  showDeleteModal: boolean = false;
  selectedUserId: string | null = null;
  isLoading: boolean = false;
  errorMessage: string | null = null;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly userService: UsersAdminService,
    private readonly router: Router,
    private readonly toastr: ToastrService
  ) {
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = null;
    this.userService.getPageAdmin(this.currentPage, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (users) => {
          this.users = users;
          this.totalPage = users ? users.totalPages : 0;
          this.isLoading = false;
        },
        error: (err) => {
          this.errorMessage = 'Failed to load users. Please try again.';
          this.toastr.error(this.errorMessage);
          this.isLoading = false;
        }
      });
  }

  openCreateAdmin(): void {
    this.router.navigate(['/super-admin/users/create']);
  }

  editUser(email: string): void {
    this.router.navigate(['/super-admin/users/edit', email]);
  }

  openDeleteModal(email: string): void {
    this.selectedUserId = email;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.selectedUserId = null;
  }

  confirmDelete(): void {
    //TODO add delete service
  }

  onPageChange(pageNumber: number): void {
    this.currentPage = pageNumber;
    this.loadUsers();
  }

  onPageSizeChange(pageSizeNumber: number): void {
    this.pageSize = pageSizeNumber;
    this.currentPage = 0;
    this.loadUsers();
  }
}
