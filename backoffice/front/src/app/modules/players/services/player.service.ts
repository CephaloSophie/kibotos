import { Injectable, inject } from '@angular/core';
import { ApiService, type QueryParams } from '../../../core/api/api.service';
import type { Page } from '../../../core/api/page.model';
import type { Grant } from '../models/grant.model';
import type { Player, PlayerRow } from '../models/player.model';
import type { WalletOperation } from '../models/wallet-operation.model';

@Injectable({ providedIn: 'root' })
export class PlayerService {
  private readonly api = inject(ApiService);

  page(params: QueryParams): Promise<Page<PlayerRow>> { return this.api.get('/players', params); }
  read(id: string): Promise<Player> { return this.api.get(`/players/${id}`); }
  create(body: { username: string; password: string; displayName: string }): Promise<PlayerRow> { return this.api.post('/players', body); }
  update(id: string, body: { status?: string; displayName?: string; maxBinders?: number | null }): Promise<unknown> { return this.api.patch(`/players/${id}`, body); }
  setPassword(id: string, password: string): Promise<unknown> { return this.api.post(`/players/${id}/password`, { password }); }
  /** `opId` : le même pour un nouvel essai du même don, qui ne compte alors qu'une fois. */
  grant(id: string, opId: string, grant: Grant): Promise<unknown> { return this.api.post(`/players/${id}/grants`, { opId, ...grant, modelId: grant.modelId || undefined }); }
  operations(id: string, page: number): Promise<Page<WalletOperation>> { return this.api.get(`/players/${id}/operations`, { page, limit: 20 }); }
}
