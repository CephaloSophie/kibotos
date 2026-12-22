import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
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
  imports: [EmptyComponent, DatePipe, DecimalPipe, FormsModule, RouterLink, ChipGroupComponent, IconComponent, PageHeaderComponent, PaginatorComponent],
  template: `
    <k-page-header title="Joueurs" icon="users" subtitle="Les collectionneurs, leurs classeurs et leur portefeuille.">
      <button class="btn btn-primary" (click)="draft = { username: '', displayName: '', password: '' }"><k-icon name="plus" [size]="14" /> Nouveau joueur</button>
    </k-page-header>
    @if (draft; as d) {
      <form class="card stack" (ngSubmit)="create()">
        <div class="fields">
          <div class="form-field"><label for="p-user">Identifiant</label><input id="p-user" name="username" [(ngModel)]="d.username" autocomplete="off" required></div>
          <div class="form-field"><label for="p-name">Nom affiché</label><input id="p-name" name="displayName" [(ngModel)]="d.displayName"></div>
          <div class="form-field"><label for="p-pass">Mot de passe</label><input id="p-pass" name="password" type="password" [(ngModel)]="d.password" autocomplete="new-password" required></div>
        </div>
        <div class="btn-row end"><button type="button" class="btn btn-ghost" (click)="draft = null">Annuler</button><button class="btn btn-primary" [disabled]="!d.username || !d.password">Créer</button></div>
      </form>
    }
    <div class="filters">
      <div class="search-box"><k-icon name="search" [size]="16" /><input type="search" [(ngModel)]="q" (ngModelChange)="search()" placeholder="Début du nom, de l'identifiant ou de l'e-mail" aria-label="Chercher un joueur"></div>
      <k-chip-group [items]="chips" [value]="status" (valueChange)="status = $event; load(1)" ariaLabel="État" />
    </div>
    <div class="card table-card">
      <table>
        <thead><tr><th>Joueur</th><th class="num">Cartes</th><th class="num">Classeurs</th><th class="num">Diamants</th><th>VIP</th><th>Dernière connexion</th><th>État</th></tr></thead>
        <tbody>
          @for (p of page().data; track p._id) {
            <tr>
              <td><a class="strong" [routerLink]="['/players', p._id]">{{ p.displayName }}</a><span class="cell-sub">{{ p.username }}</span></td>
              <td class="num">{{ p.cards | number }}<span class="cell-sub">{{ p.copies | number }} ex.</span></td>
              <td class="num">{{ p.bindersUsed }}</td>
              <td class="num">{{ p.diamonds | number }}</td>
              <td>{{ p.vipUntil ? 'jusqu\\'au ' + (p.vipUntil | date: 'd MMM y') : '—' }}</td>
              <td>{{ p.lastLoginAt ? (p.lastLoginAt | date: 'd MMM y') : 'Jamais' }}</td>
              <td><span class="badge {{ p.status === 'active' ? 'success' : 'danger' }}">{{ p.status === 'active' ? 'Actif' : 'Désactivé' }}</span></td>
            </tr>
          } @empty { <tr><td colspan="7" class="empty-state"><bo-empty>Aucun joueur ne correspond.</bo-empty></td></tr> }
        </tbody>
      </table>
    </div>
    <k-paginator [page]="page().meta.page" [pages]="page().meta.pages" [total]="page().meta.total" [pageSize]="limit" [sizes]="[25, 50, 100]"
                 (pageChange)="load($event)" (pageSizeChange)="limit = $event; load(1)" />
  `,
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
