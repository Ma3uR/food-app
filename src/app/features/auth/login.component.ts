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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { environment } from '../../../environments/environment';

interface LoginForm {
  email: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      [formGroup]="form"
      (ngSubmit)="submit()"
      class="flex flex-col gap-4"
      novalidate
    >
      <h2 class="text-xl font-semibold text-slate-900">Log in</h2>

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
          autocomplete="current-password"
          class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
          required
        />
      </label>

      @if (errorMessage()) {
        <p class="text-sm text-red-600" role="alert">{{ errorMessage() }}</p>
      }

      <button
        type="submit"
        [disabled]="form.invalid || pending()"
        class="rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:bg-slate-400"
      >
        {{ pending() ? 'Logging in…' : 'Log in' }}
      </button>

      @if (googleEnabled) {
        <button
          type="button"
          (click)="loginWithGoogle()"
          class="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-900"
        >
          Continue with Google
        </button>
      }

      <p class="text-center text-sm text-slate-600">
        New here?
        <a routerLink="/signup" class="font-medium text-slate-900 underline"
          >Create an account</a
        >
      </p>
    </form>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly googleEnabled = environment.features.googleOAuth;
  readonly pending = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form: FormGroup<LoginForm> = this.fb.group<LoginForm>({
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
    const { email, password } = this.form.getRawValue();
    const result = await this.auth.signInWithPassword(email, password);
    this.pending.set(false);
    if (!result.ok) {
      this.errorMessage.set(result.error ?? 'Login failed');
      return;
    }
    const returnTo = this.route.snapshot.queryParamMap.get('returnTo') ?? '/inventory';
    void this.router.navigateByUrl(returnTo);
  }

  async loginWithGoogle(): Promise<void> {
    const result = await this.auth.signInWithGoogle();
    if (!result.ok) this.errorMessage.set(result.error ?? 'Google login failed');
  }
}
