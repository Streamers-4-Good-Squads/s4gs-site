export interface ParentStrings {
  title: string; h1: string; lead: string; intro: string[]; noToken: string; testBanner: string;
  name: string; relation: string; parent: string; guardian: string; email: string; emailHelp: string;
  c: { take: string; data: string; image: string; prizes: string; fundraising: string };
  photo: { legend: string; yes: string; no: string }; keep: string;
  accept: string; refuse: string; withdrawH: string; withdrawText: string; withdraw: string; sending: string;
  done: { accepted: string; refused: string; withdrawn: string }; err: string; privacy: string; rules: string;
  // Variante Streamathon (lien envoyé au parent avec &e=streamathon)
  st: { lead: string; intro: string[]; c: { take: string; data: string; image: string; fundraising: string }; withdrawText: string; refused: string };
}
export const parentsFr: ParentStrings = {
  title: 'Accord parental | S4Gs Mobile Cup 2027', h1: 'Accord parental', lead: 'Votre enfant s’est inscrit à la S4Gs Mobile Cup 2027. Sans votre accord avant le check-in, il ou elle ne pourra pas jouer.',
  intro: ['Streamers 4 Good Squads est une association belge (ASBL). La S4Gs Mobile Cup est un tournoi en ligne, gratuit et sans achat obligatoire, sur Clash Royale et Brawl Stars.', 'Nous recueillons les données nécessaires à l’inscription (pseudo, identifiant de jeu, pseudo Discord, e-mail, pays). Les matchs peuvent être diffusés en direct. Aucun contact privé entre un membre du staff et une personne mineure n’est autorisé.', 'Votre enfant peut participer à la collecte de dons uniquement auprès de sa famille et de ses proches. Aucun don ne donne d’avantage dans la compétition.'],
  noToken: 'Ce lien est incomplet. Ouvrez-le depuis l’e-mail que vous avez reçu.', testBanner: 'Mode test : aucune donnée n’est envoyée pour le moment.',
  name: 'Nom du parent ou du tuteur légal', relation: 'Lien avec la personne inscrite', parent: 'Parent', guardian: 'Tuteur légal', email: 'Votre adresse e-mail', emailHelp: 'Pour toute question avec la personne référente de la protection des mineurs.',
  c: { take: 'J’autorise mon enfant à participer à la S4Gs Mobile Cup, en ligne, dans le respect du règlement.', data: 'J’accepte le traitement des données de mon enfant conformément à la politique de confidentialité.', image: 'J’accepte que le pseudo et les matchs de mon enfant puissent être montrés pendant les diffusions.', prizes: 'J’accepte que mon enfant puisse recevoir un prix. En cas de victoire, S4Gs me contactera pour la remise du prix.', fundraising: 'J’accepte que mon enfant participe à la compétition de collecte, uniquement auprès de la famille et des proches.' },
  // Accord à l'image séparé de l'accord à la participation (dossier RGPD, action 22)
  photo: { legend: 'Image de votre enfant', yes: 'J’accepte la participation, avec diffusion de son image : mon enfant pourra apparaître dans les lives, rediffusions et publications de S4Gs.', no: 'J’accepte la participation, sans diffusion de son image : l’équipe veillera à ne pas le ou la filmer.' },
  keep: 'Seule l’équipe de S4Gs a accès à ces données. Elles ne sont jamais vendues et sont supprimées 6 mois après l’événement, les allergies 30 jours après. Pour toute question, écrivez à contact@s4gs.org : notre référente protection des données, Sandrine, vous répondra.',
  accept: 'Je donne mon accord', refuse: 'Je refuse', withdrawH: 'Retirer mon accord', withdrawText: 'Retirer votre accord retire votre enfant du tournoi et déclenche la suppression de ses données.', withdraw: 'Je retire mon accord', sending: 'Envoi en cours...',
  done: { accepted: 'Merci, votre accord est enregistré. Vous allez recevoir un e-mail de confirmation.', refused: 'Votre refus est enregistré. Votre enfant ne participera pas cette fois.', withdrawn: 'Votre retrait est enregistré. Les données de votre enfant seront supprimées.' }, err: 'L’envoi a échoué. Réessayez, ou écrivez à contact@s4gs.org.', privacy: 'Confidentialité', rules: 'Règlement',
  st: {
    lead: 'Votre enfant s’est inscrit comme streamer au S4Gs Streamathon 2027 (du 30 avril au 2 mai 2027). Sans votre accord, il ou elle ne pourra pas participer.',
    intro: ['Streamers 4 Good Squads est une association belge (ASBL). Le Streamathon est un week-end de stream au profit de notre mission, sur place ou en ligne selon le pays.', 'Nous recueillons uniquement les données nécessaires à l’organisation. Aucun contact privé n’est autorisé entre l’équipe et les personnes mineures.'],
    c: { take: 'J’autorise mon enfant à participer au S4Gs Streamathon 2027 comme streamer, en ligne ou sur place selon son pays.', data: 'J’accepte le traitement des données de mon enfant conformément à la politique de confidentialité.', image: 'J’accepte que les streams de mon enfant pendant l’événement soient relayés par S4Gs.', fundraising: 'J’accepte que mon enfant invite son public à soutenir la mission de S4Gs pendant ses streams.' },
    withdrawText: 'Retirer votre accord retire votre enfant du Streamathon et déclenche la suppression de ses données.',
    refused: 'Votre refus est enregistré. Votre enfant ne participera pas au Streamathon cette fois.',
  },
};
export const parentsEn: ParentStrings = {
  title: 'Parental consent | S4Gs Mobile Cup 2027', h1: 'Parental consent', lead: 'Your child has registered for the S4Gs Mobile Cup 2027. Without your consent before check-in, they will not be able to play.',
  intro: ['Streamers 4 Good Squads is a Belgian non-profit (ASBL). The S4Gs Mobile Cup is a free online tournament with no purchase required, on Clash Royale and Brawl Stars.', 'We collect the data needed for registration (nickname, game ID, Discord nickname, email, country). Matches may be streamed live. No private contact between a staff member and a minor is allowed.', 'Your child may take part in the fundraising only with family and friends. No donation gives any advantage in the competition.'],
  noToken: 'This link is incomplete. Open it from the email you received.', testBanner: 'Test mode: no data is sent for now.',
  name: 'Name of the parent or legal guardian', relation: 'Relationship to the registrant', parent: 'Parent', guardian: 'Legal guardian', email: 'Your email address', emailHelp: 'For any question with the child protection lead.',
  c: { take: 'I allow my child to take part in the S4Gs Mobile Cup, online, in line with the rules.', data: 'I agree to the processing of my child’s data in line with the privacy policy.', image: 'I agree that my child’s nickname and matches may be shown during broadcasts.', prizes: 'I agree that my child may receive a prize. If they win, I will be contacted about delivery.', fundraising: 'I agree that my child may take part in the fundraising competition, only with family and friends.' },
  photo: { legend: 'Your child’s image', yes: 'I agree to their participation, including use of their image: my child may appear in S4Gs live streams, replays and posts.', no: 'I agree to their participation, without use of their image: our team will make sure not to film them.' },
  keep: 'Only the S4Gs team can access this data. It is never sold and is deleted 6 months after the event, allergies 30 days after. For any question, write to contact@s4gs.org: our data protection contact, Sandrine, will reply.',
  accept: 'I give my consent', refuse: 'I decline', withdrawH: 'Withdraw my consent', withdrawText: 'Withdrawing your consent removes your child from the tournament and triggers deletion of their data.', withdraw: 'I withdraw my consent', sending: 'Sending...',
  done: { accepted: 'Thank you, your consent is saved. You will receive a confirmation email.', refused: 'Your refusal is saved. Your child will not take part this time.', withdrawn: 'Your withdrawal is saved. Your child’s data will be deleted.' }, err: 'Sending failed. Try again, or write to contact@s4gs.org.', privacy: 'Privacy', rules: 'Rules',
  st: {
    lead: 'Your child has registered as a streamer for the S4Gs Streamathon 2027 (30 April - 2 May 2027). Without your consent, they cannot take part.',
    intro: ['Streamers 4 Good Squads is a Belgian non-profit (ASBL). The Streamathon is a streaming weekend supporting our mission, on site or online depending on the country.', 'We only collect the data needed to organise the event. No private contact is allowed between the team and minors.'],
    c: { take: 'I allow my child to take part in the S4Gs Streamathon 2027 as a streamer, online or on site depending on their country.', data: 'I agree to the processing of my child’s data in line with the privacy policy.', image: 'I agree that S4Gs may share my child’s streams during the event.', fundraising: 'I agree that my child may invite their audience to support the S4Gs mission during their streams.' },
    withdrawText: 'Withdrawing your consent removes your child from the Streamathon and triggers deletion of their data.',
    refused: 'Your refusal is saved. Your child will not take part in the Streamathon this time.',
  },
};
