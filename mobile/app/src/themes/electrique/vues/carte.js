/** La fiche d'une carte. */
import { esc, eur, icon, pad } from '../outils.js';
import { FAVS, FAV_MAIN, S, byIdx, src } from '../donnees.js';

export function vCarte(i) {
  const c = byIdx.get(i);
  const prev = KB.objectifs.voisine(c, -1), next = KB.objectifs.voisine(c, 1);
  const tirages = KB.objectifs.tirages(c);
  const isFav = c.favorites.includes(FAV_MAIN.id);
  const favs = FAVS.filter((f) => c.favorites.includes(f.id));
  let pips = '';
  // Dix diodes au plus : le nombre écrit à côté dit le reste (×180).
  const nP = Math.min(10, Math.max(7, c.qty));
  for (let k = 0; k < nP; k++) pips += `<i class="${k < c.qty ? 'on' : ''}"></i>`;
  const nav = (x, dir) => (x
    ? `<a href="#/carte/${x.index}" data-kb-carte="${dir === 'précédente' ? 'precedente' : 'suivante'}" aria-label="Carte ${dir} : ${esc(x.name)}, n° ${x.number}">${icon(dir === 'précédente' ? 'i-prev' : 'i-next')}</a>`
    : `<span aria-hidden="true">${icon(dir === 'précédente' ? 'i-prev' : 'i-next')}</span>`);
  return `<section class="screen fiche">
    <header class="subhead">
      <a class="back" href="${KB.retourFiche().hash}" data-kb="retour">${icon('i-back')}${esc(KB.retourFiche().libelle)}</a>
      <span class="mono">Q4 · fiche ${pad(c.index)}</span>
      <span class="cnav">${nav(prev, 'précédente')}${nav(next, 'suivante')}</span>
    </header>
    <div class="stage">
      <span class="via-pin l" aria-hidden="true"></span><span class="via-pin r" aria-hidden="true"></span>
      <div class="stage-frame${c.qty ? '' : ' missing'}">
        <img src="${src(c)}" alt="${esc(c.name)}, carte n° ${c.number}" width="444" height="620" decoding="async">
        ${c.qty > 1 ? `<span class="stage-qty" aria-hidden="true">×${c.qty}</span>` : ''}
        ${c.qty ? '' : `<span class="stage-off">${icon('i-warn')}Manquante</span>`}
      </div>
    </div>
    <div class="actions">
      <button class="btn-volt" type="button" data-act="add-one" data-i="${c.index}">${icon('i-plus')}Ajouter un exemplaire</button>
      <button class="btn-fav" type="button" data-act="fav" data-i="${c.index}" aria-pressed="${isFav}">${icon(isFav ? 'i-flag-on' : 'i-flag')}Favori</button>
    </div>
    ${tirages.length ? `<button class="tirages" type="button" data-kb="tirages:${c.index}" aria-haspopup="dialog">
      <span class="tr-l">${tirages.map((t) => `<span class="tr${t.manque ? ' manque' : t.n ? ' on' : ''}">${esc(t.nom)} <b>${t.manque ? 'à trouver' : t.n ? '×' + t.n : '0'}</b></span>`).join('')}</span>${icon('i-next')}</button>` : ''}
    ${(c.qtyTotale || c.qty) ? `<div class="actions"><button class="btn-fav btn-cede" type="button" data-kb="ceder:${c.index}" aria-haspopup="dialog">${icon('i-trade')}Échanger, donner, vendre…</button></div>` : ''}
    <article class="nameplate">
      <div class="np-top"><span>Fiche de la carte</span><span>${S.code} · ${pad(c.index)}</span></div>
      <h1 class="np-name">${esc(c.name)}</h1>
      <dl class="np-grid">
        <dt>Numéro</dt><dd>${c.number}</dd>
        <dt>Rareté</dt><dd>${esc(c.rarity)}</dd>
        <dt>Illustrateur</dt><dd>${esc(c.illustrator)}</dd>
        <dt>Valeur</dt><dd>${eur(c.price)}</dd>
        <dt>Exemplaires</dt><dd class="np-qty"><span>${c.qty ? '×' + c.qty : '0 · manquante'}</span><span class="pips" aria-hidden="true">${pips}</span></dd>
        <dt>Favoris</dt><dd>${favs.length ? `<span class="chips">${favs.map((f) => `<span class="chip-fav" style="--k:${f.color}">${esc(f.name)}</span>`).join('')}</span>` : '—'}</dd>
      </dl>
    </article>
  </section>`;
}
