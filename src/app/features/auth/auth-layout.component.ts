import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12"
    >
      <header class="mb-8 text-center">
        <h1 class="text-3xl font-bold text-slate-900">food-app</h1>
        <p class="mt-2 text-sm text-slate-600">
          Track your fridge. Cook from what you have.
        </p>
      </header>
      <router-outlet />
    </main>
  `,
})
export class AuthLayoutComponent {}
