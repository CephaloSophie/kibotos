import type { NavCatalog } from '../../src/app/core/navigation/domain/nav-types';

/** Un petit catalogue, pour que les tests ne suivent pas les pages du vrai. */
export const CATALOG: NavCatalog = {
  version: 2,
  quickActions: ['series'],
  sections: [
    {
      id: 'catalogue', label: 'Catalogue', icon: 'library', items: [
        {
          id: 'series', label: 'Séries et cartes', shortLabel: 'Séries', path: '/series', icon: 'library', tags: ['extension', 'booster'],
          children: [
            { id: 'series.new', label: 'Créer une série', path: '/series/new', kind: 'action' },
            { id: 'series.drafts', label: 'Brouillons', path: '/series', query: { status: 'draft' }, kind: 'view' },
          ],
        },
        { id: 'categories', label: 'Catégories', path: '/categories', icon: 'grid' },
      ],
    },
    { id: 'boutique', label: 'Boutique', icon: 'bag', items: [{ id: 'offers', label: 'Offres', path: '/offers', icon: 'bag', tags: ['prix'] }] },
  ],
};
