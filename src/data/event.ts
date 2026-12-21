// Données de l'événement (valeurs du guide technique, version du 25/11/2026 ; tournoi décalé de janvier à mars 2027 : Allan, 21 déc. 2026).
// En mars, Bruxelles reste à l'heure d'hiver (UTC+1) jusqu'au 28 mars 2027.
export const EVENT = {
  name: 'S4Gs Mobile Cup 2027',
  games: ['clash-royale', 'brawl-stars'] as const,
  dates: [
    { id: 'open', date: '2026-12-11' },
    { id: 'mini', date: '2026-12-27', end: '2026-12-28' },
    { id: 'q1', date: '2027-03-06', end: '2027-03-07' },
    { id: 'q2', date: '2027-03-13', end: '2027-03-14' },
    { id: 'finals', date: '2027-03-20', end: '2027-03-21' },
  ],
  zones: [
    { id: 'europe', from: '15:00', to: '18:00', hue: 'b' },
    { id: 'americas', from: '18:00', to: '21:00', hue: 'g' },
    { id: 'oceania', from: '09:00', to: '12:00', hue: 'y' },
  ],
} as const;
