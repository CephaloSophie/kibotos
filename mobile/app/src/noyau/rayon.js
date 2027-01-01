/** Le rayon de livres : le livre du milieu, le défilement, les touches. */
import { fmtNb } from './format.js';
import { bibliotheque } from './bibliotheque.js';
import { el } from './systeme.js';
import { sons } from './sons.js';

/**
 * Un rayon de livres qui défile à l'horizontale. Le thème donne un conteneur défilant dont
 * chaque enfant [data-kb-livre="<cle>"] occupe une largeur FIXE ; le noyau écrit sur chacun,
 * image par image, sa distance au centre :
 *   --d : …-2, -1, 0, 1, 2… en largeurs de livre (0 = au centre, continue pendant le geste)
 *   --a : la même en valeur absolue, bornée à 1 (0 au centre, 1 dès le voisin)
 * et la classe est-centre sur celui du milieu. Tout l'effet s'écrit alors en CSS, avec des
 * transform : jamais une largeur, qui déplacerait le défilement lui-même.
 * Toucher un livre de côté l'amène au centre ; toucher celui du centre suit son data-kb.
 * options : { centre(cle, element) } quand le livre du milieu change ; { memoire } si deux
 * rayons doivent retenir chacun leur place. Rend { aller, maj, estCentre }.
 */
const MARGE_RAYON = 8;
export function rayon(conteneur, options) {
  options = options || {};
  let livres = [], mesures = [], courant = -1, attente = false, bouge = false, repos = null, largeur = 0;
  const cle = 'kb.rayon' + (options.memoire ? '.' + options.memoire : '');
  // offsetLeft se mesure depuis l'ancêtre positionné : ce doit être le rayon.
  if (getComputedStyle(conteneur).position === 'static') conteneur.style.position = 'relative';
  const doux = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const outils = {
    /** Amène un livre au centre : son élément, sa cle, ou +1 / -1 pour le voisin. */
    aller: function (qui, comment) {
      const i = typeof qui === 'number' ? courant + qui : livres.findIndex(function (l) { return l === qui || l.getAttribute('data-kb-livre') === qui; });
      placer(Math.max(0, Math.min(livres.length - 1, i)), comment);
    },
    estCentre: function (l) { return livres[courant] === l; },
    /** Après avoir redessiné les livres : on reprend celui d'avant, sinon le classeur affiché, sinon le premier. */
    maj: function () {
      let avant = null;
      const K = window.KIBOTOS;
      try { avant = sessionStorage.getItem(cle); } catch (e) { /* sans mémoire */ }
      courant = -1;
      mesurer();
      suite();
      const chercher = function (k) { return livres.findIndex(function (l) { return l.getAttribute('data-kb-livre') === k; }); };
      let i = chercher(avant);
      if (i < 0 && K) i = chercher(K.currentSeriesId + ':' + K.niveau);
      placer(Math.max(0, i), 'auto');
      peindre();
    }
  };
  function mesurer() {
    livres = [].slice.call(conteneur.querySelectorAll('[data-kb-livre]'));
    mesures = livres.map(function (l) { l.kbRayon = outils; return { x: l.offsetLeft + l.offsetWidth / 2, l: l.offsetWidth }; });
  }
  function peindre() {
    attente = false;
    if (!livres.length || !conteneur.isConnected) return;
    const milieu = conteneur.scrollLeft + conteneur.clientWidth / 2;
    let proche = 0, ecart = Infinity;
    mesures.forEach(function (m, i) { const e = Math.abs(m.x - milieu); if (e < ecart) { ecart = e; proche = i; } });
    // Mille classeurs : seuls ceux qui se voient, et ceux qui viennent de sortir, sont repeints.
    let de = Math.max(0, Math.min(proche, Math.max(0, courant)) - MARGE_RAYON), a = Math.min(livres.length - 1, Math.max(proche, courant) + MARGE_RAYON);
    if (courant < 0) { de = 0; a = livres.length - 1; }
    for (let i = de; i <= a; i += 1) {
      const d = Math.max(-MARGE_RAYON, Math.min(MARGE_RAYON, (mesures[i].x - milieu) / (mesures[i].l || 1)));
      livres[i].style.setProperty('--d', d.toFixed(3));
      livres[i].style.setProperty('--a', Math.min(1, Math.abs(d)).toFixed(3));
    }
    if (proche === courant) return;
    if (livres[courant]) livres[courant].classList.remove('est-centre');
    const premier = courant < 0;
    courant = proche;
    livres[proche].classList.add('est-centre');
    try { sessionStorage.setItem(cle, livres[proche].getAttribute('data-kb-livre')); } catch (e) { /* sans mémoire */ }
    // Un cran sous le doigt, sans bruit.
    if (!premier && bouge) sons.secouer(5);
    if (options.centre) options.centre(livres[proche].getAttribute('data-kb-livre'), livres[proche]);
  }
  function demander() { if (!attente) { attente = true; requestAnimationFrame(peindre); } }
  function placer(i, comment) {
    if (!mesures[i]) return;
    conteneur.scrollTo({ left: mesures[i].x - conteneur.clientWidth / 2, behavior: comment || doux });
  }
  /** Après le dernier livre, ceux que le rayon ne montre pas : dans sa marge, donc sans déplacer personne. */
  function suite() {
    let b = conteneur.querySelector('.kb-suite');
    const fin = mesures[mesures.length - 1];
    if (b) b.remove();
    if (!fin || !bibliotheque.caches) return;
    b = el('<button type="button" class="kb-suite" data-kb="tous-les-classeurs" aria-label="Voir tous les classeurs : encore ' + bibliotheque.caches + '" style="position:absolute;z-index:3;top:50%;left:' + (fin.x + fin.l / 2 + 10) + 'px;' +
      'width:76px;height:76px;margin-top:-38px;border:0;border-radius:50%;background:#14161de6;color:#fff;font:700 13px/1.15 system-ui,sans-serif"><b style="display:block;font-size:17px">+' + fmtNb.format(bibliotheque.caches) + '</b>Tout voir</button>');
    conteneur.appendChild(b);
  }
  conteneur.addEventListener('scroll', function () { demander(); }, { passive: true });
  // Un cran se sent sous le doigt, pas quand le rayon se place tout seul.
  // Rien ne reste accroché à la fenêtre : les thèmes redessinent l'étagère à chaque visite.
  const relacher = function () { clearTimeout(repos); repos = setTimeout(function () { bouge = false; }, 1500); };
  conteneur.addEventListener('pointerdown', function () {
    bouge = true; clearTimeout(repos);
    window.addEventListener('pointerup', relacher, { passive: true, once: true });
  }, { passive: true });
  conteneur.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    outils.aller(e.key === 'ArrowRight' ? 1 : -1);
  });
  conteneur.addEventListener('focusin', function (e) {
    const l = e.target.closest('[data-kb-livre]');
    // Au clavier seulement : au doigt, le toucher décide lui-même (voir le gestionnaire de data-kb).
    if (l && !bouge && !outils.estCentre(l)) outils.aller(l, 'auto');
  });
  if (window.ResizeObserver) {
    new ResizeObserver(function (tailles, observateur) {
      if (!conteneur.isConnected) { observateur.disconnect(); return; }
      // La largeur seule : le clavier du téléphone change la hauteur, pas la place des livres.
      if (!conteneur.clientWidth || conteneur.clientWidth === largeur) return;
      largeur = conteneur.clientWidth;
      outils.maj();
    }).observe(conteneur);
  } else outils.maj();
  return outils;
}
