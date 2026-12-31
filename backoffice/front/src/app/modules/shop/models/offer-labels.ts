import { OfferAudience } from '../enums/offer-audience.enum';
import { OfferCategory } from '../enums/offer-category.enum';
import { OfferContentKind } from '../enums/offer-content-kind.enum';
import { OfferStatus } from '../enums/offer-status.enum';

export const CATEGORY_LABELS: Record<OfferCategory, string> = {
  [OfferCategory.Binder]: 'Classeurs',
  [OfferCategory.Vip]: 'Jours VIP',
  [OfferCategory.Scans]: 'Scans',
  [OfferCategory.Plan]: 'Plan',
};

export const AUDIENCE_LABELS: Record<OfferAudience, string> = {
  [OfferAudience.All]: 'Tous les joueurs',
  [OfferAudience.Standard]: 'Joueurs non VIP',
  [OfferAudience.Vip]: 'Joueurs VIP',
};

export const KIND_LABELS: Record<OfferContentKind, string> = {
  [OfferContentKind.Binder]: 'Classeur',
  [OfferContentKind.VipDays]: 'Jours VIP',
  [OfferContentKind.Scans]: 'Scans',
  [OfferContentKind.Diamonds]: 'Diamants',
};

export const STATUS_LABELS: Record<OfferStatus, { text: string; tone: string }> = {
  [OfferStatus.Draft]: { text: 'Brouillon', tone: 'draft' },
  [OfferStatus.Active]: { text: 'En vente', tone: 'success' },
  [OfferStatus.Paused]: { text: 'En pause', tone: 'pending' },
  [OfferStatus.Archived]: { text: 'Archivée', tone: 'draft' },
};
