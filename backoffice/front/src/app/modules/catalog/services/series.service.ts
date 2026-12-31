import { Injectable, inject } from '@angular/core';
import { ApiService, type QueryParams } from '../../../core/api/api.service';
import type { Page } from '../../../core/api/page.model';
import type { AuditLine } from '../../../shared/models/audit-line.model';
import type { Card, CardDraft } from '../models/card.model';
import type { Goal, SeriesGoals } from '../models/goal.model';
import type { SeriesDraft } from '../models/series-draft.model';
import type { Series, SeriesRow } from '../models/series.model';

const BOOSTER_MAX = 50;

@Injectable({ providedIn: 'root' })
export class SeriesService {
  private readonly api = inject(ApiService);

  page(params: QueryParams): Promise<Page<SeriesRow> & { counts: Record<string, number> }> { return this.api.get('/catalog/series', params); }
  read(id: string): Promise<Series> { return this.api.get(`/catalog/series/${id}`); }
  create(draft: SeriesDraft): Promise<Series> { return this.api.post('/catalog/series', this.body(draft)); }
  update(id: string, draft: SeriesDraft): Promise<Series> { return this.api.patch(`/catalog/series/${id}`, this.body(draft)); }
  remove(id: string): Promise<unknown> { return this.api.delete(`/catalog/series/${id}`); }
  withdraw(id: string): Promise<unknown> { return this.api.post(`/catalog/series/${id}/withdraw`); }
  publish(id: string): Promise<unknown> { return this.api.post(`/catalog/series/${id}/publish`); }
  history(id: string, page: number): Promise<Page<AuditLine>> { return this.api.get(`/catalog/series/${id}/history`, { page, limit: 30 }); }
  import(form: FormData): Promise<{ seriesId: string; cardsImported: number; imagesWritten: number; series: Series }> { return this.api.post('/catalog/series/import', form); }

  goals(id: string): Promise<SeriesGoals> { return this.api.get(`/catalog/series/${id}/goals`); }
  saveGoals(id: string, goals: readonly Goal[]): Promise<Series> { return this.api.patch(`/catalog/series/${id}`, { goals }); }

  cards(id: string, params: QueryParams): Promise<Page<Card>> { return this.api.get(`/catalog/series/${id}/cards`, params); }
  removeCard(cardId: string): Promise<unknown> { return this.api.delete(`/catalog/series/cards/${cardId}`); }

  /** `full` faux : seul le prix part, le reste appartient à qui peut modifier la série. */
  saveCard(seriesId: string, cardId: string | null, draft: CardDraft, full: boolean): Promise<Card> {
    const { versions, imageBase64, index, ...fields } = draft;
    const body = full
      ? {
        ...fields,
        ...(index ? { index } : {}),
        versions: versions.split(',').map((v) => v.trim()).filter(Boolean),
        ...(imageBase64 ? { imageBase64 } : {}),
      }
      : { basePriceEur: draft.basePriceEur };
    return cardId ? this.api.patch(`/catalog/series/cards/${cardId}`, body) : this.api.post(`/catalog/series/${seriesId}/cards`, body);
  }

  private body({ boosterSize, boosterRepeats, printedTotal, ...fields }: SeriesDraft): object {
    // Rien de réglé : la série garde le booster par défaut (50 cartes, répétitions non comptées).
    const booster = !boosterSize && !boosterRepeats ? null : { size: boosterSize || BOOSTER_MAX, countRepeats: boosterRepeats };
    return { ...fields, code: fields.code || undefined, printedTotal: printedTotal ?? 0, booster };
  }
}
