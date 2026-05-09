import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AppBarComponent } from '../shell/app-bar.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';
import { ButtonComponent } from '../../shared/ui/button.component';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-profile',
  imports: [AppBarComponent, EmptyStateComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-app-bar title="Profile" />
    <div class="flex-1 overflow-auto pb-24">
      <app-empty-state
        icon="user"
        title="Profile coming soon."
        copy="Your account, preferences, and shared-fridge settings will live here in a later release."
      >
        <app-button
          variant="secondary"
          size="lg"
          leading="logout"
          (click)="logout()"
        >
          Sign out
        </app-button>
      </app-empty-state>
    </div>
  `,
})
export class ProfileComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  async logout(): Promise<void> {
    await this.auth.signOut();
    void this.router.navigateByUrl('/login');
  }
}
