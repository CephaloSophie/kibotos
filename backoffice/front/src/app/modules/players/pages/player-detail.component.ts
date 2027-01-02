import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal, type OnInit } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, DatePipe, DecimalPipe, FormsModule, RouterLink, IconComponent, PageHeaderComponent, PaginatorComponent, StatTileComponent, GrantFormComponent],
  templateUrl: './player-detail.component.html',
  styleUrl: './player-detail.component.scss',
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
