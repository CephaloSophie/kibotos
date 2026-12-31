import { AppError } from '../../../core/errors/AppError.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import { diffOf } from '../../audit/services/diffOf.js';
import type { PublicationService } from '../../publication/services/PublicationService.js';
import type { PublicationSection } from '../../publication/types/PublicationSection.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { BinderModelDto } from '../dtos/binderModelSchema.js';
import { BinderModelStatus } from '../enums/BinderModelStatus.js';
import type { BinderModelRepository } from '../repositories/BinderModelRepository.js';
import type { BinderModelDocument } from '../types/BinderModelDocument.js';

/** Le nombre que Kibôtos accepte dans une publication. */
const MODELS_MAX = 500;

/** Les classeurs qu'un joueur peut obtenir : combien de cartes, à quel prix. */
export class BinderModelService implements PublicationSection {
  readonly key = 'binderModels';

  constructor(
    private readonly models: BinderModelRepository,
    private readonly audit: AuditService,
    private readonly publications: PublicationService,
  ) {}

  list(): Promise<BinderModelDocument[]> {
    return this.models.list();
  }

  async create(dto: BinderModelDto, by: Actor): Promise<BinderModelDocument> {
    if (await this.models.count() >= MODELS_MAX) throw new AppError(409, `${MODELS_MAX} modèles au plus`);
    const doc = await this.models.create(dto);
    await this.audit.record(by, AuditAction.BinderModelCreate, { type: 'binderModel', id: String(doc._id), label: doc.name });
    await this.publications.publish(by);
    return doc;
  }

  /** Les classeurs déjà obtenus gardent leur nom et leur capacité : seule la suite change. */
  async update(id: string, version: number, dto: BinderModelDto, by: Actor): Promise<BinderModelDocument> {
    const before = await this.models.findById(id);
    if (!before) throw new AppError(404, 'Modèle de classeur introuvable');
    const after = await this.models.update(id, version, dto);
    if (!after) throw new AppError(409, 'Quelqu\'un vient de modifier ce modèle : rechargez la page avant d\'enregistrer', 'version-depassee');
    const changes = diffOf(before, after, ['name', 'description', 'capacity', 'priceDiamonds', 'order', 'status']);
    if (changes.length) {
      await this.audit.record(by, AuditAction.BinderModelUpdate, { type: 'binderModel', id, label: after.name }, { changes });
      await this.publications.publish(by);
    }
    return after;
  }

  async started(): Promise<boolean> {
    return (await this.models.count()) > 0;
  }

  /** Archivés compris : une offre en vente peut encore en livrer un. */
  async build(): Promise<unknown> {
    return (await this.models.list()).map((m) => ({
      id: String(m._id), name: m.name, description: m.description, capacity: m.capacity,
      priceDiamonds: m.priceDiamonds, active: m.status === BinderModelStatus.Active,
    }));
  }
}
