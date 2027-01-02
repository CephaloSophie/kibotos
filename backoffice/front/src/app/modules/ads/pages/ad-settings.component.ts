import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api/api.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { SaveBarComponent } from '../../publication/components/save-bar.component';
import { PublicationService } from '../../publication/services/publication.service';
import { SettingEditor } from '../../publication/services/setting-editor';
import { AdPlatformFormComponent } from '../components/ad-platform-form.component';
import { AdPlacement } from '../enums/ad-placement.enum';
import type { AdSettings } from '../models/ad-settings.model';

@Component({
  selector: 'bo-ad-settings',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, PageHeaderComponent, SaveBarComponent, AdPlatformFormComponent],
  template: `
    <k-page-header title="Publicité AdMob" icon="megaphone" subtitle="Identifiants Android et iPhone, emplacements et fréquence." />
    <div class="warning-box">L'application mobile n'affiche encore aucune annonce : le SDK AdMob et le recueil du consentement restent à y ajouter. Ces réglages l'attendent.</div>
    @if (editor.draft; as d) {
      <form class="stack" (ngSubmit)="editor.save()">
        <section class="card stack">
          <label class="form-check"><input type="checkbox" name="enabled" [(ngModel)]="d.enabled"><span>Annonces actives</span></label>
          <label class="form-check"><input type="checkbox" name="testMode" [(ngModel)]="d.testMode"><span>Mode test
            <small>Des annonces factices de Google. À garder jusqu'à la publication : cliquer ses propres annonces fait fermer un compte AdMob.</small></span></label>
          <label class="form-check"><input type="checkbox" name="hiddenForVip" [(ngModel)]="d.hiddenForVip"><span>Aucune annonce pour les VIP</span></label>
        </section>
        <bo-ad-platform-form id="android" label="Android" [value]="d.android" />
        <bo-ad-platform-form id="ios" label="iPhone et iPad" [value]="d.ios" />
        <section class="card">
          <h2 class="section-title">Où et quand</h2>
          <p class="section-sub">Jamais pendant un scan ni sur le classeur ouvert.</p>
          <div class="fields">
            @for (p of placements; track p.key) {
              <label class="form-check"><input type="checkbox" [name]="p.key" [(ngModel)]="d.placements[p.key]"><span>{{ p.label }}<small>{{ p.hint }}</small></span></label>
            }
            <div class="form-field"><label for="ad-gap">Secondes entre deux annonces plein écran</label>
              <input id="ad-gap" name="gap" type="number" min="30" [(ngModel)]="d.minSecondsBetweenInterstitials" required></div>
          </div>
        </section>
        <bo-save-bar [editor]="editor" />
      </form>
    }
  `,
})
export class AdSettingsComponent {
  readonly editor = new SettingEditor<AdSettings>('/ads', inject(ApiService), inject(ActionService), inject(PublicationService));
  readonly placements = [
    { key: AdPlacement.HomeBanner, label: 'Bannière à l\'accueil', hint: 'En bas, au-dessus du menu' },
    { key: AdPlacement.CollectionBanner, label: 'Bannière dans « Mes cartes »', hint: 'En bas de la liste' },
    { key: AdPlacement.AfterBatch, label: 'Après un lot validé', hint: 'Plein écran, format interstitiel' },
    { key: AdPlacement.AppOpen, label: 'À l\'ouverture', hint: 'Plein écran, au lancement' },
  ];
}
