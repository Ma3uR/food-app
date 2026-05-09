import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  computed,
} from '@angular/core';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { InventoryService, FridgeItem } from './inventory.service';
import { ExpiringSoonPipe } from '../../shared/pipes/expiring-soon.pipe';
import {
  InventoryItemFormComponent,
  InventoryItemFormData,
} from './inventory-item-form.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { AuthService } from '../../core/auth/auth.service';
import { AppBarComponent } from '../shell/app-bar.component';
import { IconBtnComponent } from '../shell/icon-btn.component';
import { FabComponent } from '../shell/fab.component';
import { ButtonComponent } from '../../shared/ui/button.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { ItemCardComponent } from '../../shared/ui/item-card.component';
import { SectionLabelComponent } from '../../shared/ui/section-label.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

@Component({
  selector: 'app-inventory-list',
  imports: [
    AppBarComponent,
    IconBtnComponent,
    FabComponent,
    ButtonComponent,
    IconComponent,
    ItemCardComponent,
    SectionLabelComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-app-bar [title]="'Fridge'" [subtitle]="subtitleText()">
      <ng-container slot="trailing">
        <app-icon-btn name="search" ariaLabel="Search" />
        <button
          type="button"
          (click)="logout()"
          aria-label="Sign out"
          class="w-11 h-11 inline-flex items-center justify-center rounded-md text-ink bg-transparent border-0 cursor-pointer hover:bg-surface-alt"
        >
          <app-icon name="logout" [size]="22" [stroke]="2" />
        </button>
      </ng-container>
    </app-app-bar>

    <div class="flex-1 overflow-auto pb-28">
      @if (inventory.loading() && inventory.items().length === 0) {
        <div class="px-4 pt-5 pb-4 flex flex-col gap-2.5">
          <app-skeleton width="92px" height="11px" />
          @for (i of [0, 1, 2, 3, 4]; track i) {
            <div
              class="flex items-center gap-3 p-3 bg-surface rounded-lg border border-hairline"
            >
              <app-skeleton width="56px" height="56px" rounded="md" />
              <div class="flex-1 flex flex-col gap-1.5">
                <app-skeleton width="60%" height="14px" />
                <app-skeleton width="40%" height="11px" />
              </div>
              <app-skeleton width="56px" height="20px" rounded="pill" />
            </div>
          }
        </div>
      } @else if (inventory.errored() && inventory.items().length > 0) {
        <div class="px-4 pt-6 flex flex-col gap-4">
          <div
            class="p-4 rounded-lg bg-surface border border-[#FECACA] flex flex-col gap-3"
            role="alert"
          >
            <div class="flex items-start gap-2.5">
              <div
                class="w-9 h-9 rounded-md bg-urgent-soft text-urgent flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <app-icon name="wifi" [size]="20" />
              </div>
              <div class="flex-1">
                <div class="text-[15px] font-semibold text-ink tracking-tight">
                  Couldn't reach your fridge
                </div>
                <div class="mt-1 text-[13px] text-ink-muted leading-snug">
                  Showing your last cached list. We'll try again automatically.
                </div>
              </div>
            </div>
            <app-button variant="secondary" size="sm" leading="refresh" (click)="refresh()">
              Retry now
            </app-button>
          </div>
          <div class="opacity-55 flex flex-col gap-2">
            <app-section-label [count]="useSoon().length">Cached · Use soon</app-section-label>
            @for (item of useSoon(); track item.id) {
              <app-item-card [item]="item" />
            }
          </div>
        </div>
      } @else if (inventory.items().length === 0) {
        <app-empty-state
          icon="fridge"
          title="Your fridge is empty."
          copy="Scan a barcode to add your first item. We'll track expiration dates so nothing slips by."
        >
          <app-button
            variant="primary"
            size="lg"
            leading="scan"
            (click)="scan()"
          >
            Scan a barcode
          </app-button>
        </app-empty-state>
      } @else {
        <div class="px-4 pt-5 flex flex-col gap-6">
          @if (useSoon().length > 0) {
            <section class="flex flex-col gap-2.5">
              <app-section-label [count]="useSoon().length">Use soon</app-section-label>
              <div class="flex flex-col gap-2">
                @for (item of useSoon(); track item.id) {
                  <button
                    type="button"
                    class="w-full text-left bg-transparent border-0 p-0 cursor-pointer"
                    (click)="edit(item)"
                  >
                    <app-item-card [item]="item" />
                  </button>
                }
              </div>
            </section>
          }
          @if (pantry().length > 0) {
            <section class="flex flex-col gap-2.5">
              <app-section-label [count]="pantry().length">Pantry</app-section-label>
              <div class="flex flex-col gap-2">
                @for (item of pantry(); track item.id) {
                  <button
                    type="button"
                    class="w-full text-left bg-transparent border-0 p-0 cursor-pointer"
                    (click)="edit(item)"
                  >
                    <app-item-card [item]="item" />
                  </button>
                }
              </div>
            </section>
          }
        </div>
      }
    </div>

    @if (!isInitialEmpty()) {
      <app-fab icon="scan" label="Scan" link="/inventory/scan" ariaLabel="Scan barcode" />
    }
  `,
})
export class InventoryListComponent implements OnInit {
  readonly inventory = inject(InventoryService);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly pipe = new ExpiringSoonPipe();

  protected readonly useSoon = computed(() =>
    this.inventory.items().filter((it) => this.pipe.transform(it.expires_at) !== 'ok'),
  );
  protected readonly pantry = computed(() =>
    this.inventory.items().filter((it) => this.pipe.transform(it.expires_at) === 'ok'),
  );

  protected readonly subtitleText = computed(() => {
    const total = this.inventory.items().length;
    const expiring = this.useSoon().length;
    if (total === 0) return null;
    return `${total} item${total === 1 ? '' : 's'} · ${expiring} expiring soon`;
  });

  protected readonly isInitialEmpty = computed(
    () => !this.inventory.loading() && this.inventory.items().length === 0,
  );

  ngOnInit(): void {
    void this.inventory.refresh();
  }

  scan(): void {
    void this.router.navigateByUrl('/inventory/scan');
  }

  refresh(): void {
    void this.inventory.refresh();
  }

  edit(item: FridgeItem): void {
    const ref = this.bottomSheet.open(InventoryItemFormComponent, {
      data: { existingId: item.id, prefill: item } satisfies InventoryItemFormData,
      panelClass: 'food-bottom-sheet',
    });
    ref.afterDismissed().subscribe((result: FridgeItem | null) => {
      if (!result) return;
      this.snack.open(`Saved ${result.name}`, 'Dismiss', { duration: 2000 });
    });
  }

  confirmRemove(item: FridgeItem): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      panelClass: 'food-dialog',
      data: {
        title: `Remove "${item.name}"?`,
        message: `This won't affect your purchase history. You can re-scan it any time.`,
        confirmLabel: 'Remove',
      },
    });
    ref.afterClosed().subscribe(async (confirmed: boolean) => {
      if (!confirmed) return;
      const ok = await this.inventory.remove(item.id);
      this.snack.open(
        ok ? `Removed ${item.name}` : 'Could not remove item',
        'Dismiss',
        { duration: 2000 },
      );
    });
  }

  async logout(): Promise<void> {
    await this.auth.signOut();
    void this.router.navigateByUrl('/login');
  }
}
