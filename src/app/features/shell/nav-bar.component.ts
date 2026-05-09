import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';
import type { IconName } from '../../shared/ui/icon.paths';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

@Component({
  selector: 'app-nav-bar',
  imports: [RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      class="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-surface"
      style="padding-bottom: env(safe-area-inset-bottom)"
      role="navigation"
      aria-label="Primary"
    >
      <ul class="grid grid-cols-3 h-16 max-w-lg mx-auto">
        @for (item of items; track item.path) {
          <li class="contents">
            <a
              [routerLink]="item.path"
              routerLinkActive
              #rla="routerLinkActive"
              [routerLinkActiveOptions]="{ exact: false }"
              class="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold tracking-wide no-underline"
              [class.text-accent]="rla.isActive"
              [class.text-ink-subtle]="!rla.isActive"
            >
              @if (rla.isActive) {
                <span
                  class="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[3px] bg-accent rounded-b"
                  aria-hidden="true"
                ></span>
              }
              <app-icon
                [name]="item.icon"
                [size]="22"
                [stroke]="rla.isActive ? 2 : 1.75"
              />
              <span>{{ item.label }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class NavBarComponent {
  readonly items: NavItem[] = [
    { path: '/inventory', label: 'Fridge', icon: 'fridge' },
    { path: '/suggestions', label: 'Suggest', icon: 'sparkle' },
    { path: '/profile', label: 'Profile', icon: 'user' },
  ];
}
