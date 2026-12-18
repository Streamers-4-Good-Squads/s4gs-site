import type { FormStrings } from './form-types';
export const formFr: FormStrings = {
  h3: { player: 'Toi', event: 'Ton tournoi', age: 'Ton âge', consents: 'Pour finir' },
  nickname: 'Pseudo', tag: 'Identifiant de joueur', tagHelp: 'Il commence par #, par exemple #ABC123', discord: 'Pseudo Discord', email: 'Adresse e-mail', email2: 'Confirme ton adresse e-mail', emailHelp: 'Tu y recevras ta confirmation et les rappels.',
  country: 'Pays', choose: 'Choisir', zone: 'Zone de jeu', zoneHelp: 'Choisie d’après ton pays, modifiable. Horaires en heure de Bruxelles.', language: 'Langue des e-mails',
  games: 'Jeux',
  bsMode: 'Brawl Stars : comment joues-tu ?', solo: 'En solo (une équipe te sera proposée sur Discord)', team: 'En équipe de trois', teamName: 'Nom de l’équipe', teammates: 'Identifiants de joueur de tes deux coéquipières ou coéquipiers', teammatesHelp: 'Chaque membre de l’équipe remplit aussi ce formulaire.',
  weekend: 'Week-end de qualifications', q1: '16 et 17 janvier', q2: '23 et 24 janvier', either: 'Les deux me conviennent',
  age: 'Tranche d’âge', under13: 'Moins de 13 ans', a1315: '13 à 15 ans', a1617: '16 à 17 ans', a18: '18 ans ou plus', parentEmail: 'Adresse e-mail d’un parent ou tuteur légal', parentHelp: 'Nous lui écrirons pour demander son accord. Sans accord avant le check-in, la participation n’est pas possible.',
  rules: 'J’ai lu et j’accepte le règlement de l’événement, code de conduite compris', privacy: 'J’ai pris connaissance de la politique de confidentialité', image: '', newsletter: 'Je souhaite recevoir la newsletter de S4Gs (facultatif). Je peux me désinscrire à tout moment.',
  // Mention sous le formulaire (dossier RGPD, action 22)
  notice: 'Streamers 4 Good Squads ASBL utilise ces informations pour gérer ton inscription à la S4Gs Mobile Cup, organiser le tournoi et te contacter, y compris sur Discord. Elles sont conservées 6 mois après la fin du tournoi. De 13 à 17 ans, l’inscription n’est validée qu’après l’accord d’un parent.',
  submit: 'Je m’inscris', sending: 'Envoi en cours...', soon: 'Les inscriptions ouvrent le {date}. Reviens à cette date pour t’inscrire, c’est gratuit !', preview: 'Aperçu équipe : ce formulaire est réellement envoyé (inscription et e-mails).', testBanner: 'Mode test : aucune donnée n’est envoyée pour le moment.',
  err: { refused: 'Inscription refusée : {msg}. Vérifie tes informations puis réessaie.', busy: 'Trop d’envois depuis ta connexion : réessaie dans quelques minutes.', parent: 'L’e-mail du parent doit être différent du tien.', email: 'Les deux adresses e-mail ne sont pas identiques.', tag: 'L’identifiant doit commencer par # (lettres et chiffres).', under13: 'Désolé, l’inscription est réservée aux personnes de 13 ans ou plus.', game: 'Choisis au moins un jeu.', network: 'L’envoi a échoué. Réessaie, ou écris-nous à contact@s4gs.org.', team: 'Le nom de l’équipe doit faire de 3 à 25 caractères.', mates: 'Indique les identifiants de tes deux coéquipières ou coéquipiers (commençant par #), différents du tien.' },
  rulesLink: 'Règlement', privacyLink: 'Confidentialité',
};
export const formEn: FormStrings = {
  h3: { player: 'You', event: 'Your tournament', age: 'Your age', consents: 'To finish' },
  nickname: 'Nickname', tag: 'Player tag', tagHelp: 'It starts with #, for example #ABC123', discord: 'Discord nickname', email: 'Email address', email2: 'Confirm your email address', emailHelp: 'You will get your confirmation and reminders here.',
  country: 'Country', choose: 'Choose', zone: 'Play zone', zoneHelp: 'Picked from your country, you can change it. Times are Brussels time.', language: 'Email language',
  games: 'Games',
  bsMode: 'Brawl Stars: how do you play?', solo: 'Solo (we will find you a team on Discord)', team: 'With a team of three', teamName: 'Team name', teammates: 'Player tags of your two teammates', teammatesHelp: 'Each team member also fills in this form.',
  weekend: 'Qualifier weekend', q1: '16 and 17 January', q2: '23 and 24 January', either: 'Both suit me',
  age: 'Age bracket', under13: 'Under 13', a1315: '13 to 15', a1617: '16 to 17', a18: '18 or older', parentEmail: 'Email of a parent or legal guardian', parentHelp: 'We will write to ask for their consent. Without consent before check-in, taking part is not possible.',
  rules: 'I have read and accept the event rules, including the code of conduct', privacy: 'I have read the privacy policy', image: '', newsletter: 'I would like to receive the S4Gs newsletter (optional). I can unsubscribe at any time.',
  notice: 'Streamers 4 Good Squads ASBL uses this information to manage your registration for the S4Gs Mobile Cup, run the tournament and contact you, including on Discord. It is kept for 6 months after the tournament ends. Between 13 and 17, your registration is only confirmed once a parent agrees.',
  submit: 'Register', sending: 'Sending...', soon: 'Registration opens on {date}. Come back then to sign up, it is free!', preview: 'Team preview: this form is really sent (registration and emails).', testBanner: 'Test mode: no data is sent for now.',
  err: { refused: 'Registration refused ({msg}). Check your details and try again.', busy: 'Too many attempts from your connection: try again in a few minutes.', parent: 'The parent’s email must be different from yours.', email: 'The two email addresses do not match.', tag: 'The tag must start with # (letters and digits).', under13: 'Sorry, registration is for people aged 13 or older.', game: 'Choose at least one game.', network: 'Sending failed. Try again, or write to us at contact@s4gs.org.', team: 'The team name must be 3 to 25 characters long.', mates: 'Enter the player tags of your two teammates (starting with #), different from yours.' },
  rulesLink: 'Rules', privacyLink: 'Privacy',
};
