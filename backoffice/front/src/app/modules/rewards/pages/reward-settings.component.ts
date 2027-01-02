import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api/api.service';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { SaveBarComponent } from '../../publication/components/save-bar.component';
import { PublicationService } from '../../publication/services/publication.service';
import { SettingEditor } from '../../publication/services/setting-editor';
import type { RewardSettings } from '../models/reward-settings.model';

const DAYS_MAX = 31;

@Component({
  selector: 'bo-reward-settings',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, IconComponent, PageHeaderComponent, SaveBarComponent],
  template: `
    <k-page-header title="Diamants de connexion" icon="diamond" subtitle="Un joueur gagne des diamants une fois par jour, en ouvrant Kibôtos. Un jour manqué ramène au premier." />
    @if (editor.draft; as d) {
      <form class="stack" (ngSubmit)="editor.save()">
        <section class="card stack">
          <label class="form-check"><input type="checkbox" name="enabled" [(ngModel)]="d.enabled"><span>Donner des diamants à la connexion
            <small>Décoché : les diamants déjà gagnés restent aux joueurs.</small></span></label>
          <div class="fields"><div class="form-field"><label for="r-vip">Multiplicateur VIP</label>
            <input id="r-vip" name="vip" type="number" min="1" max="10" [(ngModel)]="d.vipMultiplier" required><small>1 : le VIP reçoit autant que les autres.</small></div></div>
        </section>
        <section class="card">
          <h2 class="section-title">Le cycle</h2>
          <p class="section-sub">{{ d.days.length }} jour(s), {{ total(d.days) }} diamants au total, {{ total(d.days) * d.vipMultiplier }} pour un VIP. Puis il recommence.</p>
          <div class="days">
            @for (day of d.days; track $index) {
              <div class="day"><label [for]="'day-' + $index">Jour {{ $index + 1 }}</label>
                <span class="in"><k-icon name="diamond" [size]="14" /><input [id]="'day-' + $index" [name]="'day' + $index" type="number" min="0" [(ngModel)]="d.days[$index]" required></span></div>
            }
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary btn-sm" (click)="add(d)" [disabled]="d.days.length >= max"><k-icon name="plus" [size]="13" /> Ajouter un jour</button>
            <button type="button" class="btn btn-ghost btn-sm" (click)="d.days.pop()" [disabled]="d.days.length < 2">Retirer le dernier</button>
          </div>
        </section>
        <bo-save-bar [editor]="editor" />
      </form>
    }
  `,
  styles: [`
    .days { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; margin-bottom: var(--sp-4); }
    .day { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px; background: var(--bg-elevated); }
    .day label { font-size: var(--fs-xs); margin-bottom: 6px; }
    .in { position: relative; display: block; }
    .in k-icon { position: absolute; left: 9px; top: 11px; color: var(--primary); }
    .in input { padding-left: 28px; }
  `],
})
export class RewardSettingsComponent {
  readonly editor = new SettingEditor<RewardSettings>('/rewards', inject(ApiService), inject(ActionService), inject(PublicationService));
  readonly max = DAYS_MAX;

  total(days: number[]): number { return days.reduce((sum, n) => sum + (n ?? 0), 0); }
  add(d: RewardSettings): void { d.days.push(d.days.at(-1) ?? 5); }
}
