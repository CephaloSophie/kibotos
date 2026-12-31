import { AppError } from '../../../core/errors/AppError.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import { diffOf } from '../../audit/services/diffOf.js';
import type { BinderModelService } from '../../binders/services/BinderModelService.js';
import type { PublicationService } from '../../publication/services/PublicationService.js';
import type { PublicationSection } from '../../publication/types/PublicationSection.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { OfferDto } from '../dtos/offerSchema.js';
import { OfferCurrency } from '../enums/OfferCurrency.js';
import { OfferStatus } from '../enums/OfferStatus.js';
import type { OfferRepository } from '../repositories/OfferRepository.js';
import type { OfferDocument } from '../types/OfferDocument.js';

/** Le nombre que Kibôtos accepte dans une publication. */
const ACTIVE_MAX = 500;
const LIST_MAX = 1000;

const FIELDS: (keyof OfferDocument)[] = [
  'title', 'description', 'category', 'contents', 'currency', 'amount', 'audience', 'maxPerPlayer',
  'startsAt', 'endsAt', 'highlight', 'order', 'products', 'status',
];

/** La boutique. Une offre se prépare en brouillon ; seules celles en vente sont publiées. */
export class OfferService implements PublicationSection {
  readonly key = 'offers';

  constructor(
    private readonly offers: OfferRepository,
    private readonly binders: BinderModelService,
    private readonly audit: AuditService,
    private readonly publications: PublicationService,
  ) {}

  list(status: OfferStatus | null): Promise<OfferDocument[]> {
    return this.offers.list(status, LIST_MAX);
  }

  async read(id: string): Promise<OfferDocument> {
    const offer = await this.offers.findById(id);
    if (!offer) throw new AppError(404, 'Offre introuvable');
    return offer;
  }

  async create(dto: OfferDto, by: Actor): Promise<OfferDocument> {
    await this.checkModels(dto);
    const offer = await this.offers.create({ ...dto, status: OfferStatus.Draft });
    await this.audit.record(by, AuditAction.OfferCreate, { type: 'offer', id: String(offer._id), label: offer.title });
    return offer;
  }

  async update(id: string, version: number, dto: OfferDto, by: Actor): Promise<OfferDocument> {
    const before = await this.read(id);
    if (before.status === OfferStatus.Archived) throw new AppError(409, 'Une offre archivée ne se modifie plus : dupliquez-la');
    await this.checkModels(dto);
    if (before.status === OfferStatus.Active) this.assertSellable({ ...before, ...dto });
    return this.save({ ...before, version }, dto, AuditAction.OfferUpdate, by);
  }

  async setStatus(id: string, status: OfferStatus, by: Actor): Promise<OfferDocument> {
    const before = await this.read(id);
    if (before.status === OfferStatus.Archived) throw new AppError(409, 'Une offre archivée ne revient pas en vente : dupliquez-la');
    if (status === OfferStatus.Draft) throw new AppError(400, 'Une offre déjà préparée ne redevient pas un brouillon : mettez-la en pause');
    if (status === OfferStatus.Active) {
      this.assertSellable(before);
      if (await this.offers.countActive(id) >= ACTIVE_MAX) throw new AppError(409, `${ACTIVE_MAX} offres en vente au plus`);
    }
    return this.save(before, { status }, AuditAction.OfferStatus, by);
  }

  async duplicate(id: string, by: Actor): Promise<OfferDocument> {
    const { _id, createdAt, updatedAt, version, products, ...copy } = await this.read(id);
    // Les produits de store restent à l'original : un produit ne livre qu'une offre.
    const offer = await this.offers.create({ ...copy, title: `${copy.title} (copie)`.slice(0, 80), products: {}, status: OfferStatus.Draft });
    await this.audit.record(by, AuditAction.OfferCreate, { type: 'offer', id: String(offer._id), label: offer.title }, { meta: { copyOf: String(_id) } });
    return offer;
  }

  async started(): Promise<boolean> {
    return (await this.offers.countActive()) > 0;
  }

  async build(): Promise<unknown> {
    return (await this.offers.list(OfferStatus.Active, ACTIVE_MAX)).map((o) => ({
      id: String(o._id), title: o.title, description: o.description, category: o.category, currency: o.currency,
      amount: o.amount, audience: o.audience, maxPerPlayer: o.maxPerPlayer, startsAt: o.startsAt, endsAt: o.endsAt,
      highlight: o.highlight, order: o.order,
      contents: o.contents.map((c) => ({ kind: c.kind, quantity: c.quantity, ...(c.modelId ? { modelId: c.modelId } : {}) })),
      products: { android: o.products.android ?? null, ios: o.products.ios ?? null },
    }));
  }

  private async save(before: OfferDocument, set: Partial<OfferDocument>, action: AuditAction, by: Actor): Promise<OfferDocument> {
    const id = String(before._id);
    const after = await this.offers.update(id, before.version, set);
    if (!after) throw new AppError(409, 'Quelqu\'un vient de modifier cette offre : rechargez la page avant d\'enregistrer', 'version-depassee');
    const changes = diffOf(before, after, FIELDS);
    if (!changes.length) return after;
    await this.audit.record(by, action, { type: 'offer', id, label: after.title }, { changes });
    if (before.status === OfferStatus.Active || after.status === OfferStatus.Active) await this.publications.publish(by);
    return after;
  }

  private assertSellable(offer: Pick<OfferDocument, 'currency' | 'products'>): void {
    if (offer.currency === OfferCurrency.Euro && !offer.products.android && !offer.products.ios) {
      throw new AppError(400, 'Une offre en euros demande son produit Google Play ou App Store');
    }
  }

  private async checkModels(dto: OfferDto): Promise<void> {
    const wanted = dto.contents.flatMap((c) => (c.modelId ? [c.modelId] : []));
    if (!wanted.length) return;
    const known = new Set((await this.binders.list()).map((m) => String(m._id)));
    if (wanted.some((id) => !known.has(id))) throw new AppError(400, 'Modèle de classeur inconnu');
  }
}
