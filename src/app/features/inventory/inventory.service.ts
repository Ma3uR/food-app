import {
  Injectable,
  computed,
  inject,
  signal,
  DestroyRef,
} from '@angular/core';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { Supabase } from '../../core/supabase/supabase.client';
import type { Tables, TablesInsert, TablesUpdate } from '../../core/supabase/database.types';
import { AuthService } from '../../core/auth/auth.service';

export type FridgeItem = Tables<'fridge_items'>;
export type FridgeItemInsert = TablesInsert<'fridge_items'>;
export type FridgeItemUpdate = TablesUpdate<'fridge_items'>;

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly supabase = inject(Supabase);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly raw = signal<FridgeItem[]>([]);
  private readonly loadingState = signal<'idle' | 'loading' | 'error'>('idle');
  private readonly lastError = signal<string | null>(null);

  /** Items sorted by expiration ascending (nulls last), then created_at desc. */
  readonly items = computed(() =>
    [...this.raw()].sort(compareByExpirationThenCreated),
  );
  readonly loading = computed(() => this.loadingState() === 'loading');
  readonly errored = computed(() => this.loadingState() === 'error');
  readonly error = this.lastError.asReadonly();

  private channel: RealtimeChannel | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.teardownRealtime());
  }

  async refresh(): Promise<void> {
    const userId = this.auth.currentUser()?.id;
    if (!userId) {
      this.raw.set([]);
      return;
    }
    this.loadingState.set('loading');
    this.lastError.set(null);
    const { data, error } = await this.supabase.client
      .from('fridge_items')
      .select('*')
      .eq('user_id', userId);
    if (error) {
      this.loadingState.set('error');
      this.lastError.set(error.message);
      return;
    }
    this.raw.set(data ?? []);
    this.loadingState.set('idle');
    this.subscribeRealtime(userId);
  }

  async upsert(input: Omit<FridgeItemInsert, 'user_id'>): Promise<FridgeItem | null> {
    const userId = this.auth.currentUser()?.id;
    if (!userId) return null;
    const payload: FridgeItemInsert = { ...input, user_id: userId };
    const { data, error } = await this.supabase.client
      .from('fridge_items')
      .upsert(payload)
      .select('*')
      .single();
    if (error) {
      this.lastError.set(error.message);
      return null;
    }
    this.applyLocalChange(data);
    return data;
  }

  async update(id: string, patch: FridgeItemUpdate): Promise<FridgeItem | null> {
    const { data, error } = await this.supabase.client
      .from('fridge_items')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      this.lastError.set(error.message);
      return null;
    }
    this.applyLocalChange(data);
    return data;
  }

  async remove(id: string): Promise<boolean> {
    const { error } = await this.supabase.client
      .from('fridge_items')
      .delete()
      .eq('id', id);
    if (error) {
      this.lastError.set(error.message);
      return false;
    }
    this.raw.update((rows) => rows.filter((row) => row.id !== id));
    return true;
  }

  private applyLocalChange(row: FridgeItem): void {
    this.raw.update((rows) => {
      const idx = rows.findIndex((r) => r.id === row.id);
      if (idx === -1) return [row, ...rows];
      const copy = [...rows];
      copy[idx] = row;
      return copy;
    });
  }

  private subscribeRealtime(userId: string): void {
    if (this.channel) return;
    this.channel = this.supabase.client
      .channel(`fridge_items:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'fridge_items',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string }).id;
            if (oldId) this.raw.update((r) => r.filter((row) => row.id !== oldId));
            return;
          }
          this.applyLocalChange(payload.new as FridgeItem);
        },
      )
      .subscribe();
  }

  private teardownRealtime(): void {
    if (this.channel) {
      void this.supabase.client.removeChannel(this.channel);
      this.channel = null;
    }
  }
}

function compareByExpirationThenCreated(a: FridgeItem, b: FridgeItem): number {
  const aHasExpiry = a.expires_at !== null;
  const bHasExpiry = b.expires_at !== null;
  if (aHasExpiry && bHasExpiry) {
    const cmp = a.expires_at!.localeCompare(b.expires_at!);
    if (cmp !== 0) return cmp;
  } else if (aHasExpiry) {
    return -1;
  } else if (bHasExpiry) {
    return 1;
  }
  return b.created_at.localeCompare(a.created_at);
}
