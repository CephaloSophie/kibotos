import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, input, signal, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EMPTY_PAGE, type Page } from '../../../core/api/page.model';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PaginatorComponent } from '../../../shared/components/paginator.component';
import { StatTileComponent } from '../../../shared/components/stat-tile.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { GrantFormComponent } from '../components/grant-form.component';
import type { Player } from '../models/player.model';
import type { WalletOperation } from '../models/wallet-operation.model';
import { PlayerService } from '../services/player.service';

const TYPES: Partial<Record<string, string>> = { daily: 'Connexion', welcome: 'Inscription', purchase: 'Achat', binder: 'Conversion', grant: 'Don' };
const STATES: Partial<Record<string, string>> = { done: 'Fait', pending: 'En cours', refused: 'Refusé', abandoned: 'Abandonné' };

@Component({
  selector: 'bo-player-detail',
  imports: [EmptyComponent, DatePipe, DecimalPipe, FormsModule, RouterLink, IconComponent, PageHeaderComponent, PaginatorComponent, StatTileComponent, GrantFormComponent],
  template: `
    @if (player(); as p) {
      <k-page-header [title]="p.displayName" icon="user" [subtitle]="p.username + ' · inscription le ' + (p.createdAt | date: 'd MMMM y')">
        <a class="btn btn-ghost" routerLink="/players"><k-icon name="arrow-left" [size]="14" /> Joueurs</a>
        <button class="btn btn-secondary" (click)="password(p)"><k-icon name="lock" [size]="14" /> Mot de passe</button>
        @if (p.status === 'active') { <button class="btn btn-danger" (click)="setStatus(p, 'disabled')">Désactiver</button> }
        @else { <button class="btn btn-success" (click)="setStatus(p, 'active')">Réactiver</button> }
      </k-page-header>
      <div class="stack">
        @if (p.status === 'disabled') { <div class="danger-box">Ce compte est désactivé : le joueur ne peut plus se connecter.</div> }
        <div class="kpis">
          <k-stat-tile label="Diamants" [value]="p.wallet.diamonds" icon="diamond" [hint]="p.wallet.streak + ' jour(s) de suite'" />
          <k-stat-tile label="VIP" [value]="p.wallet.vipUntil ? (p.wallet.vipUntil | date: 'd MMM y') ?? '' : 'Non'" icon="crown" />
          <k-stat-tile label="Classeurs" [value]="p.binders.used + ' sur ' + p.binders.max" icon="book" />
          <k-stat-tile label="Scans du jour" [value]="p.scans.limit === null ? p.scans.used : p.scans.used + ' sur ' + p.scans.limit" icon="scan-face" [hint]="p.scans.credits + ' en réserve'" />
          <k-stat-tile label="Cartes différentes" [value]="p.cards" icon="cards" [hint]="p.copies + ' exemplaires'" />
        </div>
        <form class="card" (ngSubmit)="saveLimit(p)">
          <h2 class="section-title">Limite de classeurs</h2>
          <p class="section-sub">Une limite propre remplace celle du compte gratuit. Les classeurs obtenus s'y ajoutent{{ obtained(p) }}.</p>
          <div class="btn-row"><input name="max" type="number" min="1" max="1000" [(ngModel)]="maxBinders" placeholder="Celle du compte gratuit" aria-label="Limite de classeurs" class="limit">
            <button class="btn btn-secondary" [disabled]="maxBinders === p.maxBinders">Enregistrer</button></div>
        </form>
        <bo-grant-form [playerId]="p._id" (given)="refresh()" />
        <section class="card table-card">
          <h2 class="section-title pad">Opérations</h2>
          <table>
            <thead><tr><th>Date</th><th>Opération</th><th class="num">Diamants</th><th>Reçu</th><th>État</th></tr></thead>
            <tbody>
              @for (o of operations().data; track o._id) {
                <tr>
                  <td>{{ o.at | date: 'd MMM y, HH:mm' }}</td>
                  <td><span class="strong">{{ types[o.type] ?? o.type }}</span><span class="cell-sub">{{ o.label }}{{ o.actor ? ', par ' + o.actor.displayName : '' }}</span></td>
                  <td class="num">{{ o.effect.diamonds > 0 ? '+' : '' }}{{ o.effect.diamonds | number }}</td>
                  <td>{{ received(o) }}</td>
                  <td>{{ states[o.status] ?? o.status }}</td>
                </tr>
              } @empty { <tr><td colspan="5" class="empty-state"><bo-empty>Aucune opération.</bo-empty></td></tr> }
            </tbody>
          </table>
        </section>
        <k-paginator [page]="operations().meta.page" [pages]="operations().meta.pages" [total]="operations().meta.total" [pageSize]="20" [sizes]="[20]" (pageChange)="loadOperations($event)" />
      </div>
    }
  `,
  styles: [`.pad { padding: 16px 16px 8px; } .limit { width: 230px; }`],
})
export class PlayerDetailComponent implements OnInit {
  private readonly service = inject(PlayerService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  readonly id = input.required<string>();
  readonly types = TYPES;
  readonly states = STATES;
  readonly player = signal<Player | null>(null);
  readonly operations = signal<Page<WalletOperation>>(EMPTY_PAGE);
  maxBinders: number | null = null;

  ngOnInit(): void { void this.refresh(); }

  obtained(p: Player): string {
    return p.wallet.binders.length ? ` : ${p.wallet.binders.map((b) => b.name).join(', ')}` : '';
  }

  received({ effect }: WalletOperation): string {
    return [
      effect.vipDays && `${effect.vipDays} j VIP`, effect.scans && `${effect.scans} scans`, ...effect.binders.map((b) => b.name),
    ].filter(Boolean).join(', ') || '—';
  }

  async refresh(): Promise<void> {
    const found = await this.action.run(() => this.service.read(this.id()));
    if (!found) return;
    this.player.set(found.value);
    this.maxBinders = found.value.maxBinders;
    await this.loadOperations(1);
  }

  async loadOperations(page: number): Promise<void> {
    const found = await this.action.run(() => this.service.operations(this.id(), page));
    if (found) this.operations.set(found.value);
  }

  async saveLimit(p: Player): Promise<void> {
    if (await this.action.run(() => this.service.update(p._id, { maxBinders: this.maxBinders }), 'Limite enregistrée')) await this.refresh();
  }

  async setStatus(p: Player, status: 'active' | 'disabled'): Promise<void> {
    if (status === 'disabled' && !(await this.dialog.confirm({
      title: `Désactiver ${p.displayName} ?`, message: 'Le joueur est déconnecté tout de suite. Sa collection reste intacte.', confirmLabel: 'Désactiver',
    }))) return;
    if (await this.action.run(() => this.service.update(p._id, { status }), 'Compte mis à jour')) await this.refresh();
  }

  async password(p: Player): Promise<void> {
    const value = await this.dialog.prompt({ title: `Nouveau mot de passe pour ${p.displayName}`, message: 'Le joueur sera déconnecté partout.', inputType: 'password' });
    if (value) await this.action.run(() => this.service.setPassword(p._id, value), 'Mot de passe changé');
  }
}
