// Service de publication de l'espace équipe S4GS (Cloudflare Worker).
// Vérifie la connexion Microsoft (organisation + domaine @s4gs.org), puis écrit dans le dépôt GitHub.

const CONTENT_PATH = 'src/data/content.json';
const TEXTS_PATH = 'src/data/text-overrides.json';
const STYLES_PATH = 'src/data/style-overrides.json';
const LAYOUT_PATH = 'src/data/layout-overrides.json';
const MAX_JSON = 300 * 1024, MAX_IMG = 1500 * 1024;

const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));
const txt = new TextDecoder();

let jwksCache = { at: 0, keys: null };
async function jwks(env) {
  if (jwksCache.keys && Date.now() - jwksCache.at < 3600e3) return jwksCache.keys;
  const r = await fetch(`https://login.microsoftonline.com/${env.TENANT_ID}/discovery/v2.0/keys`);
  jwksCache = { at: Date.now(), keys: (await r.json()).keys };
  return jwksCache.keys;
}

// Contrôle le jeton d'identité Microsoft et renvoie l'adresse e-mail validée.
async function verify(req, env) {
  const h = req.headers.get('Authorization') || '';
  const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
  const parts = tok.split('.');
  if (parts.length !== 3) throw new Error('Connexion requise');
  let head, claims;
  try { head = JSON.parse(txt.decode(b64url(parts[0]))); claims = JSON.parse(txt.decode(b64url(parts[1]))); } catch (e) { throw new Error('Jeton refusé'); }
  if (head.alg !== 'RS256') throw new Error('Jeton refusé');
  const jwk = (await jwks(env)).find((k) => k.kid === head.kid);
  if (!jwk) throw new Error('Jeton refusé');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  const now = Math.floor(Date.now() / 1000);
  if (!ok || claims.tid !== env.TENANT_ID || claims.aud !== env.CLIENT_ID || claims.exp < now || claims.nbf > now + 60 ||
      claims.iss !== `https://login.microsoftonline.com/${env.TENANT_ID}/v2.0`) throw new Error('Jeton refusé');
  const email = String(claims.preferred_username || claims.email || '').toLowerCase();
  if (!email.endsWith('@' + env.EMAIL_DOMAIN.toLowerCase())) throw new Error('Accès refusé : adresse hors de l’association');
  const allow = (env.ALLOWED_EMAILS || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  if (allow.length && !allow.includes(email)) throw new Error('Accès refusé : adresse non autorisée');
  return email;
}

const gh = (env, path, init = {}) => fetch(`https://api.github.com/repos/${env.GH_REPO}/${path}`, {
  ...init,
  headers: { Authorization: `Bearer ${env.GH_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 's4gs-admin', 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers || {}) },
});
const toB64 = (s) => { const u = new TextEncoder().encode(s); let bin = ''; u.forEach((c) => (bin += String.fromCharCode(c))); return btoa(bin); };
const fromB64 = (s) => txt.decode(Uint8Array.from(atob(s.replace(/\n/g, '')), (c) => c.charCodeAt(0)));

// Contrôle la forme du contenu : on n'accepte que du texte et la structure attendue.
function check(c) {
  const isStr = (x) => typeof x === 'string' && x.length < 5000;
  const bi = (o) => o && isStr(o.fr) && isStr(o.en);
  const arr = (a, f) => Array.isArray(a) && a.length < 300 && a.every(f);
  const img = (x) => x === '' || /^\/img\/uploads\/[a-z0-9-]+\.(webp|jpg)$/.test(x);
  const link = (x) => x === '' || /^[a-z0-9-]+$/.test(x);
  const date = (x) => x === '' || /^\d{4}-\d{2}-\d{2}$/.test(x);
  const nlink = (x) => x === undefined || x === '' || /^[a-z0-9-]+(#[a-z0-9-]+)?$/.test(x);
  const ok = c && typeof c === 'object'
    && ['news', 'streamers', 'partners', 'transparency', 'stats'].every((k) => typeof c.sections?.[k] === 'boolean')
    && bi(c.home?.h1) && bi(c.home?.lead)
    && arr(c.stats, (s) => isStr(s.v) && bi(s.l))
    && arr(c.news, (n) => date(n.date) && n.date !== '' && img(n.img) && nlink(n.link) && bi(n.t) && bi(n.p))
    && arr(c.streamers, (s) => isStr(s.n) && bi(s.role) && bi(s.region))
    && arr(c.partners, (g) => bi(g.h2) && arr(g.names, isStr))
    && arr(c.events, (e) => date(e.iso) && date(e.end) && bi(e.label) && bi(e.t) && bi(e.p) && link(e.link) && typeof e.past === 'boolean');
  if (!ok) throw new Error('Contenu invalide');
  // Seules ces clés sont conservées
  const { sections, home, stats, news, streamers, partners, events } = c;
  return { sections, home, stats, news, streamers, partners, events };
}

// Textes modifiés depuis le site : { "fr": { "texte d'origine": "nouveau texte" }, ... }
function checkTexts(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('Textes invalides');
  const out = {};
  for (const [lang, map] of Object.entries(c)) {
    if (!/^[a-z]{2}$/.test(lang) || !map || typeof map !== 'object' || Array.isArray(map)) throw new Error('Textes invalides');
    out[lang] = {};
    for (const [k, v] of Object.entries(map)) {
      if (typeof k !== 'string' || typeof v !== 'string' || !k.trim() || !v.trim() || k.length > 2000 || v.length > 2000) throw new Error('Textes invalides');
      out[lang][k] = v;
    }
  }
  return out;
}

// Couleurs modifiées depuis le site : { page: { sélecteur: { color, background } } }, valeurs limitées aux couleurs
// de la charte (variables CSS) ou à un code #rrggbb, sélecteurs limités à un chemin depuis <main>.
function checkStyles(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('Couleurs invalides');
  const SEL = /^main(>[a-z][a-z0-9]*:nth-child\(\d{1,3}\))+$/, VAL = /^(var\(--(acc|lav|y|b|g|ink|mut|card|bg|tint|edge)\)|#[0-9a-f]{6})$/i;
  const out = {};
  for (const [page, rules] of Object.entries(c)) {
    if (!/^[a-z0-9-]{1,80}$/.test(page) || !rules || typeof rules !== 'object' || Array.isArray(rules)) throw new Error('Couleurs invalides');
    out[page] = {};
    for (const [sel, d] of Object.entries(rules)) {
      if (!SEL.test(sel) || sel.length > 400 || !d || typeof d !== 'object') throw new Error('Couleurs invalides');
      const keep = {};
      for (const [p, v] of Object.entries(d)) {
        if (!['color', 'background'].includes(p) || typeof v !== 'string' || !VAL.test(v)) throw new Error('Couleurs invalides');
        keep[p] = v;
      }
      if (Object.keys(keep).length) out[page][sel] = keep;
    }
    if (!Object.keys(out[page]).length) delete out[page];
  }
  return out;
}

// Mise en page modifiée depuis le site (ordre des blocs, blocs masqués, tailles, blocs photo).
// Mêmes règles que public/edit/photo-block.js : seules les valeurs prévues sont gardées.
function checkLayout(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('Mise en page invalide');
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const isInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const SRC = /^\/img\/uploads\/[a-z0-9-]+\.(webp|jpg)$/;
  const bi = (o, max, req) => {
    if (o === undefined || o === null) return req ? null : { fr: '', en: '' };
    if (!isObj(o)) return null;
    const fr = typeof o.fr === 'string' ? o.fr.trim() : '', en = typeof o.en === 'string' ? o.en.trim() : '';
    if (fr.length > max || en.length > max || (req && (!fr || !en))) return null;
    return { fr, en };
  };
  const photo = (p) => {
    if (!isObj(p) || !['full', 'banner', 'left', 'right', 'gallery'].includes(p.layout) || !Array.isArray(p.imgs) || !p.imgs.length || p.imgs.length > 4) return null;
    const imgs = [];
    for (const m of p.imgs) {
      const alt = isObj(m) && bi(m.alt, 300, true);
      if (!alt || !SRC.test(m.src || '') || !(m.srcS === undefined || m.srcS === '' || SRC.test(m.srcS)) || !isInt(m.w, 1, 10000) || !isInt(m.h, 1, 10000)) return null;
      imgs.push({ src: m.src, srcS: m.srcS || '', w: m.w, h: m.h, fx: isInt(m.fx, 0, 100) ? m.fx : 50, fy: isInt(m.fy, 0, 100) ? m.fy : 50, alt });
    }
    if (p.layout === 'gallery' ? imgs.length < 2 : imgs.length !== 1) return null;
    const title = bi(p.title, 300), text = bi(p.text, 1500), cap = bi(p.cap, 300);
    if (!title || !text || !cap) return null;
    return { layout: p.layout, size: ['s', 'm', 'l'].includes(p.size) ? p.size : 'm', imgs, title, text, cap };
  };
  const out = {};
  for (const [page, e] of Object.entries(c)) {
    if (!/^[a-z0-9-]{1,80}$/.test(page) || !isObj(e)) throw new Error('Mise en page invalide');
    const r = { order: [], hide: [], size: {}, photos: {}, inside: {} };
    // Photo dans un bloc existant : une image, position gauche, droite, au-dessus ou en dessous
    for (const [k, p] of Object.entries(isObj(e.inside) ? e.inside : {})) {
      const ok = /^[1-9]\d{0,2}$/.test(k) && isObj(p) && ['left', 'right', 'top', 'bottom'].includes(p.pos) && photo({ layout: 'full', size: p.size, imgs: p.imgs, cap: p.cap });
      if (!ok) throw new Error('Bloc photo incomplet : vérifie les images et les descriptions (fr et en)');
      r.inside[k] = { pos: p.pos, size: ok.size, imgs: ok.imgs, cap: ok.cap };
    }
    for (const [id, p] of Object.entries(isObj(e.photos) ? e.photos : {})) {
      const ok = /^[a-z0-9]{3,12}$/.test(id) && photo(p);
      if (!ok) throw new Error('Bloc photo incomplet : vérifie les images et les descriptions (fr et en)');
      r.photos[id] = ok;
    }
    for (const x of Array.isArray(e.order) ? e.order : []) if ((isInt(x, 1, 999) || (typeof x === 'string' && r.photos[x])) && !r.order.includes(x)) r.order.push(x);
    for (const id of Object.keys(r.photos)) if (!r.order.includes(id)) delete r.photos[id];
    for (const x of Array.isArray(e.hide) ? e.hide : []) if (isInt(x, 1, 999) && !r.hide.includes(x)) r.hide.push(x);
    for (const [k, d] of Object.entries(isObj(e.size) ? e.size : {})) {
      if (!/^[1-9]\d{0,2}$/.test(k) || !isObj(d)) continue;
      const s = {}; if (['narrow', 'full'].includes(d.w)) s.w = d.w; if (['tight', 'wide'].includes(d.sp)) s.sp = d.sp;
      if (s.w || s.sp) r.size[k] = s;
    }
    if (r.order.length > 200 || Object.keys(r.photos).length > 40 || Object.keys(r.inside).length > 100) throw new Error('Mise en page trop grande');
    if (r.order.length || r.hide.length || Object.keys(r.size).length || Object.keys(r.inside).length) out[page] = r;
  }
  return out;
}

// =====================================================================
// RELAIS D'INSCRIPTIONS (formulaires du site -> base D1 -> e-mails)
// Routes publiques (origine du site obligatoire, sans connexion) :
//   POST /register     inscription Mobile Cup (docs/specification-crm-inscriptions.md, sections 2 et 3)
//   POST /streamathon  inscription Streamathon (section 6)
//   POST /volunteer    candidature de bénévole (section 7)
//   POST /partner      demande de partenariat (page /become-partner/, 23 déc. 2026)
//   POST /consent      accord parental (section 5)
//   GET  /count        nombre d'inscriptions Mobile Cup { count }
// Route réservée à l'équipe (connexion Microsoft @s4gs.org) :
//   GET  /registrations  liste complète, pour l'espace équipe et l'import dans le CRM
//   GET  /export     même liste, avec ?since=, protégée par la clé X-Export-Key (secret EXPORT_KEY) : import automatique dans le CRM
// Réglages : liaison D1 « DB » ; e-mails par Microsoft Graph depuis MAIL_FROM (contact@s4gs.org) avec
// MAIL_CLIENT_ID et le secret MAIL_CLIENT_SECRET (application Entra limitée à cette boîte) ; MAIL_REPLY_TO = adresse de réponse
// (contact@s4gs.org) ; SITE_URL = adresse du site.
// Sans réglage e-mail, les inscriptions sont quand même enregistrées et l'échec est noté (mail_error).
// =====================================================================
const MC = 'mobile-cup-2027', ST = 'streamathon-2027', BV = 'volunteer-2027', PA = 'partner-2027';
const PREFIX = { [MC]: 'MC27-', [ST]: 'ST27-', [BV]: 'BV27-', [PA]: 'PA27-' };
const DISCORD_ST_EU = 'https://discord.gg/GsvTKSM3GW';
// Événement S4Gs Mobile Cup 2027 sur Streamlabs Charity (SITE.fundraisingUrl du site)
const FUNDRAISING_URL = 'https://streamlabscharity.com/streamers-4-good-squads/event/s4gs-mobile-cup-2027';
const ZONES = {
  europe: 'AD AL AT BA BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM UA'.split(' '),
  americas: 'US CA MX AR BB BO BR BS BZ CL CO CR DO EC GT GY HN JM NI PA PE PR PY SR SV TT UY VE'.split(' '),
  // Zone Asie-Pacifique (identifiant historique « oceania ») : Océanie et Philippines
  oceania: 'AU NZ FJ PG NC PF PH'.split(' '),
};
const ALL_COUNTRIES = [].concat(ZONES.europe, ZONES.americas, ZONES.oceania);
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,180}\.[a-z]{2,24}$/i;
const TAG = /^#[0-9A-Z]{3,15}$/;
const MAX_BODY = 8 * 1024;
const FIRST_CHECKIN = { [MC]: '2027-03-06', [ST]: '2027-04-01' };
const STATUS_CRM = { validated: 'Confirmée', 'pending-consent': 'En attente d’accord parental', 'consent-received': 'Accord parental reçu', refused: 'Non autorisée', withdrawn: 'Annulée' };

const str = (x, min, max) => typeof x === 'string' && x.trim().length >= min && x.trim().length <= max;
const clean = (x) => String(x).trim().replace(/[\u0000-\u001f<>]/g, '');
const bad = (m) => { const e = new Error(m); e.code = 400; throw e; };
const randomId = (n) => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map((x) => A[x % A.length]).join(''); };
const randomToken = () => { const b = crypto.getRandomValues(new Uint8Array(24)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const nowIso = () => new Date().toISOString();
const langOf = (x) => (x === 'fr' ? 'fr' : 'en');
function source(s) {
  const out = {};
  if (s && typeof s === 'object') for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref']) if (str(s[k], 1, 100)) out[k] = clean(s[k]);
  return out;
}
function age(d) {
  if (!['13-15', '16-17', '18+'].includes(d.ageBracket)) bad('Tranche d’âge invalide');
  const minor = d.ageBracket !== '18+';
  if (minor && (!EMAIL.test(d.parentEmail || '') || d.parentEmail.toLowerCase() === d.email)) bad('E-mail du parent invalide');
  return minor;
}

// Contrôles de la section 3 : on ne se fie jamais au site
function checkCup(d) {
  if (!d || d.version !== 1) bad('Version inconnue');
  const email = String(d.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) bad('E-mail invalide');
  if (!str(d.nickname, 1, 40) || !str(d.discord, 2, 40)) bad('Pseudo ou Discord invalide');
  const tag = String(d.tag || '').trim().toUpperCase();
  if (!TAG.test(tag)) bad('Identifiant de joueur invalide');
  if (!ALL_COUNTRIES.includes(d.country)) bad('Pays non accepté');
  if (!ZONES[d.zone]) bad('Zone invalide');
  const games = Array.isArray(d.games) ? [...new Set(d.games)] : [];
  if (!games.length || games.some((g) => !['clash-royale', 'brawl-stars'].includes(g))) bad('Jeu invalide');
  const divisions = { 'clash-royale': null, 'brawl-stars': null };
  // Un seul tableau par jeu depuis le 16 déc. 2026 : division facultative, « open » par défaut
  for (const g of games) { const v = (d.divisions && d.divisions[g]) || 'open'; if (!['open', 'discovery'].includes(v)) bad('Division invalide'); divisions[g] = v; }
  let brawlStars = null;
  if (games.includes('brawl-stars')) {
    const b = d.brawlStars || {};
    if (b.mode === 'solo') brawlStars = { mode: 'solo', teamName: null, teammates: null };
    else if (b.mode === 'team') {
      const mates = Array.isArray(b.teammates) ? b.teammates.map((t) => String(t).trim().toUpperCase()) : [];
      if (!str(b.teamName, 3, 25) || mates.length !== 2 || mates.some((t) => !TAG.test(t))) bad('Équipe Brawl Stars invalide');
      brawlStars = { mode: 'team', teamName: clean(b.teamName), teammates: mates };
    } else bad('Mode Brawl Stars invalide');
  }
  if (!['q1', 'q2', 'either'].includes(d.weekend)) bad('Week-end invalide');
  const c = d.consents || {};
  // Depuis le 18 déc. 2026 (dossier RGPD, action 22) : une seule case obligatoire, règlement et confidentialité ;
  // la diffusion des matchs relève du règlement. « image » n'est plus demandé (gardé s'il est envoyé par une ancienne page).
  if (c.rules !== true || c.privacy !== true) bad('Consentements manquants');
  const out = {
    version: 1, type: 'player-registration', event: MC, submittedAt: str(d.submittedAt, 10, 40) ? d.submittedAt : nowIso(), receivedAt: nowIso(),
    pageLang: str(d.pageLang, 2, 5) ? d.pageLang : 'en', emailLang: str(d.emailLang, 2, 5) ? d.emailLang : 'en', source: source(d.source),
    nickname: clean(d.nickname), tag, discord: clean(d.discord), email, country: d.country, zone: d.zone, games, divisions, brawlStars,
    mixedCup: d.mixedCup === true, weekend: d.weekend, ageBracket: d.ageBracket, parentEmail: null,
    consents: { rules: true, privacy: true, ...(c.image === true ? { image: true } : {}), newsletter: c.newsletter === true },
  };
  out.minor = age({ ...d, email });
  if (out.minor) out.parentEmail = d.parentEmail.trim().toLowerCase();
  return out;
}
function checkStreamathon(d) {
  if (!d || d.version !== 1 || d.type !== 'streamer-registration') bad('Version inconnue');
  const email = String(d.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) bad('E-mail invalide');
  if (!str(d.nickname, 1, 40) || !/^[A-Z]{2}$/.test(d.country || '')) bad('Pseudo ou pays invalide');
  const platforms = Array.isArray(d.platforms) ? d.platforms.filter((p) => /^[a-z-]{2,20}$/.test(p)).slice(0, 8) : [];
  if (!platforms.length) bad('Plateforme manquante');
  if (!/^https:\/\/\S{4,300}$/.test(String(d.channel || '').trim())) bad('Lien de chaîne invalide');
  if (!['onsite', 'online'].includes(d.participation)) bad('Participation invalide');
  // Événement sur place choisi (Allan, 11 déc. 2026) : Belgique, France (21 déc.) ou Philippines
  const VENUES = { BE: 1, FR: 1, PH: 1 };
  if (d.participation === 'onsite' && !VENUES[d.venue]) bad('Événement invalide');
  const venue = d.participation === 'onsite' ? d.venue : null;
  const slots = Array.isArray(d.slots) ? d.slots.filter((s) => str(s, 1, 60)).map(clean).slice(0, 12) : [];
  // Créneaux retirés du formulaire (Allan, 11 déc. 2026) : facultatifs, gardés pour les anciens envois
  const answers = {};
  if (d.answers && typeof d.answers === 'object') for (const [k, v] of Object.entries(d.answers).slice(0, 30)) {
    if (!/^[a-z0-9_-]{1,40}$/i.test(k)) continue;
    if (typeof v === 'string' && v.length <= 1000) answers[k] = clean(v);
    else if (Array.isArray(v)) answers[k] = v.filter((x) => str(x, 1, 200)).map(clean).slice(0, 20);
  }
  const c = d.consents || {};
  // streams : relais des streams, obligatoire (anciennes pages : image = true) ; image : image et voix sur place, facultatif,
  // true ou false pour l'événement sur place, null en ligne (dossier RGPD, action 22)
  const streams = c.streams === true || (c.streams === undefined && c.image === true);
  if (c.privacy !== true || !streams) bad('Consentements manquants');
  const photo = c.streams === true && d.participation === 'onsite' && typeof c.image === 'boolean' ? c.image : null;
  const out = {
    version: 1, type: 'streamer-registration', event: ST, submittedAt: str(d.submittedAt, 10, 40) ? d.submittedAt : nowIso(), receivedAt: nowIso(),
    pageLang: str(d.pageLang, 2, 5) ? d.pageLang : 'en', emailLang: str(d.emailLang, 2, 5) ? d.emailLang : 'en', source: source(d.source),
    nickname: clean(d.nickname), email, country: d.country, platforms, channel: String(d.channel).trim(), participation: d.participation, venue, slots,
    ageBracket: d.ageBracket, parentEmail: null, answers, idea: str(d.idea, 0, 1500) ? clean(d.idea) : '',
    consents: { privacy: true, streams: true, image: photo, newsletter: c.newsletter === true },
  };
  out.minor = age({ ...d, email });
  if (out.minor) out.parentEmail = d.parentEmail.trim().toLowerCase();
  return out;
}

// Candidature de bénévole (page /volunteer/) : pas d'accord parental, 16 ans minimum (proposition, à valider)
const VOL_ROLES = ['referee', 'moderation', 'cast', 'content', 'onsite', 'translation', 'other'];
const VOL_EVENTS = ['mobile-cup', 'streamathon', 'year-round'];
function checkVolunteer(d) {
  if (!d || d.version !== 1 || d.type !== 'volunteer-application') bad('Version inconnue');
  const email = String(d.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) bad('E-mail invalide');
  if (!str(d.nickname, 1, 40) || !/^[A-Z]{2}$/.test(d.country || '')) bad('Pseudo ou pays invalide');
  if (!['16-17', '18+'].includes(d.ageBracket)) bad('Tranche d’âge invalide');
  const roles = Array.isArray(d.roles) ? [...new Set(d.roles)].filter((r) => VOL_ROLES.includes(r)) : [];
  if (!roles.length) bad('Mission manquante');
  const events = Array.isArray(d.events) ? [...new Set(d.events)].filter((r) => VOL_EVENTS.includes(r)) : [];
  const txt = (x, n) => (str(x, 0, n) ? clean(x) : '');
  const c = d.consents || {};
  if (c.privacy !== true) bad('Consentement manquant');
  return {
    version: 1, type: 'volunteer-application', event: BV, submittedAt: str(d.submittedAt, 10, 40) ? d.submittedAt : nowIso(), receivedAt: nowIso(),
    pageLang: str(d.pageLang, 2, 5) ? d.pageLang : 'en', emailLang: langOf(d.pageLang), source: source(d.source),
    nickname: clean(d.nickname), email, country: d.country, discord: txt(d.discord, 40), ageBracket: d.ageBracket, minor: false, parentEmail: null,
    roles, events, languages: txt(d.languages, 200), availability: txt(d.availability, 1000), message: txt(d.message, 1500),
    consents: { privacy: true, newsletter: c.newsletter === true },
  };
}

// Demande de partenariat (page /become-partner/, recommandation d'Éric, 23 déc. 2026) : entreprises, vouvoiement, pas d'âge
const PA_PACKS = ['supporter', 'matching', 'prizes', 'custom', 'unsure'];
const PA_EVENTS = ['mobile-cup', 'streamathon', 'season'];
function checkPartner(d) {
  if (!d || d.version !== 1 || d.type !== 'partner-request') bad('Version inconnue');
  const email = String(d.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) bad('E-mail invalide');
  if (!str(d.name, 2, 100) || !str(d.org, 1, 120) || !/^[A-Z]{2}$/.test(d.country || '')) bad('Nom, organisation ou pays invalide');
  const packs = Array.isArray(d.packs) ? [...new Set(d.packs)].filter((r) => PA_PACKS.includes(r)) : [];
  if (!packs.length) bad('Formule manquante');
  const events = Array.isArray(d.events) ? [...new Set(d.events)].filter((r) => PA_EVENTS.includes(r)) : [];
  if (!str(d.message, 1, 3000)) bad('Message manquant');
  const txt = (x, n) => (str(x, 0, n) ? clean(x) : '');
  if (!d.consents || d.consents.privacy !== true) bad('Consentement manquant');
  return {
    version: 1, type: 'partner-request', event: PA, submittedAt: str(d.submittedAt, 10, 40) ? d.submittedAt : nowIso(), receivedAt: nowIso(),
    pageLang: str(d.pageLang, 2, 5) ? d.pageLang : 'en', emailLang: langOf(d.pageLang), source: source(d.source),
    nickname: clean(d.name), name: clean(d.name), org: clean(d.org), jobTitle: txt(d.jobTitle, 100), email, phone: txt(d.phone, 40), country: d.country,
    minor: false, parentEmail: null, packs, events, message: String(d.message).trim().replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ''),
    consents: { privacy: true },
  };
}

// Limite de débit : 8 envois par tranche de 10 minutes et par adresse IP (seule une empreinte est gardée)
async function rateLimit(req, env) {
  const ip = req.headers.get('CF-Connecting-IP') || 'inconnue';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + '|' + (env.IP_SALT || env.CLIENT_ID)));
  const key = btoa(String.fromCharCode(...new Uint8Array(h))).slice(0, 22), t = Date.now();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE ip = ? AND at > ?').bind(key, t - 600e3).first();
  if (r && r.n >= 8) { const e = new Error('Trop d’envois, réessayez dans quelques minutes'); e.code = 429; throw e; }
  await env.DB.batch([env.DB.prepare('INSERT INTO hits (ip, at) VALUES (?, ?)').bind(key, t), env.DB.prepare('DELETE FROM hits WHERE at < ?').bind(t - 3600e3)]);
}
async function readBody(req) {
  const raw = await req.text();
  if (raw.length > MAX_BODY) bad('Envoi trop volumineux');
  try { return JSON.parse(raw); } catch (e) { bad('Contenu illisible'); }
}

// Enregistre (ou met à jour : un même e-mail ne crée qu'une inscription par événement)
async function saveRegistration(env, d) {
  const ex = await env.DB.prepare('SELECT id, status, token, parent_email FROM registrations WHERE event = ? AND email = ?').bind(d.event, d.email).first();
  const t = nowIso();
  let status = d.minor ? 'pending-consent' : 'validated', token = null, newParent = false;
  if (d.minor) {
    // Accord déjà reçu du même parent : il reste valable
    if (ex && ex.status === 'consent-received' && ex.parent_email === d.parentEmail) status = 'consent-received';
    token = ex && ex.token && ex.parent_email === d.parentEmail ? ex.token : randomToken();
    newParent = !ex || ex.parent_email !== d.parentEmail || ['refused', 'withdrawn'].includes(ex.status);
  }
  const id = ex ? ex.id : PREFIX[d.event] + randomId(8);
  if (ex) await env.DB.prepare('UPDATE registrations SET status = ?, minor = ?, parent_email = ?, token = ?, data = ?, email_lang = ?, reminders = CASE WHEN ? THEN 0 ELSE reminders END, consent = CASE WHEN ? THEN NULL ELSE consent END, updated_at = ? WHERE id = ?')
    .bind(status, d.minor ? 1 : 0, d.parentEmail, token, JSON.stringify(d), d.emailLang, newParent ? 1 : 0, newParent ? 1 : 0, t, id).run();
  else await env.DB.prepare('INSERT INTO registrations (id, event, email, status, minor, parent_email, token, data, email_lang, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, d.event, d.email, status, d.minor ? 1 : 0, d.parentEmail, token, JSON.stringify(d), d.emailLang, t, t).run();
  return { id, status, token, askParent: d.minor && status === 'pending-consent' };
}

// ---------- E-mails (Microsoft Graph, depuis contact@s4gs.org) ----------
let graphToken = { v: '', exp: 0 };
async function graph(env) {
  if (!env.MAIL_CLIENT_ID || !env.MAIL_CLIENT_SECRET || !env.MAIL_FROM) throw new Error('Réglage e-mail manquant (MAIL_CLIENT_ID, MAIL_CLIENT_SECRET, MAIL_FROM)');
  if (graphToken.v && Date.now() < graphToken.exp) return graphToken.v;
  const r = await fetch(`https://login.microsoftonline.com/${env.TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.MAIL_CLIENT_ID, client_secret: env.MAIL_CLIENT_SECRET, scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials' }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Connexion Microsoft refusée : ' + (j.error || r.status));
  graphToken = { v: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000 };
  return graphToken.v;
}
async function sendMail(env, to, mail) {
  const tok = await graph(env);
  const r = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.MAIL_FROM)}/sendMail`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { subject: mail.subject, body: { contentType: 'HTML', content: mail.html }, toRecipients: [{ emailAddress: { address: to } }],
      // Les réponses arrivent sur l'adresse de contact (MAIL_REPLY_TO), même si l'envoi part d'une autre boîte
      ...(env.MAIL_REPLY_TO ? { replyTo: [{ emailAddress: { address: env.MAIL_REPLY_TO } }] } : {}) }, saveToSentItems: true }),
  });
  if (!r.ok) throw new Error('Envoi refusé par Microsoft (' + r.status + ')');
}
async function mailSafe(env, id, to, mail) {
  // Un envoi réussi efface l'erreur précédente : l'onglet Inscriptions ne montre que les échecs en cours
  try { await sendMail(env, to, mail); await env.DB.prepare('UPDATE registrations SET mail_error = NULL WHERE id = ?').bind(id).run(); return true; }
  catch (e) { await env.DB.prepare('UPDATE registrations SET mail_error = ? WHERE id = ?').bind(nowIso() + ' ' + String(e.message).slice(0, 300), id).run(); return false; }
}
const h = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function layout(lang, title, parts, env) {
  const fr = lang === 'fr', site = (env.SITE_URL || 'https://s4gs.org').replace(/\/$/, '');
  // Une partie qui commence par « <div » est un bloc déjà mis en forme (kit page de dons), le reste devient un paragraphe
  const p = parts.filter(Boolean).map((x) => (x.startsWith('<div') ? x : '<p style="margin:0 0 14px">' + x + '</p>')).join('');
  return `<div style="font:15px/1.55 Arial,sans-serif;color:#1B1038;max-width:600px;margin:auto"><h1 style="font-size:20px;color:#5C2D91">${h(title)}</h1>${p}` +
    `<p style="margin:24px 0 0;color:#555">${fr ? 'L’équipe S4Gs' : 'The S4Gs team'} | <a href="mailto:${h(env.MAIL_REPLY_TO || env.MAIL_FROM)}">${h(env.MAIL_REPLY_TO || env.MAIL_FROM)}</a> | <a href="${site}/${lang}/">s4gs.org</a></p>` +
    `<p style="font-size:12px;color:#777">Streamers 4 Good Squads ASBL, ${fr ? 'association belge' : 'Belgian non-profit'}, BE1036.153.802.</p></div>`;
}
const link = (u, t) => `<a href="${h(u)}" style="color:#5C2D91;font-weight:bold">${h(t || u)}</a>`;
const MISSION = {
  fr: 'S4Gs soutient les enfants des rues et les jeunes mères mineures seules aux Philippines, ainsi que les enfants victimes d’abus dans le monde. Tous les dons vont aux missions humanitaires.',
  en: 'S4Gs supports street children and underage single young mothers in the Philippines, as well as children who are victims of abuse worldwide. All donations go to humanitarian missions.',
};
const SUPERCELL = { fr: 'La S4Gs Mobile Cup n’est ni organisée, ni soutenue, ni sponsorisée par Supercell.', en: 'The S4Gs Mobile Cup is not organised, endorsed or sponsored by Supercell.' };
function evName(ev, lang) { return ev === MC ? 'S4Gs Mobile Cup 2027' : (lang === 'fr' ? 'Streamathon 2027' : 'Streamathon 2027'); }
function summary(d, lang) {
  const fr = lang === 'fr';
  if (d.event === ST) return (fr ? 'Participation : ' : 'Participation: ') + (d.participation === 'onsite' ? (fr ? 'sur place' : 'on site') + (d.venue === 'BE' ? (fr ? ', Belgique' : ', Belgium') : d.venue === 'FR' ? ', France' : d.venue === 'PH' ? ', Philippines' : '') : (fr ? 'en ligne' : 'online')) + '<br>' + (fr ? 'Chaîne : ' : 'Channel: ') + h(d.channel);
  const G = { 'clash-royale': 'Clash Royale', 'brawl-stars': 'Brawl Stars' };
  const Z = { europe: fr ? 'Europe (15 h-18 h, heure de Bruxelles)' : 'Europe (3-6 pm Brussels time)', americas: fr ? 'Amériques (18 h-21 h, heure de Bruxelles)' : 'Americas (6-9 pm Brussels time)', oceania: fr ? 'Asie-Pacifique (9 h-12 h, heure de Bruxelles)' : 'Asia-Pacific (9 am-12 pm Brussels time)' };
  const W = { q1: fr ? '6-7 mars' : 'March 6-7', q2: fr ? '13-14 mars' : 'March 13-14', either: fr ? 'les deux week-ends possibles' : 'either weekend' };
  return (fr ? 'Jeux : ' : 'Games: ') + d.games.map((g) => G[g]).join(', ') + '<br>' + (fr ? 'Zone : ' : 'Zone: ') + Z[d.zone] + '<br>' + (fr ? 'Qualifications : ' : 'Qualifiers: ') + W[d.weekend] +
    (d.brawlStars && d.brawlStars.mode === 'team' ? '<br>' + (fr ? 'Équipe Brawl Stars : ' : 'Brawl Stars team: ') + h(d.brawlStars.teamName) : '');
}
// Kit page de dons de la Mobile Cup (version de l'équipe du 18 déc. 2026), intégré au corps de l'e-mail de confirmation
// des 18 ans et plus hors Ukraine (Allan, 18 déc. 2026). Le pseudo de l'inscription est déjà mis dans les textes à copier.
function fundraiserKit(env, d, lang) {
  const fr = lang === 'fr', site = (env.SITE_URL || 'https://s4gs.org').replace(/\/$/, ''), nick = h(d.nickname);
  const discord = env.DISCORD_URL || 'https://discord.gg/ry5AaASSy4';
  const P = (x) => '<p style="margin:0 0 10px">' + x + '</p>';
  const H = (n, x) => '<h3 style="font-size:16px;color:#5C2D91;margin:18px 0 8px"><span style="display:inline-block;min-width:22px;padding:1px 6px;margin-right:8px;background:#5C2D91;color:#fff;text-align:center;border-radius:4px">' + n + '</span>' + x + '</h3>';
  const COPY = (x) => '<div style="background:#EFE7FC;border-left:4px solid #A47CF5;padding:10px 12px;margin:0 0 10px">' + x + '</div>';
  const event = FUNDRAISING_URL + (fr ? '?l=fr-FR' : ''), banner = `${site}/img/mobile-cup/banniere-mobile-cup-2027.png`, page = `${site}/${lang}/mobile-cup/`;
  const T = fr ? {
    h: 'Kit page de dons : crée ta page en 6 étapes, en 5 minutes environ',
    intro: 'Créer une page de dons est facultatif : elle permet de recueillir davantage de dons pour les missions humanitaires de S4Gs. Tes proches qui souhaitent nous soutenir peuvent aussi créer leur page avec ce kit, même sans participer au tournoi.',
    before: 'Avant de commencer', list: ['Il te faut un compte <b>Streamlabs Charity</b> (streamlabscharity.com). Ce n’est pas Streamlabs OBS, le logiciel de diffusion.', 'L’inscription est gratuite, par exemple avec ton compte Twitch, YouTube ou TikTok. Pas besoin d’avoir une chaîne de streaming pour recueillir des dons.', '<b>Connecte-toi d’abord à Streamlabs Charity</b>, avant de cliquer sur Fundraise.', 'Il faut avoir au moins 16 ans. Si tu as moins de 18 ans, il te faut l’autorisation d’un parent ou d’un tuteur légal.', 'Télécharge la bannière de la S4Gs Mobile Cup (1920x1080, sans texte) : ' + link(banner, 'télécharger la bannière') + '.'],
    s1: 'Ouvre la page de l’événement', t1: 'Ouvre la page de l’événement S4Gs Mobile Cup 2027 sur Streamlabs Charity : ' + link(event, 'S4Gs Mobile Cup 2027') + ', et clique sur <b>Fundraise</b>. Si la plateforme te demande de choisir un événement (« Choose an Event »), sélectionne <b>S4Gs Mobile Cup 2027</b>.', t1b: 'Un formulaire s’ouvre avec 5 onglets : Information, Dates, Goal, Rewards et Summary. C’est normal : il crée ta propre page, rattachée au tournoi.',
    s2: 'Information', name: 'Campaign Name (nom de la campagne)', nameTxt: `${nick} pour la S4Gs Mobile Cup 2027`, nameHelp: 'Garde <b>exactement le pseudo de ton inscription au tournoi</b> : c’est ainsi que S4Gs relie ta page au classement de la Mobile Cup.',
    desc: 'Description', descTxt: 'Je participe à la S4Gs Mobile Cup 2027, un tournoi gratuit en ligne de Clash Royale et Brawl Stars, et je recueille des dons pour les enfants qui en ont le plus besoin : les enfants des rues et les jeunes mères isolées et mineures aux Philippines, ainsi que les enfants victimes de violences dans le monde.<br><br>Chaque don augmente ma cagnotte pour les missions humanitaires de S4Gs.<br><br>Merci de me soutenir et de soutenir ces enfants !<br><br>Plus d’informations : s4gs.org/fr/mobile-cup/', img: '<b>Image de bannière</b> : ajoute la bannière de la S4Gs Mobile Cup que tu as téléchargée.',
    s3: 'Dates', t3: 'Début : aujourd’hui (le jour où tu crées ta page)<br>Fin : 21 mars 2027',
    s4: 'Goal (objectif)', t4: 'Choisis un objectif atteignable. Tu pourras l’augmenter plus tard si tu l’atteins vite.',
    s5: 'Summary (récapitulatif)', t5: 'Vérifie ta page. Ton adresse de dons (<b>Donation URL</b>) est créée automatiquement à partir de ton nom d’utilisateur (par exemple streamlabscharity.com/@tonpseudo/s4gs-mobile-cup-2027), elle t’est donc propre : copie-la, tu en auras besoin à l’étape 6.', t5b: 'Sélectionne ensuite <b>Publish this campaign now</b> et clique sur <b>Create Campaign</b>. Tu pourras modifier ta page à tout moment après sa publication.',
    s6: 'Partage ta page', t6: 'Envoie ton lien à tes proches et à ta communauté, et publie-le sur Discord et sur tes réseaux. Si tu diffuses tes matchs, ajoute-le dans ton chat et dans la description de ton stream. Message prêt à envoyer, remplace la partie surlignée par ton lien :',
    msg: 'Je participe à la S4Gs Mobile Cup 2027, un tournoi gratuit de Clash Royale et Brawl Stars. Je joue aussi pour une bonne cause : aider des enfants des rues et de jeunes mères isolées et mineures aux Philippines, ainsi que des enfants victimes de violences dans le monde. Même 2 €, ça compte, et ça augmente ma cagnotte : ', yours: 'ton lien',
    lost: '<b>Tu as perdu ton lien ?</b> Connecte-toi à Streamlabs Charity et ouvre ton tableau de bord. Ta campagne figure dans la liste des campagnes, avec la mention « Part of S4Gs Mobile Cup 2027 » : clique sur son nom pour ouvrir ta page et copier le lien.',
    card: '<b>Facultatif</b> : tu peux adresser une carte de remerciement pour chaque don. Ta carte, avec ton pseudo déjà ajouté : ' + link(page + '#carte=' + encodeURIComponent(d.nickname), 'créer ma carte de remerciement') + '.',
    help: '<b>Besoin d’aide ?</b> Pose ta question dans le salon <b>#fundraiser-help</b> du Discord S4Gs (' + link(discord, 'rejoindre le Discord') + ') : un membre de l’équipe te répondra.',
  } : {
    h: 'Fundraiser kit: create your page in 6 steps, in about 5 minutes',
    intro: 'Creating a fundraiser page is optional: it lets you raise more donations for S4Gs humanitarian missions. Friends and family who want to support us can also create their own page with this kit, even if they don’t play in the tournament.',
    before: 'Before you start', list: ['You need a <b>Streamlabs Charity</b> account (streamlabscharity.com). This is not Streamlabs OBS, the streaming software.', 'You can sign up for free, for example with your Twitch, YouTube or TikTok account. You don’t need a streaming channel to fundraise.', '<b>Log in to Streamlabs Charity first</b>, before you click Fundraise.', 'You must be at least 16. If you are under 18, you need permission from a parent or legal guardian.', 'Download the S4Gs Mobile Cup banner (1920x1080, no text): ' + link(banner, 'download the banner') + '.'],
    s1: 'Open the event page', t1: 'Open the S4Gs Mobile Cup 2027 event page on Streamlabs Charity: ' + link(event, 'S4Gs Mobile Cup 2027') + ', and click <b>Fundraise</b>. If you are asked to choose an event (“Choose an Event”), select <b>S4Gs Mobile Cup 2027</b>.', t1b: 'A form opens with 5 tabs: Information, Dates, Goal, Rewards and Summary. This is normal: it creates your own page, linked to the tournament.',
    s2: 'Information', name: 'Campaign Name', nameTxt: `${nick} for the S4Gs Mobile Cup 2027`, nameHelp: 'Keep <b>exactly the same nickname as in your tournament registration</b>: this is how S4Gs links your page to the Mobile Cup ranking.',
    desc: 'Description', descTxt: 'I’m playing in the S4Gs Mobile Cup 2027, a free online Clash Royale and Brawl Stars tournament, and I’m raising money for children who need it most: street children and young single mothers who are minors in the Philippines, and children who are victims of abuse around the world.<br><br>Every donation grows my fundraiser for S4Gs humanitarian missions.<br><br>Thank you for supporting me and these children!<br><br>More info: s4gs.org/en/mobile-cup/', img: '<b>Banner image</b>: upload the S4Gs Mobile Cup banner you downloaded.',
    s3: 'Dates', t3: 'Start: today (the day you create your page)<br>End: 21 March 2027',
    s4: 'Goal', t4: 'Choose a goal you can reach. You can raise it later if you hit it early.',
    s5: 'Summary', t5: 'Check your page. Your <b>Donation URL</b> is created automatically from your username (for example streamlabscharity.com/@yournickname/s4gs-mobile-cup-2027), so it is unique to you: copy it, you will need it in step 6.', t5b: 'Then select <b>Publish this campaign now</b> and click <b>Create Campaign</b>. You can edit your page at any time after publishing.',
    s6: 'Share your page', t6: 'Send your link to your friends, family and viewers, and post it on Discord and your social media. If you stream your matches, add it to your chat and stream description. Ready-to-send message, replace the highlighted part with your link:',
    msg: 'I’m playing in the S4Gs Mobile Cup 2027, a free Clash Royale and Brawl Stars tournament. I’m also playing for a good cause: helping street children and young single mothers who are minors in the Philippines, and children who are victims of abuse around the world. Even €2 counts, and it grows my fundraiser: ', yours: 'your link',
    lost: '<b>Lost your link?</b> Log in to Streamlabs Charity and open your dashboard. Your campaign appears in the list of campaigns, marked “Part of S4Gs Mobile Cup 2027”: click its name to open your page and copy the link.',
    card: '<b>Optional</b>: you can send a thank-you card for every donation. Your card, with your nickname already added: ' + link(page + '#carte=' + encodeURIComponent(d.nickname), 'create my thank-you card') + '.',
    help: '<b>Need help?</b> Ask in the <b>#fundraiser-help</b> channel on the S4Gs Discord (' + link(discord, 'join the Discord') + '): someone from the team will answer you.',
  };
  return '<div style="border-top:2px solid #5C2D91;margin:22px 0 14px;padding-top:6px">' +
    '<h2 style="font-size:18px;color:#5C2D91;margin:10px 0">' + T.h + '</h2>' + P(T.intro) +
    '<div style="background:#E3F6EC;border-left:4px solid #2E7A56;padding:10px 12px;margin:0 0 10px"><b>' + T.before + '</b><ul style="margin:6px 0 0;padding-left:20px">' + T.list.map((x) => '<li style="margin:0 0 4px">' + x + '</li>').join('') + '</ul></div>' +
    H(1, T.s1) + P(T.t1) + P(T.t1b) +
    H(2, T.s2) + P('<b>' + T.name + '</b>') + COPY(T.nameTxt) + P(T.nameHelp) + P('<b>' + T.desc + '</b>') + COPY(T.descTxt) + P(T.img) +
    H(3, T.s3) + P(T.t3) + H(4, T.s4) + P(T.t4) + H(5, T.s5) + P(T.t5) + P(T.t5b) +
    H(6, T.s6) + P(T.t6) + COPY(T.msg + '<span style="background:#FFF59D">' + T.yours + '</span>') + P(T.lost) + P(T.card) + P(T.help) + '</div>';
}
function mailPlayer(env, d, kind) {
  const lang = langOf(d.emailLang), fr = lang === 'fr', site = (env.SITE_URL || 'https://s4gs.org').replace(/\/$/, ''), ev = evName(d.event, lang);
  const discord = env.DISCORD_URL || 'https://discord.gg/ry5AaASSy4';
  if (kind === 'refused') return { subject: fr ? `${ev} : accord parental refusé` : `${ev}: parental consent refused`, html: layout(lang, ev, [
    fr ? `Bonjour ${h(d.nickname)},` : `Hi ${h(d.nickname)},`,
    fr ? 'La personne responsable de toi n’a pas donné son accord : ta participation n’est pas validée. Si c’est une erreur, demande-lui d’écrire à l’équipe.' : 'Your parent or guardian did not give consent: your participation is not confirmed. If this is a mistake, ask them to contact the team.',
  ], env) };
  if (kind === 'accepted') return { subject: fr ? `${ev} : accord parental reçu` : `${ev}: parental consent received`, html: layout(lang, ev, [
    fr ? `Bonjour ${h(d.nickname)},` : `Hi ${h(d.nickname)},`,
    fr ? 'Bonne nouvelle : l’accord de la personne responsable de toi est bien reçu. Ta participation est validée.' : 'Good news: your parent or guardian’s consent has been received. Your participation is confirmed.',
    d.event === MC ? (fr ? 'Rejoins le Discord S4Gs pour les informations des matchs : ' : 'Join the S4Gs Discord for match information: ') + link(discord) : '',
  ], env) };
  const parts = [fr ? `Bonjour ${h(d.nickname)},` : `Hi ${h(d.nickname)},`,
    // Inscription directe pour la Mobile Cup et le Streamathon (Allan, 11 déc. 2026)
    fr ? `Ton inscription ${d.event === MC ? 'à la' : 'au'} ${ev} est bien enregistrée.` : `Your registration for the ${ev} is confirmed.`, summary(d, lang)];
  if (d.event === MC) parts.push((fr ? 'Rejoins le Discord S4Gs pour recevoir les informations des matchs : ' : 'Join the S4Gs Discord to receive match information: ') + link(discord),
    fr ? 'Le lien vers la plateforme du tournoi t’est envoyé avant les qualifications.' : 'The link to the tournament platform will be sent to you before the qualifiers.');
  // Streamathon 2027 : du 30 avril au 2 mai 2027, serveurs Discord S4Gs et Streamathon Europe (Allan, 14 déc. 2026)
  else parts.push(fr ? 'Rendez-vous du 30 avril au 2 mai 2027. Lieux à confirmer : l’équipe te recontacte avec les détails.' : 'See you from 30 April to 2 May 2027. Venues to be confirmed: the team will contact you with the details.',
    (fr ? 'Rejoins le Discord S4Gs : ' : 'Join the S4Gs Discord: ') + link(discord) + (d.venue === 'PH' ? '' : (fr ? '<br>et le serveur du Streamathon Europe : ' : '<br>and the Streamathon Europe server: ') + link(DISCORD_ST_EU)));
  if (d.minor) parts.push(fr ? 'Tu as moins de 18 ans : nous avons envoyé une demande d’accord à la personne responsable de toi. Sans son accord avant le check-in, tu ne pourras pas participer.' : 'You are under 18: we have sent a consent request to your parent or guardian. Without their consent before check-in, you cannot take part.');
  // Ukraine (décision d'Éric, 3 déc. 2026) : aucune demande de don ni compétition de collecte
  else if (d.country !== 'UA') parts.push(MISSION[lang] + ' ' + (fr ? 'Si tu le souhaites, tu peux soutenir la mission : ' : 'If you wish, you can support the mission: ') + link(`${site}/${lang}/donate/`) + (fr ? '. Un don ne donne aucun avantage dans la compétition.' : '. A donation gives no advantage in the competition.'));
  if (d.event === MC && !d.minor && d.country !== 'UA') parts.push(fundraiserKit(env, d, lang));
  // Ligne du dossier RGPD (action 22) en bas de l'e-mail de confirmation
  parts.push(fr ? 'Tes données sont utilisées uniquement pour organiser l’événement et supprimées 6 mois après. Détail et tes droits : ' + link(`${site}/fr/privacy/`, 's4gs.org/fr/privacy') : 'Your data is only used to organise the event and is deleted 6 months afterwards. Details and your rights: ' + link(`${site}/en/privacy/`, 's4gs.org/en/privacy'));
  if (d.event === MC) parts.push('<small style="color:#777">' + SUPERCELL[lang] + '</small>');
  const what = fr ? 'Inscription' : 'Registration';
  return { subject: fr ? `${what} enregistrée : ${ev}` : `${what} confirmed: ${ev}`, html: layout(lang, ev, parts, env) };
}
function mailParent(env, d, token, reminder) {
  const lang = langOf(d.emailLang), fr = lang === 'fr', site = (env.SITE_URL || 'https://s4gs.org').replace(/\/$/, ''), ev = evName(d.event, lang);
  const u = `${site}/${lang}/parents/?t=${encodeURIComponent(token)}` + (d.event === ST ? '&e=streamathon' : '');
  // Texte du dossier RGPD (action 22, Killyan, 17 déc. 2026) : données reçues, usage, durée, et accord à l'image séparé
  // de l'accord à la participation (choisi sur la page de réponse)
  const nick = h(d.nickname), au = d.event === MC ? (fr ? 'à la' : '') : (fr ? 'au' : ''), A = d.answers || {};
  const when = d.event === MC ? (fr ? 'du 6 au 21 mars 2027, en ligne' : '6 to 21 March 2027, online')
    : (fr ? 'du 30 avril au 2 mai 2027, ' + (d.participation === 'onsite' ? 'sur place' : 'en ligne') : '30 April to 2 May 2027, ' + (d.participation === 'onsite' ? 'on site' : 'online'));
  const ages = d.ageBracket === '13-15' ? (fr ? '13 et 15' : '13 and 15') : (fr ? '16 et 17' : '16 and 17');
  const allergy = A.allergy === 'yes' && A.allergyDetails, emergency = !!A.emergencyName;
  const li = (x) => '<li style="margin:0 0 6px">' + x + '</li>';
  return { subject: (reminder ? (fr ? 'Rappel : ' : 'Reminder: ') : '') + (fr ? `Votre accord pour l’inscription de ${d.nickname} ${au} ${ev}` : `Your consent for ${d.nickname}’s registration for the ${ev}`), html: layout(lang, ev, [
    fr ? 'Bonjour,' : 'Hello,',
    fr ? `${nick} vient de s’inscrire ${au} ${ev} (${when}), ${d.event === MC ? 'organisée' : 'organisé'} par Streamers 4 Good Squads ASBL, association belge, et a indiqué avoir entre ${ages} ans. Comme cette personne a moins de 18 ans, sa participation n’est validée qu’avec l’accord d’un parent ou d’un responsable légal, avant le check-in.`
      : `${nick} has just registered for the ${ev} (${when}), run by Streamers 4 Good Squads ASBL, a Belgian non-profit, and stated they are aged between ${ages}. As they are under 18, their participation is only confirmed with the consent of a parent or legal guardian, before check-in.`,
    (fr ? '<b>Ce que nous avons reçu</b> : pseudo, adresse e-mail, pays, langue, tranche d’âge et informations de participation' : '<b>What we received</b>: username, email address, country, language, age range and participation details') +
      (allergy ? (fr ? ' ; allergies ou régime alimentaire' : '; allergies or diet') : '') + (emergency ? (fr ? ' ; contact d’urgence' : '; emergency contact') : '') + '.',
    (fr ? `<b>Ce que nous en faisons</b> : organiser l’événement et contacter ${nick} à ce sujet. Seule l’équipe de S4Gs y a accès. Les données ne sont jamais vendues et sont supprimées 6 mois après l’événement` : `<b>What we do with it</b>: organise the event and contact ${nick} about it. Only the S4Gs team can access it. This data is never sold and is deleted 6 months after the event`) +
      (allergy ? (fr ? ', les allergies 30 jours après' : ', allergies 30 days after') : '') + '.',
    (fr ? '<b>Votre réponse</b>, sur cette page : ' : '<b>Your answer</b>, on this page: ') + link(u, fr ? 'Répondre à la demande' : 'Answer the request') +
      '<ul style="margin:8px 0 0;padding-left:20px">' + (fr ? li(`<b>J’accepte la participation, avec diffusion de son image</b> : ${nick} pourra apparaître dans nos lives, rediffusions et publications.`) + li('<b>J’accepte la participation, sans diffusion de son image</b> : l’équipe veillera à ne pas le ou la filmer.') + li('<b>Je refuse</b> : l’inscription et les données sont supprimées.')
        : li(`<b>I agree to their participation, including use of their image</b>: ${nick} may appear in our live streams, replays and posts.`) + li('<b>I agree to their participation, without use of their image</b>: our team will make sure not to film them.') + li('<b>I do not agree</b>: the registration and data are deleted.')) + '</ul>',
    fr ? `Vous pouvez retirer votre accord à tout moment avec ce lien : ${link(u + '&withdraw=1', 'retirer l’accord')}. L’inscription et les données de ${nick} seront alors supprimées. Si vous ne connaissez pas cette inscription, il suffit d’ignorer cet e-mail : sans accord, elle n’est pas validée et sera supprimée.`
      : `You can withdraw your consent at any time with this link: ${link(u + '&withdraw=1', 'withdraw consent')}. ${nick}’s registration and data will then be deleted. If you do not recognise this registration, simply ignore this email: without consent, it is not confirmed and will be deleted.`,
    fr ? `Pour en savoir plus : ${link(`${site}/fr/privacy/`, 's4gs.org/fr/privacy')}. Pour toute question, écrivez à ${link('mailto:contact@s4gs.org', 'contact@s4gs.org')} ; notre référente protection des données, Sandrine, vous répondra.`
      : `More information: ${link(`${site}/en/privacy/`, 's4gs.org/en/privacy')}. For any question, write to ${link('mailto:contact@s4gs.org', 'contact@s4gs.org')}; our data protection contact, Sandrine, will reply.`,
    // Lien de don envoyé au parent (jamais à la personne mineure), sauf résidence en Ukraine (décision d'Éric, 3 déc. 2026)
    d.country === 'UA' ? '' : MISSION[lang] + ' ' + (fr ? 'Soutenir la mission (facultatif, sans aucun avantage dans la compétition) : ' : 'Support the mission (optional, no advantage in the competition): ') + link(`${site}/${lang}/donate/`),
    d.event === MC ? '<small style="color:#777">' + SUPERCELL[lang] + '</small>' : '',
  ], env) };
}
function mailParentConfirm(env, d, image) {
  const lang = langOf(d.emailLang), fr = lang === 'fr', ev = evName(d.event, lang);
  return { subject: fr ? `Accord enregistré : ${ev}` : `Consent recorded: ${ev}`, html: layout(lang, ev, [
    fr ? 'Bonjour,' : 'Hello,',
    fr ? `Votre accord pour la participation de ${h(d.nickname)} ${d.event === MC ? 'à la' : 'au'} ${ev} est enregistré. Merci.` : `Your consent for ${h(d.nickname)} to take part in the ${ev} has been recorded. Thank you.`,
    image === false ? (fr ? 'Vous avez choisi la participation sans diffusion de son image : l’équipe veillera à ne pas le ou la filmer.' : 'You chose participation without use of their image: our team will make sure not to film them.')
      : image === true ? (fr ? 'Vous avez choisi la participation avec diffusion de son image : il ou elle pourra apparaître dans nos lives, rediffusions et publications.' : 'You chose participation including use of their image: they may appear in our live streams, replays and posts.') : '',
    fr ? 'Vous pouvez retirer votre accord à tout moment depuis le lien reçu dans le premier e-mail, ou en écrivant à l’équipe.' : 'You can withdraw it at any time from the link in the first email, or by writing to the team.',
  ], env) };
}

const VOL_LABELS = {
  fr: { referee: 'Arbitrage des tournois', moderation: 'Modération du Discord et des chats', cast: 'Commentaire des matchs', content: 'Réseaux sociaux et création de contenu', onsite: 'Aide sur place au Streamathon', translation: 'Traduction', other: 'Autre', 'mobile-cup': 'S4Gs Mobile Cup 2027', streamathon: 'Streamathon 2027', 'year-round': 'Toute l’année' },
  en: { referee: 'Tournament refereeing', moderation: 'Discord and chat moderation', cast: 'Match commentary', content: 'Social media and content creation', onsite: 'On-site help at the Streamathon', translation: 'Translation', other: 'Other', 'mobile-cup': 'S4Gs Mobile Cup 2027', streamathon: 'Streamathon 2027', 'year-round': 'All year round' },
};
function mailVolunteer(env, d) {
  const lang = langOf(d.emailLang), fr = lang === 'fr', L = VOL_LABELS[lang], discord = env.DISCORD_URL || 'https://discord.gg/ry5AaASSy4';
  return { subject: fr ? 'Candidature de bénévole reçue : S4Gs' : 'Volunteer application received: S4Gs', html: layout(lang, fr ? 'Merci pour ta candidature' : 'Thank you for applying', [
    fr ? `Bonjour ${h(d.nickname)},` : `Hi ${h(d.nickname)},`,
    fr ? 'Nous avons bien reçu ta candidature de bénévole. L’équipe la lit et te recontacte par e-mail ou sur Discord.' : 'We have received your volunteer application. The team will read it and get back to you by email or on Discord.',
    (fr ? 'Missions choisies : ' : 'Roles chosen: ') + d.roles.map((r) => h(L[r])).join(', '),
    (fr ? 'En attendant, rejoins le Discord S4Gs : ' : 'In the meantime, join the S4Gs Discord: ') + link(discord),
    MISSION[lang],
  ], env) };
}
function mailVolunteerTeam(env, d, id) {
  const L = VOL_LABELS.fr, row = (k, v) => (v ? `<b>${k}</b> : ${h(v)}<br>` : '');
  return { subject: `Nouvelle candidature de bénévole : ${d.nickname} (${id})`, html: layout('fr', 'Candidature de bénévole', [
    row('Pseudo', d.nickname) + row('E-mail', d.email) + row('Pays', d.country) + row('Âge', d.ageBracket) + row('Discord', d.discord) +
    row('Missions', d.roles.map((r) => L[r]).join(', ')) + row('Événements', d.events.map((r) => L[r]).join(', ')) + row('Langues', d.languages) +
    row('Disponibilités', d.availability) + row('Message', d.message) + row('Lettre d’information', d.consents.newsletter ? 'oui' : 'non'),
    'Liste complète : onglet « Inscriptions » de l’espace équipe.',
  ], env) };
}

const PA_LABELS = {
  fr: { supporter: 'Supporter', matching: 'Matching Partner', prizes: 'Partenaire lots', custom: 'Sur mesure', unsure: 'Pas encore décidé', 'mobile-cup': 'S4Gs Mobile Cup 2027', streamathon: 'Streamathon 2027', season: 'Toute la saison 2027' },
  en: { supporter: 'Supporter', matching: 'Matching Partner', prizes: 'Prize Partner', custom: 'Tailored partnership', unsure: 'Not sure yet', 'mobile-cup': 'S4Gs Mobile Cup 2027', streamathon: 'Streamathon 2027', season: 'The whole 2027 season' },
};
function mailPartner(env, d) {
  const lang = langOf(d.emailLang), fr = lang === 'fr', L = PA_LABELS[lang];
  return { subject: fr ? 'Demande de partenariat reçue : S4Gs' : 'Partnership request received: S4Gs', html: layout(lang, fr ? 'Merci pour votre message' : 'Thank you for your message', [
    fr ? `Bonjour ${h(d.name)},` : `Hello ${h(d.name)},`,
    fr ? 'Nous avons bien reçu votre demande de partenariat. L’équipe vous répond rapidement par e-mail.' : 'We have received your partnership request. The team will reply to you shortly by email.',
    (fr ? 'Ce qui vous intéresse : ' : 'What interests you: ') + d.packs.map((r) => h(L[r])).join(', '),
    fr ? 'Les sponsors financent l’organisation, les dons vont aux enfants.' : 'Sponsors fund the organization, donations go to the children.',
    MISSION[lang],
    '<small style="color:#777">' + (fr ? 'Vos données servent uniquement à répondre à cette demande et à son suivi. Elles sont conservées trois ans après le dernier échange.' : 'Your data is only used to answer this request and follow it up. It is kept for three years after the last exchange.') + '</small>',
  ], env) };
}
function mailPartnerTeam(env, d, id) {
  const L = PA_LABELS.fr, row = (k, v) => (v ? `<b>${k}</b> : ${h(v)}<br>` : '');
  const src = Object.entries(d.source || {}).map(([k, v]) => k + '=' + v).join(', ');
  return { subject: `Nouvelle demande de partenariat : ${d.org} (${id})`, html: layout('fr', 'Demande de partenariat', [
    row('Nom', d.name) + row('Organisation', d.org) + row('Fonction', d.jobTitle) + row('E-mail', d.email) + row('Téléphone', d.phone) + row('Pays', d.country) +
    row('Intérêt', d.packs.map((r) => L[r]).join(', ')) + row('Événements', d.events.map((r) => L[r]).join(', ')) + row('Langue', d.emailLang) + row('Origine', src),
    '<b>Message</b> :<br>' + h(d.message).replace(/\n/g, '<br>'),
    'Pour répondre, écrire à ' + link('mailto:' + d.email, d.email) + '. Liste complète : onglet « Inscriptions » de l’espace équipe.',
  ], env) };
}

// ---------- Routes publiques ----------
async function relay(req, env, url, json) {
  if (!env.DB) return json({ error: 'Base D1 non reliée (liaison DB)' }, 500);
  const path = url.pathname;
  if (path === '/count' && req.method === 'GET') {
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM registrations WHERE event = ? AND status IN ('validated','pending-consent','consent-received')").bind(MC).first();
    return json({ count: r ? r.n : 0 });
  }
  if (req.method !== 'POST') return null;
  if (path === '/register' || path === '/streamathon') {
    await rateLimit(req, env);
    const d = path === '/register' ? checkCup(await readBody(req)) : checkStreamathon(await readBody(req));
    const r = await saveRegistration(env, d);
    await mailSafe(env, r.id, d.email, mailPlayer(env, d));
    if (r.askParent) await mailSafe(env, r.id, d.parentEmail, mailParent(env, d, r.token, false));
    return json({ ok: true });
  }
  if (path === '/volunteer') {
    await rateLimit(req, env);
    const d = checkVolunteer(await readBody(req));
    const r = await saveRegistration(env, d);
    await mailSafe(env, r.id, d.email, mailVolunteer(env, d));
    // Copie à l'équipe (adresse de réponse, contact@s4gs.org) : les candidatures n'entrent pas dans l'import automatique du CRM
    if (env.MAIL_REPLY_TO) await mailSafe(env, r.id, env.MAIL_REPLY_TO, mailVolunteerTeam(env, d, r.id));
    return json({ ok: true });
  }
  if (path === '/partner') {
    await rateLimit(req, env);
    const d = checkPartner(await readBody(req));
    const r = await saveRegistration(env, d);
    await mailSafe(env, r.id, d.email, mailPartner(env, d));
    // Copie à l'équipe (contact@s4gs.org) : les demandes de partenariat n'entrent pas dans l'import automatique du CRM
    if (env.MAIL_REPLY_TO) await mailSafe(env, r.id, env.MAIL_REPLY_TO, mailPartnerTeam(env, d, r.id));
    return json({ ok: true });
  }
  if (path === '/consent') {
    await rateLimit(req, env);
    const c = await readBody(req);
    if (!c || c.type !== 'parental-consent' || !/^[A-Za-z0-9_-]{16,128}$/.test(c.token || '') || !['accepted', 'refused', 'withdrawn'].includes(c.decision)) bad('Accord invalide');
    const row = await env.DB.prepare('SELECT id, status, data FROM registrations WHERE token = ?').bind(c.token).first();
    if (!row) bad('Lien inconnu ou expiré');
    const d = JSON.parse(row.data), t = nowIso();
    if (c.decision === 'accepted') {
      const k = c.consents || {};
      // broadcast : diffusion des matchs ou relais des streams (anciennes pages : image = true) ; image : choix du parent,
      // avec ou sans diffusion de l'image de l'enfant (dossier RGPD, action 22). prizes : Mobile Cup seulement.
      const need = d.event === MC ? ['participation', 'data', 'prizes', 'fundraising'] : ['participation', 'data', 'fundraising'];
      if (!need.every((x) => k[x] === true) || !(k.broadcast === true || (k.broadcast === undefined && k.image === true)) || typeof k.image !== 'boolean'
        || !str(c.parentName, 2, 100) || !['parent', 'guardian'].includes(c.relation) || !EMAIL.test(c.contactEmail || '')) bad('Accord incomplet');
      if (row.status === 'withdrawn') bad('Inscription retirée');
      const cs = { participation: true, data: true, broadcast: true, image: k.image, fundraising: true, ...(d.event === MC ? { prizes: true } : {}) };
      const proof = { decision: 'accepted', parentName: clean(c.parentName), relation: c.relation, contactEmail: c.contactEmail.trim().toLowerCase(), consents: cs, pageLang: c.pageLang, submittedAt: c.submittedAt, receivedAt: t };
      await env.DB.prepare("UPDATE registrations SET status = 'consent-received', consent = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(proof), t, row.id).run();
      await mailSafe(env, row.id, proof.contactEmail, mailParentConfirm(env, d, cs.image));
      await mailSafe(env, row.id, d.email, mailPlayer(env, d, 'accepted'));
    } else if (c.decision === 'refused') {
      // Refus : la personne est prévenue, puis ses données sont effacées comme pour un retrait (dossier RGPD, action 22)
      await mailSafe(env, row.id, d.email, mailPlayer(env, d, 'refused'));
      await env.DB.prepare("UPDATE registrations SET status = 'refused', email = id, parent_email = NULL, token = NULL, data = ?, consent = ?, updated_at = ? WHERE id = ?")
        .bind(JSON.stringify({ event: d.event, refused: true }), JSON.stringify({ decision: 'refused', receivedAt: t }), t, row.id).run();
    } else {
      // Retrait : la personne est retirée et ses données sont effacées (seuls l'identifiant et le statut restent, pour le CRM)
      await env.DB.prepare("UPDATE registrations SET status = 'withdrawn', email = id, parent_email = NULL, token = NULL, data = ?, consent = ?, updated_at = ? WHERE id = ?")
        .bind(JSON.stringify({ event: d.event, withdrawn: true }), JSON.stringify({ decision: 'withdrawn', receivedAt: t }), t, row.id).run();
    }
    return json({ ok: true });
  }
  return null;
}

// ---------- Liste pour l'équipe (espace équipe et import dans le CRM) ----------
async function listRegistrations(env, url, json) {
  if (!env.DB) return json({ error: 'Base D1 non reliée (liaison DB)' }, 500);
  const since = /^\d{4}-\d{2}-\d{2}/.test(url.searchParams.get('since') || '') ? url.searchParams.get('since') : '0000';
  const r = await env.DB.prepare('SELECT id, event, status, minor, data, consent, reminders, mail_error, created_at, updated_at FROM registrations WHERE updated_at >= ? ORDER BY created_at').bind(since).all();
  const items = (r.results || []).map((x) => ({ id: x.id, event: x.event, status: x.status, statusCrm: STATUS_CRM[x.status], minor: !!x.minor, createdAt: x.created_at, updatedAt: x.updated_at,
    reminders: x.reminders, mailError: x.mail_error || null, data: JSON.parse(x.data), consent: x.consent ? JSON.parse(x.consent) : null }));
  return json({ version: 1, exportedAt: nowIso(), count: items.length, items });
}

// ---------- Export automatique vers le CRM (tâche planifiée toutes les 4 heures, Allan, 14 déc. 2026) ----------
// GET /export?since=AAAA-MM-JJ... avec l'en-tête X-Export-Key = secret EXPORT_KEY (Cloudflare). Pas de connexion Microsoft :
// appelé par la tâche planifiée, jamais par un navigateur (pas de CORS). Même format que /registrations.
async function exportRegs(req, env, url) {
  const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (req.method !== 'GET') return out({ error: 'Méthode non autorisée' }, 405);
  if (!env.EXPORT_KEY || env.EXPORT_KEY.length < 32) return out({ error: 'Export non configuré (secret EXPORT_KEY)' }, 503);
  const enc = new TextEncoder(), a = enc.encode(req.headers.get('X-Export-Key') || ''), b = enc.encode(env.EXPORT_KEY);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a[i] || 0) ^ b[i];
  if (diff) return out({ error: 'Clé refusée' }, 401);
  return listRegistrations(env, url, out);
}

// ---------- Relances (déclencheur planifié, une fois par jour) ----------
// Parent sans réponse : relance à J+3 et J+7, puis 48 heures avant le premier check-in de l'événement
async function reminders(env) {
  if (!env.DB) return;
  const r = await env.DB.prepare("SELECT id, event, token, parent_email, data, reminders, created_at FROM registrations WHERE status = 'pending-consent' AND token IS NOT NULL").all();
  const now = Date.now();
  for (const x of r.results || []) {
    const days = (now - Date.parse(x.created_at)) / 864e5, before = (Date.parse(FIRST_CHECKIN[x.event] || '2100-01-01') - now) / 36e5;
    const due = (x.reminders === 0 && days >= 3) || (x.reminders === 1 && days >= 7) || (x.reminders < 3 && before <= 48 && before > 0 && days >= 1);
    if (!due) continue;
    const ok = await mailSafe(env, x.id, x.parent_email, mailParent(env, JSON.parse(x.data), x.token, true));
    if (ok) await env.DB.prepare('UPDATE registrations SET reminders = ? WHERE id = ?').bind(before <= 48 ? 3 : x.reminders + 1, x.id).run();
  }
}

export default {
  async fetch(req, env) {
    // Réglage manquant : message clair plutôt qu'une erreur technique
    if (new URL(req.url).pathname === '/export') {
      try { return await exportRegs(req, env, new URL(req.url)); } catch (e) { return new Response(JSON.stringify({ error: e.message || 'Erreur' }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
    }
    const missing = ['TENANT_ID', 'CLIENT_ID', 'EMAIL_DOMAIN', 'ALLOWED_ORIGINS', 'GH_REPO', 'GH_BRANCH', 'GH_TOKEN'].filter((k) => !env[k]);
    if (missing.length) return new Response(JSON.stringify({ error: 'Réglage manquant dans Cloudflare : ' + missing.join(', ') }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    const origin = req.headers.get('Origin') || '';
    const okOrigin = env.ALLOWED_ORIGINS.split(',').map((x) => x.trim()).includes(origin);
    const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : 'null', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS', Vary: 'Origin' };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!okOrigin) return json({ error: 'Origine non autorisée' }, 403);
    const url = new URL(req.url);
    // Relais d'inscriptions : routes publiques, sans connexion (origine du site obligatoire)
    if (['/register', '/streamathon', '/volunteer', '/partner', '/consent', '/count'].includes(url.pathname)) {
      try { const r = await relay(req, env, url, json); if (r) return r; return json({ error: 'Introuvable' }, 404); }
      catch (e) { return json({ error: e.message || 'Erreur' }, e.code || 500); }
    }
    try {
      const email = await verify(req, env);
      if (url.pathname === '/registrations' && req.method === 'GET') return await listRegistrations(env, url, json);
      if (url.pathname === '/content' && req.method === 'GET') {
        const r = await gh(env, `contents/${CONTENT_PATH}?ref=${env.GH_BRANCH}`);
        if (!r.ok) return json({ error: 'Lecture impossible (' + r.status + ')' }, 502);
        const f = await r.json();
        return json({ content: JSON.parse(fromB64(f.content)), sha: f.sha });
      }
      if (url.pathname === '/content' && req.method === 'PUT') {
        const raw = await req.text();
        if (raw.length > MAX_JSON) return json({ error: 'Contenu trop volumineux' }, 413);
        const { content, sha } = JSON.parse(raw);
        const clean = check(content);
        const r = await gh(env, `contents/${CONTENT_PATH}`, { method: 'PUT', body: JSON.stringify({ message: `Contenu modifié depuis l'espace équipe (${email})`, content: toB64(JSON.stringify(clean, null, 2) + '\n'), sha, branch: env.GH_BRANCH }) });
        if (r.status === 409 || r.status === 422) return json({ error: 'Quelqu’un a publié entre-temps : rechargez la page puis recommencez.' }, 409);
        if (!r.ok) return json({ error: 'Publication impossible (' + r.status + ')' }, 502);
        return json({ sha: (await r.json()).content.sha });
      }
      if (url.pathname === '/texts' && req.method === 'GET') {
        const r = await gh(env, `contents/${TEXTS_PATH}?ref=${env.GH_BRANCH}`);
        if (!r.ok) return json({ error: 'Lecture impossible (' + r.status + ')' }, 502);
        const f = await r.json();
        return json({ content: JSON.parse(fromB64(f.content)), sha: f.sha });
      }
      if (url.pathname === '/texts' && req.method === 'PUT') {
        const raw = await req.text();
        if (raw.length > MAX_JSON) return json({ error: 'Contenu trop volumineux' }, 413);
        const { content, sha } = JSON.parse(raw);
        const clean = checkTexts(content);
        const r = await gh(env, `contents/${TEXTS_PATH}`, { method: 'PUT', body: JSON.stringify({ message: `Textes modifiés depuis le site (${email})`, content: toB64(JSON.stringify(clean, null, 2) + '\n'), sha, branch: env.GH_BRANCH }) });
        if (r.status === 409 || r.status === 422) return json({ error: 'Quelqu’un a publié entre-temps : recommencez.' }, 409);
        if (!r.ok) return json({ error: 'Publication impossible (' + r.status + ')' }, 502);
        return json({ sha: (await r.json()).content.sha });
      }
      if (url.pathname === '/styles' && req.method === 'GET') {
        const r = await gh(env, `contents/${STYLES_PATH}?ref=${env.GH_BRANCH}`);
        if (r.status === 404) return json({ content: {}, sha: null });
        if (!r.ok) return json({ error: 'Lecture impossible (' + r.status + ')' }, 502);
        const f = await r.json();
        return json({ content: JSON.parse(fromB64(f.content)), sha: f.sha });
      }
      if (url.pathname === '/styles' && req.method === 'PUT') {
        const raw = await req.text();
        if (raw.length > MAX_JSON) return json({ error: 'Contenu trop volumineux' }, 413);
        const { content, sha } = JSON.parse(raw);
        const clean = checkStyles(content);
        const body = { message: `Couleurs modifiées depuis le site (${email})`, content: toB64(JSON.stringify(clean, null, 2) + '\n'), branch: env.GH_BRANCH };
        if (sha) body.sha = sha;
        const r = await gh(env, `contents/${STYLES_PATH}`, { method: 'PUT', body: JSON.stringify(body) });
        if (r.status === 409 || r.status === 422) return json({ error: 'Quelqu’un a publié entre-temps : recommencez.' }, 409);
        if (!r.ok) return json({ error: 'Publication impossible (' + r.status + ')' }, 502);
        return json({ sha: (await r.json()).content.sha });
      }
      if (url.pathname === '/layout' && req.method === 'GET') {
        const r = await gh(env, `contents/${LAYOUT_PATH}?ref=${env.GH_BRANCH}`);
        if (r.status === 404) return json({ content: {}, sha: null });
        if (!r.ok) return json({ error: 'Lecture impossible (' + r.status + ')' }, 502);
        const f = await r.json();
        return json({ content: JSON.parse(fromB64(f.content)), sha: f.sha });
      }
      if (url.pathname === '/layout' && req.method === 'PUT') {
        const raw = await req.text();
        if (raw.length > MAX_JSON) return json({ error: 'Contenu trop volumineux' }, 413);
        const { content, sha } = JSON.parse(raw);
        const clean = checkLayout(content);
        const body = { message: `Mise en page modifiée depuis le site (${email})`, content: toB64(JSON.stringify(clean, null, 2) + '\n'), branch: env.GH_BRANCH };
        if (sha) body.sha = sha;
        const r = await gh(env, `contents/${LAYOUT_PATH}`, { method: 'PUT', body: JSON.stringify(body) });
        if (r.status === 409 || r.status === 422) return json({ error: 'Quelqu’un a publié entre-temps : recommencez.' }, 409);
        if (!r.ok) return json({ error: 'Publication impossible (' + r.status + ')' }, 502);
        return json({ sha: (await r.json()).content.sha });
      }
      if (url.pathname === '/upload' && req.method === 'POST') {
        const { name, data } = await req.json();
        if (!/^[a-z0-9-]{1,40}$/.test(name) || typeof data !== 'string' || data.length > MAX_IMG * 1.4) return json({ error: 'Image invalide' }, 400);
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        // Contrôle de la signature : WebP (RIFF....WEBP) ou JPEG (FF D8 FF, navigateurs qui ne savent pas produire du WebP)
        const webp = txt.decode(bytes.slice(0, 4)) === 'RIFF' && txt.decode(bytes.slice(8, 12)) === 'WEBP';
        const jpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        if (!webp && !jpg) return json({ error: 'Seules les images WebP ou JPEG sont acceptées' }, 400);
        const file = `${name}-${Date.now().toString(36)}.${webp ? 'webp' : 'jpg'}`;
        const r = await gh(env, `contents/public/img/uploads/${file}`, { method: 'PUT', body: JSON.stringify({ message: `Image ajoutée depuis l'espace équipe (${email})`, content: data, branch: env.GH_BRANCH }) });
        if (!r.ok) return json({ error: 'Envoi impossible (' + r.status + ')' }, 502);
        return json({ path: '/img/uploads/' + file });
      }
      return json({ error: 'Introuvable' }, 404);
    } catch (e) {
      return json({ error: e.message || 'Erreur' }, /refus|requise|Jeton/.test(e.message || '') ? 401 : 400);
    }
  },
  // Déclencheur planifié (Cloudflare > Worker > Settings > Triggers > Cron) : relances des parents
  async scheduled(event, env, ctx) { ctx.waitUntil(reminders(env)); },
};
