/** La fiche d'une carte. */
import { esc, eur, icon, jour, pic } from '../outils.js';
import { BUT, FAVS, byIndex } from '../donnees.js';

/** Chaque tirage dans son moule : coulé s'il est à moi, froid s'il manque à l'objectif. */
function tiragesHTML(c) {
  const ts = BUT.tirages(c);
  if (!ts.length) return '';
  const etat = (t) => (t.n ? `×${t.n}` : t.manque ? 'à trouver' : 'aucun');
  return `<button type="button" class="tirages" data-kb="tirages:${c.index}" aria-haspopup="dialog" aria-label="Tirages : ${esc(ts.map((t) => `${t.nom} ${etat(t)}`).join(', '))}. Modifier">
    ${ts.map((t) => `<span class="moule${t.n ? ' is-coule' : t.manque ? ' is-froid' : ''}"><b>${esc(t.nom)}</b><i>${etat(t)}</i></span>`).join('')}</button>`;
}

export function viewCarte(r) {
  const c = byIndex.get(+r.arg);
  const own = c.qty > 0;
  // Au bout de l'objectif (ou de la série), la flèche laisse sa place vide : la carte ne bouge pas.
  const fleche = (sens, code, mot, ic) => {
    const v = BUT.voisine(c, sens);
    return v ? `<a class="fiche-nav ch" href="#/carte/${v.index}" data-kb-carte="${code}" aria-label="Carte ${mot}, n° ${v.index}">${icon(ic)}</a>` : '<span></span>';
  };
  const fav0 = FAVS[0];
  const isFav = !!fav0 && c.favorites.includes(fav0.id);
  const pips = own ? `<span class="pips" aria-hidden="true">${'<i></i>'.repeat(Math.min(c.qty, 10))}</span>` : '';
  return `<section class="screen fiche">
    <header class="fiche-top">
      <a class="back ch" href="${KB.retourFiche().hash}" data-kb="retour">${icon('i-retour')}<span>${esc(KB.retourFiche().libelle)}</span></a>
      <span class="fiche-no">${esc(c.number)}</span>
    </header>
    <div class="enclume">
      ${fleche(-1, 'precedente', 'précédente', 'i-prec')}
      <figure class="fiche-fig${own ? '' : ' is-missing'}">
        ${pic(c, { alt: `${c.name}, carte n° ${c.number}` })}
        ${own ? (c.qty > 1 ? `<span class="qty qty--big">×${c.qty}</span>` : '') : '<figcaption class="fiche-cold">Manquante</figcaption>'}
      </figure>
      ${fleche(1, 'suivante', 'suivante', 'i-suiv')}
      <svg class="anvil" viewBox="0 0 320 64" aria-hidden="true" focusable="false">
        <defs><linearGradient id="anv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5e4e"/><stop offset=".2" stop-color="#4a382e"/><stop offset="1" stop-color="#1d1512"/></linearGradient></defs>
        <path d="M18 8h210l74 8-64 12h-26l-16 16 22 18H104l22-18-16-16H50L18 18z" fill="url(#anv)" stroke="#8a6c5b" stroke-width="1.2"/>
        <path d="M18 8h210l74 8" fill="none" stroke="#ff9a2e" stroke-width="2" opacity=".85"/>
      </svg>
    </div>
    <h1 class="fiche-name">${esc(c.name)}</h1>
    <div class="fiche-actions">
      <button type="button" class="btn-molten ch" data-act="add-one" data-i="${c.index}">${icon('i-marteau')}<span>Ajouter un exemplaire</span></button>
      <button type="button" class="btn-iron ch${isFav ? ' is-on' : ''}" data-act="fav" data-i="${c.index}" aria-pressed="${isFav}">${icon('i-favori')}<span>Favori</span></button>
    </div>
    ${(c.qtyTotale || c.qty) ? `<div class="fiche-actions"><button type="button" class="btn-iron ch ceder" data-kb="ceder:${c.index}" aria-haspopup="dialog">${icon('i-echanges')}<span>Échanger, donner, vendre…</span></button></div>` : ''}
    ${tiragesHTML(c)}
    <dl class="fiche-facts">
      <div><dt>Numéro</dt><dd class="dd-num">${esc(c.number)}</dd></div>
      <div><dt>Rareté</dt><dd>${esc(c.rarity)}</dd></div>
      <div><dt>Illustrateur</dt><dd>${esc(c.illustrator)}</dd></div>
      <div><dt>Valeur</dt><dd>${eur(c.price)}${c.qty > 1 ? `<small> · ${eur(c.price * c.qty)} les ${c.qty}</small>` : ''}</dd></div>
      <div><dt>Exemplaires</dt><dd>${own ? `${pips}<b>×${c.qty}</b>${c.qty > 1 ? `<small> · ${c.qty - 1} en trop</small>` : '<small> · un seul</small>'}` : '<span class="cold-txt">aucun — empreinte froide</span>'}</dd></div>
      <div><dt>Arrivée</dt><dd>${own ? (c.firstAt === c.lastAt ? jour(c.firstAt) : `${jour(c.firstAt)}, puis ${jour(c.lastAt)}`) : '—'}</dd></div>
    </dl>
    <section class="fiche-favs" aria-labelledby="fv-t">
      <h2 id="fv-t" class="pyro-t">Listes de favoris</h2>
      <div class="chips">${FAVS.map((f) => {
        const on = c.favorites.includes(f.id);
        return `<button type="button" class="chip ch${on ? ' is-on' : ''}" data-act="fav-list" data-i="${c.index}" data-id="${f.id}" aria-pressed="${on}">${icon(on ? 'i-check' : 'i-plus')}<span>${esc(f.name)}</span></button>`;
      }).join('')}</div>
    </section>
  </section>`;
}
