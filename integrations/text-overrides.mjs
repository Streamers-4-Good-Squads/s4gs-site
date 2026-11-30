// Textes modifiés depuis le site (mode édition, bouton crayon) : src/data/text-overrides.json
// Format : { "fr": { "texte d'origine": "nouveau texte" }, "en": { ... } }
// À la fin de la compilation, chaque texte d'origine trouvé dans les pages de la langue est remplacé.
// Une copie du fichier est publiée dans /edit/overrides.json pour l'éditeur.
// Couleurs modifiées depuis le site : src/data/style-overrides.json
// Format : { "<page>": { "main>section:nth-child(2)>...": { "color": "var(--y)", "background": "#112233" } } }
// <page> = chemin après la langue (« index » pour l'accueil, « mobile-cup », « mission »...), valable pour toutes les langues.
// Une feuille <style id="s4e-styles"> est ajoutée aux pages concernées ; copie publiée dans /edit/styles.json.
// Mise en page modifiée depuis le site : src/data/layout-overrides.json (format décrit dans public/edit/photo-block.js).
// Chaque bloc de <main> reçoit son numéro d'origine (data-s4b) ; ordre, tailles, blocs masqués et photos sont
// appliqués ici. Copie publiée dans /edit/layout.json.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

// Rendu des blocs photo partagé avec le mode édition (public/edit/photo-block.js)
const shared = { module: { exports: {} } };
runInNewContext(readFileSync(new URL('../public/edit/photo-block.js', import.meta.url), 'utf8'), shared);
const S4Photo = shared.module.exports;

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => {
  e = e.toLowerCase();
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }[e];
});
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function applyOverrides(html, map) {
  if (!map || !Object.keys(map).length) return html;
  // Les blocs script, style et textarea ne sont jamais modifiés
  return html.split(/(<(script|style|textarea)\b[\s\S]*?<\/\2>)/i).map((part, i) => {
    if (i % 3 === 1) return part;
    if (i % 3 === 2) return '';
    return part.replace(/>([^<]+)</g, (m, text) => {
      const key = norm(decode(text));
      if (!key || !(key in map)) return m;
      const lead = text.match(/^\s*/)[0], trail = text.match(/\s*$/)[0];
      return '>' + lead + escape(map[key]) + trail + '<';
    });
  }).join('');
}

