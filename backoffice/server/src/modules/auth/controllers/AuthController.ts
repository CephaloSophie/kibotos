import type { Request, Response } from 'express';
import { AppError } from '../../../core/errors/AppError.js';
import { validate } from '../../../core/http/validate.js';
import { StaffService } from '../../staff/services/StaffService.js';
import { changePasswordSchema } from '../dtos/changePasswordSchema.js';
import { loginSchema } from '../dtos/loginSchema.js';
import type { AuthService } from '../services/AuthService.js';
import type { SessionCookie } from '../services/SessionCookie.js';

export class AuthController {
  constructor(private readonly auth: AuthService, private readonly cookie: SessionCookie) {}

  login = async (req: Request, res: Response): Promise<void> => {
    const { token, staff } = await this.auth.login(validate(loginSchema, req.body), req.ip ?? 'inconnue', String(req.headers['user-agent'] ?? ''));
    this.cookie.write(res, token);
    res.json({ staff: StaffService.view(staff) });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    if (!req.staff) throw new AppError(401, 'Connexion requise');
    res.json({ staff: StaffService.view(req.staff) });
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    if (req.sessionHash) await this.auth.logout(req.sessionHash);
    this.cookie.clear(res);
    res.json({ ok: true });
  };

  changePassword = async (req: Request, res: Response): Promise<void> => {
    if (!req.staff || !req.sessionHash) throw new AppError(401, 'Connexion requise');
    const { currentPassword, newPassword } = validate(changePasswordSchema, req.body);
    await this.auth.changePassword(req.staff, req.sessionHash, currentPassword, newPassword);
    res.json({ ok: true });
  };
}
