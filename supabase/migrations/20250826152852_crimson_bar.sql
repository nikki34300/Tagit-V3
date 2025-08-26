/*
  # Création des tables pour TagIt - Gestion de bourse aux vêtements

  1. Nouvelles Tables
    - `deposants`
      - `id` (uuid, primary key)
      - `code` (text, unique) - Code unique du déposant
      - `prenom` (text) - Prénom du déposant
      - `nom` (text) - Nom du déposant
      - `telephone` (text) - Numéro de téléphone
      - `date_creation` (text) - Date de création du compte
      - `nb_articles` (integer) - Nombre d'articles du déposant
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `articles`
      - `id` (uuid, primary key)
      - `code` (text, unique) - Code unique de l'article
      - `deposant_code` (text) - Code du déposant propriétaire
      - `deposant_nom` (text) - Nom complet du déposant
      - `photo` (text) - URL de la photo de l'article
      - `taille` (text) - Taille de l'article
      - `sexe` (text) - Catégorie/sexe de l'article
      - `prix` (numeric) - Prix de vente
      - `emplacement` (text, nullable) - Emplacement de stockage
      - `vendu` (boolean) - Statut de vente
      - `date_creation` (text) - Date de création
      - `date_vente` (text, nullable) - Date de vente
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `ventes`
      - `id` (uuid, primary key)
      - `ticket_number` (text, unique) - Numéro de ticket
      - `articles` (jsonb) - Liste des articles vendus
      - `total` (numeric) - Montant total de la vente
      - `date` (text) - Date de la vente
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Sécurité
    - Enable RLS sur toutes les tables
    - Politiques pour permettre toutes les opérations (lecture, écriture, modification, suppression)
*/

-- Table des déposants
CREATE TABLE IF NOT EXISTS deposants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  prenom text NOT NULL,
  nom text NOT NULL,
  telephone text NOT NULL,
  date_creation text NOT NULL,
  nb_articles integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des articles
CREATE TABLE IF NOT EXISTS articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  deposant_code text NOT NULL,
  deposant_nom text NOT NULL,
  photo text NOT NULL,
  taille text NOT NULL,
  sexe text NOT NULL,
  prix numeric NOT NULL,
  emplacement text,
  vendu boolean DEFAULT false,
  date_creation text NOT NULL,
  date_vente text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des ventes
CREATE TABLE IF NOT EXISTS ventes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text UNIQUE NOT NULL,
  articles jsonb NOT NULL,
  total numeric NOT NULL,
  date text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Activer RLS
ALTER TABLE deposants ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventes ENABLE ROW LEVEL SECURITY;

-- Politiques pour permettre toutes les opérations
CREATE POLICY "Allow all operations on deposants"
  ON deposants
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on articles"
  ON articles
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on ventes"
  ON ventes
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour updated_at
CREATE TRIGGER update_deposants_updated_at
  BEFORE UPDATE ON deposants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_articles_updated_at
  BEFORE UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ventes_updated_at
  BEFORE UPDATE ON ventes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_deposants_code ON deposants(code);
CREATE INDEX IF NOT EXISTS idx_articles_code ON articles(code);
CREATE INDEX IF NOT EXISTS idx_articles_deposant_code ON articles(deposant_code);
CREATE INDEX IF NOT EXISTS idx_articles_vendu ON articles(vendu);
CREATE INDEX IF NOT EXISTS idx_ventes_ticket_number ON ventes(ticket_number);
CREATE INDEX IF NOT EXISTS idx_ventes_date ON ventes(date);