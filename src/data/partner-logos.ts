// Partenaires : logo et site (nom exact tel qu'écrit dans content.json).
// Logos : vignettes préparées par l'équipe (format paysage, environ 1,4:1), dans public/img/partners/ ; le logo remplit le bloc partenaire.
// url : site du partenaire (à défaut, sa page sur un réseau social), ouvert dans un nouvel onglet ; sans url, le bloc n'est pas un lien.
export type PartnerInfo = { logo?: string; url?: string };
export const PARTNERS: Record<string, PartnerInfo> = {
  "haca.studio": { logo: "/img/partners/haca-studio.webp", url: "https://haca.studio/" },
  "Tier One": { logo: "/img/partners/tier-one.webp", url: "https://tier.one/" },
  "BFBC": { logo: "/img/partners/bfbc.webp", url: "https://www.bfbc.org.ph/" },
  "La French Tech Manila": { logo: "/img/partners/la-french-tech-manila.webp", url: "https://www.facebook.com/lafrenchtechmanila" },
  "Pixiels": { logo: "/img/partners/pixiels.webp", url: "https://pixiels.be/" },
  "CIIT College": { logo: "/img/partners/ciit-college.webp", url: "https://www.ciit.edu.ph/" },
  "Top Gaming": { logo: "/img/partners/top-gaming.webp", url: "https://www.topgaming.be/" },
  "Manila MeetUps": { logo: "/img/partners/manila-meetups.webp", url: "https://discord.com/servers/twitch-philippines-and-manila-meetups-705123157438234734" },
  "The Komu TV": { logo: "/img/partners/the-komu-tv.webp", url: "https://www.thekomu.tv/" },
  "Maxbeat Philippines": { logo: "/img/partners/maxbeat-philippines.webp" },
  "Indie Games Group PH": { logo: "/img/partners/indie-games-group-ph.webp", url: "https://indiegamesphilippines.itch.io/" },
  "Red Cloud Interactive": { logo: "/img/partners/red-cloud-interactive.webp" },
  "Tito Steef's": { logo: "/img/partners/tito-steef-s.webp" },
  "The Union Cosplay": { logo: "/img/partners/the-union-cosplay.webp" },
  "Just Dance Philippines": { logo: "/img/partners/just-dance-philippines.webp" },
  "Exosphere Group": { logo: "/img/partners/exosphere-group.webp" },
  "MX Gaming Grounds": { logo: "/img/partners/mx-gaming-grounds.webp" },
  "Ani-One Philippines": { logo: "/img/partners/ani-one-philippines.webp", url: "https://www.youtube.com/@AniOnePhilippines" },
  "Day Night Explorers": { logo: "/img/partners/day-night-explorers.webp" },
  "Arterion Philippines": { logo: "/img/partners/arterion-philippines.webp" },
  "Video Games Federation Belgium": { logo: "/img/partners/video-games-federation-belgium.webp", url: "https://vgfb.be/" },
  "Checkpoint Lobby": { logo: "/img/partners/checkpoint-lobby.webp" },
  "ChildHope Philippines": { logo: "/img/partners/childhope-philippines.webp" },
  "Aid for Youth Philippines": { logo: "/img/partners/aid-for-youth-philippines.webp" },
  "ECPAT Philippines": { logo: "/img/partners/ecpat-philippines.webp" },
  "GDAP": { logo: "/img/partners/gdap.webp", url: "https://www.gdap.org.ph/" },
};
export const partner = (name: string): PartnerInfo => PARTNERS[name] || {};
