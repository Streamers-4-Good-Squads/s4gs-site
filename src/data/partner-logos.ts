// Logos des partenaires (nom exact tel qu'écrit dans content.json -> fichier dans public/img/partners/).
// Seulement des logos fournis par les partenaires (dossier SharePoint « Logos Partners ») ; sans logo, le nom s'affiche en texte.
export const PARTNER_LOGOS: Record<string, string> = {
  'CIIT College': '/img/partners/ciit.webp',
  'Indie Games Group PH': '/img/partners/igg-ph.webp',
  'Red Cloud Interactive': '/img/partners/red-cloud.webp',
  "Tito Steef's": '/img/partners/tito-steefs.webp',
  'Manila MeetUps': '/img/partners/manila-meetups.webp',
  'Just Dance Philippines': '/img/partners/just-dance-ph.webp',
  'Maxbeat Philippines': '/img/partners/maxbeat.webp',
  'La French Tech Manila': '/img/partners/la-french-tech.webp',
};
export const partnerLogo = (name: string) => PARTNER_LOGOS[name];
