import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from '../api/api.service';
import type { StaffSession } from './staff-session.model';

/** La session de l'équipe. Le cookie est HttpOnly : seul le serveur sait dire qui est connecté. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  readonly staff = signal<StaffSession | null>(null);

  /** Au démarrage, avant la première page. */
  async load(): Promise<void> {
    try {
      this.staff.set((await this.api.get<{ staff: StaffSession }>('/auth/me')).staff);
    } catch {
      this.staff.set(null);
    }
  }

  async login(username: string, password: string): Promise<void> {
    this.staff.set((await this.api.post<{ staff: StaffSession }>('/auth/login', { username, password })).staff);
  }

  changePassword(currentPassword: string, newPassword: string): Promise<unknown> {
    return this.api.post('/auth/password', { currentPassword, newPassword });
  }

  /** La page repart de zéro : rien du compte précédent ne reste en mémoire. */
  async logout(): Promise<void> {
    await this.api.post('/auth/logout').catch(() => undefined);
    window.location.assign('/login');
  }

  can(permission: string): boolean {
    return this.staff()?.permissions.some((p) => p === permission) ?? false;
  }
}
