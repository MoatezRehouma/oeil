import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {Router} from '@angular/router';
import {AuthService} from '../../../core/services/auth.service';
import {ROUTES} from '../../routes/routes.constants';
import {UserService} from '../../../core/services/user.service';
import {UserConnected} from '../../payload/dto/user-connected';

export interface NavItem {
    label: string;
    path: string;
    icon: string;
}

@Component({
    selector: 'app-side-bar',
    standalone: false,
    templateUrl: './side-bar.component.html',
    styleUrl: './side-bar.component.css'
})
export class SideBarComponent implements OnInit {
    @Input() isOpen: boolean = false;
    @Output() close = new EventEmitter<void>();
    hoveredItem: any = null;

    onHover(item: any) {
        this.hoveredItem = item;  // Track the item being hovered
    }

    onLeave() {
        this.hoveredItem = null;  // Reset hover state when mouse leaves
    }

    navItems: NavItem[] = [];
    currentUser!: UserConnected;
    userName: string = 'Unknown User';
    userInitials: string = 'UU';
    userRole: string = 'Unknown';

    private readonly superAdminNavItems: NavItem[] = [
        {
            label: 'Dashboard',
            path: '/admin/dashboard',
            icon: '/icon/Dashboard'
        },
        {
            label: 'Users',
            path: ROUTES.SUPER_ADMIN.USER,
            icon: '/icon/database'
        },
        {
            label: 'Settings',
            path: '/admin/settings',
            icon: '/icon/setting-gris.png'
        }
    ];

    private readonly adminNavItems: NavItem[] = [
        {
            label: 'Dashboard',
            path: '/admin/dashboard',
            icon: '/icon/Dashboard'
        },
        {
            label: 'Database',
            path: '/admin/database',
            icon: '/icon/database'

        },
        {
            label: 'Search Plate',
            path: '/admin/search',
            icon: '/icon/search'
        },
        {
            label: 'Reports',
            path: '/admin/reports',
            icon: '/icon/report'
        },
        {
            label: 'Emotions',
            path: '/admin/emotions',
            icon: '/icon/feedback'
        },
        {
            label: 'Map',
            path: '/admin/sites',
            icon: '/icon/map'
        },
        {
            label: 'Project & Site',
            path: '/admin/project',
            icon: '/icon/project'
        },
        {
            label: 'Settings',
            path: '/admin/settings',
            icon: '/icon/setting'
        }
    ];

    constructor(
        private readonly authService: AuthService,
        private readonly userService: UserService,
        private readonly router: Router
    ) {
    }

    ngOnInit(): void {
        this.loadUserInfo();
        this.setNavItems();
    }

    private loadUserInfo(): void {
        this.currentUser = this.userService.currentUser;
        this.userName = `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim() || 'Unknown User';
        this.userInitials = this.getInitials(this.userName);
        this.userRole = this.formatRole(this.currentUser.roles);
    }

    private getInitials(name: string): string {
        const names = name.split(' ').filter(n => n);
        return names.length > 1
            ? `${names[0][0] || ''}${names[1][0] || ''}`.toUpperCase()
            : `${names[0]?.[0] || ''}${names[0]?.[1] || ''}`.toUpperCase() || 'UU';
    }

    private formatRole(role: string): string {
        return role
            .toLowerCase()
            .replace('_', ' ')
            .replace(/\b\w/g, char => char.toUpperCase());
    }

    private setNavItems(): void {
        const role = this.userService.currentUser.roles;
        this.navItems = role === 'SUPER_ADMIN' ? this.superAdminNavItems : this.adminNavItems;
    }

    closeSidebar(): void {
        this.close.emit();
    }

    logout(): void {
        this.authService.logout().subscribe({
            next: () => {
                this.router.navigate([ROUTES.ROOT]).then(() => localStorage.clear());
            },
            error: (err) => {
                console.error('Logout failed:', err);
            }
        });
    }
}
