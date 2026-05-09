import {
  ChangeDetectionStrategy,
  Component,
  Input,
  computed,
  signal,
} from '@angular/core';
import type { FridgeItem } from '../../features/inventory/inventory.service';
import { BadgeComponent } from './badge.component';
import { IconComponent } from './icon.component';
import {
  ExpiringSoonPipe,
  Urgency,
} from '../pipes/expiring-soon.pipe';

@Component({
  selector: 'app-item-card',
  imports: [BadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      data-testid="fridge-item"
      class="flex items-center gap-3 p-3 bg-surface rounded-lg border border-hairline"
    >
      @if (itemValue().image_url) {
        <img
          [src]="itemValue().image_url!"
          [alt]="itemValue().name"
          class="w-14 h-14 rounded-md object-cover bg-surface-alt shrink-0"
          loading="lazy"
        />
      } @else {
        <div
          class="w-14 h-14 rounded-md bg-surface-alt flex items-center justify-center text-ink-subtle shrink-0"
          aria-hidden="true"
        >
          <app-icon name="gallery" [size]="20" />
        </div>
      }

      <div class="flex-1 min-w-0">
        <div class="text-[15px] font-semibold text-ink tracking-tight truncate">
          {{ itemValue().name }}
        </div>
        <div class="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-muted">
          <span>{{ quantityText() }}</span>
          <span class="inline-block w-[3px] h-[3px] rounded-full bg-ink-subtle" aria-hidden="true"></span>
          <span>{{ expiryText() }}</span>
        </div>
      </div>

      @if (urgency() === 'urgent') {
        <app-badge tone="urgent" size="sm" dot="true">Urgent</app-badge>
      } @else if (urgency() === 'soon') {
        <app-badge tone="soon" size="sm" dot="true">Soon</app-badge>
      }
    </div>
  `,
})
export class ItemCardComponent {
  private readonly itemSig = signal<FridgeItem | null>(null);

  @Input({ required: true }) set item(v: FridgeItem) {
    this.itemSig.set(v);
  }

  readonly itemValue = computed(() => {
    const v = this.itemSig();
    if (!v) throw new Error('ItemCardComponent requires an item input');
    return v;
  });

  private readonly pipe = new ExpiringSoonPipe();

  protected readonly urgency = computed<Urgency>(() =>
    this.pipe.transform(this.itemValue().expires_at),
  );

  protected readonly quantityText = computed(() => {
    const it = this.itemValue();
    return it.unit ? `${formatQty(it.quantity)} ${it.unit}` : formatQty(it.quantity);
  });

  protected readonly expiryText = computed(() => {
    const at = this.itemValue().expires_at;
    if (!at) return 'No expiration';
    const days = daysFromNow(at);
    if (days < 0) {
      const n = Math.abs(days);
      return `Expired ${n}d ago`;
    }
    if (days === 0) return 'Expires today';
    if (days === 1) return 'Expires tomorrow';
    return `${days}d left`;
  });
}

function formatQty(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2).replace(/\.?0+$/, '');
}

function daysFromNow(iso: string): number {
  const expiry = new Date(iso);
  if (Number.isNaN(expiry.getTime())) return 999;
  const today = new Date();
  const a = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const b = new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate()).getTime();
  return Math.floor((b - a) / 86_400_000);
}
