/*
  # Ajouter l'authentification utilisateur

  1. Modifications des tables
    - Ajouter `user_id` à toutes les tables
    - Lier les données aux utilisateurs authentifiés
    
  2. Sécurité
    - Mettre à jour les politiques RLS
    - Chaque utilisateur ne voit que ses données
    
  3. Index
    - Ajouter des index sur user_id pour les performances
*/

-- Ajouter user_id aux tables existantes
ALTER TABLE deposants ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE articles ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE ventes ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Index pour les performances
CREATE INDEX idx_deposants_user_id ON deposants(user_id);
CREATE INDEX idx_articles_user_id ON articles(user_id);
CREATE INDEX idx_ventes_user_id ON ventes(user_id);

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow all operations on deposants" ON deposants;
DROP POLICY IF EXISTS "Allow all operations on articles" ON articles;
DROP POLICY IF EXISTS "Allow all operations on ventes" ON ventes;

-- Nouvelles politiques RLS pour les déposants
CREATE POLICY "Users can manage their own deposants"
  ON deposants
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Nouvelles politiques RLS pour les articles
CREATE POLICY "Users can manage their own articles"
  ON articles
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Nouvelles politiques RLS pour les ventes
CREATE POLICY "Users can manage their own ventes"
  ON ventes
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);