import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import type { StaffDraft, StaffMember } from '../models/staff-member.model';

@Injectable({ providedIn: 'root' })
export class StaffService {
  private readonly api = inject(ApiService);

  async list(): Promise<StaffMember[]> { return (await this.api.get<{ data: StaffMember[] }>('/staff')).data; }

  create({ username, displayName, email, role, password }: StaffDraft): Promise<StaffMember> {
    return this.api.post('/staff', { username, displayName, email, role, password });
  }

  update(id: string, { displayName, email, role, active }: StaffDraft): Promise<StaffMember> {
    return this.api.patch(`/staff/${id}`, { displayName, email, role, status: active ? 'active' : 'disabled' });
  }

  setPassword(id: string, password: string): Promise<unknown> { return this.api.post(`/staff/${id}/password`, { password }); }
}
