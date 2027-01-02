import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { Permission } from '../../../core/auth/permission.enum';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import type { Category } from '../models/category.model';
import { CategoryService } from '../services/category.service';
import { SeriesService } from '../services/series.service';

@Component({
  selector: 'bo-series-import',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, PageHeaderComponent],
  template: `
    <k-page-header title="Importer une série" icon="upload" subtitle="Un JSON (series et cards) ; les visuels en base64 dedans, ou dans une archive ZIP." />
    <form class="card stack" (ngSubmit)="send()">
      <div class="fields">
        <div class="form-field"><label for="i-cat">Catégorie</label><select id="i-cat" name="category" [(ngModel)]="categoryId" required>@for (c of categories(); track c._id) { <option [value]="c._id">{{ c.name }}</option> }</select></div>
        <div class="form-field"><label for="i-json">Fichier JSON</label><input id="i-json" type="file" accept=".json,application/json" (change)="json = file($event)"></div>
        <div class="form-field"><label for="i-zip">Archive ZIP des visuels (facultatif)</label><input id="i-zip" type="file" accept=".zip,application/zip" (change)="zip = file($event)"></div>
        <div class="form-field"><label for="i-mode">Si la série existe déjà</label><select id="i-mode" name="mode" [(ngModel)]="mode"><option value="merge">La mettre à jour</option><option value="replace">Remplacer ses cartes</option></select>
          <small>Une carte possédée par un joueur n'est jamais retirée.</small></div>
        @if (!json) { <div class="form-field wide"><label for="i-text">… ou collez le JSON</label><textarea id="i-text" name="text" rows="6" class="mono" [(ngModel)]="text" spellcheck="false"></textarea></div> }
      </div>
      @if (canPublish) { <label class="form-check"><input type="checkbox" name="publish" [(ngModel)]="publish"><span>Publier tout de suite, sans validation</span></label> }
      <div class="btn-row end"><button class="btn btn-primary" [disabled]="busy() || !categoryId || (!json && !text.trim())">{{ busy() ? 'Import en cours…' : 'Importer' }}</button></div>
    </form>
  `,
})
export class SeriesImportComponent {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  private readonly router = inject(Router);
  readonly canPublish = inject(AuthService).can(Permission.CategoryManage);
  readonly categories = signal<Category[]>([]);
  readonly busy = signal(false);
  json: File | null = null;
  zip: File | null = null;
  text = '';
  categoryId = '';
  mode = 'merge';
  publish = false;

  constructor() {
    const categories = inject(CategoryService);
    void this.action.run(() => categories.list('published')).then((r) => {
      if (!r) return;
      this.categories.set(r.value);
      this.categoryId = r.value[0]?._id ?? '';
    });
  }

  file(event: Event): File | null { return (event.target as HTMLInputElement).files?.[0] ?? null; }

  async send(): Promise<void> {
    const form = new FormData();
    form.append('json', this.json ?? this.text);
    if (this.zip) form.append('images', this.zip);
    form.append('categoryId', this.categoryId);
    form.append('mode', this.mode);
    if (this.publish) form.append('publish', 'true');
    this.busy.set(true);
    const done = await this.action.run(() => this.service.import(form), 'Série importée');
    this.busy.set(false);
    if (done) await this.router.navigate(['/series', done.value.seriesId]);
  }
}
