import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import type { Dashboard } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);
  read(): Promise<Dashboard> { return this.api.get('/dashboard'); }
}
