import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import type { OfferStatus } from '../enums/offer-status.enum';
import type { Offer, OfferDraft } from '../models/offer.model';

@Injectable({ providedIn: 'root' })
export class OfferService {
  private readonly api = inject(ApiService);

  async list(status: string): Promise<Offer[]> {
    return (await this.api.get<{ data: Offer[] }>('/offers', { status })).data;
  }

  read(id: string): Promise<Offer> { return this.api.get(`/offers/${id}`); }
  /** `current` : l'offre telle qu'elle a été lue, ou rien pour une nouvelle. */
  save(current: Offer | null, draft: OfferDraft): Promise<Offer> { return current ? this.api.put(`/offers/${current._id}`, { ...draft, version: current.version }) : this.api.post('/offers', draft); }
  setStatus(id: string, status: OfferStatus): Promise<Offer> { return this.api.post(`/offers/${id}/status`, { status }); }
  duplicate(id: string): Promise<Offer> { return this.api.post(`/offers/${id}/duplicate`); }
}
