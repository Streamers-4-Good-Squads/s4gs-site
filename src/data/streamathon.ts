// Formulaire d'inscription des streamers au Streamathon 2027.
// Tout ce qui change selon le pays se règle ici, sans toucher au formulaire.
//
// 1. onSite : événements sur place (code du pays de l'événement). La question « À quel événement ? »
//    propose ces événements et « en ligne ». Elle est présélectionnée quand le pays de résidence
//    a un événement, mais reste libre (Allan, 11 déc. 2026 : des Français viennent en Belgique,
//    des Néerlandais aux Philippines).
// 2. questions : questions en plus des champs de base. Pour chacune :
//    - countries : pays de résidence (ISO, ex. 'BE') où la question est posée. Absent = tous les pays.
//    - venues : événements sur place choisis (clés de onSite) où la question est posée. Absent = tous.
//    - mode : 'onsite' (seulement sur place), 'online' (seulement en ligne). Absent = les deux.
//    - required : réponse obligatoire quand la question est affichée.
//    - showIf : la question n'apparaît que si la question { id } a la réponse { value } (ex. détail des allergies).
//    - tel : champ texte pour un numéro de téléphone.
//    - notice : texte d'aide mis en évidence (ex. acompte aux Philippines, retour de Nico du 14 déc. 2026).
//    Les réponses arrivent dans le champ « answers » des données envoyées, sous l'identifiant (id).

type L = { fr: string; en: string };
export type StreamQuestion = {
  id: string;
  type: 'radio' | 'checkbox' | 'text' | 'textarea';
  label: L;
  help?: L;
  options?: { value: string; label: L }[];
  required?: boolean;
  countries?: string[];
  venues?: string[];
  mode?: 'onsite' | 'online';
  showIf?: { id: string; value: string };
  tel?: boolean; // champ texte de numéro de téléphone (clavier numérique sur mobile)
  notice?: boolean; // texte d'aide mis en évidence (plus grand, encadré), pour une information à ne pas manquer
};

