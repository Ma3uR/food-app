import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  computed,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  SuggestionsService,
  RankedCandidate,
  SpoonacularIngredient,
} from './suggestions.service';
import { InventoryService } from '../inventory/inventory.service';
import { ExpiringSoonPipe } from '../../shared/pipes/expiring-soon.pipe';
import { AppBarComponent } from '../shell/app-bar.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { ButtonComponent } from '../../shared/ui/button.component';
import { BadgeComponent } from '../../shared/ui/badge.component';
import { SkeletonComponent } from '../../shared/ui/skeleton.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state.component';

@Component({
  selector: 'app-suggestions-list',
  imports: [
    RouterLink,
    AppBarComponent,
    IconComponent,
    ButtonComponent,
    BadgeComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-app-bar title="Suggestions" subtitle="Ranked by what's expiring">
      <ng-container slot="trailing">
        <button
          type="button"
          (click)="refresh()"
          aria-label="Refresh suggestions"
          class="w-11 h-11 inline-flex items-center justify-center rounded-md text-ink bg-transparent border-0 cursor-pointer hover:bg-surface-alt"
        >
          <app-icon name="refresh" [size]="22" [stroke]="2" />
        </button>
      </ng-container>
    </app-app-bar>

    <div class="flex-1 overflow-auto pb-24">
      @let s = suggestions.value();
      @switch (s.kind) {
        @case ('loading') {
          <div class="px-4 pt-4 flex flex-col gap-3">
            @for (i of [0, 1, 2]; track i) {
              <div class="bg-surface rounded-lg border border-hairline overflow-hidden">
                <app-skeleton width="100%" height="160px" rounded="none" />
                <div class="p-4 flex flex-col gap-2.5">
                  <app-skeleton width="80%" height="18px" />
                  <app-skeleton width="60%" height="12px" />
                  <app-skeleton width="100%" height="36px" rounded="md" />
                  <div class="flex gap-1.5">
                    <app-skeleton width="80px" height="20px" rounded="pill" />
                    <app-skeleton width="70px" height="20px" rounded="pill" />
                  </div>
                </div>
              </div>
            }
          </div>
        }

        @case ('empty-inventory') {
          <app-empty-state
            icon="sparkle"
            title="Add ingredients first."
            copy="Scan a few items into your fridge — we'll suggest meals that use what's about to expire."
          >
            <a
              routerLink="/inventory/scan"
              class="inline-flex items-center gap-2 h-[52px] px-6 rounded-md bg-accent text-white font-semibold text-body no-underline hover:bg-accent-deep"
            >
              <app-icon name="scan" [size]="18" [stroke]="2" />
              Scan a barcode
            </a>
          </app-empty-state>
        }

        @case ('no-candidates') {
          <app-empty-state
            icon="book"
            title="Nothing matches yet."
            copy="Try adding 2–3 staples (eggs, rice, onion). Recipes get a lot more interesting with a small base."
          >
            <app-button variant="secondary" leading="refresh" (click)="refresh()">
              Refresh suggestions
            </app-button>
          </app-empty-state>
        }

        @case ('error') {
          <div class="px-4 pt-6">
            <div
              class="p-5 rounded-lg bg-surface border border-[#FECACA] flex flex-col gap-3.5"
              role="alert"
            >
              <div class="flex items-start gap-3">
                <div
                  class="w-11 h-11 rounded-md bg-urgent-soft text-urgent flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <app-icon name="alert" [size]="22" />
                </div>
                <div class="flex-1">
                  <div class="text-[16px] font-semibold text-ink tracking-tight">
                    Couldn't load suggestions
                  </div>
                  <div class="mt-1 text-[13px] text-ink-muted leading-snug">
                    {{ s.message }}
                  </div>
                </div>
              </div>
              <app-button variant="primary" leading="refresh" (click)="refresh()">
                Try again
              </app-button>
            </div>
          </div>
        }

        @case ('ok') {
          <div class="px-4 pt-4 flex flex-col gap-3">
            @if (suggestions.degraded()) {
              <div
                class="flex items-start gap-2.5 px-4 py-3 rounded-md bg-soon-soft border border-[#FCD34D] text-[#92400E] text-[13px] leading-snug"
                role="status"
              >
                <app-icon name="info" [size]="18" />
                <div>
                  <strong class="font-bold">AI ranking is offline.</strong>
                  <br />
                  Showing best matches by ingredient overlap. We'll re-rank automatically when service returns.
                </div>
              </div>
            }
            @for (recipe of suggestions.ranked(); track recipe.id) {
              <a
                [routerLink]="['/suggestions', recipe.id]"
                class="block bg-surface rounded-lg border border-hairline overflow-hidden no-underline text-ink hover:bg-surface-alt transition-colors duration-150"
              >
                <img
                  [src]="recipe.image"
                  [alt]="recipe.title"
                  class="w-full h-40 object-cover bg-surface-alt"
                  loading="lazy"
                />
                <div class="p-4 flex flex-col gap-2.5">
                  <h2 class="m-0 text-[17px] font-semibold text-ink tracking-tight leading-snug">
                    {{ recipe.title }}
                  </h2>
                  <div class="flex items-center gap-2.5 text-[13px] text-ink-muted">
                    <span class="inline-flex items-center gap-1">
                      <app-icon name="check" [size]="14" [stroke]="2.5" color="#059669" />
                      <strong class="text-ink font-semibold">{{ recipe.usedIngredientCount }}</strong>
                      from your fridge
                    </span>
                    <span
                      class="inline-block w-[3px] h-[3px] rounded-full bg-ink-subtle"
                      aria-hidden="true"
                    ></span>
                    <span class="inline-flex items-center gap-1">
                      <app-icon name="cart" [size]="14" [stroke]="2" color="#D97706" />
                      <strong class="text-ink font-semibold">{{ recipe.missedIngredientCount }}</strong>
                      to buy
                    </span>
                  </div>
                  @if (recipe.reasoning) {
                    <div
                      class="flex items-start gap-2 px-3 py-2.5 rounded-md bg-accent-soft text-accent-deep text-[13px] leading-snug"
                    >
                      <app-icon
                        name="sparkle"
                        [size]="14"
                        [stroke]="2"
                        color="#566532"
                      />
                      <span>{{ recipe.reasoning }}</span>
                    </div>
                  }
                  @let chips = expiringChipsFor(recipe);
                  @if (chips.length > 0) {
                    <div class="flex flex-wrap gap-1.5">
                      @for (chip of chips; track chip) {
                        <app-badge [tone]="urgentTone()" size="sm" leading="flame">
                          uses {{ chip }}
                        </app-badge>
                      }
                    </div>
                  }
                </div>
              </a>
            }
          </div>
        }
      }
    </div>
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

  protected urgentTone(): 'urgent' {
    return 'urgent';
  }

  protected expiringChipsFor(recipe: RankedCandidate): string[] {
    const set = this.expiringNamesSet();
    const chips = new Set<string>();
    for (const ing of recipe.usedIngredients ?? []) {
      const lower = (ing as SpoonacularIngredient).name.toLowerCase();
      for (const expName of set) {
        if (lower.includes(expName) || expName.includes(lower)) {
          chips.add((ing as SpoonacularIngredient).name);
          break;
        }
      }
    }
    return [...chips];
  }

  ngOnInit(): void {
    void this.suggestions.refresh();
  }

  refresh(): void {
    void this.suggestions.refresh();
  }
}
