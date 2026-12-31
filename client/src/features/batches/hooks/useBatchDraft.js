import { useCallback, useMemo, useRef, useState } from 'react';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useBoosters } from '../../series/seriesQueries.js';
import { addToDraft, boosterUnit, DEFAULT_BOOSTER, draftLoad, setDraftPrinting, setDraftQuantity } from '../domain/draft.js';

/**
 * Le lot en cours de saisie.
 *
 * Chaque série du lot s'arrête à son booster : `size` cartes différentes, ou
 * `size` exemplaires si une carte répétée compte. Un lot peut mêler des séries,
 * chacune garde sa limite ; le serveur la vérifie de toute façon.
 */
export function useBatchDraft(seriesId) {
  const toast = useToast();
  const [lines, setLines] = useState([]);
  const [highlight, setHighlight] = useState(null);

  const boosters = useBoosters([seriesId, ...lines.map((line) => line.card.seriesId)]);
  const boosterOf = (id) => boosters[String(id)] ?? DEFAULT_BOOSTER;

  /* La réponse du serveur arrive après d'autres saisies : on lit toujours le
     lot et les boosters du moment, jamais ceux du rendu qui a lancé la recherche. */
  const latest = useRef();
  latest.current = { lines, boosterOf };
  const commit = useCallback((next) => {
    latest.current = { ...latest.current, lines: next };
    setLines(next);
  }, []);

  const push = useCallback((card) => {
    const booster = latest.current.boosterOf(card.seriesId);
    const next = addToDraft(latest.current.lines, card, booster);
    if (!next) {
      toast.error(`${booster.name ? `« ${booster.name} » : ` : ''}${booster.size} ${boosterUnit(booster)} au plus par lot`);
      return;
    }
    commit(next);
    if (next[0].quantity > 1) toast.info(`${card.number} — ${card.name} : ×${next[0].quantity} dans ce lot`);
    setHighlight(card._id);
    setTimeout(() => setHighlight(null), 900);
  }, [commit, toast]);

  const setQuantity = (line, quantity) => {
    const booster = boosterOf(line.card.seriesId);
    const next = setDraftQuantity(latest.current.lines, line.key, quantity, booster);
    if (next) commit(next);
    else toast.error(`${booster.size} exemplaires au plus par lot`);
  };

  const setPrinting = (line, version) => commit(setDraftPrinting(latest.current.lines, line.key, version));
  const remove = (line) => commit(latest.current.lines.filter((l) => l.key !== line.key));
  const clear = useCallback(() => commit([]), [commit]);

  const totals = useMemo(() => ({
    copies: lines.reduce((sum, line) => sum + line.quantity, 0),
    valueEur: lines.reduce((sum, line) => sum + (line.card.priceEur ?? 0) * line.quantity, 0),
  }), [lines]);

  const focused = seriesId || lines[0]?.card.seriesId || null;
  const booster = boosterOf(focused);
  const load = focused ? draftLoad(lines, focused, booster.countRepeats) : lines.length;

  return {
    lines, highlight, totals, booster, load, full: !!focused && load >= booster.size, push, setQuantity, setPrinting, remove, clear,
  };
}
