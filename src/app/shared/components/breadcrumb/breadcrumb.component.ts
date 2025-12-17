import {Component, Input} from '@angular/core';
import {CommonModule, Location} from '@angular/common';
import {Router, RouterModule} from '@angular/router';

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './breadcrumb.component.html',
  styleUrl: './breadcrumb.component.css'
})
export class BreadcrumbComponent {
  @Input() path: string[] = [];
  @Input() showBack: boolean = true;
  showTooltip: boolean = false;

  constructor(
    private readonly location: Location,
    private readonly router: Router
  ) {
  }

  goBack(): void {
    this.location.back();
  }

  toggleTooltip(): void {
    this.showTooltip = !this.showTooltip;
  }
}
