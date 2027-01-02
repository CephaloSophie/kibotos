import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { SettingEditor } from '../services/setting-editor';

/** Pied d'un réglage : qui l'a enregistré en dernier, annuler, enregistrer. */
@Component({
  selector: 'bo-save-bar',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe],
  template: `
    <div class="bar card">
      <span class="muted">
        @if (editor().setting()?.updatedAt; as at) { Enregistré par {{ editor().setting()?.updatedBy }}, {{ at | date: 'd MMM y, HH:mm' }} }
        @else { Jamais enregistré : rien n'a changé dans Kibôtos. }
      </span>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" (click)="editor().reset()" [disabled]="!editor().changed">Annuler</button>
        <button type="submit" class="btn btn-primary" [disabled]="editor().busy() || (!editor().changed && !!editor().setting()?.version)">Enregistrer</button>
      </div>
    </div>
  `,
  styles: [`
    :host { position: sticky; bottom: 0; z-index: 5; display: block; }
    .bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 16px; font-size: var(--fs-sm); box-shadow: var(--shadow-lg); }
  `],
})
export class SaveBarComponent {
  readonly editor = input.required<SettingEditor<unknown>>();
}