// Mêmes règles que le service (worker/src/index.js) : seules les valeurs sûres passent
const SEL_OK = /^main(>[a-z][a-z0-9]*:nth-child\(\d{1,3}\))+$/;
const VAL_OK = /^(var\(--(acc|lav|y|b|g|ink|mut|card|bg|tint|edge)\)|#[0-9a-f]{6})$/i;
// Le premier niveau vise le bloc par son numéro d'origine (data-s4b), pour rester juste si l'ordre des blocs change
export const firstLevel = (sel) => sel.replace(/^main>([a-z][a-z0-9]*):nth-child\((\d{1,3})\)/, 'main>$1[data-s4b="$2"]');
export function styleSheet(rules) {
  if (!rules) return '';
  return Object.entries(rules).filter(([sel]) => SEL_OK.test(sel) && sel.length <= 400).map(([sel, d]) => {
    const decl = ['color', 'background'].filter((p) => d && VAL_OK.test(d[p] || '')).map((p) => `${p}:${d[p]}!important`).join(';');
    return decl ? `${firstLevel(sel)}{${decl}}` : '';
  }).join('');
}

// ---------- Mise en page (src/data/layout-overrides.json) ----------
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
// Fin de la balise ouvrante (en tenant compte des guillemets des attributs)
function tagEnd(h, i) {
  let q = '';
  for (let j = i; j < h.length; j++) {
    const c = h[j];
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') return j;
  }
  throw new Error('HTML inattendu');
}
// Saute un élément complet qui commence en i ; renvoie la position juste après sa balise fermante
function skipEl(h, i) {
  const name = /^<([a-zA-Z][\w-]*)/.exec(h.slice(i, i + 60))[1].toLowerCase();
  const gt = tagEnd(h, i);
  if (VOID.has(name) || h[gt - 1] === '/') return gt + 1;
  if (RAW.has(name)) { const k = h.toLowerCase().indexOf('</' + name, gt); return tagEnd(h, k) + 1; }
  let j = gt + 1;
  for (;;) {
    const k = h.indexOf('<', j);
    if (k < 0) throw new Error('HTML inattendu');
    if (h.startsWith('<!--', k)) { j = h.indexOf('-->', k) + 3; continue; }
    if (h[k + 1] === '/') return tagEnd(h, k) + 1;
    if (/[a-zA-Z]/.test(h[k + 1])) { j = skipEl(h, k); continue; }
    j = k + 1;
  }
}
// Enfants directs de <main> : { n (numéro d'origine), tag, start, end }
export function mainChildren(h) {
  const m = /<main\b[^>]*>/.exec(h);
  if (!m) return null;
  const out = [];
  let j = m.index + m[0].length, n = 0;
  for (;;) {
    const k = h.indexOf('<', j);
    if (k < 0) return null;
    if (h.startsWith('<!--', k)) { j = h.indexOf('-->', k) + 3; continue; }
    if (h.startsWith('</main', k)) return { kids: out, start: m.index + m[0].length, end: k };
    if (!/[a-zA-Z]/.test(h[k + 1])) { j = k + 1; continue; }
    const end = skipEl(h, k);
    out.push({ n: ++n, tag: /^<([a-zA-Z][\w-]*)/.exec(h.slice(k, k + 60))[1].toLowerCase(), start: k, end });
    j = end;
  }
}
// Photo dans un bloc : ajoutée en dernier enfant du premier conteneur .wrap (le bloc lui-même ou un descendant)
export function addInside(el, p, lang) {
  const head = el.slice(0, tagEnd(el, 0) + 1);
  if (S4Photo.NO_INSIDE.test(head) || /<form\b/i.test(el)) return el;
  const m = /<[a-zA-Z][\w-]*\b[^>]*\bclass="(?:[^"]*\s)?wrap(?:\s[^"]*)?"/.exec(el);
  if (!m) return el;
  const end = skipEl(el, m.index), close = el.lastIndexOf('</', end - 1);
  const fig = S4Photo.insideHtml(p, lang === 'fr' ? 'fr' : 'en');
  const name = /^<([a-zA-Z][\w-]*)/.exec(el.slice(m.index))[1].length + 1;
  const at = m.index + name;
  return el.slice(0, at) + ` data-s4in="${p.pos}" data-s4w="${p.size}"` + el.slice(at, close) + fig + el.slice(close);
}
// Numérote les blocs (data-s4b), applique ordre, tailles, blocs masqués et blocs photo
export function applyLayout(h, entry, lang) {
  const mc = mainChildren(h);
  if (!mc) return h;
  const L = entry ? S4Photo.clean(entry) : null;
  const blocks = mc.kids.map((c) => {
    let el = h.slice(c.start, c.end);
    const at = 1 + c.tag.length;
    const s = L && L.size[c.n], extra = [];
    extra.push(` data-s4b="${c.n}"`);
    if (s) extra.push(` data-s4l="${[s.w && 'w-' + s.w, s.sp && 'sp-' + s.sp].filter(Boolean).join(' ')}"`);
    // Le bloc du titre de la page et les formulaires ne peuvent pas être masqués
    const locked = /<h1\b|<form\b/i.test(el);
    if (L && L.hide.includes(c.n) && !locked && c.tag !== 'script') extra.push(' hidden');
    el = el.slice(0, at) + extra.join('') + el.slice(at);
    const ins = L && L.inside[c.n];
    if (ins) el = addInside(el, ins, lang);
    return { ...c, el, h1: /<h1\b/i.test(el), script: ['script', 'style', 'template'].includes(c.tag) };
  });
  if (!L || !L.order.length) return h.slice(0, mc.start) + blocks.map((b) => b.el).join('') + h.slice(mc.end);
  let seq = blocks.filter((b) => !b.script);
  {
    const byN = new Map(seq.map((b) => [b.n, b])), used = new Set(), out = [];
    L.order.forEach((x) => {
      if (typeof x === 'number') { const b = byN.get(x); if (b && !used.has(x)) { used.add(x); out.push(b); } }
      else out.push({ el: S4Photo.html(x, L.photos[x], lang === 'fr' ? 'fr' : 'en') });
    });
    seq.forEach((b) => { if (!used.has(b.n)) out.push(b); });
    // Le titre de la page reste en tête
    const t = out.findIndex((b) => b.h1);
    if (t > 0) out.unshift(out.splice(t, 1)[0]);
    seq = out;
  }
  const html = seq.concat(blocks.filter((b) => b.script)).map((b) => b.el).join('');
  return h.slice(0, mc.start) + html + h.slice(mc.end);
}
const pageOf = (rel) => {
  const parts = rel.replace(/\\/g, '/').replace(/index\.html$/, '').split('/').filter(Boolean);
  if (!parts.length || !/^[a-z]{2}$/.test(parts[0])) return null;
  return parts.slice(1).join('-') || 'index';
};

export default function textOverrides() {
  return {
    name: 's4gs-text-overrides',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        const src = new URL('../src/data/text-overrides.json', import.meta.url);
        const all = JSON.parse(readFileSync(src, 'utf8'));
        mkdirSync(join(root, 'edit'), { recursive: true });
        writeFileSync(join(root, 'edit', 'overrides.json'), JSON.stringify(all));
        const css = JSON.parse(readFileSync(new URL('../src/data/style-overrides.json', import.meta.url), 'utf8'));
        writeFileSync(join(root, 'edit', 'styles.json'), JSON.stringify(css));
        const layout = S4Photo.cleanAll(JSON.parse(readFileSync(new URL('../src/data/layout-overrides.json', import.meta.url), 'utf8')));
        writeFileSync(join(root, 'edit', 'layout.json'), JSON.stringify(layout));
        let n = 0, c = 0, l = 0;
        const walk = (d) => readdirSync(d).forEach((f) => {
          const p = join(d, f);
          if (statSync(p).isDirectory()) return walk(p);
          if (!f.endsWith('.html')) return;
          const html = readFileSync(p, 'utf8');
          const lang = (html.match(/<html[^>]*\blang="([a-z]{2})/i) || [])[1];
          const pg = pageOf(p.slice(root.length));
          let out = pg ? applyLayout(html, layout[pg], lang) : html;
          if (pg && layout[pg]) l++;
          const before = out;
          out = applyOverrides(out, all[lang]);
          if (out !== before) n++;
          const sheet = styleSheet(css[pg]);
          if (sheet) { out = out.replace('</head>', `<style id="s4e-styles">${sheet}</style></head>`); c++; }
          if (out !== html) writeFileSync(p, out);
        });
        walk(root);
        console.log(`[textes modifiés] appliqués sur ${n} page(s), [couleurs modifiées] sur ${c} page(s), [mise en page modifiée] sur ${l} page(s)`);
      },
    },
  };
}
