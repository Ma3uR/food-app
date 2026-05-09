import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { ItemCardComponent } from './item-card.component';
import type { FridgeItem } from '../../features/inventory/inventory.service';

function todayPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeItem(over: Partial<FridgeItem> = {}): FridgeItem {
  return {
    id: 'a',
    user_id: 'u',
    name: 'Tomato',
    barcode: null,
    image_url: null,
    quantity: 3,
    unit: 'pcs',
    expires_at: null,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
    ...over,
  };
}

describe('ItemCardComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ItemCardComponent] });
  });

  function render(item: FridgeItem) {
    const fx = TestBed.createComponent(ItemCardComponent);
    fx.componentRef.setInput('item', item);
    fx.detectChanges();
    return fx;
  }

  it('renders the item name and quantity+unit', () => {
    const fx = render(makeItem({ name: 'Whole milk', quantity: 0.5, unit: 'L' }));
    expect(fx.nativeElement.textContent).toContain('Whole milk');
    expect(fx.nativeElement.textContent).toContain('0.5 L');
  });

  it('renders "No expiration" when expires_at is null', () => {
    const fx = render(makeItem({ expires_at: null }));
    expect(fx.nativeElement.textContent).toContain('No expiration');
  });

  it('renders "Expires today" for daysLeft=0', () => {
    const fx = render(makeItem({ expires_at: todayPlus(0) }));
    expect(fx.nativeElement.textContent).toContain('Expires today');
  });

  it('renders "Expires tomorrow" for daysLeft=1', () => {
    const fx = render(makeItem({ expires_at: todayPlus(1) }));
    expect(fx.nativeElement.textContent).toContain('Expires tomorrow');
  });

  it('renders "Xd left" for daysLeft >= 2', () => {
    const fx = render(makeItem({ expires_at: todayPlus(7) }));
    expect(fx.nativeElement.textContent).toContain('7d left');
  });

  it('renders "Expired Nd ago" for daysLeft < 0', () => {
    const fx = render(makeItem({ expires_at: todayPlus(-2) }));
    expect(fx.nativeElement.textContent).toContain('Expired 2d ago');
  });

  it('shows the urgent badge for items expiring within 1 day', () => {
    const fx = render(makeItem({ expires_at: todayPlus(0) }));
    expect(fx.nativeElement.textContent).toContain('Urgent');
  });

  it('shows the soon badge for items expiring within 3 days', () => {
    const fx = render(makeItem({ expires_at: todayPlus(3) }));
    expect(fx.nativeElement.textContent).toContain('Soon');
  });

  it('shows no badge for items more than 3 days out', () => {
    const fx = render(makeItem({ expires_at: todayPlus(7) }));
    const text = fx.nativeElement.textContent;
    expect(text).not.toContain('Urgent');
    expect(text).not.toContain('Soon');
  });

  it('has the [data-testid="fridge-item"] selector for e2e', () => {
    const fx = render(makeItem());
    expect(fx.nativeElement.querySelector('[data-testid="fridge-item"]')).not.toBeNull();
  });
});
