import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { NavBarComponent } from './features/shell/nav-bar.component';
import { AuthService } from './core/auth/auth.service';

const NAV_HIDDEN_PREFIXES = ['/login', '/signup', '/inventory/scan'];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly showNav = computed(() => {
    if (!this.auth.isAuthenticated()) return false;
    const url = this.currentUrl();
    return !NAV_HIDDEN_PREFIXES.some((prefix) => url.startsWith(prefix));
  });
}
