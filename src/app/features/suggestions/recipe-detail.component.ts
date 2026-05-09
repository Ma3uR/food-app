import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  Input,
} from '@angular/core';
import {
  SuggestionsService,
  SpoonacularIngredient,
} from './suggestions.service';
import { InventoryService } from '../inventory/inventory.service';
import { ExpiringSoonPipe } from '../../shared/pipes/expiring-soon.pipe';
import { AppBarComponent } from '../shell/app-bar.component';
import { IconBtnComponent } from '../shell/icon-btn.component';
import { ButtonComponent } from '../../shared/ui/button.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { SectionLabelComponent } from '../../shared/ui/section-label.component';

@Component({
  selector: 'app-recipe-detail',
  imports: [
    AppBarComponent,
    IconBtnComponent,
    ButtonComponent,
    BadgeComponent,
    IconComponent,
    SectionLabelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-app-bar title="">
      <ng-container slot="leading">
        <app-icon-btn name="chevL" ariaLabel="Back" link="/suggestions" />
      </ng-container>
    </app-app-bar>

    @let r = recipe();
    @if (r) {
      <div class="flex-1 overflow-auto pb-28">
        <img
          [src]="r.image"
          [alt]="r.title"
          class="w-full h-56 object-cover bg-surface-alt"
          loading="eager"
        />
        <div class="px-5 pt-4 flex flex-col gap-5">
          <div>
            <div class="flex flex-wrap gap-1.5 mb-2.5">
              @for (chip of expiringChips(); track chip) {
                <app-badge tone="urgent" size="sm" leading="flame">uses {{ chip }}</app-badge>
              }
            </div>
            <h1
              class="m-0 text-[26px] font-bold text-ink tracking-tight leading-tight"
            >
              {{ r.title }}
            </h1>
          </div>

          @if (r.reasoning && r.score !== null) {
            <div
              class="flex items-start gap-2.5 px-4 py-3.5 rounded-lg bg-accent-soft border border-[#DCDFC2] text-accent-deep text-[14px] leading-relaxed"
            >
              <app-icon name="sparkle" [size]="18" [stroke]="2" color="#566532" />
              <div>{{ r.reasoning }}</div>
            </div>
          }

          <div>
            <app-section-label [count]="have().length">Ingredients you have</app-section-label>
            <ul class="m-0 p-0 list-none flex flex-col">
              @for (ing of have(); track ing.id) {
                <li
                  class="flex items-center gap-2.5 py-2.5 px-1 text-[14px] text-ink border-b border-hairline"
                >
                  <app-icon name="check" [size]="16" [stroke]="2.5" color="#059669" />
                  {{ ing.original }}
                </li>
              }
            </ul>
          </div>

          @if (need().length > 0) {
            <div>
              <app-section-label [count]="need().length">You'll also need</app-section-label>
              <ul class="m-0 p-0 list-none flex flex-col">
                @for (ing of need(); track ing.id) {
                  <li
                    class="flex items-center gap-2.5 py-2.5 px-1 text-[14px] text-ink border-b border-hairline"
                  >
                    <app-icon name="cart" [size]="16" [stroke]="2" color="#D97706" />
                    {{ ing.original }}
                  </li>
                }
              </ul>
            </div>
          }

          <div class="flex flex-col gap-2.5 mt-2">
            <a
              [href]="spoonacularUrl(r.id)"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 h-[52px] px-6 rounded-md bg-accent text-white font-semibold text-body no-underline hover:bg-accent-deep"
            >
              View full recipe on Spoonacular
              <app-icon name="arrowR" [size]="18" [stroke]="2" />
            </a>
            <app-button
              variant="secondary"
              full="true"
              size="lg"
              leading="check"
              [disabled]="cooking()"
              (click)="markCooked()"
            >
              {{ cooking() ? 'Updating fridge…' : 'I cooked this' }}
            </app-button>
            @if (cookFeedback()) {
              <p class="m-0 mt-2 text-[13px] text-ink-muted" role="status">
                {{ cookFeedback() }}
              </p>
            }
          </div>
        </div>
      </div>
    } @else {
      <p class="px-4 py-8 text-[14px] text-ink-muted">Recipe not found.</p>
    }
  `,
})
export class RecipeDetailComponent {
  private readonly suggestions = inject(SuggestionsService);
  private readonly inventory = inject(InventoryService);
  private readonly expirePipe = new ExpiringSoonPipe();

  @Input() id?: string;

  protected readonly cooking = computed(() => false);
  protected readonly cookFeedback = computed<string | null>(() => null);

  readonly recipe = computed(() => {
    const target = Number(this.id);
    return this.suggestions.ranked().find((r) => r.id === target) ?? null;
  });

  protected readonly have = computed<SpoonacularIngredient[]>(
    () => this.recipe()?.usedIngredients ?? [],
  );
  protected readonly need = computed<SpoonacularIngredient[]>(
    () => this.recipe()?.missedIngredients ?? [],
  );

  protected readonly expiringChips = computed<string[]>(() => {
    const r = this.recipe();
    if (!r) return [];
    const expiringSet = new Set<string>();
    for (const item of this.inventory.items()) {
      if (this.expirePipe.transform(item.expires_at) !== 'ok') {
        expiringSet.add(item.name.toLowerCase());
      }
    }
    const chips = new Set<string>();
    for (const ing of r.usedIngredients ?? []) {
      const lower = ing.name.toLowerCase();
      for (const expName of expiringSet) {
        if (lower.includes(expName) || expName.includes(lower)) {
          chips.add(ing.name);
          break;
        }
      }
    }
    return [...chips];
  });

  protected spoonacularUrl(id: number): string {
    return `https://spoonacular.com/recipes/-${id}`;
  }

  async markCooked(): Promise<void> {
    const r = this.recipe();
    if (!r) return;
    const items = this.inventory.items();
    const matches = r.usedIngredients
      .map((u) =>
        items.find((it) => it.name.toLowerCase() === u.name.toLowerCase()),
      )
      .filter((it): it is NonNullable<typeof it> => Boolean(it));
    if (matches.length === 0) {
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
