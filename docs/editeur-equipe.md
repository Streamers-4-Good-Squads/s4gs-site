# Espace équipe : mise en route

Page : `/admin/` du site. Réservée aux comptes Microsoft @s4gs.org. Les modifications sont enregistrées dans `src/data/content.json` ; le site se reconstruit seul (2 à 3 minutes).

Aperçu sans connexion : `/admin/?demo=1` (rien n'est publié).

## 1. Microsoft Entra (compte administrateur de l'organisation)
1. Aller sur https://entra.microsoft.com > Applications > Inscriptions d'applications > Nouvelle inscription.
2. Nom : `S4GS espace équipe`. Types de comptes : **Comptes dans cet annuaire d'organisation uniquement**.
3. URI de redirection, type **Application monopage (SPA)** : `https://streamers-4-good-squads.github.io/s4gs-site/admin/` (ajouter plus tard `https://s4gs.org/admin/`).
   Ajouter aussi, pour le mode édition des textes : `https://streamers-4-good-squads.github.io/s4gs-site/edit/auth.html` (puis `https://s4gs.org/edit/auth.html`).
4. Une fois créée, noter l'**ID d'application (client)** et l'**ID de l'annuaire (locataire)**.

## 2. Jeton GitHub
GitHub > Settings > Developer settings > Fine-grained personal access tokens : accès limité au dépôt `s4gs-site`, permission **Contents : Read and write**. À conserver pour l'étape 3 (ne jamais le coller dans un fichier du dépôt).

## 3. Service de publication (Cloudflare)
1. Créer un compte gratuit sur https://dash.cloudflare.com.
2. Dans le dossier `worker/` : renseigner `TENANT_ID` et `CLIENT_ID` dans `wrangler.toml`, puis :
   `npx wrangler login`, `npx wrangler secret put GH_TOKEN` (coller le jeton), `npx wrangler deploy`.
3. Noter l'adresse affichée (`https://s4gs-admin.<compte>.workers.dev`).

## 4. Brancher la page
Renseigner `public/admin/config.json` : `tenantId`, `clientId`, `workerUrl`. Publier.

## Sécurité
- Le service vérifie la signature du jeton Microsoft, l'organisation, l'application et le domaine @s4gs.org.
- `ALLOWED_EMAILS` (dans `wrangler.toml`) permet de limiter à une liste d'adresses.
- Le service n'accepte que la structure de `content.json` et des images WebP dans `public/img/uploads/`.
- Chaque modification est un commit GitHub avec l'adresse de l'auteur : on peut tout annuler.
- Le règlement et les pages juridiques ne passent pas par cet outil.


## Mode édition du site : textes, couleurs et mise en page

L'interface de l'éditeur suit la langue de la page : en français sur les pages `/fr/`, en anglais sur toutes les autres (membres anglophones de l'équipe). Les messages d'erreur du Worker sont traduits côté navigateur.

Aucun bouton n'est visible pour le public. Sur n'importe quelle page, le raccourci **Ctrl + Alt + F6** ouvre le mode édition. Sur téléphone ou tablette (sans clavier), ajouter **`#modifier`** à la fin de l'adresse de la page (par exemple `.../fr/mission/#modifier`) puis valider. Sur un ordinateur portable, il peut falloir maintenir la touche Fn pour F6 ; sous Linux, Ctrl+Alt+F6 peut être intercepté par le système : utiliser alors `#modifier`. **Il faut se connecter avec un compte Microsoft @s4gs.org** (fenêtre Microsoft, une seule fois par session) : tout autre compte est refusé. Il n'y a plus de code.

La barre du bas propose deux onglets :
- **Textes** : les textes modifiables sont entourés, on clique dessus et on tape.
- **Couleurs** : on clique sur un élément de la page (titre, paragraphe, bouton, carte, bandeau ; « Élément parent » pour remonter vers le bloc qui l'entoure), puis on choisit la couleur du texte ou du fond. Les pastilles sont les couleurs de la charte (violet S4Gs, lavande, jaune, bleu, vert, texte, texte secondaire, fonds, teinte, bordure) : elles s'adaptent automatiquement au thème clair et sombre. « Couleur libre » donne n'importe quelle couleur, identique dans les deux thèmes. « Par défaut » retire la modification. Un contrôle de lisibilité (contraste minimum 4,5:1) est fait **dans les deux thèmes**.

- **Mise en page** : chaque bloc de la page est entouré. On clique sur un bloc pour le **déplacer** (↑ Monter, ↓ Descendre, ou glisser avec la souris sur ordinateur), régler la **largeur du contenu** (étroite, normale, pleine), l'**espacement** au-dessus et en dessous (serré, normal, large) ou le **masquer** (il reste visible en grisé dans l'éditeur pour pouvoir le réafficher). Le bloc du titre de la page reste en haut et ne peut pas être masqué ; un bloc qui contient un formulaire ne peut pas être masqué.
- **Photo dans un bloc** : on clique sur un bloc, puis « + Photo dans ce bloc ». La photo se place à gauche ou à droite du contenu (colonnes côte à côte, la photo reste visible au défilement), ou au-dessus ou en dessous ; taille petite, moyenne ou grande ; description fr et en obligatoire, légende facultative. Placement proposé : photo très large au-dessus, sinon sur le côté, en alternant avec le bloc précédent. Impossible dans l'en-tête animé de l'accueil, les cartes empilées et les blocs avec formulaire. La photo est ajoutée en dernier dans le bloc : les couleurs déjà posées ne bougent pas.
- **Photos** : le bouton « + Photo ici » entre deux blocs ajoute une ou plusieurs photos (jusqu'à 4). La disposition est proposée automatiquement (plusieurs photos : galerie ; photo très large : bandeau ; photo en hauteur : à côté d'un texte, en alternant le côté ; sinon pleine largeur) et peut être changée : pleine largeur, bandeau bord à bord, photo à gauche ou à droite avec un titre et un texte, galerie. Taille petite, moyenne ou grande. Sur téléphone, tout s'empile automatiquement. Pour le bandeau et la galerie, un clic sur la vignette choisit la partie de la photo à garder visible au recadrage. **Description obligatoire en français et en anglais** (lue aux personnes malvoyantes), légende facultative. Les photos sont réduites et converties dans le navigateur (WebP, ou JPEG sur les navigateurs qui ne savent pas produire du WebP), en deux tailles (1920 et 800 px), et ne sont envoyées qu'au moment de « Publier ».

« Publier » enregistre via le Worker : textes dans `src/data/text-overrides.json` (route `/texts`), couleurs dans `src/data/style-overrides.json` (route `/styles`), mise en page dans `src/data/layout-overrides.json` (route `/layout`, format décrit dans `public/edit/photo-block.js`), photos dans `public/img/uploads/` (route `/upload`). Le site se met à jour en 1 à 2 minutes.

- Un texte modifié l'est partout où le même texte apparaît **dans la même langue**. Une couleur modifiée vaut pour **la page**, dans **toutes les langues**.
- Seuls les éléments qui ne contiennent que du texte sont modifiables en texte (pas un paragraphe qui contient un lien, ni les contenus qui changent tout seuls comme le compte à rebours).
- La mise en page vaut pour **la page**, dans **toutes les langues** (textes des photos en fr et en ; les autres langues reprendront l'anglais). Les blocs sont repérés par leur numéro d'origine (`data-s4b`, posé à la compilation) : si un bloc est ajouté ou retiré dans le code d'une page, vérifier sa mise en page. Un bloc ajouté plus tard dans le code apparaît en fin de page tant que la mise en page n'est pas refaite.
- Les couleurs ne concernent que le contenu de la page (pas l'en-tête ni le pied de page, communs à tout le site). Elles sont repérées par la position de l'élément dans la page : si la structure d'une page change beaucoup (sections ajoutées ou supprimées), une couleur peut disparaître ou se déplacer ; la refaire dans ce cas.
- Pour revenir à l'origine : retaper le texte d'origine ou « Par défaut » pour une couleur, ou supprimer la ligne dans le fichier JSON correspondant.
- Le Worker n'est pas mis à jour automatiquement : après une modification de `worker/src/index.js` (par exemple l'ajout de la route `/styles`), recopier le fichier dans l'éditeur Cloudflare (Edit code, Deploy).

### Visages sur les photos (floutage)
- Chaque photo ajoutée depuis l'onglet Mise en page s'ouvre dans l'outil des visages (`public/edit/faces.js`). Les visages sont repérés dans le navigateur par le modèle YuNet d'OpenCV (licence MIT, `public/edit/face/yunet.onnx`, exécuté par onnxruntime-web 1.18.0 chargé depuis jsDelivr). La photo n'est envoyée à aucun service extérieur.
- Les visages repérés sont entourés **sans être floutés**. Double clic (ou double appui) sur un cadre : le visage est flouté ; encore une fois : le flou est retiré. Double clic ailleurs ou cadre tracé à la souris : zone floutée ajoutée (visage non repéré, de profil, trop petit). La détection peut rater des visages : toujours vérifier toute la photo.
- « Appliquer le flou » incruste le flou dans le fichier (impossible à retirer) ; « Garder sans flou » ou « Passer » ne change rien.
- Photos déjà publiées : bouton « Flouter des visages » sous chaque photo d'un bloc, ou, sans bloc choisi, « Vérifier les visages (N photos) » qui ouvre toutes les photos de la page l'une après l'autre (« Arrêter la revue » pour s'interrompre). Une photo floutée devient une nouvelle image, envoyée au clic sur « Publier » (description gardée).
- L'ancienne image non floutée reste dans `public/img/uploads/` et dans l'historique Git tant qu'elle n'est pas supprimée : la supprimer du dépôt après la revue (fichiers qui ne sont plus cités dans `layout-overrides.json`). L'historique Git d'un dépôt public garde les anciennes versions.
