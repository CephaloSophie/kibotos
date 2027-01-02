import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { StoreAccountFormComponent } from '../components/store-account-form.component';
import type { StoreAccount } from '../models/store-account.model';
import { StoreAccountService } from '../services/store-account.service';

@Component({
  selector: 'bo-store-accounts',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [PageHeaderComponent, StoreAccountFormComponent],
  template: `
    <k-page-header title="Paiements des stores" icon="wallet" subtitle="Les comptes Google Play et App Store qui serviront à vérifier un achat en euros." />
    <div class="warning-box">L'achat en euros n'est pas encore branché dans l'application. Cet écran relie les comptes et teste les clés ; aucun paiement ne passe encore.</div>
    @if (state(); as s) {
      @if (!s.vaultReady) { <div class="danger-box">Réglez <span class="mono">BACKOFFICE_MASTER_KEY</span> sur le serveur pour pouvoir enregistrer une clé : elle est chiffrée avec elle.</div> }
      <div class="stack">
        @for (a of s.data; track a._id) { <bo-store-account-form [account]="a" [vaultReady]="s.vaultReady" /> }
      </div>
    }
  `,
})
export class StoreAccountsComponent {
  readonly state = signal<{ vaultReady: boolean; data: StoreAccount[] } | null>(null);

  constructor() {
    const service = inject(StoreAccountService);
    void inject(ActionService).run(() => service.list()).then((r) => { if (r) this.state.set(r.value); });
  }
}
