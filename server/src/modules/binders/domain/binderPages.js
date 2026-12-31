import { parseCardRef } from '../../cards/domain/cardReference.js';

/**
 * Un classeur vu comme une suite de positions : les cartes d'une série dans
 * l'ordre de leurs numéros, `pageSize` par page. Rien ici ne lit la base.
 */
export class BinderPages {
  /**
   * @param cards     toutes les cartes de la série, triées par numéro
   * @param pageSize  pochettes par page
   * @param ownedAt   (position) → la pochette est-elle garnie, au niveau affiché ?
   * @param doneAt    (position) → n'y a-t-il plus rien à y trouver ? Un objectif peut
   *                  demander la reverse d'une carte déjà rangée.
   */
  constructor(cards, pageSize, ownedAt, doneAt = ownedAt) {
    this.cards = cards;
    this.pageSize = pageSize;
    this.ownedAt = ownedAt;
    this.doneAt = doneAt;
    this.total = cards.length;
    this.count = Math.max(1, Math.ceil(this.total / pageSize));
  }

  /** Où se trouve une position : sa carte, sa page, sa pochette. */
  locate(position) {
    const { _id, index, number } = this.cards[position];
    return {
      cardId: _id, index, number, page: this.pageOf(position), slot: (position % this.pageSize) + 1,
    };
  }

  pageOf(position) { return Math.floor(position / this.pageSize) + 1; }

  positionOfIndex(index) { return this.cards.findIndex((card) => card.index === index); }

  /** Les cartes d'une page ; `null` au-delà de la dernière. */
  contentOf(page, cardById) {
    const offset = (page - 1) * this.pageSize;
    return Array.from({ length: this.pageSize }, (_, slot) => {
      const card = this.cards[offset + slot];
      return card ? cardById.get(String(card._id)) ?? null : null;
    });
  }

  /**
   * L'état de chaque page, au niveau demandé : complète (il n'y reste rien à
   * trouver), incomplète, ou vide. C'est ce qui permet de compter les pages et
   * d'aller droit à l'une d'elles. `incomplete`, avec un objectif : combien de ses
   * pochettes garnies attendent encore un tirage.
   */
  map() {
    return Array.from({ length: this.count }, (_, i) => {
      const start = i * this.pageSize;
      const end = Math.min(this.total, start + this.pageSize);
      let owned = 0;
      let incomplete = 0;
      for (let position = start; position < end; position += 1) {
        if (!this.ownedAt(position)) continue;
        owned += 1;
        if (!this.doneAt(position)) incomplete += 1;
      }
      const slots = end - start;
      const status = owned === slots && !incomplete ? 'complete' : owned === 0 ? 'empty' : 'partial';
      return { page: i + 1, owned, slots, status, ...(incomplete ? { incomplete } : {}) };
    });
  }

  /** La prochaine position possédée (ou à laquelle il manque quelque chose) hors de la page `from` ; -1 s'il n'y en a plus. */
  seek({ owned, from, forward }) {
    const step = forward ? 1 : -1;
    const first = forward ? from * this.pageSize : (from - 1) * this.pageSize - 1;
    for (let position = first; position >= 0 && position < this.total; position += step) {
      if (owned ? this.ownedAt(position) : !this.doneAt(position)) return position;
    }
    return -1;
  }
}

export const countByStatus = (pageMap) => {
  const count = (status) => pageMap.filter((page) => page.status === status).length;
  return { complete: count('complete'), partial: count('partial'), empty: count('empty') };
};

/** Feuilleter : combien de feuilles, laquelle est ouverte, où mènent les flèches. */
export function binderNav(spread, page, anchor, pages) {
  if (spread !== 2) {
    return { sheets: pages, sheetIndex: page, prev: page > 1 ? page - 1 : null, next: page < pages ? page + 1 : null };
  }
  const onCover = anchor === 1;
  const next = onCover ? 2 : anchor + 2;
  return {
    sheets: pages <= 1 ? 1 : 1 + Math.ceil((pages - 1) / 2),
    sheetIndex: onCover ? 1 : Math.floor(anchor / 2) + 1,
    prev: onCover ? null : Math.max(1, anchor - 2),
    next: next <= pages ? next : null,
  };
}

/** Ce que cherche « aller à une carte » : un numéro de série, ou un nom. */
export function findTarget(raw) {
  const ref = parseCardRef(raw);
  if (['index', 'ref', 'code'].includes(ref.kind)) return { index: ref.index };
  return ref.kind === 'name' ? { name: ref.name } : {};
}
