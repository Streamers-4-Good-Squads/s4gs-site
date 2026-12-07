// Partenaires : logo, couleur de fond du logo et site (nom exact tel qu'écrit dans content.json).
// Logos : seulement ceux fournis par les partenaires (dossier SharePoint « Logos Partners »), dans public/img/partners/.
// fit 'cover' : logo sur image de fond, recadré pour remplir le bloc ; sinon le logo est posé sur sa couleur de fond (bg).
// url : site du partenaire, ouvert dans un nouvel onglet ; sans url, le bloc n'est pas un lien.
export type PartnerInfo = { logo?: string; bg?: string; fit?: 'cover'; url?: string };
export const PARTNERS: Record<string, PartnerInfo> = {
  'CIIT College': { logo: '/img/partners/ciit.webp', bg: '#01344b', url: 'https://www.ciit.edu.ph/' },
  'Indie Games Group PH': { logo: '/img/partners/igg-ph.webp', fit: 'cover', url: 'https://indiegamesphilippines.itch.io/' },
  'Red Cloud Interactive': { logo: '/img/partners/red-cloud.webp', bg: '#fefdfe' },
  "Tito Steef's": { logo: '/img/partners/tito-steefs.webp', bg: '#112b4e' },
  'Manila MeetUps': { logo: '/img/partners/manila-meetups.webp', bg: '#ffffff', url: 'https://discord.com/servers/twitch-philippines-and-manila-meetups-705123157438234734' },
  'Just Dance Philippines': { logo: '/img/partners/just-dance-ph.webp', fit: 'cover' },
  'Maxbeat Philippines': { logo: '/img/partners/maxbeat.webp', bg: '#b71225' },
  'La French Tech Manila': { logo: '/img/partners/la-french-tech.webp', bg: '#ffffff', url: 'https://lafrenchtech.com/en/community/philippines/' },
  Pixiels: { url: 'https://pixiels.be/' },
  'Tier One': { url: 'https://tier.one/' },
};
export const partner = (name: string): PartnerInfo => PARTNERS[name] || {};
