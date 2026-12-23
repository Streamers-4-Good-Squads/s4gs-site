# Relais d'inscriptions : mise en route

Les formulaires du site (inscription Mobile Cup, inscription Streamathon, accord parental) envoient leurs données au Worker Cloudflare `s4gs-admin`. Le Worker les contrôle, les enregistre dans une base Cloudflare D1 et envoie les e-mails depuis la boîte partagée `inscriptions@s4gs.org`, avec « Répondre à » `contact@s4gs.org`. L'équipe consulte les inscriptions dans l'espace équipe (onglet « Inscriptions ») et les importe dans le CRM S4Gs.

```
Formulaire du site -> Worker (contrôles) -> base D1 -> e-mails (Microsoft, inscriptions@ -> réponses vers contact@)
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
   - `MAIL_FROM` (texte) : `inscriptions@s4gs.org` (boîte d'envoi).
   - `MAIL_REPLY_TO` (texte) : `contact@s4gs.org` (les réponses des parents et des joueurs y arrivent).
   - `MAIL_CLIENT_ID` (texte) : identifiant de l'application créée par Éric (section 3).
   - `MAIL_CLIENT_SECRET` (**secret**) : valeur du secret créé par Éric. À coller directement dans Cloudflare, jamais dans un message ni dans le dépôt.
   - `IP_SALT` (**secret**) : une suite de 30 caractères au hasard (sert à brouiller les adresses IP de la limite d'envois).
3. **Settings** > **Trigger events** (ou Triggers) > **Add** > **Cron trigger** : `17 8 * * *` (tous les jours à 8 h 17 UTC). Il envoie les relances aux parents qui n'ont pas répondu (J+3, J+7, puis 48 heures avant le premier check-in).

Sans les réglages e-mail, le relais fonctionne déjà : les inscriptions sont enregistrées et l'onglet « Inscriptions » signale les e-mails non envoyés.

## 3. Envoi des e-mails (administrateur Microsoft 365) | fait par Allan le 1er déc. 2026
But : une application qui peut envoyer des e-mails **uniquement** depuis une boîte dédiée, et rien d'autre.

`contact@s4gs.org` n'est **pas** une boîte : c'est un alias de la boîte de Sandrine (vérifié le 1er déc. 2026). On n'autorise donc jamais l'application sur `contact@` (elle pourrait écrire au nom de Sandrine). L'envoi se fait depuis une **boîte partagée** `inscriptions@s4gs.org` (gratuite, sans licence, créée dans le centre d'administration Exchange > Boîtes aux lettres > Ajouter une boîte aux lettres partagée), et les réponses vont vers `contact@s4gs.org` grâce à `MAIL_REPLY_TO`.

1. **Entra** (entra.microsoft.com) > **Applications** > **App registrations** > **New registration**. Nom : `S4Gs relais e-mails`. Comptes : « Accounts in this organizational directory only ». Pas d'adresse de redirection. **Register**.
2. Noter l'**Application (client) ID** : c'est `MAIL_CLIENT_ID`. Dans **Enterprise applications**, ouvrir la même application et noter son **Object ID** (celui de l'application d'entreprise, pas celui de l'inscription).
3. **Certificates & secrets** > **New client secret**, durée 24 mois. Copier la **Value** et la coller dans Cloudflare (`MAIL_CLIENT_SECRET`). Noter la date d'expiration.
4. **Ne pas** ajouter la permission `Mail.Send` dans « API permissions » : elle donnerait accès à toutes les boîtes. La limitation à une seule boîte se fait dans Exchange (RBAC for Applications) :

```powershell
Install-Module ExchangeOnlineManagement   # une seule fois
Connect-ExchangeOnline
New-ServicePrincipal -AppId <MAIL_CLIENT_ID> -ObjectId <Object ID de l'application d'entreprise> -DisplayName "S4Gs relais e-mails"
Enable-OrganizationCustomization   # une seule fois, si New-ManagementScope le demande
New-ManagementScope -Name "S4Gs boite contact" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'inscriptions@s4gs.org'"
New-ManagementRoleAssignment -App <MAIL_CLIENT_ID> -Role "Application Mail.Send" -CustomResourceScope "S4Gs boite contact"
Test-ServicePrincipalAuthorization -Identity <MAIL_CLIENT_ID> -Resource inscriptions@s4gs.org
```

La dernière commande doit répondre `InScope : True` pour `inscriptions@s4gs.org` (et `False` pour une autre boîte). Délais constatés : après `Enable-OrganizationCustomization`, `New-ManagementRoleAssignment` peut être refusé (« Vous ne disposez pas de l'accès… ») pendant environ une heure ; se reconnecter (`Disconnect-ExchangeOnline`, `Connect-ExchangeOnline`) et réessayer. Le périmètre peut aussi mettre jusqu'à une heure à s'appliquer.

Valeurs en place : application `S4Gs relais e-mails`, ID d'application `375915b0-cb63-4aba-9702-52cafea02b3a` (= `MAIL_CLIENT_ID`), ID d'objet de l'application d'entreprise `e7c2c61e-8ad7-490f-9670-ecad3ad3f9a7`, périmètre « S4Gs boite contact » (nom historique, il vise `inscriptions@`). Secret client : 24 mois, à renouveler avant expiration puis à remplacer dans Cloudflare.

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

## Candidatures de bénévoles (route `/volunteer`, 14 déc. 2026)
- Page `/fr/volunteer/` et `/en/volunteer/`. Contrôles : pseudo, e-mail, pays, tranche d'âge `16-17` ou `18+` (moins de 16 ans refusé, **proposition à valider**), au moins une mission (`referee`, `moderation`, `cast`, `content`, `onsite`, `translation`, `other`), consentement de confidentialité.
- Même table D1 (`event = 'volunteer-2027'`, numéro `BV27-…`, statut `validated`), même limite de débit. Aucun changement de schéma.
- E-mails : confirmation à la personne, copie à l'équipe sur `MAIL_REPLY_TO` (contact@s4gs.org). Les candidatures apparaissent dans l'onglet « Inscriptions » de l'espace équipe ; l'import du CRM les ignore (événement inconnu du CRM).
- **Branché le 14 déc. 2026** (Worker redéployé par Allan, candidature de test `test@example.com` acceptée). Procédure d'origine : recopier `worker/src/index.js` dans Cloudflare (Edit code, Deploy), faire un envoi de test depuis `/fr/volunteer/?test=1` après avoir renseigné l'adresse, puis renseigner `volunteerEndpoint` (`https://s4gs-admin.s4gsquads.workers.dev/volunteer`) dans `src/config/site.ts`. Avant cela, la page invite à écrire à contact@s4gs.org et n'est pas indexée.

