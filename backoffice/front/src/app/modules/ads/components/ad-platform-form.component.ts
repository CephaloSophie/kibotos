import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';
import type { AdPlatform } from '../models/ad-settings.model';

/** Les identifiants AdMob d'un système : l'application, puis un bloc par format. */
@Component({
  selector: 'bo-ad-platform-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
  template: `
    <section class="card">
      <h2 class="section-title">{{ label() }}</h2>
      <p class="section-sub">Dans AdMob : Applications → Paramètres de l'application, puis Blocs d'annonces.</p>
      <div class="fields">
        <div class="form-field wide"><label [for]="id() + '-app'">Identifiant de l'application</label>
          <input [id]="id() + '-app'" [name]="id() + 'App'" [(ngModel)]="value().appId" placeholder="ca-app-pub-0000000000000000~0000000000" class="mono" spellcheck="false"></div>
        @for (f of formats; track f.key) {
          <div class="form-field"><label [for]="id() + f.key">{{ f.label }}</label>
            <input [id]="id() + f.key" [name]="id() + f.key" [(ngModel)]="value()[f.key]" placeholder="ca-app-pub-0000000000000000/0000000000" class="mono" spellcheck="false"></div>
        }
      </div>
    </section>
  `,
})
export class AdPlatformFormComponent {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input.required<AdPlatform>();
  readonly formats: { key: 'banner' | 'interstitial' | 'appOpen'; label: string }[] = [
    { key: 'banner', label: 'Bloc bannière' },
    { key: 'interstitial', label: 'Bloc interstitiel' },
    { key: 'appOpen', label: 'Bloc à l\'ouverture' },
  ];
}
