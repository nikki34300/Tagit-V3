import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Types
export interface Deposant {
  id: string;
  code: string;
  prenom: string;
  nom: string;
  telephone: string;
  dateCreation: string;
  nbArticles: number;
}

export interface Article {
  id: string;
  code: string;
  deposantCode: string;
  deposantNom: string;
  photo: string;
  taille: string;
  sexe: string;
  prix: number;
  emplacement?: string;
  vendu: boolean;
  dateCreation: string;
  dateVente?: string;
}

export interface Vente {
  id: string;
  articles: Article[];
  total: number;
  date: string;
  ticketNumber: string;
}

// Service de base de données avec fallback AsyncStorage
export class DatabaseService {
  private static isOnline = true;

  // Vérifier la connectivité
  private static async checkConnection(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        this.isOnline = false;
        return false;
      }
      
      const { error } = await supabase.from('deposants').select('count').limit(1);
      this.isOnline = !error;
      return this.isOnline;
    } catch {
      this.isOnline = false;
      return false;
    }
  }

  // DÉPOSANTS
  static async getDeposants(): Promise<Deposant[]> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data, error } = await supabase
          .from('deposants')
          .select('*')
          .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        return data.map(d => ({
          id: d.id,
          code: d.code,
          prenom: d.prenom,
          nom: d.nom,
          telephone: d.telephone,
          dateCreation: d.date_creation,
          nbArticles: d.nb_articles,
        })).sort((a, b) => {
          const nameA = `${a.nom} ${a.prenom}`.toLowerCase();
          const nameB = `${b.nom} ${b.prenom}`.toLowerCase();
          return nameA.localeCompare(nameB);
        });
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const stored = await AsyncStorage.getItem('deposants');
    const deposants = stored ? JSON.parse(stored) : [];
    return deposants.sort((a: Deposant, b: Deposant) => {
      const nameA = `${a.nom} ${a.prenom}`.toLowerCase();
      const nameB = `${b.nom} ${b.prenom}`.toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }

  static async saveDeposant(deposant: Deposant): Promise<void> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Non authentifié');
        
        const { error } = await supabase
          .from('deposants')
          .upsert({
            id: deposant.id,
            user_id: user.id,
            code: deposant.code,
            prenom: deposant.prenom,
            nom: deposant.nom,
            telephone: deposant.telephone,
            date_creation: deposant.dateCreation,
            nb_articles: deposant.nbArticles,
          });

        if (error) throw error;
        return;
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const deposants = await this.getDeposants();
    const index = deposants.findIndex(d => d.id === deposant.id);
    if (index >= 0) {
      deposants[index] = deposant;
    } else {
      deposants.push(deposant);
    }
    await AsyncStorage.setItem('deposants', JSON.stringify(deposants));
  }

  static async deleteDeposant(id: string): Promise<void> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Non authentifié');
        
        const { error } = await supabase
          .from('deposants')
          .delete()
          .eq('user_id', user.id)
          .eq('id', id);

        if (error) throw error;
        return;
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const deposants = await this.getDeposants();
    const filtered = deposants.filter(d => d.id !== id);
    await AsyncStorage.setItem('deposants', JSON.stringify(filtered));
  }

  // ARTICLES
  static async getArticles(): Promise<Article[]> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Non authentifié');
        
        const { data, error } = await supabase
          .from('articles')
          .select('*')
          .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        return data.map(a => ({
          id: a.id,
          code: a.code,
          deposantCode: a.deposant_code,
          deposantNom: a.deposant_nom,
          photo: a.photo,
          taille: a.taille,
          sexe: a.sexe,
          prix: a.prix,
          emplacement: a.emplacement,
          vendu: a.vendu,
          dateCreation: a.date_creation,
          dateVente: a.date_vente,
        }));
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const stored = await AsyncStorage.getItem('articles');
    return stored ? JSON.parse(stored) : [];
  }

  static async saveArticle(article: Article): Promise<void> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Non authentifié');
        
        const { error } = await supabase
          .from('articles')
          .upsert({
            id: article.id,
            user_id: user.id,
            code: article.code,
            deposant_code: article.deposantCode,
            deposant_nom: article.deposantNom,
            photo: article.photo,
            taille: article.taille,
            sexe: article.sexe,
            prix: article.prix,
            emplacement: article.emplacement,
            vendu: article.vendu,
            date_creation: article.dateCreation,
            date_vente: article.dateVente,
          });

        if (error) throw error;
        return;
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const articles = await this.getArticles();
    const index = articles.findIndex(a => a.id === article.id);
    if (index >= 0) {
      articles[index] = article;
    } else {
      articles.push(article);
    }
    await AsyncStorage.setItem('articles', JSON.stringify(articles));
  }

  static async deleteArticle(id: string): Promise<void> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Non authentifié');
        
        const { error } = await supabase
          .from('articles')
          .delete()
          .eq('user_id', user.id)
          .eq('id', id);

        if (error) throw error;
        return;
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const articles = await this.getArticles();
    const filtered = articles.filter(a => a.id !== id);
    await AsyncStorage.setItem('articles', JSON.stringify(filtered));
  }

  // VENTES
  static async getVentes(): Promise<Vente[]> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data, error } = await supabase
          .from('ventes')
          .select('*')
          .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        return data.map(v => ({
          id: v.id,
          articles: v.articles,
          total: v.total,
          date: v.date,
          ticketNumber: v.ticket_number,
        }));
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const stored = await AsyncStorage.getItem('ventes');
    return stored ? JSON.parse(stored) : [];
  }

  static async saveVente(vente: Vente): Promise<void> {
    const isConnected = await this.checkConnection();
    
    if (isConnected) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Non authentifié');
        
        const { error } = await supabase
          .from('ventes')
          .upsert({
            id: vente.id,
            user_id: user.id,
            ticket_number: vente.ticketNumber,
            articles: vente.articles,
            total: vente.total,
            date: vente.date,
          });

        if (error) throw error;
        return;
      } catch (error) {
        console.error('Erreur Supabase, fallback AsyncStorage:', error);
      }
    }

    // Fallback AsyncStorage
    const ventes = await this.getVentes();
    const index = ventes.findIndex(v => v.id === vente.id);
    if (index >= 0) {
      ventes[index] = vente;
    } else {
      ventes.push(vente);
    }
    await AsyncStorage.setItem('ventes', JSON.stringify(ventes));
  }

  // SYNCHRONISATION
  static async syncData(): Promise<void> {
    const isConnected = await this.checkConnection();
    if (!isConnected) return;

    try {
      // Synchroniser les données locales vers Supabase
      const localDeposants = await AsyncStorage.getItem('deposants');
      const localArticles = await AsyncStorage.getItem('articles');
      const localVentes = await AsyncStorage.getItem('ventes');

      if (localDeposants) {
        const deposants = JSON.parse(localDeposants);
        for (const deposant of deposants) {
          await this.saveDeposant(deposant);
        }
      }

      if (localArticles) {
        const articles = JSON.parse(localArticles);
        for (const article of articles) {
          await this.saveArticle(article);
        }
      }

      if (localVentes) {
        const ventes = JSON.parse(localVentes);
        for (const vente of ventes) {
          await this.saveVente(vente);
        }
      }

      console.log('Synchronisation terminée');
    } catch (error) {
      console.error('Erreur de synchronisation:', error);
    }
  }
}