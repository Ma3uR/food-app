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
import { ButtonComponent } from '../../shared/ui/button.component';
import { InputFieldComponent } from '../../shared/ui/input-field.component';
import { IconComponent } from '../../shared/ui/icon.component';

interface SignupForm {
  email: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-signup',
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
          Get started.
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
            <strong class="font-semibold">Couldn't create account.</strong>
            <br />
            {{ errorMessage() }}
          </div>
        </div>
      }
      @if (successMessage()) {
        <div
          role="status"
          class="flex items-start gap-2.5 px-4 py-3 rounded-md bg-accent-soft border border-[#DCDFC2] text-accent-deep text-[13px] leading-snug"
        >
          <app-icon name="check2" [size]="18" />
          <div>{{ successMessage() }}</div>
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
          placeholder="At least 6 characters"
          autocomplete="new-password"
          hint="At least 6 characters."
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
              Creating…
            </span>
          } @else {
            Create account
          }
        </app-button>
      </form>

      <p class="mt-auto pt-6 text-center text-caption text-ink-muted">
        Already have an account?
        <a routerLink="/login" class="font-semibold text-accent-deep hover:underline">Log in</a>
      </p>
    </section>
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
