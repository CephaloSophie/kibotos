/** Le classeur, page après page. */
import { $, clamp, esc, ico, reduit, src } from '../outils.js';
import { COLS, ROWS, SERIE, TODAY, nbPages, pageInfo, prochaineManquante, state } from '../donnees.js';
import { ditManque, languette, rubanObjectif } from '../objectif.js';
import { VUES } from '../registre.js';
import { Feuille, couper, poly } from './feuille.js';
import { syncOnglets } from '../onglets.js';

export const Classeur = {
  anim: null, t: 0, dim: { W: 1, H: 1 }, stopClic: false,
  els: function () {
    const a = $('#album');
    return a ? { album: a, dessus: $('#fDessus'), sous: $('#fSous'), rabat: $('#rabat'), rabatOmbre: $('#rabatOmbre'), ombre: $('#ombrePli') } : null;
  },
  html: function () {
    return '' +
      '<header class="tete tete--classeur">' +
        '<div><h1 class="titre">' + esc(SERIE.name) + '</h1>' +
        '<p class="sous"><span class="etiq">' + esc(SERIE.code) + ' · série ' + esc(SERIE.setNumber || SERIE.code) + '</span>' + (rubanObjectif(true) || '<span class="main">classeur ' + ROWS + ' × ' + COLS + '</span>') + '</p></div>' +
        '<span class="tete-actions"><button class="btn btn-reglages carre" type="button" data-kb="livre" aria-label="Grand classeur : deux pages, téléphone couché">' + ico('couche') + '</button><button class="btn btn-reglages carre" type="button" data-kb="reglages-classeur" aria-haspopup="dialog" aria-label="Ce classeur : couverture, format, pochettes vides">' + ico('palette') + '</button>' +
        '<button class="btn btn-reglages carre" type="button" data-action="reglages" aria-label="Les pages du classeur">' + ico('reglages') + '</button></span>' +
      '</header>' +
      '<div class="album-cadre" data-kb-cadre style="--ratio:' + (COLS * 63 / (ROWS * 88)).toFixed(3) + '"><div class="album" id="album">' +
        '<div class="feuille feuille--sous" id="fSous" aria-hidden="true"></div>' +
        '<div class="ombre-pli" id="ombrePli"></div>' +
        '<div class="feuille feuille--dessus" id="fDessus">' + this.page(state.page) + '</div>' +
        '<div class="rabat-ombre" id="rabatOmbre"><div class="rabat" id="rabat"></div></div>' +
      '</div></div>' +
      '<nav class="pager" data-kb-suite aria-label="Pages du classeur">' +
        '<button class="btn" type="button" data-action="prec" aria-label="Page précédente">' + ico('prec') + '</button>' +
        '<button class="pager-txt" type="button" data-action="reglages" id="pagerTxt" aria-haspopup="dialog"></button>' +
        '<button class="btn" type="button" data-action="suiv" aria-label="Page suivante">' + ico('suiv') + '</button>' +
      '</nav>' +
      '<div class="points-pages" id="pointsPages" aria-hidden="true"></div>' +
      '<div class="classeur-pied"><p class="main">Tirez le coin du doigt : la page se courbe.</p>' +
        '<button class="btn" type="button" data-action="prochaine" id="btnProchaine">' + ico('manquante') + '<span>Prochaine manquante <small id="prochaineTxt"></small></span></button></div>';
  },
  apres: function () { this.majPager(); KB.caler(); this.brancher(); this.frapper(); },
  page: function (n) {
    const plage = KB.classeur.plage(n), cells = [];
    KB.classeur.pochettes(n).forEach(function (c, i) {
      if (!c) { cells.push('<span class="poch poch--hors" aria-hidden="true"' + KB.classeur.poche(n, i) + '></span>'); return; }
      if (c.qty > 0) {
        cells.push('<a class="poch poch--pleine" href="#/carte/' + c.index + '" aria-label="' + esc(c.name) + ', n° ' + c.index + (c.qty > 1 ? ', ' + c.qty + ' exemplaires' : '') + ditManque(c) + '" draggable="false">' +
          '<span class="poch-img"><img src="' + src(c) + '" alt="" draggable="false"><i class="coins"></i></span>' +
          languette(c) + (c.qty > 1 ? '<span class="pastille">×' + c.qty + '</span>' : '') + KB.classeur.marque(c) + '</a>');
      } else {
        cells.push('<a class="poch poch--vide" href="#/carte/' + c.index + '"' + KB.classeur.poche(n, i) + ' aria-label="Pochette vide : n° ' + c.index + ', ' + esc(c.name) + '" draggable="false">' +
          '<span class="num">n° ' + c.index + '</span>' + (state.noms ? '<span class="nom">' + esc(c.name) + '</span>' : '') + KB.classeur.marque(c) + '</a>');
      }
    });
    return '<div class="feuille-tete"><span class="main">' + KB.classeur.etiquette(n).toLowerCase() + '</span><span class="typo">' +
      (plage ? 'n° ' + plage.de + ' à ' + plage.a : 'page vide') + '</span></div>' +
      '<div class="pochettes" data-cols="' + KB.classeur.colonnes() + '" style="grid-template-columns:repeat(' + COLS + ',minmax(0,1fr))">' + cells.join('') + '</div>';
  },
  majPager: function () {
    const t = $('#pagerTxt'), n = nbPages(); if (!t) return;
    t.innerHTML = KB.classeur.repere(state.page);
    let pts = '';
    for (let p = 1; p <= n; p++) pts += '<i class="' + (p === state.page ? 'ici' : pageInfo(p).status === 'complete' ? 'c' : '') + '"></i>';
    $('#pointsPages').innerHTML = pts;
    $('[data-action="prec"]').disabled = state.page <= 1;
    $('[data-action="suiv"]').disabled = state.page >= n;
    const pr = prochaineManquante(), pt = $('#prochaineTxt');
    if (pt) { pt.textContent = pr ? '· p. ' + pr.page : ''; $('#btnProchaine').disabled = !pr; }
  },
  frapper: function () {
    const E = this.els(); if (!E) return;
    const old = E.dessus.querySelector('.tampon'); if (old) old.remove();
    if (state.marquer && pageInfo(state.page).status === 'complete') {
      E.dessus.insertAdjacentHTML('beforeend', '<div class="tampon' + (reduit() ? '' : ' frappe') + '" role="img" aria-label="Page complète">COMPLÈTE<small>' + TODAY.split('-').reverse().join(' · ') + '</small></div>');
    }
  },
  mesurer: function () { const a = $('#album'); this.dim = { W: a.offsetWidth, H: a.offsetHeight }; },
  validerPage: function (p) {
    state.page = p;
    const reg = Feuille.actuelle === 'reglages';
    history.replaceState(null, '', '#/classeur/' + p + (reg ? '?reglages=1' : ''));
    this.majPager(); syncOnglets();
    if (reg) Feuille.rendre();
  },
  tourner: function (cible) {
    cible = clamp(cible, 1, nbPages());
    this.finir();
    if (cible === state.page) return;
    const E = this.els(), avant = state.page, self = this;
    this.validerPage(cible);
    KB.effet('page');
    if (!E) return;
    if (reduit()) { E.dessus.innerHTML = this.page(cible); this.frapper(); return; }
    this.mesurer();
    if (cible > avant) {
      E.sous.innerHTML = this.page(cible);
      this.appliquer(0);
      this.jouer(1, function () { E.dessus.innerHTML = self.page(cible); self.nettoyer(); self.frapper(); });
    } else {
      E.sous.innerHTML = E.dessus.innerHTML;
      E.dessus.innerHTML = this.page(cible);
      this.appliquer(1);
      this.jouer(0, function () { self.nettoyer(); self.frapper(); });
    }
  },
  nettoyer: function () {
    const E = this.els(); if (!E) return;
    E.dessus.style.clipPath = '';
    E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none';
    E.sous.innerHTML = ''; this.t = 0;
    E.album.classList.remove('tourne');
  },
  finir: function () {
    if (!this.anim) return;
    cancelAnimationFrame(this.anim.id);
    const fin = this.anim.fin; this.anim = null; fin();
  },
  jouer: function (vers, fin) {
    const E = this.els(), de = this.t, self = this;
    const duree = 700 * Math.max(0.4, Math.abs(vers - de)), t0 = performance.now();
    E.album.classList.add('tourne');
    function pas(now) {
      const k = Math.min(1, (now - t0) / duree);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      self.appliquer(de + (vers - de) * e);
      if (k < 1) self.anim.id = requestAnimationFrame(pas);
      else { self.anim = null; fin(); }
    }
    this.anim = { id: requestAnimationFrame(pas), fin: function () { self.appliquer(vers); fin(); } };
  },
  /* La page qui se courbe : le coin bas-droit est tiré vers le point P ; la pliure est la
     médiatrice de [C, P] ; la partie arrachée se replie en miroir (le rabat, dos du papier). */
  appliquer: function (t) {
    const E = this.els(); if (!E) return;
    this.t = t;
    const W = this.dim.W, H = this.dim.H;
    if (t <= 0.002) { E.dessus.style.clipPath = ''; E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none'; return; }
    if (t >= 0.998) { E.dessus.style.clipPath = 'polygon(0 0, 0 0, 0 0)'; E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none'; return; }
    const Cx = W, Cy = H;
    const Px = W - 2 * W * t, Py = H - 0.42 * H * Math.sin(Math.PI * t) - 0.04 * H * t;
    const dx = Px - Cx, dy = Py - Cy, k = Cx * Cx + Cy * Cy - Px * Px - Py * Py;
    const f = function (x, y) { return 2 * (x * dx + y * dy) + k; };
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const garde = couper(rect, f, 1), part = couper(rect, f, -1);
    E.dessus.style.clipPath = garde.length > 2 ? poly(garde) : 'polygon(0 0, 0 0, 0 0)';
    if (part.length < 3) { E.rabatOmbre.style.display = 'none'; E.ombre.style.display = 'none'; return; }
    const len = Math.hypot(dx, dy), nx = -dx / len, ny = -dy / len;
    const ux = -ny, uy = nx, Mx = (Cx + Px) / 2, My = (Cy + Py) / 2;
    const a = 2 * ux * ux - 1, b = 2 * ux * uy, d = 2 * uy * uy - 1;
    const e = Mx - (a * Mx + b * My), g = My - (b * Mx + d * My);
    const ang = Math.atan2(nx, -ny), L = Math.abs(W * Math.sin(ang)) + Math.abs(H * Math.cos(ang));
    const Sx = W / 2 - nx * L / 2, Sy = H / 2 - ny * L / 2, df = (Mx - Sx) * nx + (My - Sy) * ny;
    const deg = (ang * 180 / Math.PI).toFixed(2);
    E.rabatOmbre.style.display = 'block'; E.ombre.style.display = 'block';
    E.rabat.style.clipPath = poly(part);
    E.rabat.style.transform = 'matrix(' + [a, b, b, d, e, g].map(function (v) { return v.toFixed(4); }).join(',') + ')';
    E.rabat.style.background = 'linear-gradient(' + deg + 'deg, #a8b3b9 ' + df.toFixed(1) + 'px, #cdd7dc ' + (df + 9).toFixed(1) + 'px, #eef3f5 ' + (df + 46).toFixed(1) + 'px, #dfe6ea ' + L.toFixed(1) + 'px)';
    E.ombre.style.clipPath = poly(part);
    const force = (0.42 * Math.sin(Math.PI * t) + 0.08).toFixed(3);
    E.ombre.style.background = 'linear-gradient(' + deg + 'deg, rgba(30,22,12,' + force + ') ' + df.toFixed(1) + 'px, rgba(30,22,12,0) ' + (df + 44).toFixed(1) + 'px)';
  },
  preparer: function (sens) {
    const E = this.els(); this.mesurer();
    E.album.classList.add('tourne');
    if (sens > 0) { E.sous.innerHTML = this.page(state.page + 1); this.appliquer(0); }
    else { E.sous.innerHTML = E.dessus.innerHTML; E.dessus.innerHTML = this.page(state.page - 1); this.appliquer(1); }
  },
  conclure: function (sens) {
    const self = this, E = this.els(), cible = state.page + sens;
    this.validerPage(cible);
    if (sens > 0) this.jouer(1, function () { E.dessus.innerHTML = self.page(cible); self.nettoyer(); self.frapper(); });
    else this.jouer(0, function () { self.nettoyer(); self.frapper(); });
  },
  annuler: function (sens) {
    const self = this, E = this.els();
    if (sens > 0) this.jouer(0, function () { self.nettoyer(); });
    else this.jouer(1, function () { E.dessus.innerHTML = E.sous.innerHTML; self.nettoyer(); self.frapper(); });
  },
  brancher: function () {
    const album = $('#album'), self = this;
    let x0 = null, y0 = 0, actif = false, sens = 0, id = null, t0 = 0;
    album.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      self.finir(); x0 = e.clientX; y0 = e.clientY; actif = false; sens = 0; id = e.pointerId; t0 = performance.now();
    });
    album.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id || x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!actif) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        sens = dx < 0 ? 1 : -1;
        if ((sens > 0 && state.page >= nbPages()) || (sens < 0 && state.page <= 1) || reduit()) { x0 = null; return; }
        actif = true; self.preparer(sens);
        try { album.setPointerCapture(id); } catch (err) { /* capture refusée : le geste continue sans */ }
      }
      const W = self.dim.W;
      self.appliquer(sens > 0 ? clamp(-dx / (W * 0.95), 0, 1) : 1 - clamp(dx / (W * 0.95), 0, 1));
      e.preventDefault();
    });
    function fin(e) {
      if (e.pointerId !== id) return;
      if (actif) {
        self.stopClic = true; setTimeout(function () { self.stopClic = false; }, 80);
        const vite = performance.now() - t0 < 280 && e.type !== 'pointercancel';
        if (sens > 0) { if (e.type !== 'pointercancel' && (self.t > 0.28 || vite)) self.conclure(1); else self.annuler(1); }
        else { if (e.type !== 'pointercancel' && (self.t < 0.72 || vite)) self.conclure(-1); else self.annuler(-1); }
      }
      x0 = null; actif = false; id = null;
    }
    album.addEventListener('pointerup', fin);
    album.addEventListener('pointercancel', fin);
    album.addEventListener('click', function (e) { if (self.stopClic) { e.preventDefault(); e.stopPropagation(); } }, true);
    album.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
};
VUES.classeur = Classeur;
