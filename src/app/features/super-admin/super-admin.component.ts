import {Component, HostListener, OnInit} from '@angular/core';

@Component({
  selector: 'app-super-admin',
  standalone: false,
  templateUrl: './super-admin.component.html',
  styleUrl: './super-admin.component.css'
})
export class SuperAdminComponent implements OnInit {
  isSidebarOpen: boolean = true;

  ngOnInit(): void {
    this.handleResponsiveSidebar();
  }

  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  @HostListener('window:resize')
  handleResponsiveSidebar(): void {
    this.isSidebarOpen = window.innerWidth >= 768;
  }

  @HostListener('document:keydown.escape', ['$event'])
  handleEscapeKey(event: KeyboardEvent): void {
    if (this.isSidebarOpen) {
      this.isSidebarOpen = false;
    }
  }
}
