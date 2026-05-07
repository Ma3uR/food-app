import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { Supabase } from '../supabase/supabase.client';

export interface AuthResult {
  ok: boolean;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(Supabase);
  private readonly destroyRef = inject(DestroyRef);

  private readonly session = signal<Session | null>(null);
  readonly currentUser = computed<User | null>(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  constructor() {
    void this.bootstrap();
    const { data } = this.supabase.client.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
    });
    this.destroyRef.onDestroy(() => data.subscription.unsubscribe());
  }

  private async bootstrap(): Promise<void> {
    const { data } = await this.supabase.client.auth.getSession();
    this.session.set(data.session);
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    const { error } = await this.supabase.client.auth.signUp({ email, password });
    return this.toResult(error);
  }

  async signInWithPassword(email: string, password: string): Promise<AuthResult> {
    const { error } = await this.supabase.client.auth.signInWithPassword({
      email,
      password,
    });
    return this.toResult(error);
  }

  async signInWithGoogle(): Promise<AuthResult> {
    const { error } = await this.supabase.client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/inventory` },
    });
    return this.toResult(error);
  }

  async signOut(): Promise<AuthResult> {
    const { error } = await this.supabase.client.auth.signOut();
    return this.toResult(error);
  }

  private toResult(error: AuthError | null): AuthResult {
    return error ? { ok: false, error: error.message } : { ok: true };
  }
}
