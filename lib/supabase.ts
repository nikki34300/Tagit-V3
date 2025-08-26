import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types pour TypeScript
export interface Database {
  public: {
    Tables: {
      deposants: {
        Row: {
          id: string;
          code: string;
          prenom: string;
          nom: string;
          telephone: string;
          date_creation: string;
          nb_articles: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          prenom: string;
          nom: string;
          telephone: string;
          date_creation: string;
          nb_articles?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          prenom?: string;
          nom?: string;
          telephone?: string;
          date_creation?: string;
          nb_articles?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      articles: {
        Row: {
          id: string;
          code: string;
          deposant_code: string;
          deposant_nom: string;
          photo: string;
          taille: string;
          sexe: string;
          prix: number;
          emplacement: string | null;
          vendu: boolean;
          date_creation: string;
          date_vente: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          deposant_code: string;
          deposant_nom: string;
          photo: string;
          taille: string;
          sexe: string;
          prix: number;
          emplacement?: string | null;
          vendu?: boolean;
          date_creation: string;
          date_vente?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          deposant_code?: string;
          deposant_nom?: string;
          photo?: string;
          taille?: string;
          sexe?: string;
          prix?: number;
          emplacement?: string | null;
          vendu?: boolean;
          date_creation?: string;
          date_vente?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      ventes: {
        Row: {
          id: string;
          ticket_number: string;
          articles: any; // JSON
          total: number;
          date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ticket_number: string;
          articles: any;
          total: number;
          date: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          ticket_number?: string;
          articles?: any;
          total?: number;
          date?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}