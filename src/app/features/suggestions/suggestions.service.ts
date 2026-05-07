import { Injectable, inject, signal, computed } from '@angular/core';
import { Supabase } from '../../core/supabase/supabase.client';
import { InventoryService } from '../inventory/inventory.service';

export interface SpoonacularIngredient {
  id: number;
  name: string;
  original: string;
}

export interface SpoonacularCandidate {
  id: number;
  title: string;
  image: string;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: SpoonacularIngredient[];
  missedIngredients: SpoonacularIngredient[];
}

export interface RankedCandidate extends SpoonacularCandidate {
  score: number | null;
  reasoning: string;
}

export type SuggestionsState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'empty-inventory' }
  | { kind: 'no-candidates' }
  | { kind: 'ok'; ranked: RankedCandidate[]; degraded: boolean }
  | { kind: 'error'; message: string };

@Injectable({ providedIn: 'root' })
export class SuggestionsService {
  private readonly supabase = inject(Supabase);
  private readonly inventory = inject(InventoryService);

  private readonly state = signal<SuggestionsState>({ kind: 'idle' });
  readonly value = this.state.asReadonly();
  readonly ranked = computed(() =>
    this.state().kind === 'ok' ? (this.state() as { ranked: RankedCandidate[] }).ranked : [],
  );
  readonly degraded = computed(() =>
    this.state().kind === 'ok' ? (this.state() as { degraded: boolean }).degraded : false,
  );

  async refresh(): Promise<void> {
    if (this.inventory.items().length === 0) {
      await this.inventory.refresh();
    }
    const items = this.inventory.items();
    if (items.length === 0) {
      this.state.set({ kind: 'empty-inventory' });
      return;
    }

    this.state.set({ kind: 'loading' });

    const ingredients = items.map((i) => i.name);
    const inventorySnapshot = items.map((i) => ({
      name: i.name,
      expires_at: i.expires_at,
    }));

    const candidatesResult = await this.supabase.client.functions.invoke<{
      candidates: SpoonacularCandidate[];
      cached: boolean;
    }>('recipes-by-ingredients', {
      body: { ingredients },
    });

    if (candidatesResult.error) {
      this.state.set({
        kind: 'error',
        message: candidatesResult.error.message ?? 'Could not fetch recipes',
      });
      return;
    }
    const candidates = candidatesResult.data?.candidates ?? [];
    if (candidates.length === 0) {
      this.state.set({ kind: 'no-candidates' });
      return;
    }

    const personalized = await this.supabase.client.functions.invoke<RankedCandidate[]>(
      'personalize-recipes',
      { body: { candidates, inventory: inventorySnapshot } },
    );

    if (personalized.error) {
      // Personalization unavailable -> fall back to Spoonacular order with no scores.
      this.state.set({
        kind: 'ok',
        ranked: candidates.map((c) => ({
          ...c,
          score: null,
          reasoning: 'AI ranking unavailable',
        })),
        degraded: true,
      });
      return;
    }

    this.state.set({
      kind: 'ok',
      ranked: personalized.data ?? [],
      degraded: false,
    });
  }
}
