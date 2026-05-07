import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavBarComponent } from './nav-bar.component';

@Component({
  selector: 'app-authed-shell',
  imports: [RouterOutlet, NavBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen pb-20">
      <router-outlet />
    </div>
    <app-nav-bar />
  `,
})
export class AuthedShellComponent {}
