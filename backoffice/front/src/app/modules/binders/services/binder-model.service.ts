import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import type { BinderModel, BinderModelDraft } from '../models/binder-model.model';

@Injectable({ providedIn: 'root' })
export class BinderModelService {
  private readonly api = inject(ApiService);

  async list(): Promise<BinderModel[]> {
    return (await this.api.get<{ data: BinderModel[] }>('/binders')).data;
  }

  save(current: BinderModel | null, draft: BinderModelDraft): Promise<BinderModel> {
    return current ? this.api.put(`/binders/${current._id}`, { ...draft, version: current.version }) : this.api.post('/binders', draft);
  }
}
