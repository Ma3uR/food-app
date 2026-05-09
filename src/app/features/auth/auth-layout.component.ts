import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto flex min-h-screen w-full max-w-md flex-col px-6 py-8 bg-bg">
      <div class="mt-6 mb-2">
        <div class="inline-flex items-center gap-2.5">
          <div
            class="w-9 h-9 rounded-md bg-accent flex items-center justify-center text-white"
          >
            <app-icon name="fridge" [size]="20" [stroke]="2" />
          </div>
          <div class="text-[22px] font-bold text-ink tracking-tight">food-app</div>
        </div>
      </div>
      <router-outlet />
    </main>
  `,
})
export class AuthLayoutComponent {}
