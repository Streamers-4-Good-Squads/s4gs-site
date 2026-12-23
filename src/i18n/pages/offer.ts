// Page « Devenir partenaire » : trois formules, sans prix (textes validés par le président, 29 nov. 2026).
// Formulaire de contact (recommandation d'Éric, 23 déc. 2026 : compter des demandes réellement envoyées, pas des clics sur un lien e-mail).
const fr = {
  head: { title: 'Devenir partenaire | Streamers 4 Good Squads', description: 'Soutenez la mission de S4Gs : trois formules de partenariat et des partenariats sur mesure pour un événement ou toute la saison.', kick: 'Partenariats', h1: 'Devenir partenaire', lead: 'Associez votre marque à une communauté de streaming et de gaming engagée pour les enfants.' },
  packs: [
    { h3: 'Supporter', text: 'Pour les entreprises qui veulent soutenir la mission. Logo sur le site et remerciement à l’antenne.' },
    { h3: 'Matching Partner', text: 'Votre marque double les dons pendant une heure du direct, qui porte son nom.' },
    { h3: 'Partenaire lots', text: 'Offrez des lots pour nos tournois et nos défis. Logo et mention à la remise des prix.' },
  ],
  note: 'Les sponsors financent l’organisation, les dons vont aux enfants.',
  more: { h2: 'Sur mesure', text: 'Vous souhaitez aller plus loin ? Nous construisons des partenariats sur mesure pour un événement ou pour toute la saison : visibilité à l’antenne, segment ou tournoi à votre marque, présence sur nos sites en Europe et en Asie. Écrivez-nous à contact@s4gs.org.', cta: 'Écrire à contact@s4gs.org', subject: 'Partenariat avec S4Gs' },
  form: {
    h2: 'Nous contacter', lead: 'Dites-nous en quelques mots ce qui vous intéresse : l’équipe vous répond par e-mail.',
    name: 'Nom et prénom', org: 'Entreprise ou organisation', role: 'Fonction (facultatif)', email: 'Adresse e-mail professionnelle', phone: 'Téléphone (facultatif)',
    country: 'Pays', choose: 'Choisir…',
    pack: 'Ce qui vous intéresse', packList: [['supporter', 'Supporter'], ['matching', 'Matching Partner'], ['prizes', 'Partenaire lots'], ['custom', 'Sur mesure'], ['unsure', 'Je ne sais pas encore']],
    events: 'Pour quel événement ? (facultatif)', eventList: [['mobile-cup', 'S4Gs Mobile Cup 2027 (mars 2027)'], ['streamathon', 'Streamathon 2027 (30 avril - 2 mai 2027)'], ['season', 'Toute la saison 2027']],
    message: 'Votre message',
    privacy: 'J’accepte que S4Gs utilise ces informations pour répondre à ma demande et en assurer le suivi', privacyLink: 'confidentialité',
    notice: 'Streamers 4 Good Squads ASBL utilise ces informations pour répondre à votre demande de partenariat et en assurer le suivi. Elles sont conservées trois ans après le dernier échange.',
    rights: 'Vos droits et le détail :', contact: 'Contact :',
    submit: 'Envoyer ma demande', sending: 'Envoi…', or: 'Vous préférez l’e-mail ?',
    done: 'Merci, votre demande est envoyée ! Vous allez recevoir un e-mail de confirmation, et l’équipe vous répond rapidement.',
    err: {
      pack: 'Choisissez au moins une option.', network: 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.',
      busy: 'Trop d’envois en peu de temps. Réessayez dans quelques minutes.', refused: 'Envoi refusé : {msg}',
    },
  },
};
const en: typeof fr = {
  head: { title: 'Become a partner | Streamers 4 Good Squads', description: 'Support the S4Gs mission: three partnership packages and tailored partnerships for one event or the whole season.', kick: 'Partnerships', h1: 'Become a partner', lead: 'Connect your brand with a streaming and gaming community committed to children.' },
  packs: [
    { h3: 'Supporter', text: 'For businesses that want to support our mission. Logo on our website and an on-air thank-you.' },
    { h3: 'Matching Partner', text: 'Your brand doubles every donation during one hour of the live show, named after you.' },
    { h3: 'Prize Partner', text: 'Provide prizes for our tournaments and challenges. Logo and mention at the prize ceremony.' },
  ],
  note: 'Sponsors fund the organization, donations go to the children.',
  more: { h2: 'Tailored partnerships', text: 'Looking for more? We build tailored partnerships for a single event or the whole season: on-air visibility, a branded segment or tournament, presence at our venues in Europe and Asia. Contact us at contact@s4gs.org.', cta: 'Email contact@s4gs.org', subject: 'Partnership with S4Gs' },
  form: {
    h2: 'Contact us', lead: 'Tell us in a few words what interests you: the team will reply by email.',
    name: 'Full name', org: 'Company or organization', role: 'Job title (optional)', email: 'Work email address', phone: 'Phone (optional)',
    country: 'Country', choose: 'Choose…',
    pack: 'What interests you', packList: [['supporter', 'Supporter'], ['matching', 'Matching Partner'], ['prizes', 'Prize Partner'], ['custom', 'Tailored partnership'], ['unsure', 'Not sure yet']],
    events: 'For which event? (optional)', eventList: [['mobile-cup', 'S4Gs Mobile Cup 2027 (March 2027)'], ['streamathon', 'Streamathon 2027 (30 April - 2 May 2027)'], ['season', 'The whole 2027 season']],
    message: 'Your message',
    privacy: 'I agree that S4Gs uses this information to answer my request and follow it up', privacyLink: 'privacy',
    notice: 'Streamers 4 Good Squads ASBL uses this information to answer your partnership request and follow it up. It is kept for three years after the last exchange.',
    rights: 'Your rights and full details:', contact: 'Contact:',
    submit: 'Send my request', sending: 'Sending…', or: 'Prefer email?',
    done: 'Thank you, your request has been sent! You will receive a confirmation email, and the team will reply shortly.',
    err: {
      pack: 'Choose at least one option.', network: 'Sending failed. Check your connection and try again.',
      busy: 'Too many submissions in a short time. Please try again in a few minutes.', refused: 'Submission refused: {msg}',
    },
  },
};
export const offerPage = (lang: string) => (lang === 'fr' ? fr : en);
