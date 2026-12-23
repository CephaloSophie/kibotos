import { ArrowLeftRight, Gift, HeartCrack, Tag } from 'lucide-react';

export const MOVEMENT_ICONS = {
  trade: ArrowLeftRight,
  gift: Gift,
  sale: Tag,
  loss: HeartCrack,
};

export const MOVEMENT_HELP = {
  trade: 'Une carte part, une autre arrive. Les deux collections se mettent à jour d\'un coup.',
  gift: 'La carte quitte la collection sans contrepartie.',
  sale: 'La carte part contre un prix. Sans précision, 10 centimes.',
  loss: 'La carte n\'est plus là : égarée, abîmée, introuvable au pointage.',
};
