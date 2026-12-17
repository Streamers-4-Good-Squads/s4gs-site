// Floutage des visages dans le mode édition (onglet Mise en page), chargé à la demande par editor.js.
// 1. L'outil repère les visages dans le navigateur (modèle YuNet d'OpenCV, licence MIT, fichier /edit/face/yunet.onnx,
//    exécuté par onnxruntime-web) : la photo n'est envoyée à aucun service extérieur.
// 2. Il entoure les visages trouvés SANS les flouter : un double clic (ou double appui) sur un cadre floute le visage,
//    un nouveau double clic retire le flou. Un double clic ailleurs, ou un glisser, ajoute une zone floutée
//    (visage que l'outil n'a pas vu). Le contrôle à l'œil reste obligatoire : la détection rate des visages.
// 3. « Appliquer » incruste le flou dans la photo (pixellisation forte puis lissage : impossible à retirer),
//    et renvoie la grande taille (jusqu'à 2400 px) et la petite (800 px), envoyées ensuite comme de nouvelles photos.
(function () {
  var ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/\/edit\/faces\.js.*$/, '') : '';
  var lang = (document.documentElement.lang || 'fr').slice(0, 2);
  function L(fr, en) { return lang === 'fr' ? fr : en; }
  var session = null, loading = null;

  function loadScript(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function model() {
    if (session) return Promise.resolve(session);
    if (!loading) loading = (window.ort ? Promise.resolve() : loadScript(ORT + 'ort.min.js')).then(function () {
      window.ort.env.wasm.wasmPaths = ORT; window.ort.env.wasm.numThreads = 1;
      return window.ort.InferenceSession.create(base + '/edit/face/yunet.onnx', { executionProviders: ['wasm'] });
    }).then(function (s) { session = s; return s; }, function (e) { loading = null; throw e; });
    return loading;
  }

  // Une passe du modèle (entrée fixe 640 x 640, BGR) sur une partie de l'image ; renvoie les cadres en pixels de l'image
  function pass(img, sx, sy, sw, sh, out) {
    var k = 640 / Math.max(sw, sh), c = document.createElement('canvas'); c.width = 640; c.height = 640;
    var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 640, 640);
    g.drawImage(img, sx, sy, sw, sh, 0, 0, Math.round(sw * k), Math.round(sh * k));
    var px = g.getImageData(0, 0, 640, 640).data, N = 640 * 640, t = new Float32Array(3 * N);
    for (var i = 0; i < N; i++) { t[i] = px[i * 4 + 2]; t[N + i] = px[i * 4 + 1]; t[2 * N + i] = px[i * 4]; }
    return session.run({ input: new window.ort.Tensor('float32', t, [1, 3, 640, 640]) }).then(function (o) {
      [8, 16, 32].forEach(function (s) {
        var n = 640 / s, cls = o['cls_' + s].data, obj = o['obj_' + s].data, bb = o['bbox_' + s].data;
        for (var i = 0; i < n * n; i++) {
          var p = Math.sqrt(Math.min(1, Math.max(0, cls[i])) * Math.min(1, Math.max(0, obj[i])));
          if (p < 0.6) continue;
          var r = Math.floor(i / n), col = i % n, cx = (col + bb[i * 4]) * s, cy = (r + bb[i * 4 + 1]) * s, w = Math.exp(bb[i * 4 + 2]) * s, h = Math.exp(bb[i * 4 + 3]) * s;
          out.push({ x: sx + (cx - w / 2) / k, y: sy + (cy - h / 2) / k, w: w / k, h: h / k, p: p });
        }
      });
    });
  }
  // Image entière, puis découpée en 2 x 2 et 3 x 3 morceaux qui se chevauchent (petits visages des photos de groupe)
  function detect(img) {
    var W = img.naturalWidth, H = img.naturalHeight, out = [], jobs = [[0, 0, W, H]];
    [2, 3].forEach(function (n) {
      var tw = W / n * 1.25, th = H / n * 1.25;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++)
        jobs.push([Math.round(Math.min(W - tw, Math.max(0, i * W / n - tw * 0.1))), Math.round(Math.min(H - th, Math.max(0, j * H / n - th * 0.1))), Math.round(tw), Math.round(th)]);
    });
    return model().then(function () {
      return jobs.reduce(function (ch, b) { return ch.then(function () { return pass(img, b[0], b[1], b[2], b[3], out); }); }, Promise.resolve());
    }).then(function () {
      out.sort(function (a, b) { return b.p - a.p; });
      var keep = [];
      out.forEach(function (d) { if (!keep.some(function (k) { return overlap(k, d) > 0.4; })) keep.push(d); });
      return keep.map(function (d) { return { x: d.x, y: d.y, w: d.w, h: d.h, blur: false, auto: true }; });
    });
  }
  function overlap(a, b) {
    var x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    return x * y / Math.min(a.w * a.h, b.w * b.h);
  }

  // Flou incrusté : la zone (agrandie pour couvrir cheveux et menton) est réduite à quelques pixels puis agrandie avec lissage
  function blurBoxes(g, src, boxes, W, H) {
    boxes.forEach(function (b) {
      if (!b.blur) return;
      var m = 0.18, x = Math.max(0, b.x - b.w * m), y = Math.max(0, b.y - b.h * m * 1.3), w = Math.min(W - x, b.w * (1 + 2 * m)), h = Math.min(H - y, b.h * (1 + 2 * m * 1.3));
      if (w < 2 || h < 2) return;
      var t = document.createElement('canvas'), n = 6; t.width = n; t.height = Math.max(2, Math.round(n * h / w));
      var tg = t.getContext('2d'); tg.imageSmoothingEnabled = true; tg.drawImage(src, x, y, w, h, 0, 0, t.width, t.height);
      g.save(); g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.clip();
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, t.width, t.height, x, y, w, h);
      g.restore();
    });
  }
  // Réencodage en qualité élevée (0,9) pour limiter la perte d'une deuxième compression ; réduction par étapes (editor.js)
  function encode(c, maxW) {
    var o = c.width > maxW ? (window.S4Shrink ? window.S4Shrink(c, c.width, c.height, maxW) : c) : c;
    var mk = function (type, q) { return new Promise(function (r) { o.toBlob(r, type, q); }); };
    return mk('image/webp', 0.9).then(function (b) {
      if (b && b.type !== 'image/webp') return mk('image/jpeg', 0.9);
      return b && b.size > 1400000 ? mk('image/webp', 0.8) : b;
    }).then(function (b) { return { b: b, w: o.width, h: o.height }; });
  }

  function style() {
    if (document.getElementById('s4f-style')) return;
    var s = document.createElement('style'); s.id = 's4f-style';
    s.textContent = [
      '#s4f{position:fixed;inset:0;z-index:10001;background:rgba(7,11,26,.88);display:flex;flex-direction:column;font:600 14px/1.35 system-ui,sans-serif;color:#fff}',
      '#s4f .s4f-top{padding:12px 16px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between}',
      '#s4f .s4f-msg{flex:1 1 320px;max-width:760px}',
      '#s4f .s4f-msg b{color:#FFD84D}',
      '#s4f .s4f-btns{display:flex;flex-wrap:wrap;gap:8px}',
      '#s4f button{font:inherit;padding:8px 14px;border-radius:999px;border:1.5px solid #fff;background:transparent;color:#fff;cursor:pointer}',
      '#s4f button.s4f-pri{background:#FFD84D;border-color:#FFD84D;color:#070B1A}',
      '#s4f button:focus-visible{outline:3px solid #FFD84D;outline-offset:2px}',
      '#s4f .s4f-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 12px 12px}',
      '#s4f .s4f-wrap{position:relative;touch-action:none;user-select:none;-webkit-user-select:none;cursor:crosshair;line-height:0}',
      '#s4f canvas{max-width:100%;max-height:100%;display:block}',
      '#s4f .s4f-box{position:absolute;border:2px solid #4DE38A;border-radius:6px;box-shadow:0 0 0 1px rgba(0,0,0,.6);cursor:pointer}',
      '#s4f .s4f-box.on{border-color:#FFD84D;border-style:dashed}',
      '#s4f .s4f-draw{position:absolute;border:2px dashed #FFD84D;pointer-events:none}',
    ].join('');
    document.head.appendChild(s);
  }

  // Ouvre la fenêtre de revue. opts : { step: 'Photo 2 sur 12', review: true (affiche « Arrêter la revue ») }
  // Résultat : { action: 'apply', L, S, w, h } (nouvelles images floutées), { action: 'keep' } ou { action: 'stop' }
  function review(src, opts) {
    opts = opts || {}; style();
    return new Promise(function (done) {
      var img = new Image(), boxes = [], ov = document.createElement('div'), prevFocus = document.activeElement;
      ov.id = 's4f'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', L('Floutage des visages', 'Face blurring'));
      ov.innerHTML = '<div class="s4f-top"><div class="s4f-msg" aria-live="polite"></div><div class="s4f-btns">' +
        (opts.review ? '<button type="button" data-a="stop">' + L('Arrêter la revue', 'Stop the review') + '</button>' : '') +
        '<button type="button" data-a="keep">' + (opts.review ? L('Passer (aucun flou)', 'Skip (no blur)') : L('Garder sans flou', 'Keep without blur')) + '</button>' +
        '<button type="button" class="s4f-pri" data-a="apply" disabled>' + L('Appliquer le flou', 'Apply the blur') + '</button></div></div>' +
        '<div class="s4f-stage"><div class="s4f-wrap"><canvas></canvas></div></div>';
      document.body.appendChild(ov);
      var msgEl = ov.querySelector('.s4f-msg'), wrap = ov.querySelector('.s4f-wrap'), cv = ov.querySelector('canvas'), g = cv.getContext('2d'), applyBtn = ov.querySelector('[data-a=apply]');
      var head = opts.step ? '<b>' + opts.step + '</b> | ' : '';
      var help = L('Double-clique sur un visage pour le flouter, encore une fois pour retirer le flou. Double-clique ailleurs ou trace un cadre pour flouter un visage non repéré. Vérifie toute la photo : l’outil peut en manquer.',
        'Double-click a face to blur it, again to remove the blur. Double-click elsewhere or draw a frame to blur a face that was not found. Check the whole photo: the tool can miss some.');
      function say(t) { msgEl.innerHTML = head + t; }
      function n() { return boxes.filter(function (b) { return b.blur; }).length; }
      function draw() {
        g.drawImage(img, 0, 0); blurBoxes(g, img, boxes, cv.width, cv.height);
        [].slice.call(wrap.querySelectorAll('.s4f-box')).forEach(function (e) { e.remove(); });
        var k = cv.getBoundingClientRect().width / cv.width;
        boxes.forEach(function (b, i) {
          var e = document.createElement('div'); e.className = 's4f-box' + (b.blur ? ' on' : ''); e.dataset.i = i;
          e.style.left = b.x * k + 'px'; e.style.top = b.y * k + 'px'; e.style.width = b.w * k + 'px'; e.style.height = b.h * k + 'px';
          e.title = b.blur ? L('Flouté : double-clic pour retirer le flou', 'Blurred: double-click to remove the blur') : L('Double-clic pour flouter', 'Double-click to blur');
          wrap.appendChild(e);
        });
        applyBtn.disabled = !n();
        applyBtn.textContent = n() ? L('Appliquer le flou (' + n() + ')', 'Apply the blur (' + n() + ')') : L('Appliquer le flou', 'Apply the blur');
      }
      function fit() {
        var st = ov.querySelector('.s4f-stage'), r = st.getBoundingClientRect(), k = Math.min(1, (r.width - 24) / cv.width, (r.height - 12) / cv.height);
        cv.style.width = Math.max(50, cv.width * k) + 'px'; cv.style.height = 'auto'; draw();
      }
      function close(res) { removeEventListener('resize', fit); removeEventListener('keydown', key, true); ov.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); done(res); }
      function key(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close({ action: opts.review ? 'stop' : 'keep' }); } }
      addEventListener('resize', fit); addEventListener('keydown', key, true);
      // Point dans l'image (pixels de la photo) depuis un événement
      function at(e) { var r = cv.getBoundingClientRect(), k = cv.width / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; }
      function hit(p) { for (var i = boxes.length - 1; i >= 0; i--) { var b = boxes[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return i; } return -1; }
      function typical() {
        var ws = boxes.map(function (b) { return b.w; }).sort(function (a, b) { return a - b; });
        return ws.length ? ws[Math.floor(ws.length / 2)] : cv.width * 0.08;
      }
      // Double clic (souris) ou double appui (écran tactile) ; glisser = tracer une zone floutée
      var down = null, last = null, rect = null;
      wrap.addEventListener('pointerdown', function (e) { if (e.button) return; down = { p: at(e), cx: e.clientX, cy: e.clientY }; wrap.setPointerCapture(e.pointerId); });
      wrap.addEventListener('pointermove', function (e) {
        if (!down) return;
        if (!rect && Math.hypot(e.clientX - down.cx, e.clientY - down.cy) > 10) { rect = document.createElement('div'); rect.className = 's4f-draw'; wrap.appendChild(rect); }
        if (rect) {
          var r = cv.getBoundingClientRect(), x1 = Math.min(e.clientX, down.cx) - r.left, y1 = Math.min(e.clientY, down.cy) - r.top;
          rect.style.left = x1 + 'px'; rect.style.top = y1 + 'px'; rect.style.width = Math.abs(e.clientX - down.cx) + 'px'; rect.style.height = Math.abs(e.clientY - down.cy) + 'px';
        }
      });
      wrap.addEventListener('pointerup', function (e) {
        if (!down) return;
        var p = at(e), d = down; down = null;
        if (rect) {
          rect.remove(); rect = null;
          var x = Math.max(0, Math.min(p.x, d.p.x)), y = Math.max(0, Math.min(p.y, d.p.y)), w = Math.min(cv.width, Math.max(p.x, d.p.x)) - x, h = Math.min(cv.height, Math.max(p.y, d.p.y)) - y;
          if (w > 4 && h > 4) { boxes.push({ x: x, y: y, w: w, h: h, blur: true }); draw(); }
          last = null; return;
        }
        var now = Date.now();
        if (last && now - last.t < 400 && Math.hypot(e.clientX - last.cx, e.clientY - last.cy) < 30) {
          last = null;
          var i = hit(p);
          if (i >= 0) { if (boxes[i].auto) boxes[i].blur = !boxes[i].blur; else boxes.splice(i, 1); }
          else { var s = typical(); boxes.push({ x: Math.max(0, p.x - s / 2), y: Math.max(0, p.y - s * 0.6), w: s, h: s * 1.2, blur: true }); }
          draw();
        } else last = { t: now, cx: e.clientX, cy: e.clientY };
      });
      wrap.addEventListener('pointercancel', function () { down = null; if (rect) { rect.remove(); rect = null; } });
      ov.addEventListener('click', function (e) {
        var a = e.target.closest('[data-a]'); if (!a || a.disabled) return;
        if (a.dataset.a !== 'apply') return close({ action: a.dataset.a });
        a.disabled = true; say(L('Application du flou…', 'Applying the blur…'));
        var c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
        var cg = c.getContext('2d'); cg.drawImage(img, 0, 0); blurBoxes(cg, img, boxes, c.width, c.height);
        encode(c, 2400).then(function (Lg) {
          return (c.width > 800 ? encode(c, 800) : Promise.resolve(null)).then(function (S) {
            if (!Lg.b) throw new Error('encode');
            close({ action: 'apply', L: Lg.b, S: S && S.b, w: Lg.w, h: Lg.h });
          });
        }).catch(function () { a.disabled = false; say(L('Impossible d’enregistrer la photo floutée.', 'Could not save the blurred photo.')); });
      });
      say(L('Chargement de la photo…', 'Loading the photo…'));
      img.onerror = function () { say(L('Photo illisible.', 'Unreadable photo.')); };
      img.onload = function () {
        cv.width = img.naturalWidth; cv.height = img.naturalHeight; fit();
        ov.querySelector('[data-a=keep]').focus();
        say(L('Recherche des visages…', 'Looking for faces…'));
        detect(img).then(function (found) {
          boxes = found.concat(boxes); draw();
          say((found.length ? L('<b>' + found.length + ' visage' + (found.length > 1 ? 's' : '') + ' repéré' + (found.length > 1 ? 's' : '') + '</b>, non flouté' + (found.length > 1 ? 's' : '') + '. ', '<b>' + found.length + ' face' + (found.length > 1 ? 's' : '') + ' found</b>, not blurred. ')
            : L('Aucun visage repéré. ', 'No face found. ')) + help);
        }).catch(function () { say(L('La recherche automatique des visages n’a pas pu démarrer (connexion ?). ', 'Automatic face detection could not start (connection?). ') + help); });
      };
      img.src = src;
    });
  }

  window.S4Faces = { review: review };
})();
