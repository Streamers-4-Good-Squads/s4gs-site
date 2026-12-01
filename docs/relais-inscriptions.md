# Relais d'inscriptions : mise en route

Les formulaires du site (pré-inscription Mobile Cup, pré-inscription Streamathon, accord parental) envoient leurs données au Worker Cloudflare `s4gs-admin`. Le Worker les contrôle, les enregistre dans une base Cloudflare D1 et envoie les e-mails depuis `contact@s4gs.org`. L'équipe consulte les inscriptions dans l'espace équipe (onglet « Inscriptions ») et les importe dans le CRM S4Gs.

```
Formulaire du site -> Worker (contrôles) -> base D1 -> e-mails (Microsoft, contact@s4gs.org)
                                               |
                         espace équipe (onglet Inscriptions) -> fichier -> CRM S4Gs (import)
```

Format des données reçues : `docs/specification-crm-inscriptions.md`. Code : `worker/src/index.js` (partie « RELAIS D'INSCRIPTIONS »), schéma de la base : `worker/schema.sql`.

## 1. Base D1 (Allan, compte Cloudflare)
1. Cloudflare > **Storage & Databases** > **D1 SQL Database** > **Create database**. Nom : `s4gs-inscriptions`. Emplacement : Europe de l'Ouest (WEUR) si proposé.
2. Ouvrir la base > onglet **Console** > coller tout le contenu de `worker/schema.sql` > **Execute**. Trois objets apparaissent : `registrations`, `hits` et leurs index.
3. **Workers & Pages** > `s4gs-admin` > **Settings** > **Bindings** > **Add** > **D1 database**. Nom de la variable : `DB` (en majuscules). Base : `s4gs-inscriptions`. Enregistrer.

## 2. Code et réglages du Worker (Allan)
1. `s4gs-admin` > **Edit code** > remplacer tout le contenu par celui de `worker/src/index.js` > **Deploy**.
2. **Settings** > **Variables and Secrets**, ajouter :
   - `SITE_URL` (texte) : `https://streamers-4-good-squads.github.io/s4gs-site` jusqu'à la bascule du domaine, puis `https://s4gs.org`. Sert aux liens des e-mails (page d'accord parental, page de don).
   - `MAIL_FROM` (texte) : `contact@s4gs.org`.
   - `MAIL_CLIENT_ID` (texte) : identifiant de l'application créée par Éric (section 3).
   - `MAIL_CLIENT_SECRET` (**secret**) : valeur du secret créé par Éric. À coller directement dans Cloudflare, jamais dans un message ni dans le dépôt.
   - `IP_SALT` (**secret**) : une suite de 30 caractères au hasard (sert à brouiller les adresses IP de la limite d'envois).
3. **Settings** > **Trigger events** (ou Triggers) > **Add** > **Cron trigger** : `17 8 * * *` (tous les jours à 8 h 17 UTC). Il envoie les relances aux parents qui n'ont pas répondu (J+3, J+7, puis 48 heures avant le premier check-in).

Sans les réglages e-mail, le relais fonctionne déjà : les inscriptions sont enregistrées et l'onglet « Inscriptions » signale les e-mails non envoyés.

## 3. Envoi des e-mails depuis contact@s4gs.org (Éric, administrateur Microsoft 365)
But : une application qui peut envoyer des e-mails **uniquement** depuis la boîte `contact@s4gs.org`, et rien d'autre.

1. **Entra** (entra.microsoft.com) > **Applications** > **App registrations** > **New registration**. Nom : `S4Gs relais e-mails`. Comptes : « Accounts in this organizational directory only ». Pas d'adresse de redirection. **Register**.
2. Noter l'**Application (client) ID** : c'est `MAIL_CLIENT_ID`. Dans **Enterprise applications**, ouvrir la même application et noter son **Object ID** (celui de l'application d'entreprise, pas celui de l'inscription).
3. **Certificates & secrets** > **New client secret**, durée 24 mois. Copier la **Value** et la coller dans Cloudflare (`MAIL_CLIENT_SECRET`). Noter la date d'expiration.
4. **Ne pas** ajouter la permission `Mail.Send` dans « API permissions » : elle donnerait accès à toutes les boîtes. La limitation à une seule boîte se fait dans Exchange (RBAC for Applications) :

```powershell
Install-Module ExchangeOnlineManagement   # une seule fois
Connect-ExchangeOnline
New-ServicePrincipal -AppId <MAIL_CLIENT_ID> -ObjectId <Object ID de l'application d'entreprise> -DisplayName "S4Gs relais e-mails"
New-ManagementScope -Name "S4Gs boite contact" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'contact@s4gs.org'"
New-ManagementRoleAssignment -App <MAIL_CLIENT_ID> -Role "Application Mail.Send" -CustomResourceScope "S4Gs boite contact"
Test-ServicePrincipalAuthorization -Identity <MAIL_CLIENT_ID> -Resource contact@s4gs.org
```

La dernière commande doit répondre `InScope : True` pour `contact@s4gs.org` (et `False` pour une autre boîte). La prise en compte peut demander jusqu'à une heure.

## 4. Vérification, puis branchement des formulaires
1. Claude envoie une inscription de test au Worker (route `/register`) et vérifie : enregistrement, e-mail reçu, onglet « Inscriptions » de l'espace équipe.
2. Ensuite seulement, les adresses `formEndpoint`, `consentEndpoint` et `streamathonEndpoint` (`src/config/site.ts`) sont renseignées par une PR séparée. Tant qu'elles sont vides, les formulaires restent en mode test : rien n'est envoyé. Les brancher avant que le relais réponde ferait perdre des inscriptions sans message d'erreur (le site envoie sans lire la réponse).

## 5. Fonctionnement
- **Contrôles** : mêmes règles que la spécification (consentements, e-mail, identifiant de joueur, pays des trois zones hors Russie et Biélorussie, division par jeu, e-mail du parent différent pour les 13-17 ans). Envoi de 8 Ko au plus, 8 envois par tranche de 10 minutes et par adresse IP (seule une empreinte de l'adresse est gardée, une heure).
- **Doublons** : un même e-mail ne crée qu'une inscription par événement ; un nouvel envoi met l'inscription à jour.
- **Statuts** : `validated` (majeur, « Confirmée » dans le CRM), `pending-consent` (« En attente d'accord parental »), `consent-received` (« Accord parental reçu »), `refused` (« Non autorisée »), `withdrawn` (« Annulée » : données effacées, seuls le numéro et le statut restent).
- **E-mails** (français pour une inscription en français, anglais pour toutes les autres langues) : confirmation à la joueuse ou au joueur (lien Discord ; lien de don pour les personnes majeures seulement) ; pour les 13-17 ans, demande d'accord au parent avec le lien `/parents/?t=...` (plus `&e=streamathon` pour le Streamathon), le lien de retrait et le lien de don ; confirmation de l'accord au parent et à la personne inscrite ; message en cas de refus.
- **Compteur** : `GET /count` renvoie `{ "count": n }` (inscriptions Mobile Cup non refusées ni retirées), utilisable plus tard par la page Mobile Cup.
- **Données personnelles** : la base est sur le compte Cloudflare de l'association. Après l'événement, vider la table (Console D1 : `DELETE FROM registrations WHERE event = 'mobile-cup-2027';`) dans le délai annoncé par la politique de confidentialité, qui doit citer Cloudflare (relais et base), Microsoft (e-mails) et le CRM (claude.ai).

## 6. Pas encore fait
- Rappels aux joueuses et joueurs avant chaque week-end (J-7, J-1, H-1) : à ajouter quand la plateforme de tournoi et les horaires de check-in seront connus.
- Rapprochement automatique des équipes Brawl Stars (trois inscriptions qui se citent) : visible pour l'instant dans le CRM via le nom d'équipe.
- Alerte au staff en cas d'échec : l'onglet « Inscriptions » affiche les e-mails non envoyés.
