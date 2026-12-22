import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api/api.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { SaveBarComponent } from '../../publication/components/save-bar.component';
import { PublicationService } from '../../publication/services/publication.service';
import { SettingEditor } from '../../publication/services/setting-editor';
import type { AccountSettings } from '../models/account-settings.model';

@Component({
  selector: 'bo-account-settings',
  imports: [FormsModule, PageHeaderComponent, SaveBarComponent],
  template: `
    <k-page-header title="Compte gratuit et VIP" icon="settings" subtitle="Ce qu'un joueur reçoit en s'inscrivant, et ce que le VIP ajoute." />
    @if (editor.draft; as d) {
      <form class="stack" (ngSubmit)="editor.save()">
        <section class="card">
          <h2 class="section-title">Compte gratuit</h2>
          <p class="section-sub">Baisser une limite ne retire rien à un joueur : il ne peut plus en ajouter.</p>
          <div class="fields">
            <div class="form-field"><label for="a-binders">Classeurs à l'inscription</label>
              <input id="a-binders" name="freeBinders" type="number" min="0" max="1000" [(ngModel)]="d.freeBinders" required>
              <small>Un joueur dont la limite a été réglée à la main garde la sienne.</small></div>
            <div class="form-field"><label for="a-cap">Cartes par classeur gratuit</label>
              <input id="a-cap" name="capacity" type="number" min="1" [(ngModel)]="d.freeBinderCapacity" placeholder="Sans limite">
              <small>Une série plus grande demandera un classeur plus grand. Vide : sans limite.</small></div>
            <div class="form-field"><label for="a-scans">Cartes scannées par jour</label>
              <input id="a-scans" name="scans" type="number" min="0" [(ngModel)]="d.freeScansPerDay" placeholder="Sans limite">
              <small>Vide : sans limite. 0 : aucun scan gratuit. La saisie au clavier reste toujours libre.</small></div>
          </div>
        </section>
        <section class="card">
          <h2 class="section-title">Pendant un jour VIP</h2>
          <p class="section-sub">Les jours VIP se vendent dans la boutique ou s'offrent à l'inscription.</p>
          <div class="fields">
            <div class="form-field"><label for="v-binders">Classeurs de plus</label>
              <input id="v-binders" name="vipBinders" type="number" min="0" max="1000" [(ngModel)]="d.vipExtraBinders" required></div>
            <div class="form-field"><label for="v-scans">Cartes scannées par jour</label>
              <input id="v-scans" name="vipScans" type="number" min="0" [(ngModel)]="d.vipScansPerDay" placeholder="Sans limite"></div>
          </div>
        </section>
        <section class="card">
          <h2 class="section-title">Cadeau d'inscription</h2>
          <p class="section-sub">Donné une seule fois, aux comptes créés après l'enregistrement.</p>
          <div class="fields">
            <div class="form-field"><label for="w-dia">Diamants</label><input id="w-dia" name="wDiamonds" type="number" min="0" [(ngModel)]="d.welcome.diamonds" required></div>
            <div class="form-field"><label for="w-vip">Jours VIP</label><input id="w-vip" name="wVip" type="number" min="0" [(ngModel)]="d.welcome.vipDays" required></div>
            <div class="form-field"><label for="w-scan">Scans</label><input id="w-scan" name="wScans" type="number" min="0" [(ngModel)]="d.welcome.scans" required></div>
          </div>
        </section>
        <bo-save-bar [editor]="editor" />
      </form>
    }
  `,
})
export class AccountSettingsComponent {
  readonly editor = new SettingEditor<AccountSettings>('/accounts', inject(ApiService), inject(ActionService), inject(PublicationService));
}
