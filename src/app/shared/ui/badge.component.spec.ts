import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { BadgeComponent } from './badge.component';

describe('BadgeComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BadgeComponent] });
  });

  function render(props: Partial<Record<string, unknown>> = {}) {
    const fixture = TestBed.createComponent(BadgeComponent);
    Object.entries(props).forEach(([k, v]) => {
      fixture.componentRef.setInput(k, v);
    });
    fixture.detectChanges();
    return fixture;
  }

  it('renders soft urgent by default', () => {
    const span = render({ tone: 'urgent' }).nativeElement.querySelector('span');
    expect(span.className).toContain('bg-urgent-soft');
    expect(span.className).toContain('text-urgent');
  });

  it('renders soft soon with amber-soft + dark amber ink', () => {
    const span = render({ tone: 'soon' }).nativeElement.querySelector('span');
    expect(span.className).toContain('bg-soon-soft');
    expect(span.className).toContain('text-[#92400E]');
  });

  it('renders accent / neutral / success soft variants', () => {
    const accent = render({ tone: 'accent' }).nativeElement.querySelector('span');
    expect(accent.className).toContain('bg-accent-soft');
    expect(accent.className).toContain('text-accent-deep');

    const neutral = render({ tone: 'neutral' }).nativeElement.querySelector('span');
    expect(neutral.className).toContain('bg-[#F1ECE0]');

    const success = render({ tone: 'success' }).nativeElement.querySelector('span');
    expect(success.className).toContain('text-success');
  });

  it('switches to solid when soft is false', () => {
    const fx = render({ tone: 'urgent', soft: false });
    const span = fx.nativeElement.querySelector('span');
    expect(span.className).toContain('bg-urgent');
    expect(span.className).toContain('text-white');
  });

  it('renders a 6px-style dot when dot is set', () => {
    const fx = render({ tone: 'urgent', dot: true });
    const dotEl = fx.nativeElement.querySelector('span > span');
    expect(dotEl).not.toBeNull();
    expect(dotEl.className).toContain('w-1.5');
    expect(dotEl.className).toContain('rounded-full');
  });

  it('renders a leading icon when set', () => {
    const fx = render({ tone: 'urgent', leading: 'flame' });
    const icon = fx.nativeElement.querySelector('app-icon');
    expect(icon).not.toBeNull();
  });

  it('switches between sm and md sizes', () => {
    expect(render({ size: 'sm' }).nativeElement.querySelector('span').className).toContain('h-5');
    expect(render({ size: 'md' }).nativeElement.querySelector('span').className).toContain('h-6');
  });
});
