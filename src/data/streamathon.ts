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
};

export const STREAMATHON = {
  id: 'streamathon-2027',

  // Événements sur place de l'édition 2027 (Allan, 11 déc. 2026) : Belgique et Philippines, lieux à confirmer.
  onSite: {
    BE: { fr: 'Belgique, lieu à confirmer', en: 'Belgium, venue to be confirmed' },
    PH: { fr: 'Philippines, lieu à confirmer', en: 'Philippines, venue to be confirmed' },
  } as Record<string, L>,

  questions: [
    {
      id: 'room',
      type: 'radio',
      required: true,
      venues: ['BE'],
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
      venues: ['BE'],
      mode: 'onsite',
      label: { fr: 'Matériel à emprunter sur place (facultatif)', en: 'Gear to borrow on site (optional)' },
      help: {
        fr: 'Tu peux emprunter au maximum une tour de PC et un écran. Clavier, souris, casque, micro, webcam et câbles ne sont pas fournis : pense à apporter les tiens. Si tu ne coches rien, on considère que tu viens avec tout ton matériel.',
        en: 'You can borrow at most one PC tower and one screen. Keyboard, mouse, headset, microphone, webcam and cables are not provided: remember to bring your own. If you tick nothing, we assume you bring all your gear.',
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
      venues: ['BE'],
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
      id: 'allergy',
      type: 'radio',
      required: true,
      venues: ['BE'],
      mode: 'onsite',
      label: { fr: 'As-tu des allergies ou intolérances alimentaires ?', en: 'Do you have any food allergies or intolerances?' },
      options: [
        { value: 'no', label: { fr: 'Non', en: 'No' } },
        { value: 'yes', label: { fr: 'Oui', en: 'Yes' } },
      ],
    },
    {
      id: 'allergyDetails',
      type: 'text',
      required: true,
      venues: ['BE'],
      mode: 'onsite',
      showIf: { id: 'allergy', value: 'yes' },
      label: { fr: 'Lesquelles ?', en: 'Which ones?' },
      help: { fr: 'Précise-les (par exemple arachides, gluten, lactose) pour que l’équipe prévoie des repas adaptés.', en: 'Please list them (for example peanuts, gluten, lactose) so the team can plan suitable meals.' },
    },
    {
      // Acompte : seulement pour l'événement sur place aux Philippines (Allan, 11 déc. 2026)
      id: 'retainer',
      type: 'checkbox',
      required: true,
      venues: ['PH'],
      mode: 'onsite',
      label: { fr: 'Acompte pour participer sur place aux Philippines', en: 'Deposit to take part on site in the Philippines' },
      help: {
        fr: 'Pour confirmer ta place sur place, un acompte de l’équivalent de 3 € est demandé, payé en pesos philippins. Ce n’est pas un don. L’équipe te communiquera le montant exact et comment le payer.',
        en: 'To confirm your on-site spot, a deposit equivalent to €3 is required, paid in Philippine pesos. It is not a donation. The team will tell you the exact amount and how to pay.',
      },
      options: [{ value: 'accepted', label: { fr: 'J’accepte de payer cet acompte', en: 'I agree to pay this deposit' } }],
    },
    {
      id: 'needs',
      type: 'textarea',
      mode: 'onsite',
      label: { fr: 'Besoins particuliers sur place (facultatif)', en: 'Specific needs on site (optional)' },
      help: { fr: 'Accessibilité, alimentation, horaires… pour qu’on puisse s’organiser.', en: 'Accessibility, food, timing… so we can plan ahead.' },
    },
  ] as StreamQuestion[],
};
