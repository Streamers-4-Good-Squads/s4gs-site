# Mesure d'audience et conversions (annonces Google Ad Grants)

Préparé le 14 décembre 2026 à partir du document d'Éric « Paramétrage des campagnes Google Ad Grants 2027 ». **Inactif** tant que les identifiants ne sont pas renseignés : aucun bandeau, aucun appel à Google.

## Ce qui est en place
- **Bandeau cookies** (`src/components/Consent.astro`) : « Accepter », « Refuser », « Réglages » (un choix par outil), même poids visuel pour accepter et refuser. Choix gardé six mois dans le navigateur (`localStorage` `s4gs-consent`), puis redemandé. Le lien « Cookies » du pied de page rouvre les réglages.
- **Balise Google** avec **Consent Mode v2, mode avancé** (demande d'Éric, 23 déc. 2026 : sans balise visible avant accord, Google signalait « Votre site Web ne comporte pas de balise Google » et ne pouvait pas estimer les conversions des visiteurs qui refusent) : `gtag.js` est chargé sur chaque page dès l'ouverture, tout est refusé par défaut (aucun cookie, signaux anonymes seulement, `ads_data_redaction`), puis passe en « accordé » selon le choix : cookies GA4 seulement si « Mesure d'audience » est acceptée, cookies Google Ads seulement si « Mesure des annonces » l'est. Publicité personnalisée (`ad_personalization`) toujours refusée. Cookies GA4 limités à 13 mois.
- **Adresses envoyées à Google sans paramètres personnels** : `t` (jeton d'accord parental de `/parents/`), `withdraw`, `joueur`, `player` (pseudo soutenu sur `/donate/`) et `a` (personne mineure) sont retirés de `page_location` et `page_referrer`. Dans GA4, « Masquer les données » fait la même chose en second rideau (clés `t`, `joueur`, `player`).
- **Pages Cookies et Confidentialité** : leur variante « avec Google » (`cookies-tracking` et `_privacy-tracking` dans `src/i18n/pages/docs-fr.ts` et `docs-en.ts`) remplace automatiquement le texte actuel dès qu'un identifiant est renseigné. **Texte à faire valider par Éric avant l'activation.**

## Événements envoyés
| Événement (GA4) | Où | Conversion Google Ads (clé de `SITE.analytics.conversions`) |
|---|---|---|
| `sign_up` `{event: 'mobile-cup-2027'}` | `/fr/merci/`, juste après l'inscription | `mobileCup` |
| `sign_up` `{event: 'streamathon-2027', venue}` | `/fr/streamathon/merci/`, juste après l'inscription | `streamathon` |
| `sign_up` `{event: 'volunteer-2027'}` | `/fr/volunteer/`, après l'envoi de la candidature | `volunteer` |
| `donate_click` `{method: streamlabs, card, paypal}` | tout clic vers un moyen de don, partout sur le site | `donateClick` |
| `partner_contact` `{page}` | clic sur le lien e-mail de la page Devenir partenaire (lien `data-track`) | `partnerContact` tant que le formulaire n'est pas branché, ensuite GA4 seul |
| `generate_lead` `{event: 'partner-2027'}` | envoi accepté du formulaire de contact de la page Devenir partenaire (`SITE.partnerEndpoint` renseigné) | `partnerContact` (« Contact partenaire », **principale**, catégorie Contact, objectif des seules campagnes Partenaires : recommandation d'Éric, 23 déc. 2026 ; libellé `w8mVCKq-pNMdEIzIjo5E`) |

Les conversions d'inscription ne sont comptées qu'après un vrai envoi (marque `s4gs-conv` posée par le formulaire en `sessionStorage`) : ni une visite directe de la page de remerciement ni un rechargement ne comptent. Les dons eux-mêmes se font sur Streamlabs, Stripe et PayPal : seul le clic est mesurable depuis le site.

## Pour activer (Allan ou Éric)
1. Créer la propriété GA4 et relier Google Ads à GA4. Créer dans Google Ads une conversion par ligne du tableau (catégorie « Inscription » ou « Autre », source « Site web », configuration manuelle avec la balise Google).
2. Renseigner dans `src/config/site.ts` : `analytics.ga4` (`G-…`), `analytics.ads` (`AW-…`) et, dans `analytics.conversions`, la partie après `AW-…/` de chaque extrait d'événement de conversion.
3. Faire valider par Éric le texte des pages Cookies et Confidentialité « avec Google » (voir plus haut).
4. Après fusion : vérifier avec l'Assistant Google Tag ou l'onglet « Temps réel » de GA4, en acceptant puis en refusant le bandeau.

## Configuration en place (14 déc. 2026)

- GA4 : propriété « www.s4gs.org » (560785320), flux « s4gs.org », ID de mesure `G-2FW8HH9VGZ`. Devise EUR, conservation 14 mois, Signals désactivé, interactions avec les formulaires désactivées, paramètres masqués : t, withdraw, joueur, player, a.
- Google Ads : balise `AW-18283209740`. Conversions manuelles (valeur fixe 1 €, comptabilisation « Une », suivi avancé des conversions désactivé) :

| Conversion Google Ads | Catégorie | Optimisation | Clé | Libellé |
|---|---|---|---|---|
| Inscription Mobile Cup | Inscription | Principale | `mobileCup` | `A_eBCNH1pcwdEIzIjo5E` |
| Inscription Streamathon | Inscription | Principale | `streamathon` | `ifdpCNT1pcwdEIzIjo5E` |
| Candidature bénévole | Envoi de formulaire de lead | Principale | `volunteer` | `vscgCNf1pcwdEIzIjo5E` |
| Clic vers un don | Clic sortant | Secondaire | `donateClick` | `cDmSCNr1pcwdEIzIjo5E` |

- Ne pas coller sur le site le code `GTM-PWWTPGLW` proposé par Google Ads : la balise est chargée par `Consent.astro`, seulement après accord.
- Le compte Ads est encore lié à l'ancienne propriété GA4 « s4gs web » (534840828) ; ses 3 conversions importées (Donation Link Click, OUTBOUND_CLICK, PAGE_VIEW) sont à passer en secondaire. Associer la propriété « www.s4gs.org » (Outils > Gestionnaire de données).
