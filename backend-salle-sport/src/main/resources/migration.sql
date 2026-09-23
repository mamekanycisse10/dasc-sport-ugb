-- Ajout de la colonne publie dans la table coachs (si elle n'existe pas)
ALTER TABLE coachs ADD COLUMN IF NOT EXISTS publie TINYINT(1) NOT NULL DEFAULT 1;
UPDATE coachs SET publie = 1 WHERE publie IS NULL;

-- Ajout de la colonne publie dans la table activites (si elle n'existe pas)
ALTER TABLE activites ADD COLUMN IF NOT EXISTS publie TINYINT(1) NOT NULL DEFAULT 1;
UPDATE activites SET publie = 1 WHERE publie IS NULL;
