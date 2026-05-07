import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

interface SignupForm {
  email: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      [formGroup]="form"
      (ngSubmit)="submit()"
      class="flex flex-col gap-4"
      novalidate
    >
      <h2 class="text-xl font-semibold text-slate-900">Create account</h2>

      <label class="flex flex-col gap-1 text-sm">
        <span class="font-medium text-slate-700">Email</span>
        <input
          type="email"
          formControlName="email"
          autocomplete="email"
          class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
          required
        />
      </label>

      <label class="flex flex-col gap-1 text-sm">
        <span class="font-medium text-slate-700">Password</span>
        <input
          type="password"
          formControlName="password"
          autocomplete="new-password"
          class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
          required
          minlength="6"
        />
        <span class="text-xs text-slate-500">At least 6 characters.</span>
      </label>

      @if (errorMessage()) {
        <p class="text-sm text-red-600" role="alert">{{ errorMessage() }}</p>
      }
      @if (successMessage()) {
        <p class="text-sm text-green-700" role="status">{{ successMessage() }}</p>
      }

      <button
        type="submit"
        [disabled]="form.invalid || pending()"
        class="rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:bg-slate-400"
      >
        {{ pending() ? 'Creating…' : 'Create account' }}
      </button>

      <p class="text-center text-sm text-slate-600">
        Already have an account?
        <a routerLink="/login" class="font-medium text-slate-900 underline">Log in</a>
      </p>
    </form>
  `,
})
export class SignupComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly pending = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly form: FormGroup<SignupForm> = this.fb.group<SignupForm>({
    email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
    password: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(6),
    ]),
  });

  async submit(): Promise<void> {
    if (this.form.invalid || this.pending()) return;
    this.pending.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    const { email, password } = this.form.getRawValue();
    const result = await this.auth.signUp(email, password);
    this.pending.set(false);
    if (!result.ok) {
      this.errorMessage.set(result.error ?? 'Signup failed');
      return;
    }
    if (this.auth.isAuthenticated()) {
      void this.router.navigateByUrl('/inventory');
    } else {
      this.successMessage.set('Check your email to confirm your account.');
    }
  }
}
