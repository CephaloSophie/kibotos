import { SYSTEM_ACTOR } from '../modules/kibotos/services/KibotosClient.js';
import { BinderModelStatus } from '../modules/binders/enums/BinderModelStatus.js';
import { OfferAudience } from '../modules/shop/enums/OfferAudience.js';
import { OfferCategory } from '../modules/shop/enums/OfferCategory.js';
import { OfferContentKind } from '../modules/shop/enums/OfferContentKind.js';
import { OfferCurrency } from '../modules/shop/enums/OfferCurrency.js';
import type { OfferContent } from '../modules/shop/types/OfferContent.js';
import { withBackoffice } from './withBackoffice.js';

/**
 * Une configuration de départ, à retoucher dans l'interface : trois tailles de
 * classeurs, archivées, et quatre offres, en brouillon. Rien ne se vend et
 * aucun réglage des comptes ne change tant que l'équipe ne l'a pas voulu.
 */
await withBackoffice(async ({ binders, shop }) => {
  if ((await binders.service.list()).length || (await shop.service.list(null)).length) {
    console.log('✔ Des classeurs ou des offres existent déjà : rien n\'est ajouté');
    return;
  }
  const model = (name: string, capacity: number | null, priceDiamonds: number, order: number) => binders.service.create({
    name, description: '', capacity, priceDiamonds, order, status: BinderModelStatus.Archived,
  }, SYSTEM_ACTOR);
  await model('Petit classeur', 120, 150, 1);
  const medium = await model('Classeur', 250, 300, 2);
  await model('Grand classeur', null, 600, 3);

  const offer = (title: string, category: OfferCategory, contents: OfferContent[], amount: number, order: number) => shop.service.create({
    title, description: '', category, contents, currency: OfferCurrency.Diamonds, amount, audience: OfferAudience.All, maxPerPlayer: null,
    startsAt: null, endsAt: null, highlight: category === OfferCategory.Plan, order, products: { android: undefined, ios: undefined },
  }, SYSTEM_ACTOR);
  await offer('7 jours VIP', OfferCategory.Vip, [{ kind: OfferContentKind.VipDays, quantity: 7 }], 100, 1);
  await offer('30 jours VIP', OfferCategory.Vip, [{ kind: OfferContentKind.VipDays, quantity: 30 }], 350, 2);
  await offer('50 scans', OfferCategory.Scans, [{ kind: OfferContentKind.Scans, quantity: 50 }], 60, 3);
  await offer('Plan Collectionneur', OfferCategory.Plan, [
    { kind: OfferContentKind.VipDays, quantity: 30 },
    { kind: OfferContentKind.Binder, quantity: 1, modelId: String(medium._id) },
    { kind: OfferContentKind.Scans, quantity: 100 },
  ], 700, 4);
  console.log('✔ 3 modèles de classeurs (archivés) et 4 offres (brouillons) prêts à retoucher');
});