export const STREAMATHON = {
  id: 'streamathon-2027',

  // Événements sur place de l'édition 2027 (Allan, 11 déc. 2026) : Belgique et Philippines, lieux à confirmer.
  // France ajoutée le 21 déc. 2026 (Allan, lisez-moi Google Ads v2) : mêmes questions que la Belgique.
  onSite: {
    BE: { fr: 'Belgique, lieu à confirmer', en: 'Belgium, venue to be confirmed' },
    FR: { fr: 'France, lieu à confirmer', en: 'France, venue to be confirmed' },
    PH: { fr: 'Philippines, lieu à confirmer', en: 'Philippines, venue to be confirmed' },
  } as Record<string, L>,

  questions: [
    {
      // Belgique : présence sur le week-end, pour les repas et le planning (Allan, 14 déc. 2026).
      // Édition 2027 : du vendredi 30 avril au dimanche 2 mai 2027 (Allan, 14 déc. 2026).
      id: 'days',
      type: 'checkbox',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Quels jours seras-tu présente ou présent ?', en: 'Which days will you be there?' },
      options: [
        { value: 'fri', label: { fr: 'Vendredi 30 avril', en: 'Friday 30 April' } },
        { value: 'sat', label: { fr: 'Samedi 1er mai', en: 'Saturday 1 May' } },
        { value: 'sun', label: { fr: 'Dimanche 2 mai', en: 'Sunday 2 May' } },
      ],
    },
    {
      id: 'arrival',
      type: 'text',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Heures d’arrivée et de départ prévues', en: 'Planned arrival and departure times' },
      help: { fr: 'Même approximatives, par exemple « samedi 10 h - dimanche 18 h ». Tu pourras les préciser plus tard.', en: 'Even rough ones, for example “Saturday 10 am - Sunday 6 pm”. You can update them later.' },
    },
    {
      id: 'transport',
      type: 'radio',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Comment viendras-tu ?', en: 'How will you get there?' },
      options: [
        { value: 'car', label: { fr: 'En voiture (besoin d’une place de parking)', en: 'By car (parking space needed)' } },
        { value: 'public', label: { fr: 'En transports en commun', en: 'By public transport' } },
        { value: 'dropoff', label: { fr: 'Quelqu’un me dépose', en: 'Someone drops me off' } },
        { value: 'other', label: { fr: 'Autre', en: 'Other' } },
      ],
    },
    {
      id: 'room',
      type: 'radio',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Dans quelle salle préfères-tu streamer ?', en: 'Which room would you rather stream in?' },
      help: { fr: 'Les deux salles fonctionnent en parallèle pendant tout le week-end.', en: 'Both rooms run side by side all weekend.' },
      options: [
        { value: 'calm', label: { fr: 'Salle calme : discussion, créatif, streams posés', en: 'Quiet room: talk, creative, relaxed streams' } },
        { value: 'loud', label: { fr: 'Salle bruyante : jeux, défis, ambiance', en: 'Loud room: games, challenges, hype' } },
        { value: 'any', label: { fr: 'Pas de préférence', en: 'No preference' } },
      ],
    },
    {
      // Philippines. En Belgique, la question « loan » la remplace (Allan, 14 déc. 2026).
      id: 'gear',
      type: 'radio',
      required: true,
      venues: ['PH'],
      mode: 'onsite',
      label: { fr: 'Tu viens avec ton matériel ?', en: 'Will you bring your own gear?' },
      options: [
        { value: 'all', label: { fr: 'Oui, tout mon matériel', en: 'Yes, all my gear' } },
        { value: 'part', label: { fr: 'En partie', en: 'Some of it' } },
        { value: 'none', label: { fr: 'Non, j’aurai besoin d’un poste', en: 'No, I will need a setup' } },
      ],
    },
    {
      // Belgique : prêt d'une tour de PC et d'un écran au maximum, rien d'autre (Allan, 14 déc. 2026)
      id: 'loan',
      type: 'checkbox',
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Matériel à emprunter sur place (facultatif)', en: 'Gear to borrow on site (optional)' },
      help: {
        fr: 'Tu peux emprunter au maximum une tour de PC et un écran. Clavier, souris, casque, micro et webcam ne sont pas fournis : pense à apporter les tiens. Les multiprises, câbles réseau et autres câbles de branchement sont prévus sur place. Si tu ne coches rien, on considère que tu viens avec tout ton matériel.',
        en: 'You can borrow at most one PC tower and one screen. Keyboard, mouse, headset, microphone and webcam are not provided: remember to bring your own. Power strips, network cables and other connection cables are provided on site. If you tick nothing, we assume you bring all your gear.',
      },
      options: [
        { value: 'pc-tower', label: { fr: 'Une tour de PC', en: 'A PC tower' } },
        { value: 'screen', label: { fr: 'Un écran', en: 'A screen' } },
      ],
    },
    {
      // Belgique : les streamers sont nourris sur place (Allan, 14 déc. 2026). Pas de repas vegan.
      id: 'diet',
      type: 'radio',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Repas : quel est ton régime alimentaire ?', en: 'Meals: what is your diet?' },
      help: { fr: 'Les repas sont offerts aux streamers pendant l’événement. Nous ne pouvons pas proposer de repas vegan.', en: 'Meals are provided to streamers during the event. We cannot offer vegan meals.' },
      options: [
        { value: 'all', label: { fr: 'Je mange de tout', en: 'I eat everything' } },
        { value: 'vegetarian', label: { fr: 'Végétarien (ni viande ni poisson)', en: 'Vegetarian (no meat or fish)' } },
        { value: 'no-pork', label: { fr: 'Sans porc', en: 'No pork' } },
      ],
    },
    {
      // Allergies : réponse facultative et accord donné par une case dédiée (consentement explicite, art. 9.2.a RGPD ;
      // dossier RGPD de Killyan, 16 déc. 2026). Données effacées 30 jours après l'événement.
      id: 'allergy',
      type: 'radio',
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'As-tu des allergies ou intolérances alimentaires ? (facultatif)', en: 'Do you have any food allergies or intolerances? (optional)' },
      options: [
        { value: 'no', label: { fr: 'Non', en: 'No' } },
        { value: 'yes', label: { fr: 'Oui', en: 'Yes' } },
      ],
    },
    {
      id: 'allergyDetails',
      type: 'text',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      showIf: { id: 'allergy', value: 'yes' },
      label: { fr: 'Lesquelles ?', en: 'Which ones?' },
      help: { fr: 'Précise-les (par exemple arachides, gluten, lactose).', en: 'Please list them (for example peanuts, gluten, lactose).' },
    },
    {
      id: 'allergyConsent',
      type: 'checkbox',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      showIf: { id: 'allergy', value: 'yes' },
      label: { fr: 'Ton accord pour tes allergies', en: 'Your consent for your allergies' },
      options: [{ value: 'yes', label: { fr: 'J’accepte que S4Gs utilise les informations sur mes allergies uniquement pour adapter les repas pendant l’événement. Elles seront effacées 30 jours après.', en: 'I agree that S4Gs may use information about my allergies only to adapt meals during the event. It will be deleted 30 days afterwards.' } }],
      help: { fr: 'Sans cet accord, ne remplis pas la question sur les allergies : tu pourras en parler directement à l’équipe.', en: 'Without this consent, leave the allergy question blank: you can talk to the team directly.' },
    },
    {
      id: 'tshirt',
      type: 'radio',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Taille de t-shirt', en: 'T-shirt size' },
      options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'].map((t) => ({ value: t.toLowerCase(), label: { fr: t, en: t } })),
    },
    {
      // Contact d'urgence : important pour les personnes mineures (Allan, 14 déc. 2026)
      id: 'emergencyName',
      type: 'text',
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Contact d’urgence : nom et lien avec toi', en: 'Emergency contact: name and relationship' },
      help: { fr: 'Une personne que l’équipe peut joindre pendant l’événement, par exemple « Marie Dupont, mère ». Préviens-la : nous n’utiliserons son numéro qu’en cas d’urgence pendant l’événement, puis il sera supprimé avec ton inscription.', en: 'Someone the team can reach during the event, for example “Mary Smith, mother”. Please let this person know you are listing them: we will only use their number in an emergency during the event, and it will be deleted along with your registration.' },
    },
    {
      id: 'emergencyPhone',
      type: 'text',
      tel: true,
      required: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Contact d’urgence : téléphone', en: 'Emergency contact: phone' },
    },
    {
      id: 'phone',
      type: 'text',
      tel: true,
      venues: ['BE', 'FR'],
      mode: 'onsite',
      label: { fr: 'Ton numéro de téléphone (facultatif)', en: 'Your phone number (optional)' },
      help: { fr: 'Pour te joindre le jour même.', en: 'So we can reach you on the day.' },
    },
    {
      // Acompte : seulement pour l'événement sur place aux Philippines (Allan, 11 déc. 2026).
      // En anglais « retainer » et texte mis en évidence (retour de Nico, 14 déc. 2026).
      id: 'retainer',
      type: 'checkbox',
      required: true,
      notice: true,
      venues: ['PH'],
      mode: 'onsite',
      label: { fr: 'Acompte pour participer sur place aux Philippines', en: 'Retainer to take part on site in the Philippines' },
      help: {
        fr: 'Pour confirmer ta place sur place, un acompte de l’équivalent de 3 € est demandé, payé en pesos philippins. Ce n’est pas un don. L’équipe te communiquera le montant exact et comment le payer.',
        en: 'To confirm your on-site spot, a retainer equivalent to €3 is required, paid in Philippine pesos. It is not a donation. The team will tell you the exact amount and how to pay.',
      },
      options: [{ value: 'accepted', label: { fr: 'J’accepte de payer cet acompte', en: 'I agree to pay this retainer' } }],
    },
    {
      // Philippines : repas sur place au choix (retour de Nico, 14 déc. 2026). Rien de coché = pas de repas.
      id: 'mealsPH',
      type: 'checkbox',
      venues: ['PH'],
      mode: 'onsite',
      label: { fr: 'Coche les repas que tu souhaites prendre sur place', en: 'Tick the meals you wish to have on site' },
      options: [
        { value: 'sat-lunch', label: { fr: 'Déjeuner du samedi', en: 'Saturday lunch' } },
        { value: 'sun-lunch', label: { fr: 'Déjeuner du dimanche', en: 'Sunday lunch' } },
        { value: 'sat-snack', label: { fr: 'Collation du samedi', en: 'Saturday snack' } },
        { value: 'sun-snack', label: { fr: 'Collation du dimanche', en: 'Sunday snack' } },
      ],
    },
    {
      id: 'needs',
      type: 'textarea',
      mode: 'onsite',
      label: { fr: 'Besoins particuliers sur place (facultatif)', en: 'Specific needs on site (optional)' },
      help: { fr: 'Accessibilité, alimentation, horaires… pour qu’on puisse s’organiser.', en: 'Accessibility, food, timing… so we can plan ahead.' },
    },
    // Questions pour tout le monde, sur place et en ligne (Allan, 14 déc. 2026)
    {
      id: 'discord',
      type: 'text',
      required: true,
      label: { fr: 'Ton pseudo Discord', en: 'Your Discord username' },
      help: { fr: 'Pour la coordination avec l’équipe et les autres streamers.', en: 'For coordination with the team and the other streamers.' },
    },
    {
      id: 'streamLang',
      type: 'checkbox',
      label: { fr: 'Langue de tes streams (facultatif)', en: 'Language of your streams (optional)' },
      options: [
        { value: 'fr', label: { fr: 'Français', en: 'French' } },
        { value: 'nl', label: { fr: 'Néerlandais', en: 'Dutch' } },
        { value: 'en', label: { fr: 'Anglais', en: 'English' } },
        { value: 'other', label: { fr: 'Autre', en: 'Other' } },
      ],
    },
    {
      id: 'firstTime',
      type: 'radio',
      label: { fr: 'Est-ce ta première participation à un Streamathon S4Gs ? (facultatif)', en: 'Is this your first S4Gs Streamathon? (optional)' },
      options: [
        { value: 'yes', label: { fr: 'Oui', en: 'Yes' } },
        { value: 'no', label: { fr: 'Non, j’ai déjà participé', en: 'No, I have taken part before' } },
      ],
    },
    {
      id: 'collab',
      type: 'radio',
      label: { fr: 'Aimerais-tu faire des streams communs avec d’autres streamers ? (facultatif)', en: 'Would you like to do joint streams with other streamers? (optional)' },
      options: [
        { value: 'yes', label: { fr: 'Oui', en: 'Yes' } },
        { value: 'maybe', label: { fr: 'Peut-être', en: 'Maybe' } },
        { value: 'no', label: { fr: 'Non', en: 'No' } },
      ],
    },
    {
      id: 'shared',
      type: 'radio',
      label: { fr: 'Streames-tu à plusieurs sur ta chaîne ? (facultatif)', en: 'Do several people stream on your channel? (optional)' },
      options: [
        { value: 'no', label: { fr: 'Non, je streame seule ou seul', en: 'No, I stream alone' } },
        { value: 'yes', label: { fr: 'Oui, nous sommes plusieurs', en: 'Yes, there are several of us' } },
      ],
    },
    {
      id: 'sharedDetails',
      type: 'text',
      showIf: { id: 'shared', value: 'yes' },
      label: { fr: 'Combien êtes-vous, et qui participera au Streamathon ? (facultatif)', en: 'How many of you are there, and who will take part in the Streamathon? (optional)' },
    },
  ] as StreamQuestion[],
};
