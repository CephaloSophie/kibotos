import { moneyShort } from '../../../shared/format/numbers.js';

/** « 2/3 » pour un classeur précis d'une série faite plusieurs fois, « ×3 » pour la série entière. */
function badgeOf(level, runs) {
  if (level && Math.max(runs, level) > 1) {
    const last = Math.max(runs, level);
    return { text: `${level}/${last}`, hint: `Classeur ${level} sur ${last}` };
  }
  return runs > 1 ? { text: `×${runs}`, hint: `Vous faites cette série ${runs} fois` } : null;
}

/** Tout ce qu'une couverture peut écrire, une fois ses réglages et ses chiffres connus. */
export function coverContent(series, cover, stats) {
  const { show } = cover;
  const title = cover.title || series?.name || 'Nouvelle série';
  const owned = stats?.owned ?? 0;
  const total = stats?.total ?? 0;
  const share = total ? Math.min(1, owned / total) : 0;
  const done = total > 0 && owned >= total;
  return {
    show,
    title,
    owned,
    total,
    share,
    done,
    hasStats: !!stats && total > 0,
    percent: done ? 'Complète' : `${Math.floor(share * 100)} %`,
    code: show.has('code') && series?.setNumber ? series.setNumber : null,
    // Le nom officiel ne s'ajoute que s'il ne fait pas déjà le titre.
    officialName: show.has('serie') && series?.name && series.name !== title ? series.name : null,
    badge: show.has('fois') ? badgeOf(stats?.level, stats?.runs ?? 1) : null,
    value: show.has('valeur') && stats?.valueEur != null ? moneyShort(stats.valueEur) : null,
  };
}
