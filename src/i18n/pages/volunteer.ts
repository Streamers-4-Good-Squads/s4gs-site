// Page Bénévoles (/volunteer/) et son formulaire (route /volunteer du relais). Demande d'Éric (12 déc. 2026, annonces Google Ad Grants).
const fr = {
  title: 'Devenir bénévole | Streamers 4 Good Squads',
  description: 'Arbitrage, modération, commentaire des matchs, réseaux sociaux, aide sur place : rejoins l’équipe bénévole de S4Gs pour nos tournois et le Streamathon.',
  kick: 'S’engager', h1: 'Deviens bénévole', lead: 'Nos tournois et le Streamathon existent grâce à une équipe de bénévoles, en ligne et sur place. Donne quelques heures, à ton rythme, pour les enfants que nous soutenons.',
  roles: {
    h2: 'Ce que tu peux faire',
    list: [
      { h3: 'Arbitrage', text: 'Suivre les matchs de la Mobile Cup, vérifier les résultats, répondre aux questions des joueuses et joueurs.' },
      { h3: 'Modération', text: 'Veiller au respect du code de conduite sur Discord et dans les chats des streams.' },
      { h3: 'Commentaire', text: 'Commenter les matchs en direct pendant les phases finales.' },
      { h3: 'Sur place', text: 'Accueil, installation et repas pendant le Streamathon, en Belgique, en France ou aux Philippines.' },
    ],
    note: 'Aussi : réseaux sociaux, création de contenu et traduction. Le bénévolat n’est pas rémunéré.',
  },
  form: {
    h2: 'Proposer ton aide', soon: 'Le formulaire arrive très bientôt. En attendant, écris-nous à', soonSubject: 'Devenir bénévole',
    testBanner: 'Mode test : les réponses ne sont envoyées nulle part.',
    h: { you: 'Toi', help: 'Ton aide', consents: 'Consentements' },
    nickname: 'Prénom ou pseudo', email: 'Adresse e-mail', email2: 'Confirme ton adresse e-mail', country: 'Pays de résidence', choose: 'Choisir…',
    discord: 'Pseudo Discord (facultatif)',
    age: 'Ton âge', a1617: '16 ou 17 ans', a18: '18 ans ou plus', under16: 'Moins de 16 ans',
    roles: 'Ce que tu aimerais faire', roleList: [['referee', 'Arbitrage des tournois'], ['moderation', 'Modération du Discord et des chats'], ['cast', 'Commentaire des matchs'], ['content', 'Réseaux sociaux et création de contenu'], ['onsite', 'Aide sur place au Streamathon'], ['translation', 'Traduction'], ['other', 'Autre']],
    events: 'Pour quel événement ? (facultatif)', eventList: [['mobile-cup', 'S4Gs Mobile Cup 2027 (mars 2027)'], ['streamathon', 'Streamathon 2027 (30 avril - 2 mai 2027)'], ['year-round', 'Toute l’année']],
    languages: 'Langues que tu parles (facultatif)', availability: 'Tes disponibilités (facultatif)', availabilityHelp: 'Par exemple : les week-ends de mars, en soirée.',
    message: 'Ton expérience ou un mot pour l’équipe (facultatif)',
    privacy: 'J’accepte que S4Gs utilise ces informations pour étudier ma candidature et me recontacter', privacyLink: 'confidentialité',
    newsletter: 'Je souhaite recevoir la newsletter de S4Gs (facultatif). Je peux me désinscrire à tout moment.',
    notice: 'Streamers 4 Good Squads ASBL utilise ces informations pour examiner ta candidature et organiser le bénévolat. Elles sont conservées un an après ta candidature. Les candidatures sont ouvertes dès 16 ans.',
    submit: 'Envoyer ma candidature', sending: 'Envoi…',
    done: 'Merci, ta candidature est envoyée ! Tu vas recevoir un e-mail de confirmation, et l’équipe te recontacte.',
    err: {
      email: 'Les deux adresses e-mail ne correspondent pas.', role: 'Choisis au moins une mission.', under16: 'Le bénévolat est ouvert à partir de 16 ans.',
      network: 'L’envoi n’a pas abouti. Vérifie ta connexion et réessaie.', busy: 'Trop d’envois en peu de temps. Réessaie dans quelques minutes.', refused: 'Envoi refusé : {msg}',
    },
  },
};
const en: typeof fr = {
  title: 'Become a volunteer | Streamers 4 Good Squads',
  description: 'Refereeing, moderation, match commentary, social media, on-site help: join the S4Gs volunteer team for our tournaments and the Streamathon.',
  kick: 'Get involved', h1: 'Become a volunteer', lead: 'Our tournaments and the Streamathon happen thanks to a team of volunteers, online and on site. Give a few hours, at your own pace, for the children we support.',
  roles: {
    h2: 'What you can do',
    list: [
      { h3: 'Refereeing', text: 'Follow Mobile Cup matches, check results, answer players’ questions.' },
      { h3: 'Moderation', text: 'Make sure the code of conduct is respected on Discord and in stream chats.' },
      { h3: 'Commentary', text: 'Commentate matches live during the finals.' },
      { h3: 'On site', text: 'Welcome, setup and meals during the Streamathon, in Belgium, France or the Philippines.' },
    ],
    note: 'Also: social media, content creation and translation. Volunteering is unpaid.',
  },
  form: {
    h2: 'Offer your help', soon: 'The form is coming very soon. In the meantime, write to us at', soonSubject: 'Becoming a volunteer',
    testBanner: 'Test mode: answers are not sent anywhere.',
    h: { you: 'You', help: 'Your help', consents: 'Consent' },
    nickname: 'First name or nickname', email: 'Email address', email2: 'Confirm your email address', country: 'Country of residence', choose: 'Choose…',
    discord: 'Discord username (optional)',
    age: 'Your age', a1617: '16 or 17', a18: '18 or over', under16: 'Under 16',
    roles: 'What you would like to do', roleList: [['referee', 'Tournament refereeing'], ['moderation', 'Discord and chat moderation'], ['cast', 'Match commentary'], ['content', 'Social media and content creation'], ['onsite', 'On-site help at the Streamathon'], ['translation', 'Translation'], ['other', 'Other']],
    events: 'For which event? (optional)', eventList: [['mobile-cup', 'S4Gs Mobile Cup 2027 (March 2027)'], ['streamathon', 'Streamathon 2027 (30 April - 2 May 2027)'], ['year-round', 'All year round']],
    languages: 'Languages you speak (optional)', availability: 'Your availability (optional)', availabilityHelp: 'For example: March weekends, in the evening.',
    message: 'Your experience or a word for the team (optional)',
    privacy: 'I agree that S4Gs uses this information to review my application and contact me', privacyLink: 'privacy',
    newsletter: 'I would like to receive the S4Gs newsletter (optional). I can unsubscribe at any time.',
    notice: 'Streamers 4 Good Squads ASBL uses this information to review your application and organise volunteering. It is kept for one year after you apply. Applications are open from age 16.',
    submit: 'Send my application', sending: 'Sending…',
    done: 'Thank you, your application has been sent! You will receive a confirmation email, and the team will get back to you.',
    err: {
      email: 'The two email addresses do not match.', role: 'Choose at least one role.', under16: 'Volunteering is open from age 16.',
      network: 'Sending failed. Check your connection and try again.', busy: 'Too many submissions in a short time. Try again in a few minutes.', refused: 'Submission refused: {msg}',
    },
  },
};
export const volunteerPage = (lang: string) => (lang === 'fr' ? fr : en);
