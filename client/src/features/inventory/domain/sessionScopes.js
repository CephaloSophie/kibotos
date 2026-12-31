import { BookOpen, Layers, Scale } from 'lucide-react';

/**
 * Pointage physique.
 *
 * L'application fige ce qu'elle croit détenir, vous comptez les vraies cartes,
 * et l'écart se lit ligne par ligne. À la clôture, vous décidez : aligner la
 * collection sur ce que vous avez compté — les manques sortent alors comme
 * pertes, traçables et annulables — ou laisser les écarts ouverts pour y
 * revenir, auquel cas ils remontent dans les anomalies.
 */
export const SCOPES = [
  { key: 'binder', label: 'Le classeur', hint: 'Les cartes rangées dans les pochettes', icon: BookOpen },
  { key: 'extras', label: 'Les supplémentaires', hint: 'Les doubles qui dorment à côté', icon: Layers },
  { key: 'all', label: 'Tout', hint: 'Classeur et doubles ensemble', icon: Scale },
];
