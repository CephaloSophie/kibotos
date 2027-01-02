import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { ChipGroupComponent } from '../../../shared/components/chip-group.component';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import { ActionService } from '../../../shared/services/action.service';
import { debounce } from '../../../shared/services/debounce';
import type { PlayerRow } from '../models/player.model';
import { PlayerService } from '../services/player.service';

@Component({
  selector: 'bo-players-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, DatePipe, DecimalPipe, FormsModule, RouterLink, ChipGroupComponent, IconComponent, PageHeaderComponent, PaginatorComponent],
  templateUrl: './players-list.component.html',
})
export class PlayersListComponent {
  private readonly service = inject(PlayerService);
  private readonly action = inject(ActionService);
  private readonly router = inject(Router);
  readonly page = signal<Page<PlayerRow>>(EMPTY_PAGE);
  readonly chips = [{ value: '', label: 'Tous' }, { value: 'active', label: 'Actifs' }, { value: 'disabled', label: 'Désactivés' }];
  readonly search = debounce(() => void this.load(1));
  draft: { username: string; displayName: string; password: string } | null = null;
  q = '';
  status = '';
  limit = 25;
  private asked = 0;

  constructor() { void this.load(1); }

  async load(page: number): Promise<void> {
    const ask = ++this.asked;
    const found = await this.action.run(() => this.service.page({ q: this.q, status: this.status, page, limit: this.limit }));
    // Une réponse lente à une recherche déjà remplacée ne doit pas écraser la nouvelle.
    if (found && ask === this.asked) this.page.set(found.value);
  }

  async create(): Promise<void> {
    const draft = this.draft;
    if (!draft) return;
    const made = await this.action.run(() => this.service.create(draft), 'Joueur créé');
    if (made) await this.router.navigate(['/players', made.value._id]);
  }
}
