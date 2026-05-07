import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-nav-bar',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95
             backdrop-blur supports-[backdrop-filter]:bg-white/80"
      style="padding-bottom: env(safe-area-inset-bottom)"
      role="navigation"
      aria-label="Primary"
    >
      <ul class="mx-auto flex max-w-lg items-stretch justify-around">
        @for (item of items; track item.path) {
          <li class="flex-1">
            <a
              [routerLink]="item.path"
              routerLinkActive="text-slate-900 font-semibold"
              [routerLinkActiveOptions]="{ exact: false }"
              class="flex h-14 flex-col items-center justify-center gap-0.5
                     text-xs text-slate-500"
            >
              <span aria-hidden="true">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class NavBarComponent {
  readonly items = [
    { path: '/inventory', label: 'Fridge', icon: '🥦' },
    { path: '/suggestions', label: 'Suggest', icon: '🍳' },
    { path: '/profile', label: 'Profile', icon: '👤' },
  ] as const;
}
