import {
  ChangeDetectionStrategy,
  Component,
  Input,
  computed,
  signal,
} from '@angular/core';
import { IconComponent } from './icon.component';
import type { IconName } from './icon.paths';

export type BadgeTone = 'urgent' | 'soon' | 'accent' | 'neutral' | 'success';
export type BadgeSize = 'sm' | 'md';

@Component({
  selector: 'app-badge',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="classes()">
      @if (hasDot()) {
        <span [class]="dotClasses()"></span>
      }
      @if (leadingIcon()) {
        <app-icon [name]="leadingIcon()!" [size]="iconSize()" [stroke]="2" />
      }
      <ng-content />
    </span>
  `,
})
export class BadgeComponent {
  private readonly toneSig = signal<BadgeTone>('urgent');
  private readonly softSig = signal(true);
  private readonly dotSig = signal(false);
  private readonly leadingSig = signal<IconName | null>(null);
  private readonly sizeSig = signal<BadgeSize>('md');

  @Input() set tone(v: BadgeTone) {
    this.toneSig.set(v);
  }
  @Input() set soft(v: boolean | string) {
    this.softSig.set(v === '' || v === true);
  }
  @Input() set dot(v: boolean | string) {
    this.dotSig.set(v === '' || v === true);
  }
  @Input() set leading(v: IconName | null) {
    this.leadingSig.set(v);
  }
  @Input() set size(v: BadgeSize) {
    this.sizeSig.set(v);
  }

  readonly leadingIcon = this.leadingSig.asReadonly();
  readonly hasDot = this.dotSig.asReadonly();

  protected readonly iconSize = computed(() => 12);

  protected readonly classes = computed(() => {
    const base = [
      'inline-flex',
      'items-center',
      'rounded-pill',
      'font-semibold',
      'whitespace-nowrap',
      'tracking-wide',
    ];
    const sizes: Record<BadgeSize, string[]> = {
      sm: ['h-5', 'px-2', 'gap-1', 'text-[11px]'],
      md: ['h-6', 'px-3', 'gap-1.5', 'text-micro'],
    };
    const tone = this.toneSig();
    const soft = this.softSig();
    const palette: Record<BadgeTone, { soft: string[]; solid: string[] }> = {
      urgent: {
        soft: ['bg-urgent-soft', 'text-urgent'],
        solid: ['bg-urgent', 'text-white'],
      },
      soon: {
        soft: ['bg-soon-soft', 'text-[#92400E]'],
        solid: ['bg-soon', 'text-white'],
      },
      accent: {
        soft: ['bg-accent-soft', 'text-accent-deep'],
        solid: ['bg-accent', 'text-white'],
      },
      neutral: {
        soft: ['bg-[#F1ECE0]', 'text-ink-muted'],
        solid: ['bg-ink', 'text-white'],
      },
      success: {
        soft: ['bg-[#D1FAE5]', 'text-success'],
        solid: ['bg-success', 'text-white'],
      },
    };
    const variant = soft ? palette[tone].soft : palette[tone].solid;
    return [...base, ...sizes[this.sizeSig()], ...variant].join(' ');
  });

  protected readonly dotClasses = computed(() => {
    const tone = this.toneSig();
    const soft = this.softSig();
    const dotPalette: Record<BadgeTone, { soft: string; solid: string }> = {
      urgent: { soft: 'bg-urgent', solid: 'bg-white' },
      soon: { soft: 'bg-[#92400E]', solid: 'bg-white' },
      accent: { soft: 'bg-accent-deep', solid: 'bg-white' },
      neutral: { soft: 'bg-ink-muted', solid: 'bg-white' },
      success: { soft: 'bg-success', solid: 'bg-white' },
    };
    const color = soft ? dotPalette[tone].soft : dotPalette[tone].solid;
    return ['inline-block', 'w-1.5', 'h-1.5', 'rounded-full', color].join(' ');
  });
}
