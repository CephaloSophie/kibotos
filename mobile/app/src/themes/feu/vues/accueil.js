/** Le creuset : où en est la série. */
import { AN, K, TODAY, esc, eur, icon, jour, num, pic } from '../outils.js';
import { BUT, SERIE, cards, lastArrivals, totals } from '../donnees.js';
import { butHTML } from '../objectif.js';

function crucible(pct) {
  const top = 126 - 104 * (pct / 100);
  return `<svg class="crucible" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="cr-molten" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff4dc"/><stop offset=".08" stop-color="#ffd06a"/>
        <stop offset=".45" stop-color="#ff7a1f"/><stop offset="1" stop-color="#9c1f14"/>
      </linearGradient>
      <linearGradient id="cr-iron" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#4a382e"/><stop offset=".35" stop-color="#2e231d"/><stop offset="1" stop-color="#1a1310"/>
      </linearGradient>
      <clipPath id="cr-cavity"><path d="M20 22h80l-9 104H29z"/></clipPath>
    </defs>
    <path d="M6 12h108l-4 10-10 114-6 6H26l-6-6L10 22z" fill="url(#cr-iron)" stroke="#6b5244" stroke-width="1.5"/>
    <path d="M20 22h80l-9 104H29z" fill="#0b0706"/>
    <g clip-path="url(#cr-cavity)">
      <rect x="0" y="${top.toFixed(1)}" width="120" height="140" fill="url(#cr-molten)"/>
      <rect x="0" y="${top.toFixed(1)}" width="120" height="2.5" fill="#fff4dc"/>
      <circle class="bubble b1" cx="46" cy="${(top + 30).toFixed(1)}" r="2.6" fill="#ffd06a"/>
      <circle class="bubble b2" cx="70" cy="${(top + 52).toFixed(1)}" r="1.8" fill="#fff0c2"/>
      <circle class="bubble b3" cx="58" cy="${(top + 74).toFixed(1)}" r="2.2" fill="#ffd06a"/>
    </g>
    <path d="M2 9h116v6H2z" fill="#5a4236"/>
    <path d="M2 9h116" stroke="#a08070" stroke-width="1"/>
    <g stroke="#a08070" stroke-width="1.5">
      <path d="M104 48h7M106 74h5M101 100h7"/>
    </g>
  </svg>`;
}

/** Le classeur que montre l'accueil, et le moyen d'en changer (noyau : data-kb="choisir-classeur"). */
function choixClasseur() {
  const ici = K.mesClasseurs.find((x) => x.courant) || K.mesClasseurs[0];
  return `<button type="button" class="classeur-affiche btn-iron ch" data-kb="choisir-classeur" aria-haspopup="dialog">
      <span class="ca-dos" aria-hidden="true" style="background:${ici.fond};color:${ici.couverture.ink}">${esc(SERIE.code)}</span>
      <span class="ca-txt"><small>Classeur affiché${SERIE.accueil === K.niveau ? ' · celui de l’accueil' : ''}</small><b>${esc(K.niveauTitre)}</b></span>
      <span class="ca-go">Changer${icon('i-suiv')}</span></button>`;
}

export function viewAccueil() {
  const t = totals();
  const but = BUT.actif();
  const choixBut = butHTML(false);
  const owned = cards.filter((c) => c.qty > 0);
  const cher = owned.reduce((a, b) => (!a || b.price > a.price ? b : a), null);
  const rep = owned.reduce((a, b) => (!a || b.qty > a.qty ? b : a), null);
  const der = lastArrivals()[0];
  const hist = [0, 0, 0, 0, 0, 0, 0];
  owned.forEach((c) => { hist[Math.min(c.qty, 7) - 1]++; });
  const max = Math.max(...hist);
  const piece = (c, k, v) => `<a class="piece" href="#/carte/${c.index}">
      <span class="piece-k">${k}</span>
      <span class="piece-img">${pic(c)}</span>
      <span class="piece-n">${esc(c.name)}</span>
      <span class="piece-v">${v}</span>
    </a>`;
  return `<section class="screen accueil">
    <header class="mast">
      <h1 class="wordmark">Kibôtos</h1>
      <p class="mast-sub"><span>Forge de collection</span><span>${jour(TODAY)} ${AN}</span></p>
    </header>
    ${choixClasseur()}

    <section class="creuset" aria-labelledby="cr-t">
      <div class="creuset-tete"><h2 id="cr-t" class="kicker">Le creuset${choixBut ? '' : ` · ${esc(SERIE.name)}`}</h2>${choixBut}</div>
      <div class="creuset-body">
        ${crucible(but.pct)}
        <div class="creuset-read">
          <p class="creuset-pct"><span class="hot-num">${Math.floor(but.pct)}</span><span class="creuset-unit">%</span></p>
          <p class="creuset-frac"><b>${num(but.owned)} / ${num(but.total)}</b> ${but.total > but.cartes ? 'cartes et tirages' : 'cartes différentes'}</p>
          <p class="creuset-note">${but.manque ? `Encore ${num(but.manque)} à trouver.` : 'Il ne manque plus rien.'}</p>
        </div>
      </div>
    </section>

    <section class="lingots" aria-label="Les compteurs">
      <div class="lingot"><b>${num(t.qty)}</b><span>exemplaires</span><small>doublons compris</small></div>
      <div class="lingot"><b>${num(t.dupCards)}</b><span>cartes en double</span><small>${t.singles} en un seul exemplaire</small></div>
      <div class="lingot"><b>${num(t.extra)}</b><span>exemplaires en trop</span><small>au-delà du premier</small></div>
      <div class="lingot lingot--froid"><b>${num(but.manque)}</b><span>${but.cle ? 'à trouver' : 'manquantes'}</span><small>${but.cle ? `pour « ${esc(but.nom)} »` : `sur ${t.catalogue} au catalogue`}</small></div>
      <div class="lingot lingot--or"><span>valeur</span><b>${eur(t.value)}</b><small>catalogue entier : ${eur(t.catalogValue)}</small></div>
    </section>

    ${cher ? `<section class="pieces" aria-labelledby="pc-t">
      <h2 id="pc-t" class="sec-t">Pièces de la forge</h2>
      <div class="pieces-row">
        ${piece(cher, 'la plus chère', eur(cher.price))}
        ${piece(rep, 'la plus répétée', `×${rep.qty}`)}
        ${piece(der, 'la dernière arrivée', jour(der.lastAt))}
      </div>
    </section>` : ''}

    <section class="chaleur" aria-labelledby="ch-t">
      <h2 id="ch-t" class="sec-t">Par nombre d’exemplaires</h2>
      <p class="sec-sub">Combien de cartes sont détenues 1, 2… 7 fois.</p>
      <div class="bars" role="img" aria-label="${hist.map((v, i) => `${v} cartes détenues ${i + 1} fois`).join(', ')}">
        ${hist.map((v, i) => `<div class="col"><span class="bar-v">${v}</span><span class="bar-b" style="--h:${(v / max).toFixed(3)}"></span><span class="bar-l">×${i + 1}${i === 6 ? '+' : ''}</span></div>`).join('')}
      </div>
    </section>
  </section>`;
}
