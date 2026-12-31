import { createHash } from 'node:crypto';
import { HttpError } from '../../../core/http/HttpError.js';

/** JSON aux clés triées : la même empreinte des deux côtés, quel que soit l'ordre d'écriture. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

export const fingerprint = (payload) => createHash('sha256').update(canonical(payload)).digest('hex');
const HEX_ID = /^[a-f\d]{24}$/;
const CONTENT_KINDS = ['BINDER', 'VIP_DAYS', 'SCANS', 'DIAMONDS'];
export const fail = (where) => { throw new HttpError(400, `Publication refusée : « ${where} » est invalide`); };
export const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const int = (v, min, max, where) => { if (!isInt(v, min, max)) fail(where); };
const intOrNull = (v, min, max, where) => { if (v !== null) int(v, min, max, where); };
const text = (v, max, where) => { if (typeof v !== 'string' || v.length > max) fail(where); };
const bool = (v, where) => { if (typeof v !== 'boolean') fail(where); };
const oneOf = (v, list, where) => { if (!list.includes(v)) fail(where); };
const dateOrNull = (v, where) => { if (v !== null && Number.isNaN(Date.parse(v))) fail(where); };
const list = (v, max, where) => { if (!Array.isArray(v) || v.length > max) fail(where); };
const object = (v, where) => { if (!v || typeof v !== 'object' || Array.isArray(v)) fail(where); };

function checkAccounts(a) {
  object(a, 'accounts');
  int(a.freeBinders, 0, 1000, 'accounts.freeBinders');
  intOrNull(a.freeBinderCapacity, 1, 100_000, 'accounts.freeBinderCapacity');
  intOrNull(a.freeScansPerDay, 0, 100_000, 'accounts.freeScansPerDay');
  intOrNull(a.vipScansPerDay, 0, 100_000, 'accounts.vipScansPerDay');
  int(a.vipExtraBinders, 0, 1000, 'accounts.vipExtraBinders');
  object(a.welcome, 'accounts.welcome');
  int(a.welcome.diamonds, 0, 100_000, 'accounts.welcome.diamonds');
  int(a.welcome.vipDays, 0, 3650, 'accounts.welcome.vipDays');
  int(a.welcome.scans, 0, 100_000, 'accounts.welcome.scans');
}

function checkRewards(r) {
  object(r, 'rewards');
  bool(r.enabled, 'rewards.enabled');
  list(r.days, 31, 'rewards.days');
  if (!r.days.length) fail('rewards.days');
  r.days.forEach((n, i) => int(n, 0, 100_000, `rewards.days[${i}]`));
  int(r.vipMultiplier, 1, 10, 'rewards.vipMultiplier');
}

function checkModels(models) {
  list(models, 500, 'binderModels');
  models.forEach((m, i) => {
    const at = `binderModels[${i}]`;
    object(m, at);
    if (!HEX_ID.test(m.id)) fail(`${at}.id`);
    text(m.name, 60, `${at}.name`);
    text(m.description, 300, `${at}.description`);
    intOrNull(m.capacity, 1, 100_000, `${at}.capacity`);
    intOrNull(m.priceDiamonds, 1, 1_000_000, `${at}.priceDiamonds`);
    bool(m.active, `${at}.active`);
  });
}

function checkOffers(offers, modelIds) {
  list(offers, 500, 'offers');
  offers.forEach((o, i) => {
    const at = `offers[${i}]`;
    object(o, at);
    if (!HEX_ID.test(o.id)) fail(`${at}.id`);
    text(o.title, 80, `${at}.title`);
    text(o.description, 500, `${at}.description`);
    oneOf(o.category, ['BINDER', 'VIP', 'SCANS', 'PLAN'], `${at}.category`);
    oneOf(o.currency, ['diamonds', 'eur'], `${at}.currency`);
    oneOf(o.audience, ['all', 'standard', 'vip'], `${at}.audience`);
    int(o.amount, 1, 10_000_000, `${at}.amount`);
    intOrNull(o.maxPerPlayer, 1, 10_000, `${at}.maxPerPlayer`);
    dateOrNull(o.startsAt, `${at}.startsAt`);
    dateOrNull(o.endsAt, `${at}.endsAt`);
    bool(o.highlight, `${at}.highlight`);
    int(o.order, 0, 9999, `${at}.order`);
    list(o.contents, 10, `${at}.contents`);
    if (!o.contents.length) fail(`${at}.contents`);
    o.contents.forEach((c, j) => {
      const inside = `${at}.contents[${j}]`;
      object(c, inside);
      oneOf(c.kind, CONTENT_KINDS, `${inside}.kind`);
      int(c.quantity, 1, 100_000, `${inside}.quantity`);
      if (c.kind === 'BINDER') {
        if (c.quantity > 20) fail(`${inside}.quantity`);
        if (!modelIds.has(c.modelId)) fail(`${inside}.modelId`);
      }
    });
  });
}

/** Contrôle le contenu entier avant toute écriture : une publication est prise en bloc, ou pas. */
export function validatePayload(payload) {
  object(payload, 'payload');
  checkAccounts(payload.accounts);
  checkRewards(payload.rewards);
  checkModels(payload.binderModels);
  checkOffers(payload.offers, new Set(payload.binderModels.map((m) => m.id)));
  object(payload.ads, 'ads');
  bool(payload.ads.enabled, 'ads.enabled');
}
