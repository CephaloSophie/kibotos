import { useMemo, useSyncExternalStore } from 'react';
import { DEVICE_QUERIES } from './deviceQueries.js';
import { DEVICES } from './index.js';

const canMatch = typeof window !== 'undefined' && typeof window.matchMedia === 'function';

const lists = canMatch
  ? Object.fromEntries(
    [
      ...Object.entries(DEVICE_QUERIES),
      ['portrait', '(orientation: portrait)'],
      ['coarse', '(pointer: coarse)'],
    ].map(([key, query]) => [key, window.matchMedia(query)]),
  )
  : null;

/* useSyncExternalStore compare les instantanés par identité : une chaîne
   stable évite un rendu à chaque évènement qui ne change rien. */
export function readSnapshot() {
  if (!lists) return 'desktop|landscape|fine';
  const device = DEVICES.find((d) => d === 'desktop' || lists[d].matches);
  const orientation = lists.portrait.matches ? 'portrait' : 'landscape';
  const pointer = lists.coarse.matches ? 'coarse' : 'fine';
  return `${device}|${orientation}|${pointer}`;
}

function subscribe(onChange) {
  if (!lists) return () => {};
  const all = Object.values(lists);
  for (const l of all) {
    if (l.addEventListener) l.addEventListener('change', onChange);
    else l.addListener(onChange);           // Safari < 14
  }
  return () => {
    for (const l of all) {
      if (l.removeEventListener) l.removeEventListener('change', onChange);
      else l.removeListener(onChange);
    }
  };
}

export const parseSnapshot = (snap) => {
  const [device, orientation, pointer] = snap.split('|');
  return { device, orientation, pointer };
};

/** Profil d'appareil courant, mis à jour au redimensionnement et à la rotation. */
export function useDeviceEnvironment() {
  const snap = useSyncExternalStore(subscribe, readSnapshot, () => 'desktop|landscape|fine');
  return useMemo(() => parseSnapshot(snap), [snap]);
}
