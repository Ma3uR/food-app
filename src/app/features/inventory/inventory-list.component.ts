import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Router, RouterLink } from '@angular/router';
import { InventoryService, FridgeItem } from './inventory.service';
import { ExpiringSoonPipe } from '../../shared/pipes/expiring-soon.pipe';
import {
  InventoryItemFormComponent,
  InventoryItemFormData,
} from './inventory-item-form.component';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog.component';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-inventory-list',
  imports: [DatePipe, ExpiringSoonPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex items-center justify-between px-4 py-3">
      <h1 class="text-2xl font-semibold text-slate-900">Fridge</h1>
      <button
        type="button"
        (click)="logout()"
        class="text-sm font-medium text-slate-600"
      >
        Sign out
      </button>
    </header>

    @if (inventory.loading() && inventory.items().length === 0) {
      <p class="px-4 py-8 text-center text-sm text-slate-500">Loading…</p>
    } @else if (inventory.items().length === 0) {
      <div class="flex flex-col items-center gap-3 px-4 py-12 text-center">
        <p class="text-base text-slate-700">Your fridge is empty.</p>
        <a
          routerLink="/inventory/scan"
          class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          Scan a barcode
        </a>
      </div>
    } @else {
      <ul class="flex flex-col divide-y divide-slate-200 px-4">
        @for (item of inventory.items(); track item.id) {
          @let urgency = item.expires_at | expiringSoon;
          <li class="flex items-center gap-3 py-3" data-testid="fridge-item">
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <span class="font-medium text-slate-900">{{ item.name }}</span>
                @if (urgency !== 'ok') {
                  <span
                    class="rounded-full px-2 py-0.5 text-xs font-medium"
                    [class.bg-urgent]="urgency === 'urgent'"
                    [class.bg-soon]="urgency === 'soon'"
                    [class.text-white]="urgency === 'urgent'"
                    [class.text-slate-900]="urgency === 'soon'"
                  >
                    {{ urgency === 'urgent' ? 'Urgent' : 'Soon' }}
                  </span>
                }
              </div>
              <p class="text-sm text-slate-600">
                {{ item.quantity }}{{ item.unit ? ' ' + item.unit : '' }}
                @if (item.expires_at) {
                  · expires {{ item.expires_at | date: 'MMM d' }}
                }
              </p>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                (click)="edit(item)"
                aria-label="Edit item"
                class="text-sm font-medium text-slate-700"
              >
                Edit
              </button>
              <button
                type="button"
                (click)="confirmRemove(item)"
                aria-label="Remove item"
                class="text-sm font-medium text-red-600"
              >
                Remove
              </button>
            </div>
          </li>
        }
      </ul>
    }

    <button
      type="button"
      (click)="add()"
      aria-label="Add item"
      class="fixed bottom-24 right-4 z-20 rounded-full bg-slate-900 px-5 py-3 text-white shadow-lg"
    >
      + Add
    </button>
  `,
})
export class InventoryListComponent implements OnInit {
  readonly inventory = inject(InventoryService);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  ngOnInit(): void {
    void this.inventory.refresh();
  }

  add(): void {
    this.openForm({});
  }

  edit(item: FridgeItem): void {
    this.openForm({ existingId: item.id, prefill: item });
  }

  private openForm(data: InventoryItemFormData): void {
    const ref = this.bottomSheet.open(InventoryItemFormComponent, {
      data,
      panelClass: 'max-w-md',
    });
    ref.afterDismissed().subscribe((result: FridgeItem | null) => {
      if (!result) return;
      this.snack.open(`Saved ${result.name}`, 'Dismiss', { duration: 2000 });
    });
  }

  confirmRemove(item: FridgeItem): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Remove item',
        message: `Remove "${item.name}" from your fridge?`,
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
