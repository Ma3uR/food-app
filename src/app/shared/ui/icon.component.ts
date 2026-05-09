import {
  ChangeDetectionStrategy,
  Component,
  Input,
  computed,
  signal,
} from '@angular/core';
import { ICON_PATHS, IconName, SVGElementSpec } from './icon.paths';

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.width]="sizePx()"
      [attr.height]="sizePx()"
      viewBox="0 0 24 24"
      [attr.aria-hidden]="ariaHidden() ? true : null"
      [attr.role]="ariaHidden() ? null : 'img'"
      [attr.aria-label]="ariaHidden() ? null : (labelText() || nameForLabel())"
      style="display: block; flex-shrink: 0"
    >
      @for (el of paths(); track $index) {
        @switch (el.tag) {
          @case ('path') {
            <path
              [attr.d]="el.attrs['d']"
              [attr.fill]="resolveFill(el)"
              [attr.stroke]="resolveStroke(el)"
              [attr.stroke-width]="resolveStrokeWidth(el)"
              [attr.stroke-linecap]="resolveLinecap(el)"
              [attr.stroke-linejoin]="resolveLinejoin(el)"
            />
          }
          @case ('circle') {
            <circle
              [attr.cx]="el.attrs['cx']"
              [attr.cy]="el.attrs['cy']"
              [attr.r]="el.attrs['r']"
              [attr.fill]="resolveFill(el)"
              [attr.stroke]="resolveStroke(el)"
              [attr.stroke-width]="resolveStrokeWidth(el)"
              [attr.stroke-linecap]="resolveLinecap(el)"
              [attr.stroke-linejoin]="resolveLinejoin(el)"
            />
          }
          @case ('rect') {
            <rect
              [attr.x]="el.attrs['x']"
              [attr.y]="el.attrs['y']"
              [attr.width]="el.attrs['width']"
              [attr.height]="el.attrs['height']"
              [attr.rx]="el.attrs['rx']"
              [attr.fill]="resolveFill(el)"
              [attr.stroke]="resolveStroke(el)"
              [attr.stroke-width]="resolveStrokeWidth(el)"
              [attr.stroke-linecap]="resolveLinecap(el)"
              [attr.stroke-linejoin]="resolveLinejoin(el)"
            />
          }
        }
      }
    </svg>
  `,
})
export class IconComponent {
  private readonly nameSig = signal<IconName | null>(null);
  private readonly sizeSig = signal(24);
  private readonly strokeSig = signal(1.75);
  private readonly labelSig = signal<string | null>(null);
  private readonly hiddenSig = signal(true);

  @Input({ required: true }) set name(v: IconName) {
    this.nameSig.set(v);
  }
  @Input() set size(v: number) {
    this.sizeSig.set(v);
  }
  @Input() set stroke(v: number) {
    this.strokeSig.set(v);
  }
  @Input() set label(v: string | null) {
    this.labelSig.set(v);
    this.hiddenSig.set(v === null);
  }

  readonly sizePx = this.sizeSig.asReadonly();
  readonly labelText = this.labelSig.asReadonly();
  readonly ariaHidden = this.hiddenSig.asReadonly();
  readonly paths = computed<SVGElementSpec[]>(() => {
    const n = this.nameSig();
    if (!n) return [];
    return ICON_PATHS[n] ?? [];
  });

  protected resolveFill(el: SVGElementSpec): string {
    if (el.raw) return (el.attrs['fill'] as string | undefined) ?? 'none';
    return 'none';
  }

  protected resolveStroke(el: SVGElementSpec): string {
    if (el.raw) return (el.attrs['stroke'] as string | undefined) ?? 'currentColor';
    return 'currentColor';
  }

  protected resolveStrokeWidth(el: SVGElementSpec): number | string {
    if (el.raw && el.attrs['stroke'] === 'none') return 0;
    return this.strokeSig();
  }

  protected resolveLinecap(el: SVGElementSpec): string | null {
    if (el.raw && el.attrs['stroke'] === 'none') return null;
    return 'round';
  }

  protected resolveLinejoin(el: SVGElementSpec): string | null {
    if (el.raw && el.attrs['stroke'] === 'none') return null;
    return 'round';
  }

  protected nameForLabel(): string {
    return this.nameSig() ?? '';
  }
}
