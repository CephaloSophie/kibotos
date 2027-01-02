import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActionService } from '../../../shared/services/action.service';
import type { Category } from '../models/category.model';
import type { SeriesDraft } from '../models/series-draft.model';
import { CategoryService } from '../services/category.service';

/** La fiche d'une série, à la création comme à la modification. */
@Component({
  selector: 'bo-series-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  template: `
    <form class="card stack" (ngSubmit)="saved.emit(draft())">
      <fieldset [disabled]="readonly()" class="stack">
        <div class="fields">
          <div class="form-field wide"><label for="sf-name">Nom officiel</label><input id="sf-name" name="name" [(ngModel)]="draft().name" maxlength="120" required></div>
          <div class="form-field"><label for="sf-cat">Catégorie</label><select id="sf-cat" name="categoryId" [(ngModel)]="draft().categoryId" required>
            @for (c of categories(); track c._id) { <option [value]="c._id">{{ c.name }}</option> }</select></div>
          <div class="form-field"><label for="sf-set">Numéro de série</label><input id="sf-set" name="setNumber" [(ngModel)]="draft().setNumber" maxlength="16" required><small>Court : « 103 », « OP01 ».</small></div>
          <div class="form-field"><label for="sf-code">Code</label><input id="sf-code" name="code" [(ngModel)]="draft().code" maxlength="16"><small>Celui imprimé sur les cartes : « DLR ».</small></div>
          <div class="form-field"><label for="sf-lang">Langue</label><input id="sf-lang" name="language" [(ngModel)]="draft().language" maxlength="5" required></div>
          <div class="form-field"><label for="sf-date">Date de sortie</label><input id="sf-date" name="releaseDate" type="date" [(ngModel)]="draft().releaseDate"></div>
          <div class="form-field"><label for="sf-total">Total imprimé</label><input id="sf-total" name="printedTotal" type="number" min="0" [(ngModel)]="draft().printedTotal"></div>
          <div class="form-field"><label for="sf-boost">Cartes par booster</label><input id="sf-boost" name="booster" type="number" min="1" max="50" [(ngModel)]="draft().boosterSize" placeholder="50">
            <small>Un lot d'ajout ne dépasse pas ce nombre.</small></div>
          <div class="form-field"><label for="sf-src">Source</label><input id="sf-src" name="source" [(ngModel)]="draft().source" maxlength="300"></div>
          <div class="form-field"><label for="sf-psrc">Source des prix</label><input id="sf-psrc" name="priceSource" [(ngModel)]="draft().priceSource" maxlength="120"></div>
          <div class="form-field wide"><label for="sf-notes">Notes internes</label><textarea id="sf-notes" name="notes" rows="3" [(ngModel)]="draft().notes" maxlength="2000"></textarea></div>
        </div>
        <label class="form-check"><input type="checkbox" name="repeats" [(ngModel)]="draft().boosterRepeats"><span>Une carte répétée compte à chaque fois
          <small>Décoché : deux exemplaires de la même carte ne comptent qu'une fois dans le booster.</small></span></label>
      </fieldset>
      @if (!readonly()) { <div class="btn-row end"><button class="btn btn-primary" [disabled]="busy() || !draft().name.trim() || !draft().setNumber.trim() || !draft().categoryId">{{ action() }}</button></div> }
      @else { <p class="muted">Vous ne pouvez pas modifier cette série dans son état actuel.</p> }
    </form>
  `,
  styles: [`fieldset { border: 0; min-width: 0; }`],
})
export class SeriesFormComponent {
  readonly draft = input.required<SeriesDraft>();
  readonly readonly = input(false);
  readonly busy = input(false);
  readonly action = input('Enregistrer');
  readonly saved = output<SeriesDraft>();
  readonly categories = signal<Category[]>([]);

  constructor() {
    const service = inject(CategoryService);
    void inject(ActionService).run(() => service.list('published')).then((r) => {
      if (!r) return;
      this.categories.set(r.value);
      this.draft().categoryId ||= r.value[0]?._id ?? '';
    });
  }
}
