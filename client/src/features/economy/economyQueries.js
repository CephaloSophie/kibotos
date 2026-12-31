import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { economyApi } from './economyApi.js';

/** Diamants, VIP, scans et boutique ; `enabled: false` tant que le back-office n'a rien publié. */
export const useEconomy = () =>
  useQuery({ queryKey: ['economy'], queryFn: () => economyApi.state(), staleTime: 60_000 });

/** L'application s'ouvre : les diamants du jour. Le serveur ne les donne qu'une fois. */
export function useDailyDiamonds(onGranted) {
  const qc = useQueryClient();
  useEffect(() => {
    economyApi.connexion().then(({ granted, state }) => {
      qc.setQueryData(['economy'], state);
      if (granted) onGranted(granted);
    }).catch(() => { /* la collection s'ouvre sans eux */ });
    // Une fois par ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
