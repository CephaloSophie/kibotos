import type { BinderModel } from '../../binders/models/binder-model.model';
import { OfferContentKind } from '../enums/offer-content-kind.enum';
import { OfferCurrency } from '../enums/offer-currency.enum';
import type { OfferContent, OfferDraft } from '../models/offer.model';

/** « 1 × Classeur 250 + 30 jours VIP », ce que le joueur reçoit. */
export function describeContents(contents: OfferContent[], models: BinderModel[]): string {
  return contents.map((c) => {
    if (c.kind === OfferContentKind.Binder) return `${c.quantity} × ${models.find((m) => m._id === c.modelId)?.name ?? 'classeur'}`;
    if (c.kind === OfferContentKind.VipDays) return `${c.quantity} jour(s) VIP`;
    if (c.kind === OfferContentKind.Scans) return `${c.quantity} scans`;
    return `${c.quantity} diamants`;
  }).join(' + ');
}

export function describePrice({ currency, amount }: Pick<OfferDraft, 'currency' | 'amount'>): string {
  return currency === OfferCurrency.Euro
    ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount / 100)
    : `${new Intl.NumberFormat('fr-FR').format(amount)} diamants`;
}
