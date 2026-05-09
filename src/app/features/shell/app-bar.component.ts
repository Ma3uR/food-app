import {
  ChangeDetectionStrategy,
  Component,
  Input,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-app-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header
      class="h-14 px-2 pl-4 flex items-center justify-between bg-bg border-b border-hairline shrink-0"
    >
      <div class="flex items-center gap-2 flex-1 min-w-0">
        <ng-content select="[slot=leading]" />
        <div class="min-w-0">
          <div
            class="text-[17px] font-bold text-ink tracking-tight truncate"
            role="heading"
            aria-level="1"
          >
            {{ titleText() }}
          </div>
          @if (subtitleText()) {
            <div class="text-[12px] text-ink-muted mt-0.5 truncate">
              {{ subtitleText() }}
            </div>
          }
        </div>
      </div>
      <div class="flex items-center gap-1">
        <ng-content select="[slot=trailing]" />
      </div>
    </header>
  `,
})
export class AppBarComponent {
  private readonly titleSig = signal('');
  private readonly subtitleSig = signal<string | null>(null);

  @Input({ required: true }) set title(v: string) {
    this.titleSig.set(v);
  }
  @Input() set subtitle(v: string | null) {
    this.subtitleSig.set(v);
  }

  readonly titleText = this.titleSig.asReadonly();
  readonly subtitleText = this.subtitleSig.asReadonly();
}
