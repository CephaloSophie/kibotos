import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import type { CategoryDraft, Category } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly api = inject(ApiService);

  async list(status = ''): Promise<Category[]> { return (await this.api.get<{ data: Category[] }>('/catalog/categories', { status })).data; }
  save(id: string | null, draft: CategoryDraft): Promise<Category> { return id ? this.api.patch(`/catalog/categories/${id}`, draft) : this.api.post('/catalog/categories', draft); }
  remove(id: string): Promise<unknown> { return this.api.delete(`/catalog/categories/${id}`); }
  withdraw(id: string): Promise<unknown> { return this.api.post(`/catalog/categories/${id}/withdraw`); }
  publish(id: string): Promise<unknown> { return this.api.post(`/catalog/categories/${id}/publish`); }
}
