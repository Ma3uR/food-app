import {
  ChangeDetectionStrategy,
  Component,
  Input,
  TemplateRef,
  computed,
  forwardRef,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';

let nextId = 0;

@Component({
  selector: 'app-input-field',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputFieldComponent),
      multi: true,
    },
  ],
  template: `
    <label class="block">
      @if (labelText()) {
        <div class="mb-2 text-caption text-ink-muted font-medium" [attr.for]="inputId">
          {{ labelText() }}
        </div>
      }
      <div [class]="wrapperClasses()">
        <input
          [id]="inputId"
          [type]="typeAttr()"
          [placeholder]="placeholderText()"
          [value]="value()"
          [disabled]="isDisabled()"
          [readonly]="isReadonly()"
          [attr.autocomplete]="autocompleteAttr()"
          [attr.inputmode]="inputmodeAttr()"
          [attr.aria-invalid]="!!errorText() || null"
          [attr.aria-describedby]="describedBy()"
          (input)="onInput($event)"
          (focus)="onFocus()"
          (blur)="onBlur()"
          class="flex-1 bg-transparent border-0 outline-none text-[15px] text-ink placeholder:text-ink-subtle"
        />
        @if (trailingTpl()) {
          <ng-container *ngTemplateOutlet="trailingTpl()!" />
        }
      </div>
      @if (errorText() || hintText()) {
        <div [id]="hintId" [class]="messageClasses()">
          {{ errorText() || hintText() }}
        </div>
      }
    </label>
  `,
})
export class InputFieldComponent implements ControlValueAccessor {
  protected readonly inputId = `app-input-${++nextId}`;
  protected readonly hintId = `${this.inputId}-hint`;

  private readonly labelSig = signal<string | null>(null);
  private readonly placeholderSig = signal<string>('');
  private readonly typeSig = signal<string>('text');
  private readonly hintSig = signal<string | null>(null);
  private readonly errorSig = signal<string | null>(null);
  private readonly autocompleteSig = signal<string | null>(null);
  private readonly inputmodeSig = signal<string | null>(null);
  private readonly trailingSig = signal<TemplateRef<unknown> | null>(null);
  private readonly readonlySig = signal(false);

  private readonly valueSig = signal<string>('');
  private readonly disabledSig = signal(false);
  private readonly focusedSig = signal(false);

  @Input() set label(v: string | null) {
    this.labelSig.set(v);
  }
  @Input() set placeholder(v: string) {
    this.placeholderSig.set(v);
  }
  @Input() set type(v: string) {
    this.typeSig.set(v);
  }
  @Input() set hint(v: string | null) {
    this.hintSig.set(v);
  }
  @Input() set error(v: string | null) {
    this.errorSig.set(v);
  }
  @Input() set autocomplete(v: string | null) {
    this.autocompleteSig.set(v);
  }
  @Input() set inputmode(v: string | null) {
    this.inputmodeSig.set(v);
  }
  @Input() set trailing(v: TemplateRef<unknown> | null) {
    this.trailingSig.set(v);
  }
  @Input() set readonly(v: boolean | string) {
    this.readonlySig.set(v === '' || v === true);
  }

  readonly labelText = this.labelSig.asReadonly();
  readonly placeholderText = this.placeholderSig.asReadonly();
  readonly typeAttr = this.typeSig.asReadonly();
  readonly hintText = this.hintSig.asReadonly();
  readonly errorText = this.errorSig.asReadonly();
  readonly autocompleteAttr = this.autocompleteSig.asReadonly();
  readonly inputmodeAttr = this.inputmodeSig.asReadonly();
  readonly trailingTpl = this.trailingSig.asReadonly();
  readonly value = this.valueSig.asReadonly();
  readonly isDisabled = this.disabledSig.asReadonly();
  readonly isReadonly = this.readonlySig.asReadonly();

  protected readonly wrapperClasses = computed(() => {
    const base = [
      'flex',
      'items-center',
      'gap-2',
      'h-12',
      'px-4',
      'rounded-md',
      'bg-surface',
      'border-[1.5px]',
      'transition-shadow',
      'transition-colors',
      'duration-150',
    ];
    const error = this.errorSig();
    const focused = this.focusedSig();
    if (error) {
      base.push('border-urgent');
    } else if (focused) {
      base.push('border-accent', 'shadow-focus');
    } else {
      base.push('border-hairline-strong');
    }
    return base.join(' ');
  });

  protected readonly messageClasses = computed(() =>
    this.errorSig()
      ? 'mt-2 text-[12px] text-urgent'
      : 'mt-2 text-[12px] text-ink-subtle',
  );

  protected describedBy(): string | null {
    return this.errorSig() || this.hintSig() ? this.hintId : null;
  }

  protected onInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.valueSig.set(v);
    this.onChange(v);
  }

  protected onFocus(): void {
    this.focusedSig.set(true);
  }

  protected onBlur(): void {
    this.focusedSig.set(false);
    this.onTouched();
  }

  // ───── ControlValueAccessor ──────────────────────────────────────
  private onChange: (v: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(v: unknown): void {
    this.valueSig.set(v == null ? '' : String(v));
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabledSig.set(isDisabled);
  }
}
