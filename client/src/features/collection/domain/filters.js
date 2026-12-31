import { CircleSlash, Copy, Grid2x2, Sparkles, Star, Tag as TagIcon } from 'lucide-react';

export const FILTER_TABS = [
  { key: 'all', label: 'Toutes', icon: Grid2x2 },
  { key: 'owned', label: 'Possédées', icon: Sparkles },
  { key: 'missing', label: 'Manquantes', icon: CircleSlash },
  { key: 'duplicates', label: 'Doublons', icon: Copy },
  { key: 'favorites', label: 'Favorites', icon: Star },
  { key: 'tagged', label: 'Étiquetées', icon: TagIcon },
];

export const SORTS = [
  { key: 'index', label: 'Numéro dans la série' },
  { key: 'acquired', label: "Date d'obtention" },
  { key: 'price', label: 'Valeur' },
  { key: 'name', label: 'Nom' },
  { key: 'quantity', label: 'Exemplaires' },
  { key: 'rarity', label: 'Rareté' },
];
