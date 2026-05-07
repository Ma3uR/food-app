import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-4 p-6">
      <h2 class="text-lg font-semibold text-slate-900">{{ data.title }}</h2>
      <p class="text-sm text-slate-700">{{ data.message }}</p>
      <div class="flex justify-end gap-3">
        <button
          type="button"
          (click)="cancel()"
          class="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-900"
        >
          {{ data.cancelLabel ?? 'Cancel' }}
        </button>
        <button
          type="button"
          (click)="confirm()"
          class="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white"
        >
          {{ data.confirmLabel ?? 'Confirm' }}
        </button>
      </div>
    </div>
  `,
})
export class ConfirmDialogComponent {
  private readonly ref = inject<MatDialogRef<ConfirmDialogComponent>>(MatDialogRef);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  confirm(): void {
    this.ref.close(true);
  }
  cancel(): void {
    this.ref.close(false);
  }
}
