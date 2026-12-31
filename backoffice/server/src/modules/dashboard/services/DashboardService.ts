import type { KibotosClient } from '../../kibotos/services/KibotosClient.js';
import { Permission } from '../../../core/access/Permission.js';
import { can } from '../../../core/access/permissions.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { DashboardView } from '../types/DashboardView.js';

/** L'accueil : ce que Kibôtos compte déjà, réuni en une réponse. */
export class DashboardService {
  constructor(private readonly kibotos: KibotosClient) {}

  async read(reader: Actor): Promise<DashboardView> {
    const economy = can(reader.role, Permission.EconomyManage);
    const [overview, summary, days] = await Promise.all([
      this.kibotos.get('/overview', reader),
      economy ? this.kibotos.get('/economy/summary', reader) : null,
      economy ? this.kibotos.get<{ data: unknown[] }>('/economy/days', reader) : null,
    ]);
    return { overview, summary, days: days?.data ?? null };
  }
}
