import { useCallback, useState } from 'react';
import { collectionApi } from '../collectionApi.js';

/**
 * Retrouve la carte d'une référence tapée. Quand plusieurs séries ou plusieurs
 * cartes répondent, `choices` porte la question à poser.
 */
export function useCardReference({ seriesId, onCard, onError, onSettled }) {
  const [text, setText] = useState('');
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState(null);
  const [choices, setChoices] = useState(null);

  const reset = useCallback(() => { setText(''); setError(null); setChoices(null); }, []);
  const type = (value) => { setText(value); setError(null); };

  const resolve = useCallback(async (value, forcedSeries) => {
    const reference = (value ?? '').trim();
    if (!reference) return;
    setResolving(true);
    setError(null);
    setChoices(null);
    try {
      const res = await collectionApi.resolve(reference, forcedSeries ?? seriesId ?? undefined);
      if (res.ambiguous) {
        setChoices({ kind: 'series', index: res.index, options: res.seriesCandidates, ref: reference });
      } else if (res.multiple) {
        setChoices({ kind: 'cards', options: res.cards, ref: reference });
      } else if (res.card) {
        onCard(res.card);
        setText('');
      }
    } catch (err) {
      setError(err.body?.needSeries ? `${err.message}.` : err.message);
      onError?.();
    } finally {
      setResolving(false);
      onSettled();
    }
  }, [seriesId, onCard, onError, onSettled]);

  return { text, type, resolving, error, choices, resolve, reset };
}
