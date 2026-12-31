import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { useArrangeBinder } from '../binderMutations.js';

/**
 * Ranger à la main : on prend une carte, on la pose ailleurs — sur la même page
 * ou après avoir feuilleté. `held` est la pochette d'où vient la carte prise.
 */
export function useArrange({ seriesId, level, goal }) {
  const toast = useToast();
  const { mutate, isPending } = useArrangeBinder();
  const [active, setActive] = useState(false);
  const [held, setHeld] = useState(null);

  const apply = useCallback((move) => {
    setHeld(null);
    mutate({ seriesId, level, goal, ...move }, { onError: (err) => toast.error(err.message) });
  }, [mutate, seriesId, level, goal, toast]);

  // Un autre classeur, un autre objectif : ce qu'on tenait n'y est plus à cette place.
  useEffect(() => { setHeld(null); }, [seriesId, level, goal]);

  /** Toucher une pochette : prendre la carte, ou poser celle qu'on tient. */
  const touch = (pocket, card) => {
    if (held && held.pocket !== pocket) apply({ action: 'move', from: held.pocket, to: pocket });
    else if (held) setHeld(null);
    else if (card) setHeld({ pocket, card });
  };

  return {
    active, held, apply, touch, busy: isPending,
    take: (pocket, card) => setHeld({ pocket, card }),
    release: () => setHeld(null),
    toggle: () => { setHeld(null); setActive((on) => !on); },
  };
}
