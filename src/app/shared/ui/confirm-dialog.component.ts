import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ButtonComponent } from './button.component';
import { IconComponent } from './icon.component';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [ButtonComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-4 p-6 bg-surface text-ink">
      <div
        class="w-12 h-12 rounded-md bg-urgent-soft text-urgent flex items-center justify-center"
        aria-hidden="true"
      >
        <app-icon name="trash" [size]="22" [stroke]="2" />
      </div>
      <div>
        <h2 class="m-0 mb-2 text-[19px] font-bold text-ink tracking-tight">
          {{ data.title }}
        </h2>
        <p class="m-0 text-[14px] text-ink-muted leading-relaxed">
          {{ data.message }}
        </p>
      </div>
      <div class="flex gap-2.5 mt-1">
        <app-button variant="secondary" full="true" (click)="cancel()">
          {{ data.cancelLabel ?? 'Cancel' }}
        </app-button>
        <app-button variant="danger" full="true" (click)="confirm()">
          {{ data.confirmLabel ?? 'Confirm' }}
        </app-button>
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
