// =====================================================================
// database.types.ts
// Hand-written placeholder matching the schema migrations under
// supabase/migrations/. Regenerate via `pnpm supabase:gen-types` once
// `supabase start && supabase db reset` has run locally — the generated
// output should match this file. If they diverge after a migration,
// trust the generated file.
// =====================================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_id_fkey';
            columns: ['id'];
            isOneToOne: true;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      fridge_items: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          barcode: string | null;
          image_url: string | null;
          quantity: number;
          unit: string | null;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          barcode?: string | null;
          image_url?: string | null;
          quantity?: number;
          unit?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          barcode?: string | null;
          image_url?: string | null;
          quantity?: number;
          unit?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fridge_items_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      suggestions_log: {
        Row: {
          id: string;
          user_id: string;
          inventory_snapshot: Json;
          ranked_results: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          inventory_snapshot: Json;
          ranked_results: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          inventory_snapshot?: Json;
          ranked_results?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'suggestions_log_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      recipes_cache: {
        Row: {
          ingredient_hash: string;
          candidates: Json;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          ingredient_hash: string;
          candidates: Json;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          ingredient_hash?: string;
          candidates?: Json;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
