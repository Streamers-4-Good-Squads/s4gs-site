// Blocs photo et mise en page des pages (mode édition, onglet « Mise en page »).
// Ce fichier sert à deux endroits : dans le navigateur (aperçu du mode édition) et à la compilation
// (integrations/text-overrides.mjs l'exécute pour produire le HTML publié). Un seul rendu, donc aucun écart.
// Format de src/data/layout-overrides.json, par page (« index », « mission », « mobile-cup »...) :
// {
//   "order": [1, 2, "k3x9a", 3],      numéros = blocs d'origine (position dans <main>), textes = blocs photo
//   "hide": [5],                       blocs masqués
//   "size": { "3": { "w": "narrow", "sp": "wide" } },   largeur (narrow, full) et espacement (tight, wide)
//   "photos": { "k3x9a": { "layout": "right", "size": "m", "imgs": [ { "src": "/img/uploads/x.webp", "srcS": "",
//     "w": 1600, "h": 1067, "fx": 50, "fy": 30, "alt": { "fr": "", "en": "" } } ],
//     "title": { "fr": "", "en": "" }, "text": { "fr": "", "en": "" }, "cap": { "fr": "", "en": "" } } },
//   "inside": { "3": { "pos": "right", "size": "m", "imgs": [ { ...une image... } ], "cap": { "fr": "", "en": "" } } }
// }
// « inside » = photo placée dans un bloc existant (à gauche, à droite, au-dessus ou en dessous de son contenu).
// Elle est ajoutée en dernier enfant du conteneur .wrap du bloc : les chemins des couleurs ne bougent pas.
// Les mêmes règles de contrôle sont recopiées dans le service (worker/src/index.js, checkLayout).
var S4Photo = (function () {
  var LAYOUTS = ['full', 'banner', 'left', 'right', 'gallery'], SIZES = ['s', 'm', 'l'];
  var W = ['narrow', 'full'], SP = ['tight', 'wide'], POS = ['left', 'right', 'top', 'bottom'];
  var ID = /^[a-z0-9]{3,12}$/, SRC = /^\/img\/uploads\/[a-z0-9-]+\.(webp|jpg)$/;
  var MAXW = { s: 640, m: 960, l: 1360 };

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isInt(x, a, b) { return typeof x === 'number' && Math.floor(x) === x && x >= a && x <= b; }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  // Texte bilingue : { fr, en }, chaînes de longueur limitée ; « req » = les deux obligatoires
  function bi(o, max, req) {
    if (o === undefined || o === null) return req ? null : { fr: '', en: '' };
    if (!isObj(o)) return null;
    var fr = typeof o.fr === 'string' ? o.fr.trim() : '', en = typeof o.en === 'string' ? o.en.trim() : '';
    if (fr.length > max || en.length > max) return null;
    if (req && (!fr || !en)) return null;
    return { fr: fr, en: en };
  }
  function pick(o, lang) { o = o || {}; return o[lang] || o.en || o.fr || ''; }

  function photo(p) {
    if (!isObj(p) || LAYOUTS.indexOf(p.layout) < 0) return null;
    var size = SIZES.indexOf(p.size) < 0 ? 'm' : p.size;
    if (!Array.isArray(p.imgs) || !p.imgs.length || p.imgs.length > 4) return null;
    var imgs = [];
    for (var i = 0; i < p.imgs.length; i++) {
      var m = p.imgs[i]; if (!isObj(m)) return null;
      var alt = bi(m.alt, 300, true);
      if (!SRC.test(m.src || '') || !(m.srcS === undefined || m.srcS === '' || SRC.test(m.srcS)) || !isInt(m.w, 1, 10000) || !isInt(m.h, 1, 10000) || !alt) return null;
      imgs.push({ src: m.src, srcS: m.srcS || '', w: m.w, h: m.h, fx: isInt(m.fx, 0, 100) ? m.fx : 50, fy: isInt(m.fy, 0, 100) ? m.fy : 50, alt: alt });
    }
    if (p.layout === 'gallery' ? imgs.length < 2 : imgs.length !== 1) return null;
    var title = bi(p.title, 300), text = bi(p.text, 1500), cap = bi(p.cap, 300);
    if (!title || !text || !cap) return null;
    return { layout: p.layout, size: size, imgs: imgs, title: title, text: text, cap: cap };
  }

  function inside(p) {
    if (!isObj(p) || POS.indexOf(p.pos) < 0) return null;
    var ph = photo({ layout: 'full', size: p.size, imgs: p.imgs, cap: p.cap });
    return ph ? { pos: p.pos, size: ph.size, imgs: ph.imgs, cap: ph.cap } : null;
  }

  // Garde seulement ce qui est valide ; renvoie null si la page n'a aucune modification
  function clean(e) {
    if (!isObj(e)) return null;
    var out = { order: [], hide: [], size: {}, photos: {}, inside: {} }, ph = isObj(e.photos) ? e.photos : {};
    if (isObj(e.inside)) Object.keys(e.inside).slice(0, 100).forEach(function (k) { if (/^[1-9]\d{0,2}$/.test(k)) { var p = inside(e.inside[k]); if (p) out.inside[k] = p; } });
    Object.keys(ph).slice(0, 40).forEach(function (id) { if (ID.test(id)) { var p = photo(ph[id]); if (p) out.photos[id] = p; } });
    (Array.isArray(e.order) ? e.order : []).slice(0, 200).forEach(function (x) {
      if ((isInt(x, 1, 999) || (typeof x === 'string' && out.photos[x])) && out.order.indexOf(x) < 0) out.order.push(x);
    });
    Object.keys(out.photos).forEach(function (id) { if (out.order.indexOf(id) < 0) delete out.photos[id]; });
    (Array.isArray(e.hide) ? e.hide : []).slice(0, 200).forEach(function (x) { if (isInt(x, 1, 999) && out.hide.indexOf(x) < 0) out.hide.push(x); });
    if (isObj(e.size)) Object.keys(e.size).slice(0, 200).forEach(function (k) {
      var d = e.size[k]; if (!/^[1-9]\d{0,2}$/.test(k) || !isObj(d)) return;
      var s = {}; if (W.indexOf(d.w) >= 0) s.w = d.w; if (SP.indexOf(d.sp) >= 0) s.sp = d.sp;
      if (s.w || s.sp) out.size[k] = s;
    });
    if (!out.order.length && !out.hide.length && !Object.keys(out.size).length && !Object.keys(out.inside).length) return null;
    return out;
  }
  function cleanAll(all) {
    var out = {}; if (!isObj(all)) return out;
    Object.keys(all).forEach(function (page) { if (/^[a-z0-9-]{1,80}$/.test(page)) { var c = clean(all[page]); if (c) out[page] = c; } });
    return out;
  }

  function imgTag(m, s, sizes, lang) {
    var small = Math.min(800, m.w);
    var set = s.srcS && small < m.w ? ' srcset="' + esc(s.srcS) + ' ' + small + 'w, ' + esc(s.src) + ' ' + m.w + 'w" sizes="' + sizes + '"' : '';
    return '<img src="' + esc(s.src) + '"' + set + ' width="' + m.w + '" height="' + m.h + '" alt="' + esc(pick(m.alt, lang)) + '" loading="lazy" decoding="async" style="object-position:' + m.fx + '% ' + m.fy + '%" />';
  }
  // Photo dans un bloc : <figure class="s4i"> ajoutée au conteneur du bloc (voir global.css, [data-s4in])
  function insideHtml(p, lang, srcOf) {
    srcOf = srcOf || function (m) { return { src: m.src, srcS: m.srcS }; };
    var m = p.imgs[0], side = p.pos === 'left' || p.pos === 'right', cap = pick(p.cap, lang);
    // Sur le côté, la photo occupe 30, 40 ou 50 % du bloc, qui peut être en pleine largeur : taille annoncée en % de l'écran
    var sizes = side ? '(max-width: 700px) 100vw, ' + { s: 30, m: 40, l: 50 }[p.size] + 'vw' : '(max-width: 700px) 100vw, 1200px';
    return '<figure class="s4i" data-s4e-skip>' + imgTag(m, srcOf(m), sizes, lang) + (cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '') + '</figure>';
  }

  // HTML d'un bloc photo. srcOf(img) renvoie { src, srcS } (adresses réelles, ou aperçus dans le mode édition).
  function html(id, p, lang, srcOf) {
    srcOf = srcOf || function (m) { return { src: m.src, srcS: m.srcS }; };
    var big = MAXW[p.size] || 960, side = p.layout === 'left' || p.layout === 'right';
    var sizes = p.layout === 'banner' ? '100vw' : p.layout === 'gallery' ? '(max-width: 700px) 50vw, ' + Math.round(big / 2) + 'px' : side ? '(max-width: 700px) 100vw, ' + Math.round(big / 2) + 'px' : '(max-width: 700px) 100vw, ' + big + 'px';
    var img = function (m) { return imgTag(m, srcOf(m), sizes, lang); };
    var cap = pick(p.cap, lang), title = pick(p.title, lang), text = pick(p.text, lang);
    var capH = cap ? '<figcaption>' + esc(cap) + '</figcaption>' : '';
    var body;
    // Galerie sur téléphone : deux colonnes, mais la dernière photo d'un nombre impair prend toute la largeur (global.css)
    if (p.layout === 'gallery') body = '<figure class="s4p-gal">' + p.imgs.map(function (m, i) {
      var full = p.imgs.length % 2 === 1 && i === p.imgs.length - 1;
      return '<div>' + (full ? imgTag(m, srcOf(m), '(max-width: 700px) 100vw, ' + Math.round(big / 2) + 'px', lang) : img(m)) + '</div>';
    }).join('') + capH + '</figure>';
    else if (side) body = '<figure>' + img(p.imgs[0]) + capH + '</figure>' + (title || text ? '<div class="s4p-txt">' + (title ? '<h2>' + esc(title) + '</h2>' : '') + (text ? '<p>' + esc(text) + '</p>' : '') + '</div>' : '');
    else body = '<figure>' + img(p.imgs[0]) + capH + '</figure>';
    var inner = p.layout === 'banner' ? body : '<div class="wrap s4p-in">' + body + '</div>';
    return '<section class="s4p s4p-' + p.layout + ' s4p-' + p.size + (side && !(title || text) ? ' s4p-solo' : '') + '" data-s4b="p-' + id + '" data-s4e-skip>' + inner + '</section>';
  }

  // Bloc qui peut recevoir une photo : il a un conteneur .wrap, et ce n'est ni l'en-tête animé, ni un formulaire
  var NO_INSIDE = /\bclass="[^"]*\b(hero|stk|hm2)\b/;
  return { clean: clean, cleanAll: cleanAll, html: html, insideHtml: insideHtml, photo: photo, LAYOUTS: LAYOUTS, SIZES: SIZES, POS: POS, NO_INSIDE: NO_INSIDE };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = S4Photo;
