/* Kibôtos mobile — la pose du classeur : téléphone couché, deux pages ; debout, une page.
   Chargé avec le thème. Trois façons, au choix du collectionneur (Réglages, ou l'icône du classeur) :
     auto   : l'affichage suit le téléphone ;
     couche : toujours deux pages, même quand la rotation du téléphone est verrouillée ;
     debout : toujours une page.
   Comme sur une vidéo, l'icône passe à l'autre pose. Elle tient jusqu'à ce que le téléphone soit
   vraiment tourné dans ce sens : ensuite, l'affichage suit de nouveau la main. */
(function () {
  'use strict';
  var KB = window.KB, CLE = 'kb.livre.pose';
  var Poseur = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.KbPose;
  var forcee = null, enMain = null, ecouteurs = [], suit = false, sansVerrou = false;
  var tactile = window.matchMedia('(pointer: coarse)').matches;

  function lire() { try { return localStorage.getItem(CLE) || 'auto'; } catch (e) { return 'auto'; } }
  function ecranCouche() {
    // Le clavier ouvert réduit la hauteur de la page : au doigt, seul l'écran dit comment le téléphone est tenu.
    if (tactile && screen.orientation && screen.orientation.type) return screen.orientation.type.indexOf('landscape') === 0;
    return window.innerWidth > window.innerHeight;
  }
  /** La pose demandée, s'il y en a une : celle de l'icône d'abord, puis celle des Réglages. */
  function voulue() { return forcee || (lire() === 'auto' ? null : lire()); }
  function couche() { return voulue() ? voulue() === 'couche' : ecranCouche(); }
  /** L'écran ne se tourne pas sur demande (navigateur sans verrou) : le classeur se tourne lui-même, de tant de degrés. */
  function aTourner() {
    if (!sansVerrou || !voulue() || (voulue() === 'couche') === ecranCouche()) return 0;
    return voulue() === 'couche' ? 90 : -90;
  }
  /** Un point de l'écran, dans le repère du classeur tourné. */
  function point(x, y) {
    var a = aTourner();
    return a === 90 ? { x: y, y: window.innerWidth - x } : a === -90 ? { x: window.innerHeight - y, y: x } : { x: x, y: y };
  }

  function tourne(L, H) { return aTourner() === 90 ? 'translateX(' + H + 'px) rotate(90deg)' : 'translateY(' + L + 'px) rotate(-90deg)'; }

  function dire() { ecouteurs.forEach(function (fn) { fn(); }); }

  /** Demande l'orientation à Android, ou au navigateur ; ce qui n'est pas permis se fait par `aTourner`. */
  function appliquer() {
    var v = voulue();
    if (Poseur) { Poseur.fixer({ pose: v || 'auto' }).catch(function () {}).then(dire); return; }
    var o = screen.orientation;
    if (!v) { sansVerrou = false; liberer(); dire(); return; }
    var racine = document.documentElement;
    var plein = document.fullscreenElement || !racine.requestFullscreen ? Promise.resolve() : racine.requestFullscreen();
    Promise.resolve(plein).then(function () {
      if (!o || !o.lock) throw new Error('sans verrou');
      return o.lock(v === 'couche' ? 'landscape' : 'portrait');
    }).then(function () { sansVerrou = false; }, function () { sansVerrou = tactile; }).then(dire);
  }
  function liberer() {
    var o = screen.orientation;
    if (o && o.unlock) try { o.unlock(); } catch (e) { /* rien n'était verrouillé */ }
  }

  /** L'icône : l'autre pose, tout de suite. */
  function basculer() {
    var vers = couche() ? 'debout' : 'couche';
    // Revenir à la pose où l'on tient le téléphone, c'est rendre la main au téléphone.
    forcee = lire() === 'auto' && (enMain || (ecranCouche() ? 'couche' : 'debout')) === vers ? null : vers;
    appliquer();
  }

  /* — Comment le téléphone est tenu, même quand sa rotation est verrouillée : la pesanteur le dit. — */
  var vue = null, depuis = 0;
  function peser(e) {
    var g = e.accelerationIncludingGravity;
    if (!g || g.x === null) return;
    var x = Math.abs(g.x), y = Math.abs(g.y), pose = x > 6.5 && y < 5 ? 'couche' : y > 6.5 && x < 5 ? 'debout' : null;
    if (pose !== vue) { vue = pose; depuis = e.timeStamp; return; }
    // Une demi-seconde dans la même pose : un geste au passage ne compte pas.
    if (!pose || pose === enMain || e.timeStamp - depuis < 500) return;
    enMain = pose;
    if (forcee === pose) { forcee = null; appliquer(); return; }
    dire();
  }

  function suivre(oui) {
    if (oui === suit) return;
    suit = oui;
    window[oui ? 'addEventListener' : 'removeEventListener']('devicemotion', peser);
    if (oui) return;
    enMain = null;
    vue = null;
    if (forcee || lire() !== 'auto') {
      forcee = null;
      // Le reste de l'application suit toujours le téléphone.
      sansVerrou = false;
      if (Poseur) Poseur.fixer({ pose: 'auto' }).catch(function () {});
      else liberer();
    }
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  }

  window.addEventListener('resize', dire);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', dire);

  KB.pose = {
    couche: couche,
    ecranCouche: ecranCouche,
    aTourner: aTourner,
    point: point,
    /** La transformation qui met debout, ou couche, un cadre de L × H posé dans le coin. */
    tourne: tourne,
    basculer: basculer,
    /** À l'ouverture : la pose des Réglages, ou celle que l'icône demande. */
    commencer: function (pose) {
      if (pose && pose !== (couche() ? 'couche' : 'debout')) forcee = pose;
      if (voulue()) appliquer();
    },
    suivre: suivre,
    /** Le téléphone est tenu dans l'autre sens que l'affichage : l'icône le propose. */
    invite: function () { return !!enMain && enMain !== (couche() ? 'couche' : 'debout'); },
    preference: lire,
    preferer: function (v) { try { localStorage.setItem(CLE, v); } catch (e) { /* mode privé */ } forcee = null; },
    quandChange: function (fn) { ecouteurs.push(fn); }
  };

  /* ───────── S'ouvrir tout seul ─────────
     Sur un classeur, coucher le téléphone ouvre le grand classeur ; le redresser rend celui du thème.
     Fermé d'un geste, il ne se rouvre qu'une fois le téléphone redressé, ou au prochain classeur ouvert. */
  var refuse = false;
  function veiller() {
    if (!/^#\/classeur(\/|$|\?)/.test(location.hash)) { refuse = false; return; }
    if (lire() === 'auto' && !ecranCouche()) refuse = false;
    if (tactile && !refuse && window.KIBOTOS && KB.livre && !KB.livre.ouvert() && couche()) KB.livre.ouvrir({ seul: true });
  }
  KB.pose.ferme = function () { refuse = lire() !== 'auto' || ecranCouche(); };
  ecouteurs.push(veiller);
  window.addEventListener('hashchange', veiller);
  window.addEventListener('kb-theme-pret', function () {
    var avant = null;
    try { avant = JSON.parse(sessionStorage.getItem('kb.livre')); } catch (e) { /* rien à rouvrir */ }
    if (avant && /^#\/classeur/.test(location.hash)) KB.livre.ouvrir(avant);
    else veiller();
  });
})();
