import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../../shared/components/icon.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { fileToDataUrl } from '../../../shared/services/file-to-data-url';
import { imageUrl } from '../../../shared/services/image-url';
import type { Card, CardDraft } from '../models/card.model';
import type { Series } from '../models/series.model';
import { SeriesService } from '../services/series.service';

/** Valeur retenue = prix source + 60 % : la règle de Kibôtos, montrée avant d'enregistrer. */
const MARKUP = 1.6;

@Component({
  selector: 'bo-card-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CurrencyPipe, FormsModule, IconComponent],
  template: `
    @if (draft; as d) {
      <form class="card-form" (ngSubmit)="save()">
        <div class="visual">
          @if (preview()) { <img [src]="preview()" alt=""> } @else { <span class="none"><k-icon name="image" [size]="26" /></span> }
          @if (series().rights.edit) {
            <label class="btn btn-secondary btn-sm">{{ preview() ? 'Changer' : 'Ajouter' }} le visuel
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" class="sr-only" (change)="pick($event)"></label>
          }
        </div>
        <div class="stack">
          <div class="fields">
            <div class="form-field"><label [for]="uid + 'name'">Nom</label><input [id]="uid + 'name'" name="name" [(ngModel)]="d.name" [disabled]="!series().rights.edit" maxlength="160" required></div>
            <div class="form-field"><label [for]="uid + 'num'">Numéro</label><input [id]="uid + 'num'" name="number" [(ngModel)]="d.number" [disabled]="!series().rights.edit" [placeholder]="'001/' + series().setNumber"></div>
            <div class="form-field"><label [for]="uid + 'idx'">Position</label><input [id]="uid + 'idx'" name="index" type="number" min="1" [(ngModel)]="d.index" [disabled]="!series().rights.edit" placeholder="À la suite"></div>
            <div class="form-field"><label [for]="uid + 'rar'">Rareté</label><input [id]="uid + 'rar'" name="rarity" [(ngModel)]="d.rarity" [disabled]="!series().rights.edit" list="rarities"></div>
            <div class="form-field"><label [for]="uid + 'ill'">Illustrateur</label><input [id]="uid + 'ill'" name="illustrator" [(ngModel)]="d.illustrator" [disabled]="!series().rights.edit"></div>
            <div class="form-field"><label [for]="uid + 'pri'">Prix source (€)</label><input [id]="uid + 'pri'" name="price" type="number" min="0" step="0.01" [(ngModel)]="d.basePriceEur" [disabled]="!series().rights.editPrices">
              <small>{{ d.basePriceEur ? 'Valeur retenue : ' + (d.basePriceEur * markup | currency: 'EUR') : 'La valeur retenue est ce prix + 60 %.' }}</small></div>
            <div class="form-field"><label [for]="uid + 'ver'">Versions</label><input [id]="uid + 'ver'" name="versions" [(ngModel)]="d.versions" [disabled]="!series().rights.edit" placeholder="Séparées par des virgules"></div>
          </div>
          <div class="btn-row end">
            @if (card(); as c) {
              @if (c.collectors) { <span class="muted">{{ c.collectors }} joueur(s) la possèdent</span> }
              @else if (series().rights.edit) { <button type="button" class="btn btn-ghost btn-sm" (click)="remove(c)"><k-icon name="trash" [size]="14" /> Supprimer</button> }
            }
            @if (series().rights.edit || (card() && series().rights.editPrices)) { <button class="btn btn-primary" [disabled]="busy() || !d.name.trim()">{{ card() ? 'Enregistrer' : 'Ajouter la carte' }}</button> }
          </div>
        </div>
      </form>
    }
  `,
  styles: [`
    .card-form { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 18px; }
    .visual { display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
    .visual img, .none { width: 100%; aspect-ratio: 63 / 88; border-radius: 8px; object-fit: cover; background: var(--bg-elevated); }
    .none { display: grid; place-items: center; color: var(--text-muted); }
    .visual label { margin: 0; cursor: pointer; }
    @media (max-width: 700px) { .card-form { grid-template-columns: 1fr; } .visual { max-width: 140px; } }
  `],
})
export class CardFormComponent implements OnInit {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  readonly series = input.required<Series>();
  readonly card = input<Card | null>(null);
  readonly changed = output<void>();
  readonly busy = signal(false);
  readonly markup = MARKUP;
  private readonly picked = signal<string | null>(null);
  readonly preview = computed(() => this.picked() ?? imageUrl(this.card()?.image));
  draft: CardDraft | null = null;
  uid = 'new-';

  ngOnInit(): void {
    const c = this.card();
    this.uid = `${c?._id ?? 'new'}-`;
    this.draft = {
      index: c?.index ?? null, number: c?.number ?? '', name: c?.name ?? '', rarity: c?.rarity ?? '', illustrator: c?.illustrator ?? '',
      basePriceEur: c?.basePriceEur ?? null, versions: (c?.versions ?? []).join(', '), imageBase64: null,
    };
  }

  async pick(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || !this.draft) return;
    const read = await this.action.run(() => fileToDataUrl(file));
    if (!read) return;
    this.draft.imageBase64 = read.value;
    this.picked.set(read.value);
  }

  async save(): Promise<void> {
    const draft = this.draft;
    if (!draft) return;
    this.busy.set(true);
    const cardId = this.card()?._id ?? null;
    if (await this.action.run(() => this.service.saveCard(this.series()._id, cardId, draft, this.series().rights.edit), cardId ? 'Carte enregistrée' : 'Carte ajoutée')) {
      if (!cardId) {
        // La rareté et l'illustrateur se répètent souvent d'une carte à la suivante : ils restent.
        this.draft = { ...draft, index: null, number: '', name: '', basePriceEur: null, imageBase64: null };
      }
      this.picked.set(null);
      this.changed.emit();
    }
    this.busy.set(false);
  }

  async remove(card: Card): Promise<void> {
    const sure = await this.dialog.confirm({ title: 'Supprimer cette carte ?', message: `${card.number} « ${card.name} » quitte la série.`, confirmLabel: 'Supprimer' });
    if (sure && await this.action.run(() => this.service.removeCard(card._id), 'Carte supprimée')) this.changed.emit();
  }
}
