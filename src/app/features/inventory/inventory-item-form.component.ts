import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  MAT_BOTTOM_SHEET_DATA,
  MatBottomSheetRef,
} from '@angular/material/bottom-sheet';
import { InventoryService, FridgeItem } from './inventory.service';
import { ButtonComponent } from '../../shared/ui/button.component';
import { InputFieldComponent } from '../../shared/ui/input-field.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { IconComponent } from '../../shared/ui/icon.component';

interface ItemForm {
  name: FormControl<string>;
  quantity: FormControl<number>;
  unit: FormControl<string>;
  expires_at: FormControl<string>;
}

export interface InventoryItemFormData {
  prefill?: Partial<FridgeItem>;
  existingId?: string;
  /**
   * True when the prefill came from a successful OpenFoodFacts lookup
   * (status=1). When undefined, falls back to legacy behavior — treat
   * the form as `prefilled` if a name string is present, `manual`
   * otherwise. This keeps callers that don't pass `found` working.
   */
  found?: boolean;
}

type FormMode = 'edit' | 'prefilled' | 'manual';

@Component({
  selector: 'app-inventory-item-form',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    InputFieldComponent,
    BadgeComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col bg-surface text-ink">
      <!-- grabber -->
      <div class="flex justify-center py-2">
        <div class="w-10 h-1 rounded-full bg-hairline-strong" aria-hidden="true"></div>
      </div>

      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="flex flex-col gap-4 px-5 pt-2 pb-6"
        novalidate
      >
        <div class="flex items-baseline justify-between">
          <h2 class="m-0 text-[20px] font-bold text-ink tracking-tight">
            {{ mode() === 'edit' ? 'Edit item' : 'Add to fridge' }}
          </h2>
          @switch (mode()) {
            @case ('prefilled') {
              <app-badge tone="success" size="sm" leading="check">From scan</app-badge>
            }
            @case ('manual') {
              <app-badge tone="neutral" size="sm">Manual</app-badge>
            }
          }
        </div>

        @if (helperCopy()) {
          <p class="m-0 text-[13px] text-ink-muted">{{ helperCopy() }}</p>
        }

        @if (barcodeText()) {
          <div
            class="flex items-center gap-3 p-3 rounded-lg bg-bg border border-hairline"
          >
            @if (data.prefill?.image_url) {
              <img
                [src]="data.prefill!.image_url!"
                alt=""
                class="w-14 h-14 rounded-md object-cover bg-surface-alt shrink-0"
              />
            } @else {
              <div
                class="w-14 h-14 rounded-md bg-surface-alt flex items-center justify-center text-ink-subtle shrink-0"
                aria-hidden="true"
              >
                <app-icon name="gallery" [size]="20" />
              </div>
            }
            <div class="min-w-0">
              <div
                class="text-[11px] font-semibold text-ink-subtle uppercase tracking-[0.08em]"
              >
                Barcode
              </div>
              <div class="font-mono text-[13px] text-ink mt-0.5">
                {{ barcodeText() }}
              </div>
            </div>
          </div>
        }

        <app-input-field label="Name" placeholder="e.g. Whole milk" formControlName="name" />

        <div class="grid grid-cols-[1fr_120px] gap-2.5">
          <app-input-field
            label="Quantity"
            type="number"
            inputmode="decimal"
            formControlName="quantity"
          />
          <app-input-field label="Unit" placeholder="kg, pcs" formControlName="unit" />
        </div>

        <app-input-field
          label="Expires"
          type="date"
          formControlName="expires_at"
        />

        @if (errorMessage()) {
          <p class="m-0 text-[13px] text-urgent" role="alert">
            {{ errorMessage() }}
          </p>
        }

        <div class="flex gap-2.5 mt-3">
          <app-button variant="secondary" full="true" size="lg" (click)="cancel()">
            Cancel
          </app-button>
          <app-button
            variant="primary"
            full="true"
            size="lg"
            type="submit"
            [disabled]="form.invalid || pending()"
          >
            {{ pending() ? 'Saving…' : 'Save' }}
          </app-button>
        </div>
      </form>
    </div>
  `,
})
export class InventoryItemFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly inventory = inject(InventoryService);
  private readonly sheetRef = inject<MatBottomSheetRef<InventoryItemFormComponent>>(
    MatBottomSheetRef,
  );

  readonly pending = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly data = inject<InventoryItemFormData>(MAT_BOTTOM_SHEET_DATA);
  readonly form: FormGroup<ItemForm>;

  protected readonly mode = computed<FormMode>(() => {
    if (this.data.existingId) return 'edit';
    if (this.data.found === true) return 'prefilled';
    if (this.data.found === false) return 'manual';
    // Legacy callers that didn't set `found` — fall back to name presence.
    return this.data.prefill?.name ? 'prefilled' : 'manual';
  });

  protected readonly barcodeText = computed(
    () => this.data.prefill?.barcode ?? null,
  );

  protected readonly helperCopy = computed<string | null>(() => {
    const m = this.mode();
    if (m === 'edit') return null;
    if (m === 'prefilled') {
      return this.data.prefill?.name
        ? 'Prefilled from OpenFoodFacts. Adjust anything below.'
        : 'OpenFoodFacts found this product but no name. Add one before saving.';
    }
    // manual
    return this.data.prefill?.barcode
      ? "We didn't find this barcode. Fill in the details."
      : null;
  });

  constructor() {
    const prefill = this.data.prefill ?? {};
    this.form = this.fb.group<ItemForm>({
      name: this.fb.nonNullable.control(prefill.name ?? '', [
        Validators.required,
        Validators.maxLength(200),
      ]),
      quantity: this.fb.nonNullable.control(prefill.quantity ?? 1, [
        Validators.required,
        Validators.min(0),
      ]),
      unit: this.fb.nonNullable.control(prefill.unit ?? ''),
      expires_at: this.fb.nonNullable.control(prefill.expires_at ?? ''),
    });
  }

  cancel(): void {
    this.sheetRef.dismiss(null);
  }

  async submit(): Promise<void> {
    if (this.form.invalid || this.pending()) return;
    this.pending.set(true);
    this.errorMessage.set(null);
    const value = this.form.getRawValue();
    const payload = {
      ...(this.data.existingId ? { id: this.data.existingId } : {}),
      ...(this.data.prefill?.barcode ? { barcode: this.data.prefill.barcode } : {}),
      ...(this.data.prefill?.image_url
        ? { image_url: this.data.prefill.image_url }
        : {}),
      name: value.name.trim(),
      quantity: Number(value.quantity),
      unit: value.unit.trim() || null,
      expires_at: value.expires_at || null,
    };
    const result = this.data.existingId
      ? await this.inventory.update(this.data.existingId, payload)
      : await this.inventory.upsert(payload);
    this.pending.set(false);
    if (!result) {
      this.errorMessage.set(this.inventory.error() ?? 'Save failed');
      return;
    }
    this.sheetRef.dismiss(result);
  }
}
