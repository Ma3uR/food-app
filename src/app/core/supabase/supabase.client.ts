import { InjectionToken, inject, Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import type { Database } from './database.types';

export const SUPABASE_CLIENT = new InjectionToken<SupabaseClient<Database>>(
  'SUPABASE_CLIENT',
);

export function provideSupabaseClient() {
  return {
    provide: SUPABASE_CLIENT,
    useFactory: () => {
      if (!environment.supabaseUrl || !environment.supabaseAnonKey) {
        throw new Error(
          'Supabase environment is not configured. ' +
            'Set supabaseUrl and supabaseAnonKey in src/environments/environment[.development].ts.',
        );
      }
      return createClient<Database>(
        environment.supabaseUrl,
        environment.supabaseAnonKey,
        {
          auth: {
            persistSession: true,
            detectSessionInUrl: true,
            autoRefreshToken: true,
          },
        },
      );
    },
  };
}

@Injectable({ providedIn: 'root' })
export class Supabase {
  readonly client = inject(SUPABASE_CLIENT);
}
