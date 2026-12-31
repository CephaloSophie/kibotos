import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../../../core/errors/AppError.js';
import type { PasswordHasher } from '../../../core/security/PasswordHasher.js';
import { RateLimiter } from '../../../core/security/RateLimiter.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import { StaffStatus } from '../../staff/enums/StaffStatus.js';
import type { StaffRepository } from '../../staff/repositories/StaffRepository.js';
import { StaffService } from '../../staff/services/StaffService.js';
import type { StaffDocument } from '../../staff/types/StaffDocument.js';
import type { LoginDto } from '../dtos/loginSchema.js';
import type { StaffSessionRepository } from '../repositories/StaffSessionRepository.js';

const TOUCH_EVERY_MS = 5 * 60_000;
const LOGIN_WINDOW_MS = 15 * 60_000;

const hashOf = (token: string): string => createHash('sha256').update(token).digest('hex');

export class AuthService {
  private readonly limiter: RateLimiter;

  constructor(
    private readonly staff: StaffRepository,
    private readonly sessions: StaffSessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly audit: AuditService,
    private readonly sessionHours: number,
    maxAttempts: number,
  ) {
    this.limiter = new RateLimiter(maxAttempts, LOGIN_WINDOW_MS);
  }

  async login({ username, password }: LoginDto, ip: string, userAgent: string): Promise<{ token: string; staff: StaffDocument }> {
    const key = `${ip}|${username}`;
    const wait = this.limiter.take(key);
    if (wait) throw new AppError(429, `Trop d'essais. Réessayez dans ${Math.ceil(wait / 60)} min.`);

    const staff = await this.staff.findByUsername(username);
    const ok = staff ? await this.hasher.verify(password, staff.passwordHash) : await this.hasher.verifyDecoy(password);
    if (!staff || !ok) throw new AppError(401, 'Identifiant ou mot de passe incorrect');
    if (staff.status !== StaffStatus.Active) throw new AppError(403, 'Ce compte est désactivé');
    this.limiter.reset(key);

    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    await this.sessions.create({
      tokenHash: hashOf(token), staffId: staff._id, userAgent: userAgent.slice(0, 300), createdAt: now, lastSeenAt: now, expiresAt: this.expiry(now),
    });
    await this.staff.update(String(staff._id), { lastLoginAt: now });
    await this.audit.record(StaffService.actor(staff), AuditAction.Login, { type: 'staff', id: String(staff._id), label: staff.username });
    return { token, staff };
  }

  /** Le membre derrière un jeton. Relu à chaque appel : un rôle retiré l'est aussitôt. */
  async resolve(token: string): Promise<{ staff: StaffDocument; hash: string } | null> {
    const hash = hashOf(token);
    const session = await this.sessions.findLive(hash);
    if (!session) return null;
    const staff = await this.staff.findById(String(session.staffId));
    if (!staff || staff.status !== StaffStatus.Active) return null;
    const now = new Date();
    if (now.getTime() - session.lastSeenAt.getTime() > TOUCH_EVERY_MS) await this.sessions.touch(session._id, now, this.expiry(now));
    return { staff, hash };
  }

  async logout(hash: string): Promise<void> {
    await this.sessions.remove(hash);
  }

  async closeAll(staffId: string): Promise<void> {
    await this.sessions.removeAllOf(staffId);
  }

  async changePassword(staff: StaffDocument, hash: string, current: string, next: string): Promise<void> {
    if (!(await this.hasher.verify(current, staff.passwordHash))) throw new AppError(400, 'Mot de passe actuel incorrect');
    await this.staff.update(String(staff._id), { passwordHash: await this.hasher.hash(next) });
    await this.sessions.removeAllOf(String(staff._id), hash);
    await this.audit.record(StaffService.actor(staff), AuditAction.OwnPassword, { type: 'staff', id: String(staff._id), label: staff.username });
  }

  private expiry(from: Date): Date {
    return new Date(from.getTime() + this.sessionHours * 3_600_000);
  }
}
