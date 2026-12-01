-- Base D1 du relais d'inscriptions (Cloudflare D1, liaison « DB » du Worker s4gs-admin).
-- À exécuter une fois dans la console de la base (Cloudflare > Storage & Databases > D1 > s4gs-inscriptions > Console).
CREATE TABLE IF NOT EXISTS registrations (
  id TEXT PRIMARY KEY,                 -- MC27-XXXXXXXX (Mobile Cup) ou ST27-XXXXXXXX (Streamathon)
  event TEXT NOT NULL,                 -- mobile-cup-2027 ou streamathon-2027
  email TEXT NOT NULL,
  status TEXT NOT NULL,                -- validated, pending-consent, consent-received, refused, withdrawn
  minor INTEGER NOT NULL DEFAULT 0,
  parent_email TEXT,
  token TEXT UNIQUE,                   -- jeton du lien d'accord parental (personnes mineures)
  data TEXT NOT NULL,                  -- inscription reçue, contrôlée (JSON)
  consent TEXT,                        -- accord parental reçu (JSON), preuve
  email_lang TEXT NOT NULL DEFAULT 'en',
  reminders INTEGER NOT NULL DEFAULT 0,-- relances envoyées au parent
  mail_error TEXT,                     -- dernier échec d'envoi d'e-mail
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (event, email)
);
CREATE INDEX IF NOT EXISTS registrations_status ON registrations (event, status);
CREATE INDEX IF NOT EXISTS registrations_updated ON registrations (updated_at);
-- Limite de débit : empreinte de l'adresse IP (jamais l'adresse elle-même), effacée après une heure
CREATE TABLE IF NOT EXISTS hits (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hits_ip ON hits (ip, at);
