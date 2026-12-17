// Mode édition du site (sans bouton visible : Ctrl+Alt+F6, ou #modifier ajouté à l'adresse).
// 1. Connexion obligatoire avec un compte Microsoft @s4gs.org (même application que /admin/).
// 2. Onglet « Textes » : les textes modifiables sont entourés, on clique et on tape.
//    Onglet « Couleurs » : on clique sur un élément de la page, puis on choisit la couleur du texte
//    ou du fond parmi les couleurs de la charte (elles s'adaptent au thème clair ou sombre) ou une couleur libre.
//    Onglet « Mise en page » : ordre des blocs (flèches ou glisser), largeur et espacement par paliers, blocs masqués,
//    et blocs photo ajoutés entre les blocs (dispositions prêtes, rendu partagé avec la compilation : photo-block.js).
// 3. « Publier » envoie les changements au service de l'espace équipe, qui vérifie la connexion et les enregistre :
//    textes dans src/data/text-overrides.json, couleurs dans src/data/style-overrides.json,
//    mise en page dans src/data/layout-overrides.json (photos dans public/img/uploads/). GitHub reconstruit le site.
// Les couleurs sont propres à une page (même rendu dans toutes les langues) ; les textes à une langue.
(function () {
  var MSAL = 'https://cdn.jsdelivr.net/npm/@azure/msal-browser@3.28.1/lib/msal-browser.min.js';
  var SEL = 'h1,h2,h3,h4,h5,h6,p,li,a,button,span,label,legend,small,td,th,dt,dd,summary,figcaption,blockquote,strong,em,b,div';
  var base = document.getElementById('s4e-src').href.replace(/\/edit\/editor\.js.*$/, '');
  var ver = document.getElementById('s4e-src').href.split('?')[1] || '';
  var lang = (document.documentElement.lang || 'fr').slice(0, 2);
  // Interface de l'éditeur dans la langue de la page : français sur les pages fr, anglais sur toutes les autres
  function L(fr, en) { return lang === 'fr' ? fr : en; }
  // Messages du service de publication (en français) traduits pour les pages en anglais
  var SRV = [
    ['Connexion requise', 'Sign-in required'], ['Jeton refusé', 'Sign-in rejected'], ['Accès refusé : adresse hors de l’association', 'Access denied: address outside the association'],
    ['Accès refusé : adresse non autorisée', 'Access denied: address not allowed'], ['Origine non autorisée', 'Origin not allowed'], ['Contenu invalide', 'Invalid content'],
    ['Textes invalides', 'Invalid texts'], ['Couleurs invalides', 'Invalid colours'], ['Mise en page invalide', 'Invalid layout'], ['Mise en page trop grande', 'Layout too large'],
    ['Bloc photo incomplet : vérifie les images et les descriptions (fr et en)', 'Incomplete photo block: check the images and descriptions (fr and en)'],
    ['Contenu trop volumineux', 'Content too large'], ['Quelqu’un a publié entre-temps : recommencez.', 'Someone published in the meantime: try again.'],
    ['Quelqu’un a publié entre-temps : rechargez la page puis recommencez.', 'Someone published in the meantime: reload the page and try again.'],
    ['Lecture impossible', 'Could not read'], ['Publication impossible', 'Publishing failed'], ['Envoi impossible', 'Upload failed'], ['Image invalide', 'Invalid image'],
    ['Seules les images WebP ou JPEG sont acceptées', 'Only WebP or JPEG images are accepted'], ['Introuvable', 'Not found (update the Cloudflare Worker)'],
    ['Réglage manquant dans Cloudflare', 'Missing Cloudflare setting'],
  ];
  function srvMsg(m) { if (!m || lang === 'fr') return m; for (var i = 0; i < SRV.length; i++) if (m.indexOf(SRV[i][0]) === 0) return SRV[i][1] + m.slice(SRV[i][0].length); return m; }
  var norm = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };
  // Couleurs de la charte : variables CSS du site (valeurs différentes en thème clair et sombre)
  var PALETTE = [
    ['acc', L('Violet S4Gs', 'S4Gs purple')], ['lav', L('Lavande', 'Lavender')], ['y', L('Jaune', 'Yellow')], ['b', L('Bleu', 'Blue')], ['g', L('Vert', 'Green')],
    ['ink', L('Texte', 'Text')], ['mut', L('Texte secondaire', 'Secondary text')], ['card', L('Fond de carte', 'Card background')], ['bg', L('Fond de page', 'Page background')], ['tint', L('Teinte claire', 'Light tint')], ['edge', L('Bordure', 'Border')],
  ];
  var cfg = null, app = null, account = null, layData = null;
  var on = false, mode = 'text', els = [], all = null, ui = null, pal = null;
  var page = pageKey(), styles0 = {}, styles = {}, picked = null;

  // Mêmes règles que le service : seuls les chemins depuis <main> et les couleurs de la charte ou #rrggbb sont gardés
  var SEL_OK = /^main(>[a-z][a-z0-9]*:nth-child\(\d{1,3}\))+$/, VAL_OK = /^(var\(--(acc|lav|y|b|g|ink|mut|card|bg|tint|edge)\)|#[0-9a-f]{6})$/i;
  function clean(rules) {
    var out = {};
    Object.keys(rules || {}).forEach(function (sel) {
      if (!SEL_OK.test(sel) || sel.length > 400) return;
      var d = {}; ['color', 'background'].forEach(function (p) { if (VAL_OK.test((rules[sel] || {})[p] || '')) d[p] = rules[sel][p]; });
      if (Object.keys(d).length) out[sel] = d;
    });
    return out;
  }
  function pageKey() {
    var p = location.pathname.replace(/^.*?\/([a-z]{2})\//, '/').replace(/index\.html$/, '');
    var parts = p.split('/').filter(Boolean);
    return parts.length ? parts.join('-') : 'index';
  }

  function css() {
    var s = document.createElement('style'); s.id = 's4e-style';
    s.textContent = [
      '.s4e-on.s4e-text [data-s4e]{outline:1.5px dashed var(--edge);outline-offset:2px;border-radius:4px;cursor:text}',
      '.s4e-on.s4e-text [data-s4e]:hover{outline-color:var(--acc)}',
      '.s4e-on.s4e-text [data-s4e]:focus{outline:2px solid var(--acc);background:color-mix(in srgb,var(--y) 35%,transparent)}',
      '.s4e-on.s4e-text [data-s4e].s4e-mod{outline:2px solid var(--g)}',
      '.s4e-on.s4e-color main *{cursor:crosshair}',
      '.s4e-hover{outline:2px dashed var(--acc)!important;outline-offset:2px}',
      '.s4e-picked{outline:3px solid var(--acc)!important;outline-offset:3px}',
      '#s4e-ui,#s4e-pal,#s4e-login{font:600 14px/1.3 system-ui,sans-serif;color:var(--ink)}',
      '#s4e-ui{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;',
      'max-width:calc(100vw - 24px);padding:10px 14px;border-radius:18px;background:var(--card);border:2px solid var(--acc);box-shadow:0 10px 30px rgba(0,0,0,.25)}',
      '#s4e-ui button,#s4e-pal button,#s4e-login button{font:inherit;padding:8px 14px;border-radius:999px;border:1.5px solid var(--edge);background:var(--card);color:var(--ink);cursor:pointer}',
      '#s4e-ui button.s4e-pri,#s4e-login button.s4e-pri{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}',
      '#s4e-ui button[aria-pressed=true]{background:var(--tint);border-color:var(--acc)}',
      '#s4e-ui button:disabled{opacity:.5;cursor:default}',
      '#s4e-ui .s4e-msg{flex:0 0 100%;text-align:center;font-weight:500}',
      '#s4e-pal{position:fixed;right:12px;top:50%;transform:translateY(-50%);z-index:9999;width:min(300px,calc(100vw - 24px));max-height:80vh;overflow:auto;padding:14px;border-radius:18px;background:var(--card);border:2px solid var(--acc);box-shadow:0 10px 30px rgba(0,0,0,.25);display:grid;gap:10px}',
      '#s4e-pal h4{margin:0;font:700 14px system-ui,sans-serif}#s4e-pal .s4e-what{font-weight:500;color:var(--mut);word-break:break-word}',
      '#s4e-pal .s4e-sw{display:flex;flex-wrap:wrap;gap:6px}',
      '#s4e-pal .s4e-sw button{width:30px;height:30px;padding:0;border-radius:10px;border:2px solid var(--edge)}',
      '#s4e-pal .s4e-sw button[aria-pressed=true]{outline:3px solid var(--acc);outline-offset:1px}',
      '#s4e-pal .s4e-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-weight:500}',
      '#s4e-pal input[type=color]{width:40px;height:30px;border:1.5px solid var(--edge);border-radius:8px;background:none;padding:0}',
      '#s4e-pal .s4e-warn{margin:0;color:#B3261E;font-weight:700}',
      '#s4e-pal .s4e-ok{margin:0;color:var(--mut);font-weight:500}',
      '#s4e-login{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(7,11,26,.6)}',
      '#s4e-login>div{background:var(--card);border-radius:20px;padding:22px;display:grid;gap:12px;width:min(360px,90vw);font-weight:500}',
      '#s4e-login .s4e-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}',
      '#s4e-login .s4e-err{color:#B3261E;margin:0;font-weight:700}',
      '.s4e-on.s4e-lay main>[data-s4b]{outline:1.5px dashed var(--edge);outline-offset:-4px;cursor:pointer}',
      '.s4e-on.s4e-lay main>[data-s4b]:hover{outline:2px dashed var(--acc)}',
      '.s4e-on.s4e-lay main>[data-s4b].s4e-sel{outline:3px solid var(--acc);outline-offset:-3px}',
      '.s4e-on.s4e-lay main>[data-s4b].s4e-hid{opacity:.4;outline:2px dashed #B3261E}',
      '.s4e-ins{display:flex;justify-content:center;padding:6px 0;position:relative;z-index:3;margin:0!important}',
      '.s4e-ins button{font:600 13px/1.2 system-ui,sans-serif;padding:6px 14px;border-radius:999px;border:1.5px dashed var(--acc);background:var(--card);color:var(--acc);cursor:pointer}',
      '.s4e-drag,.s4e-drag *{user-select:none!important;cursor:grabbing!important}',
      '#s4e-line{position:fixed;left:0;right:0;height:4px;background:var(--acc);z-index:9998;pointer-events:none;box-shadow:0 0 0 2px var(--card)}',
      '#s4e-pal .s4e-seg{display:flex;flex-wrap:wrap;gap:6px}#s4e-pal .s4e-seg button{padding:6px 11px;font-size:13px}',
      '#s4e-pal button[aria-pressed=true]{background:var(--tint);border-color:var(--acc)}',
      '#s4e-pal button:disabled{opacity:.45;cursor:default}',
      '#s4e-pal label{display:grid;gap:4px;font-weight:600}',
      '#s4e-pal input[type=text],#s4e-pal textarea{width:100%;box-sizing:border-box;font:500 14px/1.35 system-ui,sans-serif;padding:7px 9px;border-radius:10px;border:1.5px solid var(--edge);background:var(--bg);color:var(--ink)}',
      '#s4e-pal input:invalid{border-color:#B3261E}',
      '#s4e-pal .s4e-img{display:grid;gap:8px;padding:10px;border:1.5px solid var(--edge);border-radius:14px}',
      '#s4e-pal .s4e-thumb{position:relative;cursor:crosshair}#s4e-pal .s4e-thumb img{width:100%;display:block;border-radius:10px}',
      '#s4e-pal .s4e-dot{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px var(--acc);pointer-events:none}',
      '#s4e-pal .s4e-del{color:#B3261E;border-color:#B3261E}',
      '@media (max-width:700px){#s4e-ui{gap:6px;padding:8px 10px}#s4e-ui button{padding:6px 11px;font-size:13px}#s4e-ui .s4e-n{flex:0 0 100%;text-align:center;font-size:13px}',
      '#s4e-pal{top:auto;transform:none;left:12px;right:12px;width:auto;max-height:42vh}}',
    ].join('');
    document.head.appendChild(s);
  }

  // ---------- Connexion Microsoft (@s4gs.org) ----------
  function loadScript(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function prepare() {
    return fetch(base + '/admin/config.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (c) {
      cfg = c;
      if (!cfg.workerUrl || !cfg.clientId || !cfg.tenantId) throw new Error(L('L’espace équipe n’est pas configuré.', 'The team area is not configured.'));
      return window.msal ? null : loadScript(MSAL);
    }).then(function () {
      app = new msal.PublicClientApplication({ auth: { clientId: cfg.clientId, authority: 'https://login.microsoftonline.com/' + cfg.tenantId, redirectUri: base + '/edit/auth.html' }, cache: { cacheLocation: 'sessionStorage' } });
      return app.initialize();
    });
  }
  var SCOPES = ['openid', 'profile', 'email'];
  function allowed(acc) { return acc && /@s4gs\.org$/i.test(acc.username || ''); }
  // Jeton d'identité Microsoft (valable environ une heure) : renouvelé s'il expire dans moins de 5 minutes,
  // ou si le service l'a refusé (force). Sans cela, une longue séance d'édition finissait en « Jeton refusé ».
  function fresh(r) { var exp = r && r.idTokenClaims && r.idTokenClaims.exp; return r && r.idToken && (!exp || exp * 1000 > Date.now() + 5 * 60e3); }
  function token(force) {
    return app.acquireTokenSilent({ scopes: SCOPES, account: account, forceRefresh: !!force })
      .then(function (r) { return fresh(r) || force ? r : app.acquireTokenSilent({ scopes: SCOPES, account: account, forceRefresh: true }); })
      .catch(function () { return app.loginPopup({ scopes: SCOPES }); })
      .then(function (r) { account = r.account; return r.idToken; });
  }
  // Fenêtre de connexion : le clic sur le bouton ouvre la fenêtre Microsoft (pas de blocage des pop-ups)
  function login(done) {
    var box = document.createElement('div'); box.id = 's4e-login';
    box.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="s4e-lt"><strong id="s4e-lt">' + L('Modifier le site', 'Edit the site') + '</strong>' +
      '<span>' + L('Réservé à l’équipe : connecte-toi avec ton compte Microsoft @s4gs.org.', 'Team only: sign in with your Microsoft @s4gs.org account.') + '</span>' +
      '<p class="s4e-err" hidden></p><div class="s4e-row"><button type="button" data-a="no">' + L('Annuler', 'Cancel') + '</button><button type="button" class="s4e-pri" data-a="go">' + L('Se connecter avec Microsoft', 'Sign in with Microsoft') + '</button></div></div>';
    document.body.appendChild(box);
    var err = box.querySelector('.s4e-err'), go = box.querySelector('[data-a=go]');
    var fail = function (t) { err.textContent = t; err.hidden = false; go.disabled = false; };
    go.disabled = true;
    prepare().then(function () {
      var acc = app.getAllAccounts().filter(allowed)[0];
      if (acc) { account = acc; box.remove(); return done(); }
      go.disabled = false; go.focus();
    }).catch(function (e) { fail((e && e.message) || L('Connexion impossible.', 'Sign-in failed.')); });
    box.querySelector('[data-a=no]').onclick = function () { box.remove(); };
    box.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') box.remove(); });
    go.onclick = function () {
      go.disabled = true; err.hidden = true;
      app.loginPopup({ scopes: SCOPES, prompt: 'select_account' }).then(function (r) {
        if (!allowed(r.account)) { app.clearCache && app.clearCache(); return fail(L('Ce compte n’est pas une adresse @s4gs.org.', 'This account is not an @s4gs.org address.')); }
        account = r.account; box.remove(); done();
      }).catch(function (e) { fail(e && e.errorCode === 'user_cancelled' ? L('Connexion annulée.', 'Sign-in cancelled.') : ((e && e.message) || L('Connexion impossible.', 'Sign-in failed.'))); });
    };
  }

  // ---------- Démarrage ----------
  function start() {
    if (on) return;
    if (!document.getElementById('s4e-style')) css();
    login(function () {
      Promise.all([
        fetch(base + '/edit/overrides.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
        fetch(base + '/edit/styles.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
        fetch(base + '/edit/layout.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
        window.S4Photo ? null : loadScript(base + '/edit/photo-block.js?' + ver),
      ]).then(function (res) {
        all = res[0] || {}; styles0 = clean((res[1] || {})[page] || {});
        styles = JSON.parse(JSON.stringify(styles0));
        layData = (res[2] || {})[page];
        enable();
      });
    });
  }

  // ---------- Textes ----------
  function editable(el) {
    // Exclus : interface d'édition, contenus qui changent tout seuls (compte à rebours, zones dynamiques)
    if (el.closest('#s4e-ui,#s4e-pal,#s4e-login,script,style,noscript,select,option,textarea,svg,[aria-hidden=true],[aria-live],.cdown,[data-s4e-skip]') || el.id === 's4e-btn') return false;
    if (!el.childNodes.length || !norm(el.textContent)) return false;
    for (var i = 0; i < el.childNodes.length; i++) if (el.childNodes[i].nodeType !== 3) return false;
    return true;
  }
  function originalOf(text) {
    var map = all[lang] || {};
    for (var k in map) if (map[k] === text) return k;
    return text;
  }
  function textMode(onoff) {
    els.forEach(function (el) {
      if (onoff) { try { el.contentEditable = 'plaintext-only'; } catch (e) { el.contentEditable = 'true'; } if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true'; }
      else el.removeAttribute('contenteditable');
    });
  }

  // ---------- Couleurs ----------
  // Chemin stable de l'élément depuis <main> (même structure dans toutes les langues)
  function pathOf(el) {
    var main = document.querySelector('main'); if (!main || !main.contains(el) || el === main || el.closest('.s4i,.s4e-ins')) return null;
    var p = [];
    for (var n = el; n && n !== main; n = n.parentElement) {
      var i = 1;
      // Premier niveau : numéro d'origine du bloc (data-s4b), qui ne change pas quand l'ordre des blocs change
      if (n.parentElement === main) { var b = n.getAttribute('data-s4b') || ''; if (!/^\d+$/.test(b)) return null; i = +b; }
      else for (var s = n.previousElementSibling; s; s = s.previousElementSibling) i++;
      p.unshift(n.tagName.toLowerCase() + ':nth-child(' + i + ')');
    }
    return 'main>' + p.join('>');
  }
  // Même conversion qu'à la compilation (integrations/text-overrides.mjs, firstLevel)
  function firstLevel(sel) { return sel.replace(/^main>([a-z][a-z0-9]*):nth-child\((\d{1,3})\)/, 'main>$1[data-s4b="$2"]'); }
  function applyAll() {
    // Le style publié est remplacé par l'état courant, appliqué directement sur les éléments
    var tag = document.getElementById('s4e-styles'); if (tag) tag.remove();
    document.querySelectorAll('[data-s4e-css]').forEach(function (el) { el.style.removeProperty('color'); el.style.removeProperty('background'); el.removeAttribute('data-s4e-css'); });
    Object.keys(styles).forEach(function (sel) {
      var el; try { el = document.querySelector(firstLevel(sel)); } catch (e) { el = null; }
      if (!el) return;
      el.setAttribute('data-s4e-css', '');
      if (styles[sel].color) el.style.setProperty('color', styles[sel].color, 'important');
      if (styles[sel].background) el.style.setProperty('background', styles[sel].background, 'important');
    });
  }
  function hover(ev) {
    if (mode !== 'color') return;
    document.querySelectorAll('.s4e-hover').forEach(function (n) { n.classList.remove('s4e-hover'); });
    var t = ev.target; if (pathOf(t)) t.classList.add('s4e-hover');
  }
  function pick(el) {
    if (picked) picked.classList.remove('s4e-picked');
    picked = el; el.classList.add('s4e-picked'); el.classList.remove('s4e-hover');
    panel();
  }
  function setColor(prop, v) {
    var sel = pathOf(picked); if (!sel) return;
    styles[sel] = styles[sel] || {};
    if (v) styles[sel][prop] = v; else delete styles[sel][prop];
    if (!Object.keys(styles[sel]).length) delete styles[sel];
    applyAll(); panel(); count();
  }
  // Contraste (WCAG) entre la couleur du texte et le premier fond opaque
  function rgb(s) { var m = String(s).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] } : null; }
  function lum(c) { return [c.r, c.g, c.b].map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce(function (s, x, i) { return s + x * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrast(el) {
    var fg = rgb(getComputedStyle(el).color), bg = null;
    for (var n = el; n; n = n.parentElement) { var c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) { bg = c; break; } }
    bg = bg || rgb(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255 };
    if (!fg) return null;
    var a = lum(fg), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  function panel() {
    if (!pal) { pal = document.createElement('div'); pal.id = 's4e-pal'; document.body.appendChild(pal); pal.addEventListener('click', palClick); pal.addEventListener('input', palInput); }
    place();
    if (!picked) { pal.innerHTML = '<h4>' + L('Couleurs', 'Colours') + '</h4><span class="s4e-what">' + L('Clique sur un élément de la page (titre, texte, bouton, carte, bandeau…) pour changer sa couleur.', 'Click an element on the page (title, text, button, card, banner…) to change its colour.') + '</span>'; return; }
    var sel = pathOf(picked), cur = styles[sel] || {};
    var what = picked.tagName.toLowerCase() + (norm(picked.textContent) ? ' « ' + norm(picked.textContent).slice(0, 50) + (norm(picked.textContent).length > 50 ? '…' : '') + ' »' : '');
    var row = function (prop, label) {
      var sw = PALETTE.map(function (p) {
        var v = 'var(--' + p[0] + ')';
        return '<button type="button" title="' + p[1] + '" aria-label="' + label + ' : ' + p[1] + '" aria-pressed="' + (cur[prop] === v) + '" data-prop="' + prop + '" data-v="' + v + '" style="background:' + v + '"></button>';
      }).join('');
      var custom = /^#/.test(cur[prop] || '') ? cur[prop] : '#5c2d91';
      return '<h4>' + label + '</h4><div class="s4e-sw">' + sw + '</div><div class="s4e-row"><label>' + L('Couleur libre ', 'Custom colour ') + '<input type="color" data-prop="' + prop + '" value="' + custom + '" /></label>' +
        '<button type="button" data-prop="' + prop + '" data-v="">' + L('Par défaut', 'Default') + '</button></div>';
    };
    // Lisibilité mesurée dans les deux thèmes (bascule instantanée, sans affichage intermédiaire)
    var root = document.documentElement, th = root.dataset.theme || 'light', other = th === 'dark' ? 'light' : 'dark';
    var c1 = contrast(picked); root.dataset.theme = other; var c2 = contrast(picked); root.dataset.theme = th;
    var c = (c1 && c2) ? Math.min(c1, c2) : (c1 || c2), worst = c2 !== null && c2 < c1 ? other : th;
    pal.innerHTML = '<h4>' + L('Élément choisi', 'Selected element') + '</h4><span class="s4e-what">' + what.replace(/</g, '&lt;') + '</span>' +
      '<div class="s4e-row"><button type="button" data-a="parent">' + L('Élément parent', 'Parent element') + '</button><button type="button" data-a="close">' + L('Fermer', 'Close') + '</button></div>' +
      row('color', L('Couleur du texte', 'Text colour')) + row('background', L('Couleur du fond', 'Background colour')) +
      (c ? (c < 4.5 ? '<p class="s4e-warn">' + L('Lisibilité insuffisante en thème ', 'Poor readability in ') + (worst === 'dark' ? L('sombre', 'dark') : L('clair', 'light')) + L(' (contraste ', ' theme (contrast ') + c.toFixed(1) + L(':1, minimum 4,5:1) : choisis des couleurs plus contrastées.', ':1, minimum 4.5:1): choose colours with more contrast.') + '</p>' : '<p class="s4e-ok">' + L('Lisibilité correcte en thème clair et sombre (contraste minimum ', 'Good readability in light and dark themes (minimum contrast ') + c.toFixed(1) + ':1).</p>') : '') +
      '<p class="s4e-ok">' + L('Les couleurs de la charte s’adaptent au thème clair et sombre. La couleur libre reste identique dans les deux thèmes.', 'Brand colours adapt to the light and dark themes. A custom colour stays the same in both themes.') + '</p>';
  }
  // Sur mobile, le panneau se place juste au-dessus de la barre du bas, quelle que soit sa hauteur
  function place() { if (pal && ui) pal.style.bottom = innerWidth <= 700 ? (ui.offsetHeight + 24) + 'px' : ''; }
  addEventListener('resize', place);
  function palClick(ev) {
    if (mode === 'layout') return layClick(ev);
    var b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'close') { if (picked) picked.classList.remove('s4e-picked'); picked = null; panel(); return; }
    if (b.dataset.a === 'parent') { var p = picked && picked.parentElement; if (p && pathOf(p)) pick(p); return; }
    if (b.dataset.prop !== undefined) setColor(b.dataset.prop, b.dataset.v);
  }
  function palInput(ev) { if (mode === 'layout') return layInput(ev); if (ev.target.type === 'color') setColor(ev.target.dataset.prop, ev.target.value.toLowerCase()); }

  // ---------- Mise en page ----------
  // État : lay = { order, hide, size, photos } (format décrit dans photo-block.js). Les photos ajoutées restent
  // dans le navigateur (aperçu) jusqu'à « Publier », qui les envoie puis enregistre la mise en page.
  var lay0 = null, lay = null, blocks = {}, blobs = {}, selKey = null, mainEl = null, natural = [], padOK = {}, drag = null, wrapOf = {};
  var POSN = [['left', L('À gauche', 'Left')], ['right', L('À droite', 'Right')], ['top', L('Au-dessus', 'Above')], ['bottom', L('En dessous', 'Below')]];
  var LAYOUTS = [['full', L('Pleine largeur', 'Full width')], ['banner', L('Bandeau bord à bord', 'Edge-to-edge banner')], ['left', L('Photo à gauche, texte à droite', 'Photo left, text right')], ['right', L('Photo à droite, texte à gauche', 'Photo right, text left')], ['gallery', L('Galerie (2 à 4 photos)', 'Gallery (2 to 4 photos)')]];
  var SIZES = [['s', L('Petite', 'Small')], ['m', L('Moyenne', 'Medium')], ['l', L('Grande', 'Large')]];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isScript(el) { return /^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName); }
  function hasH1(el) { return !!(el && el.querySelector('h1')); }
  function hasForm(el) { return !!(el && el.querySelector('form')); }
  function initLayout() {
    mainEl = document.querySelector('main');
    [].slice.call(mainEl.children).forEach(function (el, i) {
      if (!el.hasAttribute('data-s4b')) el.setAttribute('data-s4b', String(i + 1));
      var n = el.getAttribute('data-s4b');
      if (/^p-/.test(n)) { el.remove(); return; }
      if (!/^\d+$/.test(n)) return;
      blocks[n] = el;
      // Photo déjà publiée dans le bloc : retirée ici, elle est redessinée depuis l'état
      [].slice.call(el.querySelectorAll('.s4i')).forEach(function (f) { f.remove(); });
      [].slice.call(el.querySelectorAll('[data-s4in]')).concat(el.hasAttribute('data-s4in') ? [el] : []).forEach(function (w) { w.removeAttribute('data-s4in'); w.removeAttribute('data-s4w'); });
      var w = el.classList.contains('wrap') ? el : el.querySelector('.wrap');
      if (w && !el.matches('.hero,.stk,.hm2') && !el.querySelector('form')) wrapOf[n] = w;
      var cs = getComputedStyle(el);
      padOK[n] = parseFloat(cs.paddingTop) > 0 || /sp-/.test(el.getAttribute('data-s4l') || '');
    });
    natural = Object.keys(blocks).map(Number).filter(function (n) { return !isScript(blocks[n]); }).sort(function (a, b) { return a - b; });
    lay0 = (window.S4Photo && S4Photo.clean(layData)) || { order: [], hide: [], size: {}, photos: {}, inside: {} };
    lay0.inside = lay0.inside || {};
    lay = clone(lay0);
    renderLayout();
  }
  function sequence() {
    var out = [], seen = {};
    lay.order.forEach(function (x) {
      var ok = typeof x === 'number' ? natural.indexOf(x) >= 0 : !!lay.photos[x];
      if (ok && !seen[x]) { seen[x] = 1; out.push(x); }
    });
    natural.forEach(function (n) { if (!seen[n]) out.push(n); });
    for (var t = 0; t < out.length; t++) if (typeof out[t] === 'number' && hasH1(blocks[out[t]])) { if (t > 0) out.unshift(out.splice(t, 1)[0]); break; }
    return out;
  }
  function srcOf(m) {
    var b = m.k && blobs[m.k];
    return b ? { src: b.url, srcS: '' } : { src: base + m.src, srcS: m.srcS ? base + m.srcS : '' };
  }
  function photoEl(id) {
    var t = document.createElement('template');
    t.innerHTML = S4Photo.html(id, lay.photos[id], lang === 'fr' ? 'fr' : 'en', srcOf);
    return t.content.firstElementChild;
  }
  function elOf(x) { return typeof x === 'number' ? blocks[x] : mainEl.querySelector('[data-s4b="p-' + x + '"]'); }
  function keyOf(el) { var b = el.getAttribute('data-s4b') || ''; return /^\d+$/.test(b) ? +b : /^p-/.test(b) ? b.slice(2) : null; }
  function topBlock(t) { for (var n = t; n && n !== mainEl; n = n.parentElement) if (n.parentElement === mainEl) return n.hasAttribute('data-s4b') ? n : null; return null; }
  function renderLayout() {
    if (!mainEl) return;
    [].slice.call(mainEl.querySelectorAll(':scope>.s4e-ins,:scope>[data-s4b^="p-"]')).forEach(function (n) { n.remove(); });
    lay.order = sequence();
    var lm = mode === 'layout';
    lay.order.forEach(function (x, i) {
      var el = typeof x === 'number' ? blocks[x] : photoEl(x);
      mainEl.appendChild(el);
      if (typeof x === 'number') {
        var s = lay.size[x] || {}, v = [s.w && 'w-' + s.w, s.sp && 'sp-' + s.sp].filter(Boolean).join(' ');
        if (v) el.setAttribute('data-s4l', v); else el.removeAttribute('data-s4l');
        var hid = lay.hide.indexOf(x) >= 0 && !hasH1(el) && !hasForm(el);
        var w = wrapOf[x];
        if (w) {
          var old = w.querySelector(':scope>.s4i'); if (old) old.remove();
          var ip = lay.inside[x];
          if (ip) {
            w.setAttribute('data-s4in', ip.pos); w.setAttribute('data-s4w', ip.size);
            var t = document.createElement('template'); t.innerHTML = S4Photo.insideHtml(ip, lang === 'fr' ? 'fr' : 'en', srcOf);
            w.appendChild(t.content.firstElementChild);
          } else { w.removeAttribute('data-s4in'); w.removeAttribute('data-s4w'); }
        }
        el.hidden = hid && !lm; el.classList.toggle('s4e-hid', hid && lm);
      }
      el.classList.toggle('s4e-sel', lm && x === selKey);
      if (lm) {
        var ins = document.createElement('div'); ins.className = 's4e-ins'; ins.dataset.after = String(x);
        ins.innerHTML = '<button type="button">' + L('+ Photo ici', '+ Photo here') + '</button>';
        mainEl.appendChild(ins);
      }
    });
    applyAll();
  }
  // Ordre « naturel » sans photo = rien à enregistrer
  function toSave(L) {
    var o = clone(L);
    Object.keys(o.photos).forEach(function (id) { o.photos[id].imgs.forEach(function (m) { delete m.k; }); });
    o.inside = o.inside || {};
    Object.keys(o.inside).forEach(function (n) { if (!wrapOf[n]) delete o.inside[n]; else o.inside[n].imgs.forEach(function (m) { delete m.k; }); });
    var nums = o.order.filter(function (x) { return typeof x === 'number'; });
    if (!Object.keys(o.photos).length && JSON.stringify(nums) === JSON.stringify(natural)) o.order = [];
    o.hide = o.hide.filter(function (n) { return natural.indexOf(n) >= 0; }).sort(function (a, b) { return a - b; });
    return o;
  }
  function canon(x) { var o = toSave(x); return JSON.stringify([o.order, o.hide, o.size, o.photos, o.inside]); }
  function nLayout() { return lay && canon(lay) !== canon(lay0) ? 1 : 0; }
  function changed() { renderLayout(); panelLayout(); count(); }

  // Photos : conversion dans le navigateur (WebP, sinon JPEG), grande taille 2400 px et petite 800 px.
  // Réduction par étapes (moitié par moitié, lissage de qualité maximale) : une réduction d'un seul coup
  // depuis une photo de 4000 px perdait les détails fins (photos peu nettes sur le site).
  function shrink(src, W, H, maxW) {
    var k = Math.min(1, maxW / W), tw = Math.round(W * k), th = Math.round(H * k), cur = src, cw = W, ch = H;
    while (cw / 2 >= tw) {
      var t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      var g = t.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
    var c = document.createElement('canvas'); c.width = tw; c.height = th;
    var cg = c.getContext('2d'); cg.imageSmoothingEnabled = true; cg.imageSmoothingQuality = 'high'; cg.drawImage(cur, 0, 0, tw, th);
    return c;
  }
  window.S4Shrink = shrink;
  function prep(file) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onerror = function () { ko(new Error(L('Format non pris en charge : utilise une photo JPG, PNG ou WebP.', 'Unsupported format: use a JPG, PNG or WebP photo.'))); };
      im.onload = function () {
        var W = im.naturalWidth, H = im.naturalHeight;
        var mk = function (maxW, type, q) {
          return new Promise(function (r) { var c = shrink(im, W, H, maxW); c.toBlob(function (b) { r({ b: b, w: c.width, h: c.height }); }, type, q); });
        };
        // Grande taille : qualité 0,82, puis plus compressée ou plus petite si le fichier dépasse la limite d'envoi (1,5 Mo)
        var LIM = 1400000;
        mk(2400, 'image/webp', 0.82).then(function (L1) {
          var type = L1.b && L1.b.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
          return (type === 'image/webp' ? Promise.resolve(L1) : mk(2400, type, 0.85)).then(function (L2) {
            return L2.b && L2.b.size > LIM ? mk(2400, type, 0.72) : L2;
          }).then(function (L3) {
            return L3.b && L3.b.size > LIM ? mk(1920, type, 0.72) : L3;
          }).then(function (L4) {
            return (W > 800 ? mk(800, type, 0.82) : Promise.resolve(null)).then(function (S) {
              if (!L4.b || L4.b.size > LIM) throw new Error(L('Conversion de la photo impossible.', 'Could not convert the photo.'));
              var k = 'i' + Math.random().toString(36).slice(2, 9);
              blobs[k] = { L: L4.b, S: S && S.b, url: URL.createObjectURL(L4.b) };
              URL.revokeObjectURL(url);
              ok({ k: k, src: '', srcS: '', w: L4.w, h: L4.h, fx: 50, fy: 50, alt: { fr: '', en: '' } });
            });
          });
        }).catch(ko);
      };
      im.src = url;
    });
  }
  function choose(multi, done) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = multi;
    inp.onchange = function () {
      var files = [].slice.call(inp.files, 0, 4); if (!files.length) return;
      msg(L('Préparation des photos…', 'Preparing photos…'));
      Promise.all(files.map(prep)).then(function (imgs) {
        msg('');
        // Chaque nouvelle photo passe par l'outil des visages (repérés, floutés seulement au double clic)
        return imgs.reduce(function (ch, m, i) {
          return ch.then(function () { return faceReview(m, imgs.length > 1 ? L('Photo ' + (i + 1) + ' sur ' + imgs.length, 'Photo ' + (i + 1) + ' of ' + imgs.length) : ''); });
        }, Promise.resolve()).then(function () { done(imgs); });
      }).catch(function (e) { msg((e && e.message) || L('Photo illisible.', 'Unreadable photo.'), true); });
    };
    inp.click();
  }
  // Outil des visages (public/edit/faces.js) : photo nouvelle ou déjà publiée. Si un flou est appliqué, la photo devient
  // une nouvelle image (envoyée à la publication, la description est gardée) ; sinon rien ne change.
  function faceTool() { return window.S4Faces ? Promise.resolve() : loadScript(base + '/edit/faces.js?' + ver); }
  function faceReview(m, step, review) {
    return faceTool().then(function () { return window.S4Faces.review(srcOf(m).src, { step: step, review: review }); }).then(function (res) {
      if (res.action === 'apply') {
        if (m.k && blobs[m.k]) URL.revokeObjectURL(blobs[m.k].url);
        var k = 'i' + Math.random().toString(36).slice(2, 9);
        blobs[k] = { L: res.L, S: res.S, url: URL.createObjectURL(res.L) };
        m.k = k; m.src = ''; m.srcS = ''; m.w = res.w; m.h = res.h;
      }
      return res.action;
    }, function () { msg(L('Impossible d’ouvrir l’outil des visages.', 'Could not open the face tool.'), true); return 'keep'; });
  }
  // Revue de toutes les photos de la page, dans l'ordre des blocs
  function faceAll() {
    var list = [];
    lay.order.forEach(function (x) { var p = lay.photos[x] || (typeof x === 'number' && wrapOf[x] && lay.inside[x]); if (p) p.imgs.forEach(function (m) { list.push(m); }); });
    var i = 0, n = 0;
    (function next() {
      if (i >= list.length) { changed(); return msg(n ? L(n + ' photo(s) floutée(s) : clique sur « Publier » pour les mettre en ligne.', n + ' photo(s) blurred: click “Publish” to put them online.') : L('Revue terminée, aucune photo modifiée.', 'Review finished, no photo changed.')); }
      var m = list[i++];
      faceReview(m, L('Photo ' + i + ' sur ' + list.length, 'Photo ' + i + ' of ' + list.length), true).then(function (a) {
        if (a === 'apply') { n++; changed(); }
        if (a === 'stop') { i = list.length; }
        next();
      });
    })();
  }
  function photoCount() { var c = 0; lay.order.forEach(function (x) { var p = lay.photos[x] || (typeof x === 'number' && wrapOf[x] && lay.inside[x]); if (p) c += p.imgs.length; }); return c; }
  // Placement intelligent : plusieurs photos = galerie, photo très large = bandeau,
  // photo en hauteur = à côté du texte (en alternant le côté avec la photo précédente), sinon pleine largeur
  function smart(imgs, before) {
    if (imgs.length > 1) return 'gallery';
    var r = imgs[0].w / imgs[0].h;
    if (r >= 1.9) return 'banner';
    if (r < 0.95) {
      var last = 'left';
      lay.order.slice(0, before + 1).forEach(function (x) { var p = lay.photos[x]; if (p && (p.layout === 'left' || p.layout === 'right')) last = p.layout; });
      return last === 'right' ? 'left' : 'right';
    }
    return 'full';
  }
  function addPhoto(after) {
    after = /^\d+$/.test(after) ? +after : after;
    choose(true, function (imgs) {
      var id; do { id = Math.random().toString(36).slice(2, 8); } while (lay.photos[id] || id.length < 3);
      var i = lay.order.indexOf(after);
      lay.photos[id] = { layout: smart(imgs, i), size: 'm', imgs: imgs, title: { fr: '', en: '' }, text: { fr: '', en: '' }, cap: { fr: '', en: '' } };
      lay.order.splice(i + 1, 0, id);
      selKey = id; changed();
      var el = elOf(id); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      var f = pal && pal.querySelector('input:invalid'); if (f) f.focus({ preventScroll: true });
    });
  }
  function move(k, d) {
    var i = lay.order.indexOf(k), j = i + d;
    if (i < 0 || j < 0 || j >= lay.order.length) return;
    lay.order.splice(i, 1); lay.order.splice(j, 0, k); changed();
    var el = elOf(k); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function seg(l, list, cur, extra) {
    return '<div class="s4e-seg">' + list.map(function (o) { return '<button type="button" data-l="' + l + '" data-v="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '"' + (extra || '') + '>' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function biInputs(f, label, o, i, area, req) {
    var at = (i === undefined ? '' : ' data-i="' + i + '"') + (req ? ' required minlength="8"' : '');
    return ['fr', 'en'].map(function (lg) {
      var name = label + ' (' + lg + ')' + (req ? ' *' : '');
      return '<label>' + name + (area ? '<textarea rows="3" data-f="' + f + '.' + lg + '"' + at + '>' + esc(o[lg]) + '</textarea>' : '<input type="text" maxlength="300" data-f="' + f + '.' + lg + '"' + at + ' value="' + esc(o[lg]) + '" />') + '</label>';
    }).join('');
  }
  // Largeur conseillée d'une photo selon sa disposition (au-delà de l'affichage, pour les écrans haute définition)
  function needW(p) {
    if (p.layout === 'banner') return 1400;
    if (p.layout === 'full') return { s: 700, m: 1000, l: 1400 }[p.size] || 1000;
    if (p.layout === 'gallery') return 600;
    return 700;
  }
  function panelLayout() {
    if (mode !== 'layout') return;
    if (!pal) { pal = document.createElement('div'); pal.id = 's4e-pal'; document.body.appendChild(pal); pal.addEventListener('click', palClick); pal.addEventListener('input', palInput); }
    place();
    var k = selKey, i = lay.order.indexOf(k);
    if (k === null || i < 0) {
      pal.innerHTML = '<h4>' + L('Mise en page', 'Layout') + '</h4><span class="s4e-what">' + L('Clique sur un bloc de la page pour le déplacer, changer sa largeur ou son espacement, ou le masquer.', 'Click a block on the page to move it, change its width or spacing, or hide it.') +
        L(' Les boutons « + Photo ici » entre les blocs ajoutent une ou plusieurs photos.', ' The “+ Photo here” buttons between blocks add one or more photos.') + (matchMedia('(pointer:fine)').matches ? L(' Tu peux aussi glisser un bloc avec la souris.', ' You can also drag a block with the mouse.') : '') + '</span>' +
        (photoCount() ? '<h4>' + L('Visages', 'Faces') + '</h4><span class="s4e-ok">' + L('Ouvre chaque photo de la page avec les visages repérés : double-clique sur ceux à flouter.', 'Opens each photo on the page with the faces found: double-click the ones to blur.') + '</span><div class="s4e-row"><button type="button" data-l="faces-all">' + L('Vérifier les visages (' + photoCount() + ' photo' + (photoCount() > 1 ? 's' : '') + ')', 'Check faces (' + photoCount() + ' photo' + (photoCount() > 1 ? 's' : '') + ')') + '</button></div>' : '');
      return;
    }
    var first = typeof lay.order[0] === 'number' && hasH1(blocks[lay.order[0]]) ? 1 : 0;
    var moves = '<div class="s4e-row"><button type="button" data-l="up"' + (i <= first ? ' disabled' : '') + '>' + L('↑ Monter', '↑ Move up') + '</button><button type="button" data-l="down"' + (i >= lay.order.length - 1 || i < first ? ' disabled' : '') + '>' + L('↓ Descendre', '↓ Move down') + '</button></div>';
    var close = '<div class="s4e-row"><button type="button" data-l="close">' + L('Fermer', 'Close') + '</button></div>';
    if (typeof k === 'number') {
      var el = blocks[k], h = el.querySelector('h1,h2,h3,.kick,p'), what = norm(h ? h.textContent : el.textContent).slice(0, 60);
      var s = lay.size[k] || {}, hid = lay.hide.indexOf(k) >= 0;
      var wrapOK = el.classList.contains('wrap') || !!el.querySelector('.wrap');
      var out = '<h4>' + L('Bloc choisi', 'Selected block') + '</h4><span class="s4e-what">' + L('« ', '“') + esc(what) + L(' »', '”') + '</span>';
      if (hasH1(el)) out += '<p class="s4e-ok">' + L('Ce bloc contient le titre de la page : il reste en haut et ne peut pas être masqué.', 'This block contains the page title: it stays at the top and cannot be hidden.') + '</p>';
      else out += moves;
      if (wrapOK) out += '<h4>' + L('Largeur du contenu', 'Content width') + '</h4>' + seg('w', [['narrow', L('Étroite', 'Narrow')], ['', L('Normale', 'Normal')], ['full', L('Pleine', 'Full')]], s.w || '');
      if (padOK[k]) out += '<h4>' + L('Espacement', 'Spacing') + '</h4>' + seg('sp', [['tight', L('Serré', 'Tight')], ['', 'Normal'], ['wide', L('Large', 'Wide')]], s.sp || '');
      if (wrapOf[k]) {
        var ip = lay.inside[k];
        out += '<h4>' + L('Photo dans ce bloc', 'Photo inside this block') + '</h4>';
        if (!ip) out += '<div class="s4e-row"><button type="button" data-l="in-add">' + L('+ Photo dans ce bloc', '+ Photo inside this block') + '</button></div>';
        else {
          var im = ip.imgs[0];
          out += seg('in-pos', POSN, ip.pos) + seg('in-size', SIZES, ip.size) +
            '<div class="s4e-img"><div class="s4e-thumb" data-l="in-focus"><img src="' + esc(srcOf(im).src) + '" alt="" /><span class="s4e-dot" style="left:' + im.fx + '%;top:' + im.fy + '%"></span></div>' +
            biInputs('ialt', L('Description de la photo (obligatoire, non affichée)', 'Photo description (required, not displayed)'), im.alt, undefined, false, true) +
            biInputs('icap', L('Légende affichée sous la photo (facultative)', 'Caption shown under the photo (optional)'), ip.cap) + '<span class="s4e-ok">' + L('Laisse vide pour ne rien afficher sous la photo : seule la description est obligatoire (elle ne s’affiche pas, elle est lue aux personnes malvoyantes).', 'Leave empty to show nothing under the photo: only the description is required (it is not displayed, it is read to visually impaired people).') + '</span>' +
            '<div class="s4e-row"><button type="button" data-l="in-faces">' + L('Flouter des visages', 'Blur faces') + '</button><button type="button" data-l="in-replace">' + L('Remplacer', 'Replace') + '</button><button type="button" class="s4e-del" data-l="in-del">' + L('Retirer la photo', 'Remove the photo') + '</button></div></div>';
        }
      }
      if (hasForm(el)) out += '<p class="s4e-ok">' + L('Ce bloc contient un formulaire : il ne peut pas être masqué.', 'This block contains a form: it cannot be hidden.') + '</p>';
      else if (!hasH1(el)) out += '<div class="s4e-row"><button type="button" data-l="hide">' + (hid ? L('Afficher ce bloc', 'Show this block') : L('Masquer ce bloc', 'Hide this block')) + '</button>' + (hid ? '<span class="s4e-ok">' + L('Masqué : invisible pour le public.', 'Hidden: not visible to the public.') + '</span>' : '') + '</div>';
      pal.innerHTML = out + close;
      return;
    }
    var p = lay.photos[k], crop = p.layout === 'banner' || p.layout === 'gallery', side = p.layout === 'left' || p.layout === 'right';
    var imgs = p.imgs.map(function (m, j) {
      return '<div class="s4e-img"><div class="s4e-thumb" data-l="focus" data-i="' + j + '"><img src="' + esc(srcOf(m).src) + '" alt="" /><span class="s4e-dot" style="left:' + m.fx + '%;top:' + m.fy + '%"></span></div>' +
        (crop ? '<span class="s4e-ok">' + L('Clique sur la photo pour choisir la partie à garder visible au recadrage.', 'Click the photo to choose the part to keep visible when cropping.') + '</span>' : '') +
        (m.w < needW(p) ? '<p class="s4e-warn">' + L('Photo trop petite pour cette disposition (' + m.w + ' px de large, ' + needW(p) + ' px conseillés) : elle risque d’être floue. Choisis une photo plus grande, ou une taille ou une disposition plus petite.', 'Photo too small for this layout (' + m.w + ' px wide, ' + needW(p) + ' px recommended): it may look blurry. Pick a larger photo, or a smaller size or layout.') + '</p>' : '') +
        biInputs('alt', L('Description de la photo (obligatoire, non affichée)', 'Photo description (required, not displayed)'), m.alt, j, false, true) +
        '<div class="s4e-row"><button type="button" data-l="faces" data-i="' + j + '">' + L('Flouter des visages', 'Blur faces') + '</button><button type="button" data-l="replace" data-i="' + j + '">' + L('Remplacer', 'Replace') + '</button>' + (p.imgs.length > 1 ? '<button type="button" data-l="rmimg" data-i="' + j + '">' + L('Retirer', 'Remove') + '</button>' : '') + '</div></div>';
    }).join('');
    pal.innerHTML = '<h4>' + L('Bloc photo', 'Photo block') + '</h4>' + moves +
      '<h4>Disposition</h4>' + seg('layout', LAYOUTS, p.layout) +
      '<h4>Taille</h4>' + seg('psize', SIZES, p.size) +
      '<h4>Photos (' + p.imgs.length + ')</h4><span class="s4e-ok">' + L('La description est lue aux personnes malvoyantes : décris ce que montre la photo, en français et en anglais.', 'The description is read to visually impaired people: describe what the photo shows, in French and in English.') + '</span>' + imgs +
      (p.imgs.length < 4 ? '<div class="s4e-row"><button type="button" data-l="addimg">' + L('+ Ajouter une photo', '+ Add a photo') + '</button></div>' : '') +
      (side ? '<h4>' + L('Texte à côté de la photo', 'Text next to the photo') + '</h4>' + biInputs('title', L('Titre', 'Title'), p.title) + biInputs('text', L('Texte', 'Text'), p.text, undefined, true) : '') +
      '<h4>' + L('Légende (facultative)', 'Caption (optional)') + '</h4>' + biInputs('cap', L('Légende affichée sous la photo', 'Caption shown under the photo'), p.cap) + '<span class="s4e-ok">' + L('Laisse vide pour ne rien afficher sous la photo : seule la description est obligatoire (elle ne s’affiche pas, elle est lue aux personnes malvoyantes).', 'Leave empty to show nothing under the photo: only the description is required (it is not displayed, it is read to visually impaired people).') + '</span>' +
      '<div class="s4e-row"><button type="button" class="s4e-del" data-l="del">' + L('Supprimer ce bloc photo', 'Delete this photo block') + '</button><button type="button" data-l="close">' + L('Fermer', 'Close') + '</button></div>';
  }
  function layClick(ev) {
    var b = ev.target.closest('[data-l]'); if (!b || b.disabled) return;
    var l = b.dataset.l, k = selKey, p = lay.photos[k], j = +b.dataset.i;
    if (l === 'close') { selKey = null; return changed(); }
    if (l === 'faces-all') return faceAll();
    if (l === 'up' || l === 'down') return move(k, l === 'up' ? -1 : 1);
    if (l === 'w' || l === 'sp') {
      var s = lay.size[k] || {}; if (b.dataset.v) s[l] = b.dataset.v; else delete s[l];
      if (s.w || s.sp) lay.size[k] = s; else delete lay.size[k];
      return changed();
    }
    if (l === 'in-add') return choose(false, function (imgs) {
      var m = imgs[0], r = m.w / m.h, prev = null;
      lay.order.slice(0, lay.order.indexOf(k)).forEach(function (x) { if (lay.inside[x] && (lay.inside[x].pos === 'left' || lay.inside[x].pos === 'right')) prev = lay.inside[x].pos; });
      // Placement proposé : photo très large au-dessus du contenu, sinon sur le côté, en alternant avec le bloc précédent
      lay.inside[k] = { pos: r >= 1.6 ? 'top' : prev === 'right' ? 'left' : 'right', size: 'm', imgs: [m], cap: { fr: '', en: '' } };
      changed(); var f = pal && pal.querySelector('input:invalid'); if (f) f.focus({ preventScroll: true });
    });
    if (lay.inside[k] && l.indexOf('in-') === 0) {
      var ip = lay.inside[k];
      if (l === 'in-pos') ip.pos = b.dataset.v;
      if (l === 'in-size') ip.size = b.dataset.v;
      if (l === 'in-del') { if (!confirm(L('Retirer cette photo ?', 'Remove this photo?'))) return; delete lay.inside[k]; }
      if (l === 'in-faces') return faceReview(ip.imgs[0]).then(function () { changed(); });
      if (l === 'in-replace') return choose(false, function (imgs) { imgs[0].alt = ip.imgs[0].alt; ip.imgs = [imgs[0]]; changed(); });
      if (l === 'in-focus') {
        var rr = b.getBoundingClientRect();
        ip.imgs[0].fx = Math.max(0, Math.min(100, Math.round((ev.clientX - rr.left) / rr.width * 100)));
        ip.imgs[0].fy = Math.max(0, Math.min(100, Math.round((ev.clientY - rr.top) / rr.height * 100)));
      }
      return changed();
    }
    if (l === 'hide') { var h = lay.hide.indexOf(k); if (h >= 0) lay.hide.splice(h, 1); else lay.hide.push(k); return changed(); }
    if (!p) return;
    if (l === 'layout') {
      p.layout = b.dataset.v;
      if (p.layout !== 'gallery' && p.imgs.length > 1) { p.imgs = p.imgs.slice(0, 1); msg(L('Seule la première photo est gardée (les autres dispositions n’en montrent qu’une).', 'Only the first photo is kept (other layouts show just one).')); }
      if (p.layout === 'gallery' && p.imgs.length < 2) { changed(); return choose(true, function (imgs) { p.imgs = p.imgs.concat(imgs).slice(0, 4); changed(); }); }
      return changed();
    }
    if (l === 'psize') { p.size = b.dataset.v; return changed(); }
    if (l === 'addimg') return choose(true, function (imgs) { p.imgs = p.imgs.concat(imgs).slice(0, 4); if (p.imgs.length > 1) p.layout = 'gallery'; changed(); });
    if (l === 'faces') return faceReview(p.imgs[j]).then(function () { changed(); });
    if (l === 'replace') return choose(false, function (imgs) { var m = imgs[0]; m.alt = p.imgs[j].alt; p.imgs[j] = m; changed(); });
    if (l === 'rmimg') { p.imgs.splice(j, 1); if (p.imgs.length < 2 && p.layout === 'gallery') p.layout = 'full'; return changed(); }
    if (l === 'focus') {
      var r = b.getBoundingClientRect();
      p.imgs[j].fx = Math.max(0, Math.min(100, Math.round((ev.clientX - r.left) / r.width * 100)));
      p.imgs[j].fy = Math.max(0, Math.min(100, Math.round((ev.clientY - r.top) / r.height * 100)));
      return changed();
    }
    if (l === 'del') { if (!confirm(L('Supprimer ce bloc photo ?', 'Delete this photo block?'))) return; delete lay.photos[k]; lay.order.splice(lay.order.indexOf(k), 1); selKey = null; return changed(); }
  }
  function layInput(ev) {
    var f = ev.target.dataset.f; if (!f) return;
    if (/^i(alt|cap)\./.test(f)) {
      var ip = lay.inside[selKey]; if (!ip) return;
      (f[1] === 'a' ? ip.imgs[0].alt : ip.cap)[f.split('.')[1]] = ev.target.value;
      renderLayout(); count(); return;
    }
    var p = lay.photos[selKey]; if (!p) return;
    var parts = f.split('.'), o = parts[0] === 'alt' ? p.imgs[+ev.target.dataset.i].alt : p[parts[0]];
    o[parts[1]] = ev.target.value;
    // Seul le bloc photo est redessiné : le champ en cours de saisie garde la main
    var old = elOf(selKey); if (old) { var nw = photoEl(selKey); nw.classList.add('s4e-sel'); old.replaceWith(nw); }
    count();
  }
  // Glisser un bloc (souris) : une ligne montre où il sera déposé
  function dragStart(ev) {
    if (mode !== 'layout' || ev.button !== 0 || ev.pointerType !== 'mouse') return;
    if (ev.target.closest('#s4e-ui,#s4e-pal,#s4e-login,#s4f,.s4e-ins,input,textarea,select')) return;
    var top = topBlock(ev.target), k = top && keyOf(top);
    if (k === null || k === undefined || (typeof k === 'number' && hasH1(blocks[k]))) return;
    drag = { k: k, y: ev.clientY, on: false, to: -1, line: null };
  }
  function dragMove(ev) {
    if (!drag) return;
    if (!drag.on) {
      if (Math.abs(ev.clientY - drag.y) < 8) return;
      drag.on = true; document.documentElement.classList.add('s4e-drag');
      drag.line = document.createElement('div'); drag.line.id = 's4e-line'; document.body.appendChild(drag.line);
    }
    ev.preventDefault();
    var seq = lay.order.filter(function (x) { return x !== drag.k; }), els = seq.map(elOf), idx = seq.length;
    for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { idx = i; break; } }
    if (idx === 0 && typeof seq[0] === 'number' && hasH1(blocks[seq[0]])) idx = 1;
    drag.to = idx;
    var y = idx < els.length ? els[idx].getBoundingClientRect().top : els[els.length - 1].getBoundingClientRect().bottom;
    drag.line.style.top = (y - 2) + 'px';
    if (ev.clientY < 70) scrollBy(0, -24); else if (ev.clientY > innerHeight - 70) scrollBy(0, 24);
  }
  function dragEnd() {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.line) d.line.remove();
    document.documentElement.classList.remove('s4e-drag');
    if (!d.on || d.to < 0) return;
    var seq = lay.order.filter(function (x) { return x !== d.k; }); seq.splice(d.to, 0, d.k);
    lay.order = seq; selKey = d.k; changed();
  }
  addEventListener('pointerdown', dragStart, true);
  addEventListener('pointermove', dragMove, true);
  addEventListener('pointerup', dragEnd, true);
  // Avant publication : chaque photo doit avoir sa description en français et en anglais
  function missingAlt() {
    // Une vraie description : au moins deux mots et 8 caractères, pas « 1 » ni « Cool » (lue aux personnes malvoyantes)
    var weak = function (t) { t = (t || '').trim(); return t.length < 8 || t.split(/\s+/).length < 2 || !/[a-zà-ÿ]/i.test(t); };
    var bad = function (m) { return weak(m.alt.fr) || weak(m.alt.en); };
    var inn = Object.keys(lay.inside || {}).filter(function (n) { return wrapOf[n] && lay.inside[n].imgs.some(bad); })[0];
    if (inn) return +inn;
    return lay.order.filter(function (x) { return lay.photos[x] && lay.photos[x].imgs.some(bad); })[0];
  }

  // ---------- Mode édition ----------
  function enable() {
    on = true; document.documentElement.classList.add('s4e-on');
    els = [].slice.call(document.querySelectorAll(SEL)).filter(editable);
    els.forEach(function (el) {
      var t = norm(el.textContent);
      el.setAttribute('data-s4e', ''); el.dataset.s4eNow = t; el.dataset.s4eKey = originalOf(t);
      el.spellcheck = true;
      el.addEventListener('input', count);
      el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); } });
    });
    applyAll();
    initLayout();
    // En mode édition, les liens et boutons de la page ne déclenchent rien ; en mode Couleurs, un clic choisit l'élément
    document.addEventListener('click', block, true);
    document.addEventListener('submit', block, true);
    document.addEventListener('mouseover', hover, true);
    addEventListener('beforeunload', leave);
    bar(); setMode('text');
  }
  function block(ev) {
    if (ev.target.closest && ev.target.closest('#s4e-ui,#s4e-pal,#s4e-login,#s4f')) return;
    if (mode === 'color') { ev.preventDefault(); ev.stopPropagation(); if (pathOf(ev.target)) pick(ev.target); return; }
    if (mode === 'layout') {
      ev.preventDefault(); ev.stopPropagation();
      if (ev.type !== 'click') return;
      var ins = ev.target.closest && ev.target.closest('.s4e-ins'); if (ins) return addPhoto(ins.dataset.after);
      var top = topBlock(ev.target); if (top) { selKey = keyOf(top); renderLayout(); panelLayout(); }
      return;
    }
    if (ev.type === 'submit' || (ev.target.closest && ev.target.closest('a,button,label,summary'))) ev.preventDefault();
  }
  function leave(ev) { if (nText() || nColor() || nLayout()) { ev.preventDefault(); ev.returnValue = ''; } }
  function setMode(m) {
    mode = m;
    document.documentElement.classList.toggle('s4e-text', m === 'text');
    document.documentElement.classList.toggle('s4e-color', m === 'color');
    document.documentElement.classList.toggle('s4e-lay', m === 'layout');
    textMode(m === 'text');
    ['text', 'color', 'layout'].forEach(function (a) { ui.querySelector('[data-a=' + a + ']').setAttribute('aria-pressed', m === a); });
    if (pal) { pal.remove(); pal = null; }
    if (m !== 'color') { if (picked) picked.classList.remove('s4e-picked'); picked = null; document.querySelectorAll('.s4e-hover').forEach(function (n) { n.classList.remove('s4e-hover'); }); }
    if (m !== 'layout') selKey = null;
    renderLayout();
    if (m === 'color') panel(); else if (m === 'layout') panelLayout();
    count();
  }

  function textChanges() {
    return els.filter(function (el) {
      var mod = norm(el.textContent) !== el.dataset.s4eNow; el.classList.toggle('s4e-mod', mod); return mod;
    }).map(function (el) { return { key: el.dataset.s4eKey, val: norm(el.textContent) }; });
  }
  function nText() { return els.length ? textChanges().length : 0; }
  function nColor() {
    var keys = {}; Object.keys(styles).concat(Object.keys(styles0)).forEach(function (k) { keys[k] = 1; });
    return Object.keys(keys).filter(function (k) { return JSON.stringify(styles[k] || {}) !== JSON.stringify(styles0[k] || {}); }).length;
  }
  function mergedTexts(base0) {
    var out = JSON.parse(JSON.stringify(base0 || {})); out[lang] = out[lang] || {};
    textChanges().forEach(function (c) { if (!c.val || c.val === c.key) delete out[lang][c.key]; else out[lang][c.key] = c.val; });
    return out;
  }
  function mergedStyles(base0) {
    var out = JSON.parse(JSON.stringify(base0 || {}));
    if (Object.keys(styles).length) out[page] = JSON.parse(JSON.stringify(styles)); else delete out[page];
    return out;
  }

  function bar() {
    ui = document.createElement('div'); ui.id = 's4e-ui';
    ui.innerHTML = '<button type="button" data-a="text">' + L('Textes', 'Texts') + '</button><button type="button" data-a="color">' + L('Couleurs', 'Colours') + '</button><button type="button" data-a="layout">' + L('Mise en page', 'Layout') + '</button>' +
      '<span class="s4e-n"></span>' +
      '<button type="button" class="s4e-pri" data-a="pub" disabled>' + L('Publier', 'Publish') + '</button>' +
      '<button type="button" data-a="undo" disabled>' + L('Annuler', 'Cancel') + '</button>' +
      '<button type="button" data-a="quit">' + L('Quitter', 'Leave') + '</button><span class="s4e-msg" hidden></span>';
    document.body.appendChild(ui);
    ui.addEventListener('click', function (ev) {
      var a = ev.target.dataset && ev.target.dataset.a; if (!a) return;
      if (a === 'text' || a === 'color' || a === 'layout') setMode(a);
      if (a === 'quit') quit();
      if (a === 'undo') {
        els.forEach(function (el) { el.textContent = el.dataset.s4eNow; }); styles = JSON.parse(JSON.stringify(styles0));
        lay = clone(lay0); if (selKey !== null && lay.order.indexOf(selKey) < 0 && !(typeof selKey === 'number')) selKey = null;
        renderLayout(); if (picked) panel(); panelLayout(); count();
      }
      if (a === 'pub') publish();
    });
  }
  function count() {
    if (!ui) return;
    var t = nText(), c = nColor(), l = nLayout(), parts = [];
    if (t) parts.push(t + (t > 1 ? L(' textes modifiés', ' texts changed') : L(' texte modifié', ' text changed')));
    if (c) parts.push(c + (c > 1 ? L(' couleurs modifiées', ' colours changed') : L(' couleur modifiée', ' colour changed')));
    if (l) parts.push(L('mise en page modifiée', 'layout changed'));
    ui.querySelector('.s4e-n').textContent = parts.length ? parts.join(', ') : (mode === 'text' ? L('Clique sur un texte entouré pour le modifier.', 'Click an outlined text to edit it.') : mode === 'color' ? L('Clique sur un élément pour changer sa couleur.', 'Click an element to change its colour.') : L('Clique sur un bloc, ou sur « + Photo ici ».', 'Click a block, or “+ Photo here”.'));
    ['pub', 'undo'].forEach(function (a) { ui.querySelector('[data-a=' + a + ']').disabled = !(t || c || l); });
  }
  function msg(t, err) { var m = ui.querySelector('.s4e-msg'); m.textContent = t; m.hidden = !t; m.style.color = err ? '#B3261E' : ''; }
  function quit() {
    if ((nText() || nColor() || nLayout()) && !confirm(L('Quitter sans publier ? Les modifications seront perdues.', 'Leave without publishing? Your changes will be lost.'))) return;
    removeEventListener('beforeunload', leave); location.reload();
  }

  // ---------- Publication via le service de l'espace équipe ----------
  function publish() {
    var btn = ui.querySelector('[data-a=pub]');
    var tok, doTexts = nText() > 0, doStyles = nColor() > 0, doLayout = nLayout() > 0;
    var miss = doLayout && missingAlt();
    if (miss) {
      if (mode !== 'layout') setMode('layout');
      selKey = miss; renderLayout(); panelLayout();
      var f = pal && pal.querySelector('input:invalid'); if (f) f.focus();
      return msg(L('Décris chaque photo en quelques mots, en français et en anglais (au moins deux mots, par exemple « Streamers sur scène à Namur »), avant de publier.', 'Describe every photo in a few words, in French and in English (at least two words, for example "Streamers on stage in Namur"), before publishing.'), true);
    }
    btn.disabled = true; msg(L('Publication…', 'Publishing…'));
    token().then(function (t) {
      tok = t;
      return doTexts ? api('/texts', 'GET').then(function (cur) { return api('/texts', 'PUT', { content: mergedTexts(cur.content), sha: cur.sha }); }) : null;
    }).then(function () {
      return doStyles ? api('/styles', 'GET').then(function (cur) { return api('/styles', 'PUT', { content: mergedStyles(cur.content), sha: cur.sha }); }) : null;
    }).then(function () {
      return doLayout ? uploads().then(function () { return api('/layout', 'GET'); }).then(function (cur) {
        var out = cur.content || {}, mine = window.S4Photo.clean(toSave(lay));
        if (mine) out[page] = mine; else delete out[page];
        return api('/layout', 'PUT', { content: out, sha: cur.sha });
      }) : null;
    }).then(function () {
      if (doLayout) lay0 = clone(lay);
      if (doTexts) { all = mergedTexts(all); els.forEach(function (el) { el.dataset.s4eNow = norm(el.textContent); }); }
      if (doStyles) styles0 = JSON.parse(JSON.stringify(styles));
      count(); msg(L('Publié ! Le site se met à jour dans 1 à 2 minutes (ajoute ?v=2 à l’adresse pour voir la nouvelle version).', 'Published! The site updates within 1 to 2 minutes (add ?v=2 to the address to see the new version).'));
    }).catch(function (e) {
      btn.disabled = false; msg((e && e.message) || L('Publication impossible.', 'Publishing failed.'), true);
    });
    // Photos ajoutées : envoyées une par une (grande et petite taille), puis leur adresse est notée
    function uploads() {
      var todo = [];
      lay.order.forEach(function (x) { var p = lay.photos[x] || (typeof x === 'number' && wrapOf[x] && lay.inside[x]); if (p) p.imgs.forEach(function (m) { if (m.k && blobs[m.k] && !m.src) todo.push(m); }); });
      var n = 0;
      return todo.reduce(function (chain, m) {
        return chain.then(function () {
          msg(L('Envoi des photos (', 'Uploading photos (') + (++n) + '/' + todo.length + ')…');
          var name = ('photo-' + page).replace(/[^a-z0-9-]/g, '').slice(0, 30), b = blobs[m.k];
          return send(b.L, name).then(function (path) { m.src = path; return b.S ? send(b.S, name + '-s') : ''; }).then(function (path) { m.srcS = path; });
        });
      }, Promise.resolve()).then(function () { msg(L('Publication…', 'Publishing…')); });
    }
    function send(blob, name) {
      return new Promise(function (ok, ko) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = ko; r.readAsDataURL(blob); })
        .then(function (data) { return api('/upload', 'POST', { name: name, data: data }); }).then(function (j) { return j.path; });
    }
    function api(path, method, body, retried) {
      return fetch(cfg.workerUrl.replace(/\/$/, '') + path, { method: method, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
        .then(function (r) {
          // Jeton expiré entre-temps (longs envois de photos) : un nouveau jeton, puis un seul nouvel essai
          if (r.status === 401 && !retried) return token(true).then(function (t) { tok = t; return api(path, method, body, true); });
          return r.json().then(function (j) { if (!r.ok) throw new Error(srvMsg(j.error) || (L('Erreur ', 'Error ') + r.status)); return j; });
        });
    }
  }

  window.S4E = { start: start };
})();
