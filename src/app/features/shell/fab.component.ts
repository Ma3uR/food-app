import {
  ChangeDetectionStrategy,
  Component,
  Input,
  computed,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';
import type { IconName } from '../../shared/ui/icon.paths';

@Component({
  selector: 'app-fab',
  imports: [IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (linkTarget()) {
      <a
        [routerLink]="linkTarget()"
        [attr.aria-label]="ariaLabelText()"
        [class]="classes()"
        style="padding-bottom: env(safe-area-inset-bottom, 0)"
      >
        <app-icon [name]="iconName()" [size]="22" [stroke]="2" />
        @if (isExtended()) {
          <span>{{ labelText() }}</span>
        }
      </a>
    } @else {
      <button
        type="button"
        [attr.aria-label]="ariaLabelText()"
        [class]="classes()"
      >
        <app-icon [name]="iconName()" [size]="22" [stroke]="2" />
        @if (isExtended()) {
          <span>{{ labelText() }}</span>
        }
      </button>
    }
  `,
})
export class FabComponent {
  private readonly iconSig = signal<IconName>('scan');
  private readonly labelSig = signal('Scan');
  private readonly extendedSig = signal(true);
  private readonly linkSig = signal<string | unknown[] | null>(null);

  @Input() set icon(v: IconName) {
    this.iconSig.set(v);
  }
  @Input() set label(v: string) {
    this.labelSig.set(v);
  }
  @Input() set extended(v: boolean | string) {
    this.extendedSig.set(v === '' || v === true);
  }
  @Input() set link(v: string | unknown[] | null) {
    this.linkSig.set(v);
  }
  @Input() set ariaLabel(v: string) {
    this.labelSig.set(v);
  }

  readonly iconName = this.iconSig.asReadonly();
  readonly labelText = this.labelSig.asReadonly();
  readonly isExtended = this.extendedSig.asReadonly();
  readonly linkTarget = this.linkSig.asReadonly();
  readonly ariaLabelText = this.labelSig.asReadonly();

  protected readonly classes = computed(() => {
    const base = [
      'fixed',
      'right-4',
      'bottom-24',
      'z-20',
      'h-14',
      'inline-flex',
      'items-center',
      'gap-2.5',
      'rounded-pill',
      'border-0',
      'bg-accent',
      'text-white',
      'shadow-fab',
      'font-semibold',
      'text-[15px]',
      'tracking-tight',
      'cursor-pointer',
      'no-underline',
      'transition-colors',
      'duration-150',
      'hover:bg-accent-deep',
    ];
    return this.extendedSig() ? [...base, 'pl-5', 'pr-6'] : [...base, 'w-14', 'justify-center'];
  });
}
