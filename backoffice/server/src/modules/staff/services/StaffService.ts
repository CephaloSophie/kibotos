import { Types } from 'mongoose';
import { AppError } from '../../../core/errors/AppError.js';
import type { PasswordHasher } from '../../../core/security/PasswordHasher.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import { diffOf } from '../../audit/services/diffOf.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import type { CreateStaffDto } from '../dtos/createStaffSchema.js';
import type { UpdateStaffDto } from '../dtos/updateStaffSchema.js';
import { StaffRole } from '../../../core/access/StaffRole.js';
import { StaffStatus } from '../enums/StaffStatus.js';
import type { StaffRepository } from '../repositories/StaffRepository.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { StaffDocument } from '../types/StaffDocument.js';
import type { StaffView } from '../types/StaffView.js';
import { ROLE_LABELS, canReview, permissionsOf } from '../../../core/access/permissions.js';

/** Les comptes de l'équipe. Il reste toujours un super administrateur actif. */
export class StaffService {
  /** Rappelé quand un compte perd ses accès : `auth` y ferme ses sessions. */
  onAccessChanged: (staffId: string) => Promise<void> = async () => {};

  constructor(
    private readonly staff: StaffRepository,
    private readonly hasher: PasswordHasher,
    private readonly audit: AuditService,
  ) {}

  static view(doc: StaffDocument): StaffView {
    return {
      _id: String(doc._id),
      username: doc.username,
      displayName: doc.displayName,
      email: doc.email ?? null,
      role: doc.role,
      roleLabel: ROLE_LABELS[doc.role],
      status: doc.status,
      permissions: permissionsOf(doc.role),
      createdAt: doc.createdAt,
      lastLoginAt: doc.lastLoginAt,
    };
  }

  static actor(doc: StaffDocument): Actor {
    return { _id: String(doc._id), username: doc.username, displayName: doc.displayName, role: doc.role };
  }

  async list(): Promise<StaffView[]> {
    return (await this.staff.list()).map(StaffService.view);
  }

  /** `kibotosId` : le compte joueur de la même personne, pour qu'elle garde ses brouillons. */
  async create(dto: CreateStaffDto, by: Actor | null, kibotosId: string | null = null): Promise<StaffView> {
    if (await this.staff.findByUsername(dto.username)) throw new AppError(409, `L'identifiant « ${dto.username} » est déjà pris`);
    const doc = await this.staff.create({
      ...(kibotosId ? { _id: new Types.ObjectId(kibotosId) } : {}),
      username: dto.username,
      displayName: dto.displayName || dto.username,
      ...(dto.email ? { email: dto.email.toLowerCase() } : {}),
      passwordHash: await this.hasher.hash(dto.password),
      role: dto.role,
      status: StaffStatus.Active,
    });
    await this.audit.record(by, AuditAction.StaffCreate, { type: 'staff', id: String(doc._id), label: doc.username }, { meta: { role: doc.role } });
    return StaffService.view(doc);
  }

  async update(id: string, dto: UpdateStaffDto, by: Actor): Promise<StaffView> {
    const before = await this.require(id);
    const self = id === by._id;
    if (self && dto.role && dto.role !== before.role) throw new AppError(400, 'Vous ne pouvez pas changer votre propre rôle');
    if (self && dto.status === StaffStatus.Disabled) throw new AppError(400, 'Vous ne pouvez pas désactiver votre propre compte');

    const losesTop = before.role === StaffRole.SuperAdmin && before.status === StaffStatus.Active
      && ((dto.role && dto.role !== StaffRole.SuperAdmin) || dto.status === StaffStatus.Disabled);
    if (losesTop && !(await this.staff.countActiveSuperAdmins(id))) {
      throw new AppError(400, 'Il doit rester au moins un super administrateur actif');
    }

    const { email, ...rest } = dto;
    const set: Partial<StaffDocument> = { ...rest, ...(email ? { email: email.toLowerCase() } : {}) };
    const after = await this.staff.update(id, set, email === '' || email === null ? { email: '' } : {});
    if (!after) throw new AppError(404, 'Compte introuvable');
    const changes = diffOf(before, after, ['displayName', 'email', 'role', 'status']);
    if (changes.length) {
      if (before.role !== after.role || after.status === StaffStatus.Disabled) await this.onAccessChanged(id);
      await this.audit.record(by, AuditAction.StaffUpdate, { type: 'staff', id, label: after.username }, { changes });
    }
    return StaffService.view(after);
  }

  async setPassword(id: string, password: string, by: Actor): Promise<void> {
    const target = await this.require(id);
    await this.staff.update(id, { passwordHash: await this.hasher.hash(password) });
    await this.onAccessChanged(id);
    await this.audit.record(by, AuditAction.StaffPassword, { type: 'staff', id, label: target.username });
  }

  /** Qui peut valider l'envoi de `submitter`. */
  async reviewersFor(submitter: { _id: string; role: StaffRole }, type: 'series' | 'category'): Promise<StaffView[]> {
    const team = await this.staff.listActiveByRoles([StaffRole.Admin, StaffRole.SuperAdmin]);
    return team
      .filter((s) => String(s._id) !== submitter._id && canReview(s.role, submitter.role, type))
      .map(StaffService.view);
  }

  async require(id: string): Promise<StaffDocument> {
    const doc = await this.staff.findById(id);
    if (!doc) throw new AppError(404, 'Compte introuvable');
    return doc;
  }
}
