import {
  ChangeDetectionStrategy,
  Component,
  Input,
  computed,
  signal,
} from '@angular/core';

export type SkeletonRadius = 'sm' | 'md' | 'lg' | 'xl' | 'pill' | 'none';

@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="classes()" [style.width]="widthValue()" [style.height]="heightValue()"></div>
  `,
})
export class SkeletonComponent {
  private readonly widthSig = signal<string>('100%');
  private readonly heightSig = signal<string>('16px');
  private readonly roundedSig = signal<SkeletonRadius>('sm');

  @Input() set width(v: string | number) {
    this.widthSig.set(typeof v === 'number' ? `${v}px` : v);
  }
  @Input() set height(v: string | number) {
    this.heightSig.set(typeof v === 'number' ? `${v}px` : v);
  }
  @Input() set rounded(v: SkeletonRadius) {
    this.roundedSig.set(v);
  }

  readonly widthValue = this.widthSig.asReadonly();
  readonly heightValue = this.heightSig.asReadonly();

  protected readonly classes = computed(() => {
    const radii: Record<SkeletonRadius, string> = {
      none: 'rounded-none',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      pill: 'rounded-pill',
    };
    return [
      'block',
      radii[this.roundedSig()],
      // Custom gradient pulse — keyframe declared in styles.scss.
      'bg-gradient-to-r',
      'from-[#ECE7DA]',
      'via-[#F3EFE3]',
      'to-[#ECE7DA]',
      '[background-size:200%_100%]',
      '[animation:skel_1.6s_ease-in-out_infinite]',
    ].join(' ');
  });
}
