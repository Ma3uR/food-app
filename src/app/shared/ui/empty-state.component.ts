import {
  ChangeDetectionStrategy,
  Component,
  Input,
  signal,
} from '@angular/core';
import { IconComponent } from './icon.component';
import type { IconName } from './icon.paths';

@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center justify-center text-center gap-5 px-6 py-10">
      <div
        class="w-24 h-24 rounded-xl bg-accent-soft text-accent flex items-center justify-center"
      >
        <app-icon [name]="iconName()" [size]="44" [stroke]="1.5" />
      </div>
      <div class="max-w-[300px]">
        <h2 class="m-0 mb-1.5 text-h1 font-bold text-ink tracking-tight">{{ titleText() }}</h2>
        @if (copyText()) {
          <p class="m-0 text-[15px] text-ink-muted leading-relaxed">{{ copyText() }}</p>
        }
      </div>
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  private readonly iconSig = signal<IconName>('fridge');
  private readonly titleSig = signal<string>('');
  private readonly copySig = signal<string | null>(null);

  @Input({ required: true }) set icon(v: IconName) {
    this.iconSig.set(v);
  }
  @Input({ required: true }) set title(v: string) {
    this.titleSig.set(v);
  }
  @Input() set copy(v: string | null) {
    this.copySig.set(v);
  }

  readonly iconName = this.iconSig.asReadonly();
  readonly titleText = this.titleSig.asReadonly();
  readonly copyText = this.copySig.asReadonly();
}
