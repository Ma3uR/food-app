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
import { ButtonComponent } from '../../shared/ui/button.component';
import { InputFieldComponent } from '../../shared/ui/input-field.component';
import { IconComponent } from '../../shared/ui/icon.component';

interface LoginForm {
  email: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    InputFieldComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="flex flex-col gap-7 mt-2 flex-1">
      <div>
        <h1 class="m-0 text-[32px] font-bold text-ink tracking-tight leading-tight">
          Welcome back.
        </h1>
        <p class="m-0 mt-2 text-body text-ink-muted leading-relaxed">
          Track your fridge. Cook from what you have.
        </p>
      </div>

      @if (errorMessage()) {
        <div
          role="alert"
          class="flex items-start gap-2.5 px-4 py-3 rounded-md bg-urgent-soft border border-[#FECACA] text-error text-[13px] leading-snug"
        >
          <app-icon name="alert" [size]="18" />
          <div>
            <strong class="font-semibold">Couldn't sign in.</strong>
            <br />
            {{ errorMessage() }}
          </div>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-4" novalidate>
        <app-input-field
          label="Email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          formControlName="email"
        />
        <app-input-field
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          autocomplete="current-password"
          formControlName="password"
        />

        <app-button
          variant="primary"
          full="true"
          size="lg"
          type="submit"
          [disabled]="form.invalid || pending()"
        >
          @if (pending()) {
            <span class="inline-flex items-center gap-2">
              <span
                class="w-4 h-4 rounded-full border-2 border-white/40 border-t-white"
                style="animation: spin 0.8s linear infinite"
                aria-hidden="true"
              ></span>
              Signing in…
            </span>
          } @else {
            Log in
          }
        </app-button>
      </form>

      @if (googleEnabled) {
        <div class="flex items-center gap-3">
          <div class="flex-1 h-px bg-hairline"></div>
          <div class="text-[12px] font-medium text-ink-subtle">OR</div>
          <div class="flex-1 h-px bg-hairline"></div>
        </div>

        <app-button
          variant="secondary"
          full="true"
          size="lg"
          leading="google"
          (click)="loginWithGoogle()"
        >
          Continue with Google
        </app-button>
      }

      <p class="mt-auto pt-6 text-center text-caption text-ink-muted">
        New to food-app?
        <a routerLink="/signup" class="font-semibold text-accent-deep hover:underline">
          Create an account
        </a>
      </p>
    </section>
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
