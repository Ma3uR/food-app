import {
  ChangeDetectionStrategy,
  Component,
  Input,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-section-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-baseline justify-between px-1 mb-2">
      <div class="text-[11px] font-bold tracking-[0.08em] uppercase text-ink-muted">
        <ng-content />
        @if (countValue() !== null) {
          <span class="ml-1.5 font-semibold text-ink-subtle">{{ countValue() }}</span>
        }
      </div>
      <ng-content select="[slot=action]" />
    </div>
  `,
})
export class SectionLabelComponent {
  private readonly countSig = signal<number | null>(null);
  @Input() set count(v: number | null) {
    this.countSig.set(v);
  }
  readonly countValue = this.countSig.asReadonly();
}