## Demandes de partenariat (route `/partner`, 23 déc. 2026)
- Page `/fr/become-partner/` et `/en/become-partner/` (recommandation d'Éric : compter des demandes réellement envoyées). Contrôles : nom, organisation, e-mail, pays, au moins une formule (`supporter`, `matching`, `prizes`, `custom`, `unsure`), message, consentement de confidentialité ; facultatifs : fonction, téléphone, événements (`mobile-cup`, `streamathon`, `season`).
- Même table D1 (`event = 'partner-2027'`, numéro `PA27-…`, statut `validated`), même limite de débit. Aucun changement de schéma. Conservation proposée : trois ans après le dernier échange (à valider).
- E-mails : confirmation à la personne (vouvoiement), copie à l'équipe sur `MAIL_REPLY_TO` (contact@s4gs.org) avec le message complet. Onglet « Inscriptions » de l'espace équipe ; l'import du CRM les ignore.
- **Branché le 23 déc. 2026** (Worker redéployé par Allan, demande de test `PA27-…` « TEST - a supprimer » acceptée). Procédure d'origine : recopier `worker/src/index.js` dans Cloudflare (Edit code, Deploy), test réel (envoi refusé volontairement, puis une vraie demande de test), puis renseigner `partnerEndpoint` (`https://s4gs-admin.s4gsquads.workers.dev/partner`) dans `src/config/site.ts`. Avant cela, seul le bouton e-mail est affiché (formulaire visible avec `?test=1`, rien n'est envoyé).

## 6. Pas encore fait
- Rappels aux joueuses et joueurs avant chaque week-end (J-7, J-1, H-1) : à ajouter quand la plateforme de tournoi et les horaires de check-in seront connus.
- Rapprochement automatique des équipes Brawl Stars (trois inscriptions qui se citent) : visible pour l'instant dans le CRM via le nom d'équipe.
- Alerte au staff en cas d'échec : l'onglet « Inscriptions » affiche les e-mails non envoyés.


## Import automatique dans le CRM (14 déc. 2026)
- Route `GET /export?since=<date ISO>` du Worker, protégée par l'en-tête `X-Export-Key` (secret Cloudflare `EXPORT_KEY`, au moins 32 caractères). Même format que `/registrations`. Sans `EXPORT_KEY`, la route répond 503.
- Une tâche planifiée Claude (toutes les 4 heures, en permanence) lit les inscriptions modifiées depuis le dernier passage et dépose le lot dans la base du CRM (collection `imports_site`). La date du dernier export lu est gardée dans le document `config/import_site` du CRM.
- Le CRM importe chaque lot dès qu'une personne qui peut modifier l'ouvre, avec la même logique que le bouton « Importer les inscriptions du site », puis supprime le lot. Si le CRM est déjà ouvert, un lot qui arrive est importé aussitôt.
- Le bouton « Importer les inscriptions du site » du CRM lance la tâche sans attendre le prochain passage (connecteur claude.ai « Claude Code Remote », outil `fire_trigger`) : les inscriptions arrivent en 2 à 5 minutes. Seul le compte propriétaire de la tâche (Allan) peut la lancer ; pour les autres, le message renvoie au passage suivant ou à « Importer un fichier » (fichier de l'espace équipe, ancien fonctionnement).
- À chaque passage, la tâche contrôle aussi les doublons du CRM : inscriptions avec le même numéro du site (`MC27-…`/`ST27-…`), puis contacts créés en double avec la même adresse e-mail. Elle garde la fiche la plus ancienne et supprime seulement les doublons que personne n'a retouchés ; les autres sont signalés par leur identifiant CRM (`IN-…`, `CT-…`) à la fin du compte rendu de la tâche. Le CRM réserve aussi chaque lot avant de l'importer (bail sur le document du lot), pour que deux fenêtres ouvertes en même temps ne l'importent pas deux fois.
- La clé n'est jamais écrite dans le dépôt ni dans un message : seulement dans Cloudflare et dans le coffre de l'environnement Claude (en-tête injecté par le proxy).
