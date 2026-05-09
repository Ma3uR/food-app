import {
  ChangeDetectionStrategy,
  Component,
  Input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon.component';
import type { IconName } from '../../shared/ui/icon.paths';

@Component({
  selector: 'app-icon-btn',
  imports: [IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (linkTarget()) {
      <a
        [routerLink]="linkTarget()"
        [attr.aria-label]="ariaLabelText()"
        class="w-11 h-11 inline-flex items-center justify-center rounded-md text-ink hover:bg-surface-alt transition-colors duration-150"
      >
        <app-icon [name]="iconName()" [size]="22" [stroke]="2" />
      </a>
    } @else {
      <button
        type="button"
        [attr.aria-label]="ariaLabelText()"
        class="w-11 h-11 inline-flex items-center justify-center rounded-md text-ink bg-transparent border-0 cursor-pointer hover:bg-surface-alt transition-colors duration-150"
      >
        <app-icon [name]="iconName()" [size]="22" [stroke]="2" />
      </button>
    }
  `,
})
export class IconBtnComponent {
  private readonly nameSig = signal<IconName>('settings');
  private readonly labelSig = signal<string>('');
  private readonly linkSig = signal<string | unknown[] | null>(null);

  @Input({ required: true }) set name(v: IconName) {
    this.nameSig.set(v);
  }
  @Input({ required: true }) set ariaLabel(v: string) {
    this.labelSig.set(v);
  }
  @Input() set link(v: string | unknown[] | null) {
    this.linkSig.set(v);
  }

  readonly iconName = this.nameSig.asReadonly();
  readonly ariaLabelText = this.labelSig.asReadonly();
  readonly linkTarget = this.linkSig.asReadonly();
}
