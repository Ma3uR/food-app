import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  Input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SuggestionsService } from './suggestions.service';
import { InventoryService } from '../inventory/inventory.service';

@Component({
  selector: 'app-recipe-detail',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-4 py-3">
      <a routerLink="/suggestions" class="text-sm text-slate-600">← Back</a>
    </div>
    @let r = recipe();
    @if (r) {
      <article class="px-4 pb-32">
        <img
          [src]="r.image"
          [alt]="r.title"
          class="h-48 w-full rounded-lg object-cover"
        />
        <h1 class="mt-4 text-2xl font-semibold text-slate-900">{{ r.title }}</h1>
        @if (r.reasoning) {
          <p class="mt-1 text-sm italic text-slate-600">{{ r.reasoning }}</p>
        }

        <h2 class="mt-6 text-base font-semibold">Ingredients you have</h2>
        <ul class="mt-2 flex flex-col gap-1 text-sm text-slate-700">
          @for (ing of r.usedIngredients; track ing.id) {
            <li>· {{ ing.original }}</li>
          }
        </ul>

        @if (r.missedIngredients.length > 0) {
          <h2 class="mt-6 text-base font-semibold text-slate-900">
            You'll also need
          </h2>
          <ul class="mt-2 flex flex-col gap-1 text-sm text-slate-700">
            @for (ing of r.missedIngredients; track ing.id) {
              <li class="text-amber-700">· {{ ing.original }}</li>
            }
          </ul>
        }

        <a
          [href]="spoonacularUrl(r.id)"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-8 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          View full recipe on Spoonacular
        </a>

        <button
          type="button"
          (click)="markCooked()"
          [disabled]="cooking()"
          class="mt-3 ml-3 inline-block rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-900 disabled:bg-slate-100"
        >
          {{ cooking() ? 'Updating fridge…' : 'I cooked this' }}
        </button>
        @if (cookFeedback()) {
          <p class="mt-2 text-sm text-slate-600" role="status">
            {{ cookFeedback() }}
          </p>
        }
      </article>
    } @else {
      <p class="px-4 py-8 text-sm text-slate-600">Recipe not found.</p>
    }
  `,
})
export class RecipeDetailComponent {
  private readonly suggestions = inject(SuggestionsService);
  private readonly inventory = inject(InventoryService);

  @Input() id?: string;

  protected readonly cooking = computed(() => false);
  private readonly cookFeedbackSig = computed<string | null>(() => null);
  protected readonly cookFeedback = this.cookFeedbackSig;

  readonly recipe = computed(() => {
    const target = Number(this.id);
    return this.suggestions.ranked().find((r) => r.id === target) ?? null;
  });

  protected spoonacularUrl(id: number): string {
    return `https://spoonacular.com/recipes/-${id}`;
  }

  async markCooked(): Promise<void> {
    const r = this.recipe();
    if (!r) return;
    const items = this.inventory.items();
    const matches = r.usedIngredients
      .map((u) => items.find((it) => it.name.toLowerCase() === u.name.toLowerCase()))
      .filter((it): it is NonNullable<typeof it> => Boolean(it));
    if (matches.length === 0) {
      // Ambiguous match — leave inventory alone, surface guidance to the user.
      window.alert(
        'Could not match recipe ingredients to fridge items. Update quantities manually.',
      );
      return;
    }
    for (const match of matches) {
      const next = Math.max(0, match.quantity - 1);
      await this.inventory.update(match.id, { quantity: next });
    }
  }
}
