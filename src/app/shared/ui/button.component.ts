import {
  ChangeDetectionStrategy,
  Component,
  Input,
  computed,
  signal,
} from '@angular/core';
import { IconComponent } from './icon.component';
import type { IconName } from './icon.paths';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-button',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      [type]="typeAttr()"
      [disabled]="isDisabled()"
      [class]="classes()"
      [attr.aria-label]="ariaLabelText()"
    >
      @if (leadingIcon()) {
        <app-icon [name]="leadingIcon()!" [size]="iconSize()" [stroke]="2" />
      }
      <span class="truncate"><ng-content /></span>
      @if (trailingIcon()) {
        <app-icon [name]="trailingIcon()!" [size]="iconSize()" [stroke]="2" />
      }
    </button>
  `,
})
export class ButtonComponent {
  private readonly variantSig = signal<ButtonVariant>('primary');
  private readonly sizeSig = signal<ButtonSize>('md');
  private readonly leadingSig = signal<IconName | null>(null);
  private readonly trailingSig = signal<IconName | null>(null);
  private readonly fullSig = signal(false);
  private readonly disabledSig = signal(false);
  private readonly typeSig = signal<'button' | 'submit'>('button');
  private readonly ariaLabelSig = signal<string | null>(null);

  @Input() set variant(v: ButtonVariant) {
    this.variantSig.set(v);
  }
  @Input() set size(v: ButtonSize) {
    this.sizeSig.set(v);
  }
  @Input() set leading(v: IconName | null) {
    this.leadingSig.set(v);
  }
  @Input() set trailing(v: IconName | null) {
    this.trailingSig.set(v);
  }
  @Input() set full(v: boolean | string) {
    this.fullSig.set(v === '' || v === true);
  }
  @Input() set disabled(v: boolean | string) {
    this.disabledSig.set(v === '' || v === true);
  }
  @Input() set type(v: 'button' | 'submit') {
    this.typeSig.set(v);
  }
  @Input() set ariaLabel(v: string | null) {
    this.ariaLabelSig.set(v);
  }

  readonly leadingIcon = this.leadingSig.asReadonly();
  readonly trailingIcon = this.trailingSig.asReadonly();
  readonly isDisabled = this.disabledSig.asReadonly();
  readonly typeAttr = this.typeSig.asReadonly();
  readonly ariaLabelText = this.ariaLabelSig.asReadonly();

  protected readonly iconSize = computed(() =>
    this.sizeSig() === 'sm' ? 14 : 18,
  );

  protected readonly classes = computed(() => {
    const base = [
      'inline-flex',
      'items-center',
      'justify-center',
      'gap-2',
      'rounded-md',
      'font-semibold',
      'tracking-tight',
      'transition-colors',
      'duration-150',
      'whitespace-nowrap',
      'select-none',
    ];
    const sizes: Record<ButtonSize, string[]> = {
      sm: ['h-9', 'px-4', 'text-caption'],
      md: ['h-12', 'px-5', 'text-[15px]'],
      lg: ['h-[52px]', 'px-6', 'text-body'],
    };
    const variants: Record<ButtonVariant, string[]> = {
      primary: [
        'bg-accent',
        'text-white',
        'border',
        'border-transparent',
        'hover:bg-accent-deep',
        'active:bg-accent-deep',
      ],
      secondary: [
        'bg-surface',
        'text-ink',
        'border',
        'border-hairline-strong',
        'hover:bg-surface-alt',
      ],
      danger: [
        'bg-urgent',
        'text-white',
        'border',
        'border-transparent',
        'hover:bg-error',
      ],
      ghost: [
        'bg-transparent',
        'text-ink',
        'border',
        'border-transparent',
        'hover:bg-surface-alt',
      ],
    };
    const stateClasses = this.disabledSig()
      ? ['opacity-50', 'pointer-events-none', 'cursor-not-allowed']
      : ['cursor-pointer'];
    const widthClasses = this.fullSig() ? ['w-full'] : [];
    return [
      ...base,
      ...sizes[this.sizeSig()],
      ...variants[this.variantSig()],
      ...widthClasses,
      ...stateClasses,
    ].join(' ');
  });
}
