import { READY_CODES } from './locales';
// Anglais : format britannique, jour puis mois (« 6 March 2027 », retour d'Allan, 30 déc. 2026).
const loc = (lang: string) => (lang === 'en' ? 'en-GB' : lang);
export const path = (lang: string, slug = '') => `/${lang}/${slug ? slug + '/' : ''}`;
export const fmtDate = (iso: string, lang: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(loc(lang), { ...o, timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
export const fmtRange = (a: string, b: string | undefined, lang: string) =>
  !b ? fmtDate(a, lang, { day: 'numeric', month: 'long', year: 'numeric' }) :
  `${new Intl.DateTimeFormat(loc(lang), { day: 'numeric', timeZone: 'UTC' }).format(new Date(a + 'T12:00:00Z'))} ${lang === 'fr' ? 'au' : 'to'} ${fmtDate(b, lang, { day: 'numeric', month: 'long', year: 'numeric' })}`;
export const isReady = (l: string) => READY_CODES.includes(l);
export const fmtSpan = (a: string, b: string | undefined, lang: string) => {
  const full: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
  if (!b || a.slice(0, 7) === b.slice(0, 7)) return fmtRange(a, b, lang);
  const first = a.slice(0, 4) === b.slice(0, 4) ? { day: 'numeric', month: 'long' } as Intl.DateTimeFormatOptions : full;
  return `${fmtDate(a, lang, first)} ${lang === 'fr' ? 'au' : 'to'} ${fmtDate(b, lang, full)}`;
};
