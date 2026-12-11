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
      id: 'gear',
      type: 'radio',
      required: true,
      mode: 'onsite',
      label: { fr: 'Tu viens avec ton matériel ?', en: 'Will you bring your own gear?' },
      options: [
        { value: 'all', label: { fr: 'Oui, tout mon matériel', en: 'Yes, all my gear' } },
        { value: 'part', label: { fr: 'En partie', en: 'Some of it' } },
        { value: 'none', label: { fr: 'Non, j’aurai besoin d’un poste', en: 'No, I will need a setup' } },
      ],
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
