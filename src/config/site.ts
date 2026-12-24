import content from '../data/content.json';
// Réglages modifiables sans toucher au design.
export const SITE = {
  url: 'https://s4gs.org',
  donationUrl: 'https://streamlabscharity.com/streamers-4-good-squads',
  // Autres moyens de don, affichés sur la page Faire un don après Streamlabs (ordre voulu par l'association).
  // Stripe : si paymentLink (adresse buy.stripe.com/...) est renseigné, il remplace le bouton intégré,
  // qui ne charge le script de Stripe qu'au clic. La clé publishable est publique par nature.
  stripe: { paymentLink: 'https://buy.stripe.com/bJe8wP37w5wYd2lch67ok00', buyButtonId: 'buy_btn_1UgVs8I58HrD7mHlE5m94Ilq', publishableKey: 'pk_live_51ThOm0I58HrD7mHligxlxnb91tqcnJwHdBSZgybpt1uMw3tYFGw9rYNn35OhlRac28NdKOfDPFEFXdzgQHcyXoIC00F7xQVdPG' },
  // Page de l'équipe « S4Gs Mobile Cup 2027 » sur Streamlabs Charity (compétition de collecte). Vide = bouton remplacé par « lien publié à l'ouverture ».
  fundraisingUrl: 'https://streamlabscharity.com/streamers-4-good-squads/event/s4gs-mobile-cup-2027',
  paypalUrl: 'https://www.paypal.com/donate/?hosted_button_id=RSKBAGGRFRWAS',
  socials: {
    facebook: 'https://www.facebook.com/streamersforgood',
    instagram: 'https://www.instagram.com/s4gsquads_',
    youtube: 'https://www.youtube.com/@S4GSquads',
    tiktok: 'https://www.tiktok.com/@s4gsquads_',
  },
  discordUrl: 'https://discord.gg/ry5AaASSy4',
  // Serveur Discord du Streamathon Europe (Allan, 14 déc. 2026), proposé après l'inscription au Streamathon
  discordStreamathonEU: 'https://discord.gg/GsvTKSM3GW',
  // Adresse unique de l'association (contact, tournois, e-mails envoyés par le relais d'inscriptions)
  contactEmail: 'contact@s4gs.org',
  // Siège de l'ASBL : 4130 = commune d'Esneux (Tilff en fait partie)
  address: '69 avenue de la Grotte, 4130 Esneux, Belgique',
  // Adresses du relais d'inscriptions (Worker Cloudflare, routes /register, /consent, /streamathon). Vide = mode test, rien n'est envoyé.
  formEndpoint: 'https://s4gs-admin.s4gsquads.workers.dev/register',
  // Adresse qui reçoit les accords parentaux (même principe). Vide = mode test.
  consentEndpoint: 'https://s4gs-admin.s4gsquads.workers.dev/consent',
  // Adresse qui reçoit les inscriptions des streamers au Streamathon 2027. Vide = mode test.
  // Questions selon le pays : src/data/streamathon.ts
  streamathonEndpoint: 'https://s4gs-admin.s4gsquads.workers.dev/streamathon',
  // Adresse qui reçoit les candidatures de bénévoles (route /volunteer du relais). Vide = mode test, rien n'est envoyé.
  // Branchée le 14 déc. 2026 après un test réel du relais.
  volunteerEndpoint: 'https://s4gs-admin.s4gsquads.workers.dev/volunteer',
  // Demandes de partenariat (route /partner du relais, page /become-partner/). Vide = bouton e-mail seul ; le formulaire
  // s'affiche alors avec ?test=1 (mode test, rien n'est envoyé). À renseigner seulement après un test réel du relais.
  partnerEndpoint: 'https://s4gs-admin.s4gsquads.workers.dev/partner',
  // Mesure d'audience et conversions Google (annonces Google Ad Grants). Tant que ga4 et ads sont vides, rien n'est chargé
  // et aucun bandeau cookies n'apparaît. Avec un identifiant, le bandeau demande l'accord (Consent Mode v2, mode avancé depuis le 23 déc. 2026 :
  // balise Google chargée partout, refusé par défaut, aucun cookie avant « Accepter »). Détails : docs/mesure-et-conversions.md
  analytics: {
    ga4: 'G-2FW8HH9VGZ', // identifiant de mesure GA4 (propriété « www.s4gs.org », reçu le 14 déc. 2026)
    ads: 'AW-18283209740', // balise Google Ads (compte S4Gs, créée le 14 déc. 2026)
    // Libellés des conversions créées dans Google Ads (la partie après « AW-…/ »). Vide = conversion non envoyée.
    conversions: {
      mobileCup: 'A_eBCNH1pcwdEIzIjo5E', // « Inscription Mobile Cup » (principale)
      streamathon: 'ifdpCNT1pcwdEIzIjo5E', // « Inscription Streamathon » (principale)
      volunteer: 'vscgCNf1pcwdEIzIjo5E', // « Candidature bénévole » (principale)
      donateClick: 'cDmSCNr1pcwdEIzIjo5E', // « Clic vers un don » (secondaire)
      partnerContact: 'w8mVCKq-pNMdEIzIjo5E', // « Contact partenaire » (créée par Éric le 23 déc. 2026) (formulaire de /become-partner/, ou bouton e-mail tant que le formulaire n'est pas branché) : libellé à créer dans Google Ads (principale, catégorie Contact)
    },
  },
  // Ouverture des inscriptions (heure de Bruxelles)
  registrationsOpen: '2026-12-11',
  // Compteur d'inscriptions : mis à jour à la main ou par un script quotidien
  registrations: { count: 0, target: 64 },
  // Rubriques dont le contenu est encore un exemple : tant que la valeur est false, la page est construite
  // mais masquée du menu et du pied de page, non indexée et absente du plan du site.
  // Passer à true quand les vrais contenus sont saisis (src/i18n/pages/assoc-fr.ts et assoc-en.ts).
  // Les valeurs viennent de src/data/content.json (modifiable depuis /admin/).
  sections: content.sections as { news: boolean; streamers: boolean; partners: boolean; transparency: boolean; stats: boolean },
};
