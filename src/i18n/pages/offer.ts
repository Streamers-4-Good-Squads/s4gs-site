// Page « Devenir partenaire » : trois formules, sans prix (textes validés par le président, 29 nov. 2026).
const fr = {
  head: { title: 'Devenir partenaire | Streamers 4 Good Squads', description: 'Soutenez la mission de S4Gs : trois formules de partenariat et des partenariats sur mesure pour un événement ou toute la saison.', kick: 'Partenariats', h1: 'Devenir partenaire', lead: 'Associez votre marque à une communauté de streaming et de gaming engagée pour les enfants.' },
  packs: [
    { h3: 'Supporter', text: 'Pour les entreprises qui veulent soutenir la mission. Logo sur le site et remerciement à l’antenne.' },
    { h3: 'Matching Partner', text: 'Votre marque double les dons pendant une heure du direct, qui porte son nom.' },
    { h3: 'Partenaire lots', text: 'Offrez des lots pour nos tournois et nos défis. Logo et mention à la remise des prix.' },
  ],
  note: 'Les sponsors financent l’organisation, les dons vont aux enfants.',
  more: { h2: 'Sur mesure', text: 'Vous souhaitez aller plus loin ? Nous construisons des partenariats sur mesure pour un événement ou pour toute la saison : visibilité à l’antenne, segment ou tournoi à votre marque, présence sur nos sites en Europe et en Asie. Écrivez-nous à contact@s4gs.org.', cta: 'Écrire à contact@s4gs.org', subject: 'Partenariat avec S4Gs' },
};
const en = {
  head: { title: 'Become a partner | Streamers 4 Good Squads', description: 'Support the S4Gs mission: three partnership packages and tailored partnerships for one event or the whole season.', kick: 'Partnerships', h1: 'Become a partner', lead: 'Connect your brand with a streaming and gaming community committed to children.' },
  packs: [
    { h3: 'Supporter', text: 'For businesses that want to support our mission. Logo on our website and an on-air thank-you.' },
    { h3: 'Matching Partner', text: 'Your brand doubles every donation during one hour of the live show, named after you.' },
    { h3: 'Prize Partner', text: 'Provide prizes for our tournaments and challenges. Logo and mention at the prize ceremony.' },
  ],
  note: 'Sponsors fund the organization, donations go to the children.',
  more: { h2: 'Tailored partnerships', text: 'Looking for more? We build tailored partnerships for a single event or the whole season: on-air visibility, a branded segment or tournament, presence at our venues in Europe and Asia. Contact us at contact@s4gs.org.', cta: 'Email contact@s4gs.org', subject: 'Partnership with S4Gs' },
};
export const offerPage = (lang: string) => (lang === 'fr' ? fr : en);
