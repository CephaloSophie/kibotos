import { parseCardRef } from '../../cards/domain/cardReference.js';

/**
 * Un classeur vu comme une suite de pochettes, page après page : ce que
 * `planPockets` a rangé, et ce que le collectionneur en possède. Rien ici ne
 * lit la base.
 */
export class BinderPages {
  /**
   * @param cards     les cartes rangées, triées par numéro
   * @param entries   ce qui occupe une pochette (`pocketEntries`)
   * @param plan      où chacune se trouve (`planPockets`)
   * @param pageSize  pochettes par page
   * @param ownedAt   (entrée) → l'a-t-on, au niveau affiché ?
   * @param doneAt    (entrée) → n'y a-t-il plus rien à y trouver ? Un objectif peut
   *                  demander la reverse d'une carte déjà rangée.
   */
  constructor({ cards, entries, plan, pageSize, ownedAt, doneAt = ownedAt }) {
    this.cards = cards;
    this.entries = entries;
    this.pockets = plan.pockets;
    this.count = plan.pages;
    this.volumePages = plan.volumePages;
    this.volumes = plan.volumes;
    this.pageSize = pageSize;
    this.total = cards.length;
    this.ownedAt = (pocket) => { const entry = this.entryAt(pocket); return Boolean(entry) && ownedAt(entry); };
    this.doneAt = (pocket) => { const entry = this.entryAt(pocket); return !entry || doneAt(entry); };
  }

  entryAt(pocket) { return this.entries[this.pockets[pocket] ?? -1] ?? null; }

  /** Où se trouve une pochette : sa carte, sa page, sa place. */
  locate(pocket) {
    const { at, version } = this.entryAt(pocket);
    const { _id, index, number } = this.cards[at];
    return {
      cardId: _id, index, number, page: this.pageOf(pocket), slot: (pocket % this.pageSize) + 1, ...(version ? { version } : {}),
    };
  }

  pageOf(pocket) { return Math.floor(pocket / this.pageSize) + 1; }

  /** La première pochette d'une carte ; -1 si le classeur ne la contient pas. */
  pocketOfIndex(index) { return this.pockets.findIndex((i) => this.entries[i]?.index === index); }

  /** Ce que contient chaque pochette d'une page : `{ card, key, version }`, ou `null`. */
  contentOf(page, cardById) {
    return Array.from({ length: this.pageSize }, (_, slot) => {
      const entry = this.entryAt((page - 1) * this.pageSize + slot);
      const card = entry && cardById.get(String(this.cards[entry.at]._id));
      return card ? { card, key: entry.key, version: entry.version } : null;
    });
  }

  /** Les cartes rangées sur ces pages, sans doublon. */
  cardIdsOn(pages) {
    const start = (Math.min(...pages) - 1) * this.pageSize;
    const seen = new Set();
    for (let pocket = start; pocket < Math.max(...pages) * this.pageSize; pocket += 1) {
      const entry = this.entryAt(pocket);
      if (entry) seen.add(this.cards[entry.at]._id);
    }
    return [...seen];
  }

  /**
   * L'état de chaque page, au niveau demandé : complète (il n'y reste rien à
   * trouver), incomplète, ou vide — `slots` à 0 pour une feuille où rien n'est
   * rangé. C'est ce qui permet de compter les pages et d'aller droit à l'une
   * d'elles. `incomplete`, avec un objectif : combien de ses pochettes garnies
   * attendent encore un tirage.
   */
  map() {
    return Array.from({ length: this.count }, (_, i) => {
      let slots = 0;
      let owned = 0;
      let incomplete = 0;
      for (let pocket = i * this.pageSize; pocket < (i + 1) * this.pageSize; pocket += 1) {
        if (!this.entryAt(pocket)) continue;
        slots += 1;
        if (!this.ownedAt(pocket)) continue;
        owned += 1;
        if (!this.doneAt(pocket)) incomplete += 1;
      }
      const status = owned === 0 ? 'empty' : owned === slots && !incomplete ? 'complete' : 'partial';
      return { page: i + 1, owned, slots, status, ...(incomplete ? { incomplete } : {}) };
    });
  }

  /** La prochaine pochette garnie (ou à laquelle il manque quelque chose) hors de la page `from` ; -1 s'il n'y en a plus. */
  seek({ owned, from, forward }) {
    const step = forward ? 1 : -1;
    const first = forward ? from * this.pageSize : (from - 1) * this.pageSize - 1;
    for (let pocket = first; pocket >= 0 && pocket < this.pockets.length; pocket += step) {
      if (owned ? this.ownedAt(pocket) : !this.doneAt(pocket)) return pocket;
    }
    return -1;
  }
}

export const countByStatus = (pageMap) => {
  const count = (status) => pageMap.filter((page) => page.status === status).length;
  return { complete: count('complete'), partial: count('partial'), empty: count('empty') };
};

/** Ce que cherche « aller à une carte » : un numéro de série, ou un nom. */
export function findTarget(raw) {
  const ref = parseCardRef(raw);
  if (['index', 'ref', 'code'].includes(ref.kind)) return { index: ref.index };
  return ref.kind === 'name' ? { name: ref.name } : {};
}
