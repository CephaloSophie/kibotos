import { Injectable, inject } from '@angular/core';
import { ApiService, type QueryParams } from '../../../core/api/api.service';
import type { Page } from '../../../core/api/page.model';
import type { AuditLine } from '../../../shared/models/audit-line.model';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly api = inject(ApiService);

  /** Deux journaux : celui du back-office, et celui que Kibôtos tient sur son catalogue et ses joueurs. */
  page(source: 'backoffice' | 'kibotos', params: QueryParams): Promise<Page<AuditLine>> {
    return this.api.get(source === 'kibotos' ? '/audit/kibotos' : '/audit', params);
  }
}
