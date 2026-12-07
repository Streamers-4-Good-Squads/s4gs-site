// Partenaires : logo, couleur de fond du logo et site (nom exact tel qu'écrit dans content.json).
// Logos : seulement ceux fournis par les partenaires (dossier SharePoint « Logos Partners »), dans public/img/partners/.
// Le logo (avec son propre fond, coins arrondis) est posé dans le bloc partenaire habituel.
// url : site du partenaire, ouvert dans un nouvel onglet ; sans url, le bloc n'est pas un lien.
export type PartnerInfo = { logo?: string; url?: string };
export const PARTNERS: Record<string, PartnerInfo> = {
  'CIIT College': { logo: '/img/partners/ciit.webp', url: 'https://www.ciit.edu.ph/' },
  'Indie Games Group PH': { logo: '/img/partners/igg-ph.webp', url: 'https://indiegamesphilippines.itch.io/' },
  'Red Cloud Interactive': { logo: '/img/partners/red-cloud.webp' },
  "Tito Steef's": { logo: '/img/partners/tito-steefs.webp' },
  'Manila MeetUps': { logo: '/img/partners/manila-meetups.webp', url: 'https://discord.com/servers/twitch-philippines-and-manila-meetups-705123157438234734' },
  'Just Dance Philippines': { logo: '/img/partners/just-dance-ph.webp' },
  'Maxbeat Philippines': { logo: '/img/partners/maxbeat.webp' },
  'La French Tech Manila': { logo: '/img/partners/la-french-tech.webp', url: 'https://lafrenchtech.com/en/community/philippines/' },
  Pixiels: { url: 'https://pixiels.be/' },
  'Tier One': { url: 'https://tier.one/' },
};
export const partner = (name: string): PartnerInfo => PARTNERS[name] || {};
