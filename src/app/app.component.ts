import {Component} from '@angular/core';
import {LoaderService} from './shared/services/loader.service';
import {NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router} from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  providers: [LoaderService],
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'nadhra-front';
  loading$;
  private currentUrl: string = '';

  constructor(
    private readonly router: Router,
    private readonly loaderService: LoaderService,
  ) {
    this.loading$ = this.loaderService.loading$;
    this.currentUrl = this.router.url;

    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        const isSameModuleNavigation = this.isSameModule(
          this.currentUrl,
          event.url,
        );
        if (!isSameModuleNavigation) {
          this.loaderService.show();
        }
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.currentUrl = this.router.url;
        setTimeout(() => this.loaderService.hide(), 200);
      }
    });
  }

  private isSameModule(currentUrl: string, nextUrl: string): boolean {
    const currentModule = this.getMainModuleFromUrl(currentUrl);
    const nextModule = this.getMainModuleFromUrl(nextUrl);
    return currentModule === nextModule;
  }

  private getMainModuleFromUrl(url: string): string {
    const firstSegment = url.split('/').filter(Boolean)[0];
    return firstSegment || '';
  }
}
