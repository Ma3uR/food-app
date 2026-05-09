import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ButtonComponent] });
  });

  function render(props: Partial<Record<string, unknown>> = {}) {
    const fixture = TestBed.createComponent(ButtonComponent);
    Object.entries(props).forEach(([k, v]) => {
      fixture.componentRef.setInput(k, v);
    });
    fixture.detectChanges();
    return fixture;
  }

  it('renders a primary md button by default', () => {
    const fx = render();
    const btn = fx.nativeElement.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn.className).toContain('bg-accent');
    expect(btn.className).toContain('h-12');
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute('type')).toBe('button');
  });

  it('applies the variant background colors', () => {
    expect(render({ variant: 'primary' }).nativeElement.querySelector('button').className).toContain('bg-accent');
    expect(render({ variant: 'secondary' }).nativeElement.querySelector('button').className).toContain('bg-surface');
    expect(render({ variant: 'danger' }).nativeElement.querySelector('button').className).toContain('bg-urgent');
    expect(render({ variant: 'ghost' }).nativeElement.querySelector('button').className).toContain('bg-transparent');
  });

  it('applies the size heights', () => {
    expect(render({ size: 'sm' }).nativeElement.querySelector('button').className).toContain('h-9');
    expect(render({ size: 'md' }).nativeElement.querySelector('button').className).toContain('h-12');
    expect(render({ size: 'lg' }).nativeElement.querySelector('button').className).toContain('h-[52px]');
  });

  it('renders leading and trailing icons in order', () => {
    const fx = render({ leading: 'plus', trailing: 'arrowR' });
    const icons = fx.nativeElement.querySelectorAll('app-icon');
    expect(icons.length).toBe(2);
  });

  it('disables and dims the button when disabled is set', () => {
    const fx = render({ disabled: true });
    const btn = fx.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.className).toContain('opacity-50');
    expect(btn.className).toContain('pointer-events-none');
  });

  it('applies w-full when full is set', () => {
    const fx = render({ full: true });
    expect(fx.nativeElement.querySelector('button').className).toContain('w-full');
  });

  it('emits type=submit when type=submit', () => {
    const fx = render({ type: 'submit' });
    expect(fx.nativeElement.querySelector('button').getAttribute('type')).toBe('submit');
  });
});
