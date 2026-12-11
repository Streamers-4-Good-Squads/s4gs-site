const fr = {
  participate: {
    head: { title: 'Participer | Streamers 4 Good Squads', description: 'Streamer, devenir partenaire, jouer à la Mobile Cup ou soutenir S4Gs : toutes les façons de rejoindre l’aventure.', kick: 'S’engager', h1: 'Rejoignez l’aventure S4Gs', lead: 'Un projet collectif avec des streamers, des bénévoles, des partenaires, des spectatrices et des spectateurs.' },
    cards: [
      { h3: 'Jouer à la Mobile Cup', text: 'Un tournoi gratuit et en ligne sur Clash Royale et Brawl Stars, du 27 décembre 2026 au 31 janvier 2027.', cta: 'Voir le tournoi', to: 'mobile-cup' },
      { h3: 'Devenir streamer', text: 'Streamez pour la cause, sur place ou à distance, lors de nos événements.', cta: 'Rejoindre le Discord', to: 'discord' },
      { h3: 'Devenir partenaire', text: 'Visibilité auprès d’une communauté engagée et association à un projet solidaire.', cta: 'Nous écrire', to: 'mail', subject: 'Partenariat S4Gs' },
      { h3: 'Soutenir le projet', text: 'Partagez l’événement, suivez les streams ou faites un don.', cta: 'Faire un don', to: 'donate' },
    ],
    cta: { h2: 'Une question avant de vous lancer ?', text: 'Écrivez-nous ou venez en parler sur notre Discord, l’équipe vous répond.' },
  },
  donate: {
    head: { title: 'Faire un don | Streamers 4 Good Squads', description: 'Chaque don soutient la mission de S4Gs auprès des enfants des rues et des jeunes mères mineures seules aux Philippines, et des enfants victimes d’abus dans le monde.', kick: 'Soutenir', h1: 'Chaque don peut changer une vie', lead: 'Nos événements mobilisent les communautés de streaming et de gaming pour soutenir les enfants des rues et les jeunes mères mineures seules aux Philippines, ainsi que les enfants victimes d’abus dans le monde.' },
    impact: { tag: 'Impact', h3: 'Vos dons améliorent directement les conditions de vie des enfants soutenus', text: 'Chaque contribution compte, quel que soit son montant.' },
    points: [{ h3: 'Alimentation', text: 'Des repas réguliers pour les enfants accueillis.' }, { h3: 'Éducation', text: 'Un accès à l’école.' }, { h3: 'Soins médicaux', text: 'Un suivi de santé.' }, { h3: 'Foyer sûr', text: 'Un cadre stable.' }],
    donate: { h2: 'Faire un don', text: 'Choisis le moyen qui te convient, sur des plateformes de paiement sécurisées. Même modeste, chaque don compte. Tous les dons vont aux missions humanitaires ; la gestion de l’association est financée par les sponsors.', cta: 'Donner maintenant' },
    ways: {
      h2: 'Trois façons de donner', jump: 'Voir les moyens de don',
      list: [
        { h3: 'Streamlabs Charity', text: 'La plateforme de nos événements en direct. Montant libre.', cta: 'Donner via Streamlabs' },
        { h3: 'Carte bancaire', text: 'Montant libre, en euros, en une fois ou chaque mois. Paiement sécurisé par Stripe.', cta: 'Donner par carte' },
        { h3: 'PayPal', text: 'Avec ton compte PayPal ou une carte bancaire. Montant libre.', cta: 'Donner via PayPal' },
      ],
      note: 'Pendant nos événements, chaque joueuse et chaque joueur peut aussi avoir sa propre page de collecte. Aucune attestation fiscale n’est délivrée.',
    },
    player: {
      h3: 'Tu soutiens une joueuse ou un joueur de la Mobile Cup ?', label: 'Son pseudo dans le tournoi',
      help: 'Ton don par carte ou par PayPal comptera pour sa collecte et pour son continent : il est ajouté à la main au classement par l’équipe, après vérification. Pratique si tu ne peux pas donner sur Streamlabs, par exemple depuis les États-Unis.',
      paypal: 'Avec PayPal, écris ce pseudo dans la note du don :', ok: 'Le pseudo sera transmis avec ton paiement par carte.',
    },
    more: { h3: 'Transparence et engagement', text: 'Pour qui, comment nous agissons et où va chaque don.', cta: 'Lire notre mission' },
  },
};
const en = {
  participate: {
    head: { title: 'Get involved | Streamers 4 Good Squads', description: 'Stream, become a partner, play the Mobile Cup or support S4Gs: every way to join the adventure.', kick: 'Get involved', h1: 'Join the S4Gs adventure', lead: 'A collective project with streamers, volunteers, partners and viewers.' },
    cards: [
      { h3: 'Play the Mobile Cup', text: 'A free online tournament on Clash Royale and Brawl Stars, from 27 December 2026 to 31 January 2027.', cta: 'See the tournament', to: 'mobile-cup' },
      { h3: 'Become a streamer', text: 'Stream for the cause, on site or remotely, during our events.', cta: 'Join the Discord', to: 'discord' },
      { h3: 'Become a partner', text: 'Visibility with an engaged community and a link to humanitarian activities.', cta: 'Write to us', to: 'mail', subject: 'S4Gs partnership' },
      { h3: 'Support the project', text: 'Share the event, watch the streams or donate.', cta: 'Donate', to: 'donate' },
    ],
    cta: { h2: 'A question before you start?', text: 'Write to us or come and chat on our Discord, the team will answer.' },
  },
  donate: {
    head: { title: 'Donate | Streamers 4 Good Squads', description: 'Every donation supports the S4Gs mission for street children and young single mothers who are minors in the Philippines, and children who survived abuse worldwide.', kick: 'Support', h1: 'Every donation can change a life', lead: 'Our events mobilise streaming and gaming communities to support street children and young single mothers who are minors in the Philippines, and children who survived abuse worldwide.' },
    impact: { tag: 'Impact', h3: 'Your donations directly improve the living conditions of the children supported', text: 'Every contribution counts, whatever its amount.' },
    points: [{ h3: 'Meals', text: 'Regular food for the children in care.' }, { h3: 'Education', text: 'Access to school.' }, { h3: 'Medical care', text: 'Health follow-up.' }, { h3: 'Safe home', text: 'A stable setting.' }],
    donate: { h2: 'Donate', text: 'Pick the option that suits you, on secure payment platforms. Even a small gift counts. All donations go to the humanitarian missions; the running of the association is funded by sponsors.', cta: 'Donate now' },
    ways: {
      h2: 'Three ways to give', jump: 'See the ways to give',
      list: [
        { h3: 'Streamlabs Charity', text: 'The platform of our live events. Any amount.', cta: 'Give via Streamlabs' },
        { h3: 'Bank card', text: 'Any amount, in euros, once or every month. Secure payment by Stripe.', cta: 'Give by card' },
        { h3: 'PayPal', text: 'With your PayPal account or a bank card. Any amount.', cta: 'Give via PayPal' },
      ],
      note: 'During our events, each player can also have their own fundraising page. No tax receipt is issued.',
    },
    player: {
      h3: 'Supporting a Mobile Cup player?', label: 'Their tournament nickname',
      help: 'Your card or PayPal donation will count for their fundraising and their continent: staff add it to the ranking by hand after checking. Handy if you cannot give on Streamlabs, for example from the United States.',
      paypal: 'With PayPal, write this nickname in the donation note:', ok: 'The nickname will be sent with your card payment.',
    },
    more: { h3: 'Transparency and commitment', text: 'Who we help, how we act and where each donation goes.', cta: 'Read our mission' },
  },
};
export const extraPage = (l: string) => (l === 'fr' ? fr : en);
