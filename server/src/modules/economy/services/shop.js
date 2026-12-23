import { ObjectId } from 'mongodb';
import { HttpError } from '../../../core/http/HttpError.js';
import { current } from './publication.js';
import { isVip, parseOpId, refusal, resumeOperation, runOperation, walletOf } from './wallet.js';

/** Boutique : offres et classeurs payés en diamants. */
const settings = () => {
  const s = current();
  if (!s) throw new HttpError(404, 'La boutique n\'est pas ouverte');
  return s;
};

const newBinder = (model, source, at) => ({
  _id: new ObjectId(), modelId: model.id, name: model.name, capacity: model.capacity, source, at,
});

const inWindow = (offer, now) => (!offer.startsAt || new Date(offer.startsAt) <= now)
  && (!offer.endsAt || new Date(offer.endsAt) > now);

const forAudience = (offer, vip) => offer.audience === 'all' || (offer.audience === 'vip') === vip;

/** Les offres qu'un compte voit : en vente maintenant, pour lui, sa limite non atteinte. */
export function visibleOffers(wallet, now = new Date()) {
  const s = current();
  if (!s) return [];
  const vip = isVip(wallet, now);
  return s.offers
    // Un prix en euros demande la facturation des stores : tant que l'application ne l'a pas, il ne s'affiche pas.
    .filter((o) => o.currency === 'diamonds' && inWindow(o, now) && forAudience(o, vip))
    .map((o) => {
      const bought = wallet.purchased?.[o.id] ?? 0;
      return {
        id: o.id, title: o.title, description: o.description, category: o.category, amount: o.amount,
        currency: o.currency, highlight: o.highlight, endsAt: o.endsAt, maxPerPlayer: o.maxPerPlayer,
        bought, available: !o.maxPerPlayer || bought < o.maxPerPlayer,
        contents: o.contents.map((c) => {
          const model = c.kind === 'BINDER' ? s.binderModels.find((m) => m.id === c.modelId) : null;
          return { kind: c.kind, quantity: c.quantity, ...(model ? { name: model.name, capacity: model.capacity } : {}) };
        }),
      };
    });
}

/** Les classeurs qu'on obtient directement contre des diamants. */
export function convertibleBinders() {
  return (current()?.binderModels ?? [])
    .filter((m) => m.active && m.priceDiamonds !== null)
    .map((m) => ({ id: m.id, name: m.name, description: m.description, capacity: m.capacity, priceDiamonds: m.priceDiamonds }));
}

/** Le joueur paie le prix qu'il a vu, ou rien. */
function assertPrice(shown, actual) {
  if (Number(shown) !== actual) throw refusal(409, `Le prix a changé : ${actual} diamants`, 'prix-change');
}

export async function convertToBinder(userId, { modelId, opId: rawOpId, price } = {}) {
  const opId = parseOpId(rawOpId);
  const key = `binder:${modelId}`;
  const earlier = await resumeOperation(userId, opId, key);
  if (earlier) return earlier;
  const model = settings().binderModels.find((m) => m.id === String(modelId) && m.active && m.priceDiamonds !== null);
  if (!model) throw new HttpError(404, 'Ce classeur n\'est plus proposé');
  assertPrice(price, model.priceDiamonds);
  return runOperation({
    userId,
    opId,
    type: 'binder',
    key,
    label: `Classeur « ${model.name} »`,
    effect: { diamonds: -model.priceDiamonds, binders: [newBinder(model, 'diamants', new Date())] },
  });
}

/** Ce qu'une offre livre, à plat. */
export function effectOf(contents, models, source, now = new Date()) {
  const effect = { diamonds: 0, vipDays: 0, scans: 0, binders: [] };
  for (const c of contents) {
    if (c.kind === 'VIP_DAYS') effect.vipDays += c.quantity;
    if (c.kind === 'SCANS') effect.scans += c.quantity;
    if (c.kind === 'DIAMONDS') effect.diamonds += c.quantity;
    if (c.kind === 'BINDER') {
      const model = models.find((m) => m.id === c.modelId);
      for (let i = 0; i < c.quantity; i += 1) effect.binders.push(newBinder(model, source, now));
    }
  }
  return effect;
}

export async function buyOffer(userId, { offerId, opId: rawOpId, price } = {}) {
  const opId = parseOpId(rawOpId);
  const key = `offer:${offerId}`;
  const earlier = await resumeOperation(userId, opId, key);
  if (earlier) return earlier;
  const s = settings();
  const now = new Date();
  const offer = s.offers.find((o) => o.id === String(offerId));
  if (!offer || !inWindow(offer, now)) throw new HttpError(404, 'Cette offre n\'est plus en vente');
  if (offer.currency !== 'diamonds') {
    throw refusal(409, 'Cette offre se paiera dans le store du téléphone, pas encore disponible', 'paiement-store');
  }
  if (!forAudience(offer, isVip(await walletOf(userId), now))) throw new HttpError(403, 'Cette offre ne vous est pas ouverte');
  assertPrice(price, offer.amount);

  const effect = effectOf(offer.contents, s.binderModels, 'boutique', now);
  // Une offre peut contenir des diamants : le prix entier est exigé avant, pas seulement la différence.
  if (effect.diamonds) {
    const { diamonds } = await walletOf(userId);
    if (diamonds < offer.amount) throw refusal(409, `Il vous manque ${offer.amount - diamonds} diamants`, 'diamants-insuffisants');
  }
  return runOperation({
    userId,
    opId,
    type: 'purchase',
    key,
    label: offer.title,
    effect: { ...effect, diamonds: effect.diamonds - offer.amount, offerId: offer.id, maxPerPlayer: offer.maxPerPlayer },
  });
}
