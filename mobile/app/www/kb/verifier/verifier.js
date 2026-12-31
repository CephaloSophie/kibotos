/* Kibôtos mobile — « Vérifier » : je vise une carte, on me dit si je l'ai, en combien d'exemplaires et
   où elle est. Rien n'est ajouté, rien n'est compté, rien à confirmer : la réponse s'affiche en grand
   sous le viseur, qui attend déjà la carte suivante. Le viseur est celui de kb/lecteur.js ; ce
   fichier tient le panneau du bas. Vert : je l'ai ; rose : je la cherche ; blanc : ni l'un ni l'autre. */
(function () {
  'use strict';
  var KB = window.KB, esc = KB.esc;

  var STYLE = [
    '.viseur{--la:#4ade80;--manque:#ff8ac4;--hors:#e8ebf2}',
    '.viseur[data-etat="la"]{--c:var(--la)}.viseur[data-etat="manque"]{--c:var(--manque)}.viseur[data-etat="hors"]{--c:var(--hors)}',
    '.viseur[data-etat="la"] .cadre,.viseur[data-etat="manque"] .cadre,.viseur[data-etat="hors"] .cadre{box-shadow:0 0 0 100vmax rgba(4,6,10,.5),0 0 0 5px var(--c),0 0 40px 6px color-mix(in srgb,var(--c) 55%,transparent)}',
    '.viseur[data-mode="verifier"] .cadre{top:calc(var(--haut) + 40%);height:min(41svh,calc(74vw * 88 / 63))}',
    '.viseur[data-mode="verifier"] .pastille{top:calc(var(--haut) + 40% + min(41svh,calc(74vw * 88 / 63)) * .44 + 9px)}',
    '.viseur[data-mode="verifier"] .plateau,.viseur[data-mode="verifier"] .scans{display:none}',
    '.panneau{position:absolute;left:0;right:0;bottom:0;z-index:3;display:grid;gap:8px;padding:12px 12px var(--bas);background:#10131b;color:#fff;border-radius:max(14px,var(--r)) max(14px,var(--r)) 0 0;box-shadow:0 -4px 0 var(--ton,#3a4152),0 -14px 34px -10px rgba(0,0,0,.6);transition:box-shadow .2s}',
    '.panneau[data-ton="la"]{--ton:var(--la)}.panneau[data-ton="manque"]{--ton:var(--manque)}.panneau[data-ton="hors"]{--ton:var(--hors)}',
    '.reponse{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;min-height:104px;animation:reponse .32s cubic-bezier(.2,.9,.3,1.2)}',
    '@keyframes reponse{from{opacity:0;transform:translateY(16px)}}',
    '.reponse>img{width:72px;aspect-ratio:63/88;object-fit:contain;border-radius:5px;background:#0006}',
    '.reponse h2{margin:0;font-size:18px;font-weight:var(--lecteur-graisse,800);line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.reponse p{margin:3px 0 0;font-size:13px;font-weight:600;line-height:1.25;color:#c3c9d6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.reponse .ou{color:#fff}',
    '.jetons{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}',
    '.jetons span{padding:2px 8px;border-radius:99px;background:#2a3040;font-size:12px;font-weight:700;white-space:nowrap}',
    '.jetons .a-trouver{background:var(--manque);color:#2b0718}.jetons .en-trop{background:#fff;color:#10131b}.jetons .a-comparer{background:var(--att);color:#2b1700}',
    '.combien{display:grid;justify-items:center;gap:2px;min-width:66px;max-width:96px;text-align:center}',
    '.combien b{font:var(--lecteur-graisse,900) 44px/1 var(--lecteur-police,"KB Inter",system-ui,sans-serif);color:var(--ton);font-variant-numeric:tabular-nums}',
    '.combien svg{width:42px;height:42px;color:var(--ton)}',
    '.combien small{font-size:12px;font-weight:700;line-height:1.15}',
    '.attente{display:grid;align-content:center;justify-items:center;gap:4px;min-height:104px;text-align:center;font-size:16px;font-weight:700}',
    '.attente small{font-size:13px;font-weight:600;color:#c3c9d6}',
    '.choix{display:grid;gap:6px;min-height:104px}',
    '.choix p{margin:0;font-size:14px;font-weight:700}',
    '.choix div{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}',
    '.choix button{flex:none;width:74px;padding:0;display:grid;gap:3px;justify-items:center;font-size:11px;font-weight:700;line-height:1.1}',
    '.choix img{width:58px;aspect-ratio:63/88;object-fit:contain;border-radius:4px;background:#0006}',
    '.pied{display:flex;align-items:center;gap:8px}',
    '.pied .suite{flex:1;min-width:0;display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;padding:6px 2px 2px}.pied .suite::-webkit-scrollbar,.choix div::-webkit-scrollbar{display:none}',
    '.pied .suite button{position:relative;flex:none;width:44px;height:44px;border-radius:7px;padding:0;box-shadow:inset 0 0 0 2px var(--ton);background:#0006 center 22%/118% no-repeat}',
    '.pied .suite i{position:absolute;right:-3px;top:-6px;min-width:22px;padding:0 5px;border-radius:99px;background:var(--ton);color:#10131b;font:800 12px/20px system-ui,sans-serif}',
    '.pied .suite [data-ton="la"]{--ton:var(--la)}.pied .suite [data-ton="manque"]{--ton:var(--manque)}.pied .suite [data-ton="hors"]{--ton:var(--hors)}',
    '.geste-bas{flex:none;min-height:44px;padding:0 14px;border-radius:99px;background:#2a3040;font-size:14px;font-weight:700;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}',
    '.geste-bas svg{width:20px;height:20px}.geste-bas--plein{background:#fff;color:#10131b}',
    '@media (max-height:500px) and (orientation:landscape){.viseur[data-mode="verifier"] .cadre{left:30%;top:56%;height:74svh}.viseur[data-mode="verifier"] .serie{display:none}.viseur[data-mode="verifier"] .pastille{left:30%;top:auto;bottom:6px}.panneau{left:auto;width:min(380px,46%);top:0;align-content:center;border-radius:0;box-shadow:-4px 0 0 var(--ton,#3a4152)}.viseur[data-mode="verifier"] .haut{right:min(380px,46%)}}',
    '@media (prefers-reduced-motion:reduce){.reponse{animation:none}}'
  ].join('');

  var CIBLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4"/></svg>';
  var ABSENTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2" stroke-dasharray="3 2.6"/><path d="M9 12h6"/></svg>';
  var ECHANGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14M14.5 4.5 18 8l-3.5 3.5M20 16H6M9.5 12.5 6 16l3.5 3.5"/></svg>';
  var CLAVIER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>';

  function s(n, mot, pluriel) { return n + ' ' + (n > 1 ? pluriel || mot + 's' : mot); }

  /** Ce qu'une carte de mes séries a à dire : le ton, le chiffre, les mots. */
  function reponseDe(c) {
    var tenus = Object.keys(c.held || {}), jetons = tenus.length ? tenus.map(function (v) { return { t: v.split(' (')[0] + ' ×' + c.held[v] }; }) : [];
    (c.printings || []).forEach(function (v) { if (c.qty) jetons.push({ t: v.split(' (')[0] + ' à trouver', k: 'a-trouver' }); });
    if (c.qty && c.wanted > (c.printings || []).length) jetons.push({ t: 'encore ' + c.wanted + ' pour vos classeurs', k: 'a-trouver' });
    if (c.spare) jetons.push({ t: c.spare + ' à échanger', k: 'en-trop' });
    return {
      ton: c.qty ? 'la' : c.wanted ? 'manque' : 'hors',
      chiffre: c.qty ? '×' + c.qty : null,
      mot: c.qty ? 'Vous l’avez' : c.wanted ? 'Il vous la manque' : 'Vous ne l’avez pas',
      jetons: jetons, ou: c.pocket ? window.KBMonde.texteLieu(c) : 'Hors de votre objectif' + (c.serie.place ? ' · ' + c.serie.place : '')
    };
  }
  /** Une carte trouvée au catalogue, d'une série que je ne suis pas (réponse de /cards/identify). */
  function inconnue(r) {
    return { id: 'x' + r.card.id, name: r.card.name, number: r.card.number, image: KB.urlImage(r.card.image), qty: r.card.qty, ailleurs: true, serie: { titre: r.series.name, id: String(r.series.id) } };
  }

  /** `api` : { ouvrirCarnet(), echanger(carte), choisie(carte) }. */
  window.KBVerifier = function (ui, api) {
    var style = document.createElement('style');
    style.textContent = STYLE;
    ui.ombre.insertBefore(style, ui.viseur);
    var racine = KB.el('<section class="panneau" aria-label="Réponse"><div class="zone" aria-live="polite"></div>' +
      '<div class="pied"><button type="button" class="geste-bas" data-act="carnet">' + CLAVIER + 'Chercher</button><div class="suite" aria-label="Cartes vérifiées"></div>' +
      '<button type="button" class="geste-bas geste-bas--plein" data-act="echanger" hidden>' + ECHANGE + 'Échanger</button></div></section>');
    ui.viseur.appendChild(racine);
    var zone = racine.querySelector('.zone'), suite = racine.querySelector('.suite'), vues = [], montree = null, etatCarnet = '';

    function attendre() {
      montree = null;
      racine.removeAttribute('data-ton');
      zone.innerHTML = '<div class="attente"><span>L’avez-vous ?</span><small>' + esc(etatCarnet) + '</small></div>';
      racine.querySelector('[data-act="echanger"]').hidden = true;
    }

    /** Affiche une carte ; rend son ton, pour la couleur du cadre. */
    function montrer(c, doute) {
      var r = c.ailleurs ? { ton: c.qty ? 'la' : 'hors', chiffre: c.qty ? '×' + c.qty : null, mot: c.qty ? 'Vous l’avez' : 'Vous ne l’avez pas', jetons: [], ou: 'Série que vous ne suivez pas' } : reponseDe(c);
      if (doute) r.jetons.unshift({ t: 'Numéro seul lu : comparez l’image', k: 'a-comparer' });
      montree = c;
      racine.dataset.ton = r.ton;
      zone.innerHTML = '<div class="reponse"><img alt="" src="' + esc(c.image) + '"><div><h2>' + esc(c.name) + '</h2><p>' + esc(c.number) + ' · ' + esc(c.serie.titre) + '</p>' +
        '<p class="ou">' + esc(r.ou) + '</p>' + (r.jetons.length ? '<div class="jetons">' + r.jetons.map(function (j) { return '<span' + (j.k ? ' class="' + j.k + '"' : '') + '>' + esc(j.t) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="combien">' + (r.chiffre ? '<b>' + r.chiffre + '</b>' : r.ton === 'manque' ? CIBLE : ABSENTE) + '<small>' + r.mot + '</small></div></div>';
      racine.querySelector('[data-act="echanger"]').hidden = !!c.ailleurs || !(c.spare || c.wanted);
      return r.ton;
    }

    /** Une carte vient d'être lue. Vibrer dit la réponse sans regarder : une fois, je l'ai ; deux, je la cherche. */
    function repondre(c, doute) {
      var ton = montrer(c, doute);
      KB.effet(ton === 'manque' ? 'lot' : 'prise');
      KB.vibrer(ton === 'manque' ? [45, 90, 45] : ton === 'la' ? 40 : 15);
      vues = [{ c: c, ton: ton, doute: doute }].concat(vues.filter(function (v) { return v.c.id !== c.id; })).slice(0, 60);
      suite.innerHTML = vues.map(function (v, i) {
        return '<button type="button" data-vue="' + i + '" data-ton="' + v.ton + '" style="background-image:url(&quot;' + esc(v.c.image) + '&quot;)" aria-label="' + esc(v.c.name + ', ' + (v.c.qty ? s(v.c.qty, 'exemplaire') : 'vous ne l’avez pas')) + '"><i>' + (v.c.qty || '–') + '</i></button>';
      }).join('');
      suite.scrollLeft = 0;
      return ton;
    }

    /** Deux séries portent cette carte, ou presque : c'est l'œil qui choisit. */
    function proposer(cartes) {
      montree = null;
      racine.removeAttribute('data-ton');
      racine.querySelector('[data-act="echanger"]').hidden = true;
      zone.innerHTML = '<div class="choix"><p>Laquelle est-ce ?</p><div>' + cartes.map(function (c, i) {
        return '<button type="button" data-choix="' + i + '"><img alt="" src="' + esc(c.image) + '"><span>' + esc(c.number + ' ' + (c.serie.code || '')) + '</span></button>';
      }).join('') + '</div></div>';
      zone.kbChoix = cartes;
      KB.vibrer(20);
    }

    racine.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.choix) api.choisie(zone.kbChoix[Number(b.dataset.choix)]);
      else if (b.dataset.vue) { var v = vues[Number(b.dataset.vue)]; montrer(v.c, v.doute); }
      else if (b.dataset.act === 'carnet') api.ouvrirCarnet();
      else if (b.dataset.act === 'echanger' && montree) api.echanger(montree);
    });

    return {
      racine: racine, attendre: attendre, repondre: repondre, proposer: proposer, inconnue: inconnue,
      /** Ce que vaut la réponse : à jour, en cours de chargement, ou gardée d'une autre fois. */
      dire: function (texte) { etatCarnet = texte; var p = zone.querySelector('.attente small'); if (p) p.textContent = texte; },
      montree: function () { return montree; }, vues: function () { return vues; }
    };
  };
})();
