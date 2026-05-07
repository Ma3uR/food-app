import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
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

interface ItemForm {
  name: FormControl<string>;
  quantity: FormControl<number>;
  unit: FormControl<string>;
  expires_at: FormControl<string>;
}

export interface InventoryItemFormData {
  prefill?: Partial<FridgeItem>;
  existingId?: string;
}

@Component({
  selector: 'app-inventory-item-form',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      [formGroup]="form"
      (ngSubmit)="submit()"
      class="flex flex-col gap-4 p-6"
      novalidate
    >
      <h2 class="text-lg font-semibold text-slate-900">
        {{ data.existingId ? 'Edit item' : 'Add to fridge' }}
      </h2>

      <label class="flex flex-col gap-1 text-sm">
        <span class="font-medium text-slate-700">Name</span>
        <input
          type="text"
          formControlName="name"
          class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
          required
        />
      </label>

      <div class="grid grid-cols-2 gap-3">
        <label class="flex flex-col gap-1 text-sm">
          <span class="font-medium text-slate-700">Quantity</span>
          <input
            type="number"
            formControlName="quantity"
            min="0"
            step="0.5"
            class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
          />
        </label>

        <label class="flex flex-col gap-1 text-sm">
          <span class="font-medium text-slate-700">Unit</span>
          <input
            type="text"
            formControlName="unit"
            placeholder="e.g. kg, pcs"
            class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
          />
        </label>
      </div>

      <label class="flex flex-col gap-1 text-sm">
        <span class="font-medium text-slate-700">Expires</span>
        <input
          type="date"
          formControlName="expires_at"
          class="rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
        />
      </label>

      @if (errorMessage()) {
        <p class="text-sm text-red-600" role="alert">{{ errorMessage() }}</p>
      }

      <div class="mt-2 flex gap-3">
        <button
          type="button"
          (click)="cancel()"
          class="flex-1 rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          [disabled]="form.invalid || pending()"
          class="flex-1 rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:bg-slate-400"
        >
          {{ pending() ? 'Saving…' : 'Save' }}
        </button>
      </div>
    </form>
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
      quantity: value.quantity,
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
