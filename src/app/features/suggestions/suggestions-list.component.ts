import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  computed,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SuggestionsService } from './suggestions.service';
import { InventoryService } from '../inventory/inventory.service';
import { ExpiringSoonPipe } from '../../shared/pipes/expiring-soon.pipe';

@Component({
  selector: 'app-suggestions-list',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex items-center justify-between px-4 py-3">
      <h1 class="text-2xl font-semibold text-slate-900">Suggestions</h1>
      <button
        type="button"
        (click)="refresh()"
        class="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white"
      >
        Refresh
      </button>
    </header>

    @let s = suggestions.value();
    @switch (s.kind) {
      @case ('loading') {
        <ul class="flex flex-col gap-3 px-4">
          @for (i of [0, 1, 2]; track i) {
            <li class="h-24 animate-pulse rounded-lg bg-slate-200"></li>
          }
        </ul>
      }
      @case ('empty-inventory') {
        <div class="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <p class="text-base text-slate-700">
            Your fridge is empty. Add a few items first.
          </p>
          <a
            routerLink="/inventory"
            class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          >
            Open fridge
          </a>
        </div>
      }
      @case ('no-candidates') {
        <p class="px-4 py-12 text-center text-sm text-slate-600">
          We couldn't match any recipes to your fridge. Try adding more ingredients.
        </p>
      }
      @case ('error') {
        <div class="mx-4 my-6 rounded-lg border border-red-200 bg-red-50 p-4">
          <p class="text-sm font-medium text-red-700">{{ s.message }}</p>
          <button
            type="button"
            (click)="refresh()"
            class="mt-3 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Retry
          </button>
        </div>
      }
      @case ('ok') {
        @if (suggestions.degraded()) {
          <p
            class="mx-4 mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"
            role="status"
          >
            AI ranking unavailable — showing best matches by ingredient overlap.
          </p>
        }
        <ul class="flex flex-col gap-3 px-4">
          @for (recipe of suggestions.ranked(); track recipe.id) {
            <li>
              <a
                [routerLink]="['/suggestions', recipe.id]"
                class="flex gap-3 rounded-lg border border-slate-200 p-3 active:bg-slate-50"
              >
                <img
                  [src]="recipe.image"
                  [alt]="recipe.title"
                  class="h-20 w-20 flex-shrink-0 rounded-md object-cover"
                  loading="lazy"
                />
                <div class="flex flex-col gap-1">
                  <h2 class="font-medium text-slate-900">{{ recipe.title }}</h2>
                  <p class="text-xs text-slate-600">
                    {{ recipe.usedIngredientCount }} from your fridge ·
                    {{ recipe.missedIngredientCount }} to buy
                  </p>
                  @if (recipe.reasoning) {
                    <p class="text-xs italic text-slate-500">
                      {{ recipe.reasoning }}
                    </p>
                  }
                  <div class="mt-1 flex flex-wrap gap-1">
                    @for (
                      ing of recipe.usedIngredients;
                      track ing.id;
                      let i = $index
                    ) {
                      @if (expiringNamesSet().has(lowercase(ing.name))) {
                        <span
                          class="rounded-full bg-urgent px-2 py-0.5 text-[10px] font-medium text-white"
                        >
                          uses {{ ing.name }}
                        </span>
                      }
                    }
                  </div>
                </div>
              </a>
            </li>
          }
        </ul>
      }
    }
  `,
})
export class SuggestionsListComponent implements OnInit {
  readonly suggestions = inject(SuggestionsService);
  private readonly inventory = inject(InventoryService);
  private readonly expirePipe = new ExpiringSoonPipe();

  protected readonly expiringNamesSet = computed(() => {
    const names = new Set<string>();
    for (const item of this.inventory.items()) {
      if (this.expirePipe.transform(item.expires_at) !== 'ok') {
        names.add(item.name.toLowerCase());
      }
    }
    return names;
  });

  ngOnInit(): void {
    void this.suggestions.refresh();
  }

  protected lowercase(value: string): string {
    return value.toLowerCase();
  }

  refresh(): void {
    void this.suggestions.refresh();
  }
}
