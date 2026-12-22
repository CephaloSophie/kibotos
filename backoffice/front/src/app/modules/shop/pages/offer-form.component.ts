import { Component, inject, input, signal, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import type { BinderModel } from '../../binders/models/binder-model.model';
import { BinderModelService } from '../../binders/services/binder-model.service';
import { PublicationService } from '../../publication/services/publication.service';
import { OfferAudience } from '../enums/offer-audience.enum';
import { OfferCategory } from '../enums/offer-category.enum';
import { OfferContentKind } from '../enums/offer-content-kind.enum';
import { OfferCurrency } from '../enums/offer-currency.enum';
import { OfferStatus } from '../enums/offer-status.enum';
import { AUDIENCE_LABELS, CATEGORY_LABELS, KIND_LABELS } from '../models/offer-labels';
import type { Offer, OfferContent, OfferDraft } from '../models/offer.model';
import { describeContents, describePrice } from '../services/describe-offer';
import { OfferService } from '../services/offer.service';

const CONTENTS_MAX = 10;

@Component({
  selector: 'bo-offer-form',
  imports: [FormsModule, RouterLink, IconComponent, PageHeaderComponent],
  template: `
    <k-page-header [title]="id() ? 'Modifier l\\'offre' : 'Nouvelle offre'" icon="bag" subtitle="Ce que le joueur reçoit, à quel prix, et qui peut l'acheter.">
      <a class="btn btn-ghost" routerLink="/offers"><k-icon name="arrow-left" [size]="14" /> Boutique</a>
    </k-page-header>
    @if (draft; as d) {
      @if (archived()) { <div class="info-box">Cette offre est archivée : elle ne se modifie plus. Dupliquez-la depuis la liste.</div> }
      <form class="stack" (ngSubmit)="save(false)">
        <section class="card">
          <h2 class="section-title">Présentation</h2>
          <div class="fields">
            <div class="form-field"><label for="o-title">Titre</label><input id="o-title" name="title" [(ngModel)]="d.title" maxlength="80" required></div>
            <div class="form-field"><label for="o-cat">Rayon</label><select id="o-cat" name="category" [(ngModel)]="d.category">
              @for (c of categories; track c) { <option [value]="c">{{ categoryLabels[c] }}</option> }</select></div>
            <div class="form-field wide"><label for="o-desc">Description</label><textarea id="o-desc" name="description" rows="2" [(ngModel)]="d.description" maxlength="500"></textarea></div>
          </div>
          <label class="form-check"><input type="checkbox" name="highlight" [(ngModel)]="d.highlight"><span>Mettre en avant<small>Affichée en premier dans la boutique.</small></span></label>
        </section>

        <section class="card">
          <h2 class="section-title">Contenu</h2>
          <p class="section-sub">Un plan réunit plusieurs contenus : jours VIP, classeurs, scans.</p>
          @for (c of d.contents; track c) {
            <div class="line">
              <div class="form-field"><label [for]="'k' + $index">Contenu</label><select [id]="'k' + $index" [name]="'kind' + $index" [(ngModel)]="c.kind" (ngModelChange)="kindChanged(c)">
                @for (k of kinds; track k) { <option [value]="k" [disabled]="k === Kind.Diamonds && d.currency === Currency.Diamonds">{{ kindLabels[k] }}</option> }</select></div>
              @if (c.kind === Kind.Binder) {
                <div class="form-field"><label [for]="'m' + $index">Modèle</label><select [id]="'m' + $index" [name]="'model' + $index" [(ngModel)]="c.modelId" required>
                  @for (m of models(); track m._id) { <option [value]="m._id">{{ m.name }} ({{ m.capacity ?? 'sans limite' }})</option> }</select></div>
              }
              <div class="form-field qty"><label [for]="'q' + $index">Quantité</label><input [id]="'q' + $index" [name]="'qty' + $index" type="number" min="1" [(ngModel)]="c.quantity" required></div>
              <button type="button" class="btn btn-ghost btn-sm" (click)="remove(d, c)" [disabled]="d.contents.length === 1" aria-label="Retirer ce contenu"><k-icon name="trash" [size]="14" /></button>
            </div>
          }
          <button type="button" class="btn btn-secondary btn-sm" (click)="add(d)" [disabled]="d.contents.length >= max"><k-icon name="plus" [size]="13" /> Ajouter un contenu</button>
          @if (!models().length) { <p class="section-sub">Pour vendre un classeur, créez d'abord un <a routerLink="/binders">modèle</a>.</p> }
        </section>

        <section class="card">
          <h2 class="section-title">Prix et public</h2>
          <div class="fields">
            <div class="form-field"><label for="o-cur">Payée en</label><select id="o-cur" name="currency" [(ngModel)]="d.currency">
              <option [value]="Currency.Diamonds">Diamants</option><option [value]="Currency.Euro">Euros (Google Play, App Store)</option></select></div>
            @if (d.currency === Currency.Euro) {
              <div class="form-field"><label for="o-eur">Prix en euros</label><input id="o-eur" name="euros" type="number" min="0.01" step="0.01" [ngModel]="d.amount / 100" (ngModelChange)="setEuros(d, $event)" required></div>
              <div class="form-field"><label for="o-and">Produit Google Play</label><input id="o-and" name="android" class="mono" [(ngModel)]="d.products.android" placeholder="kibotos_vip_30"></div>
              <div class="form-field"><label for="o-ios">Produit App Store</label><input id="o-ios" name="ios" class="mono" [(ngModel)]="d.products.ios" placeholder="kibotos_vip_30"></div>
            } @else {
              <div class="form-field"><label for="o-dia">Prix en diamants</label><input id="o-dia" name="amount" type="number" min="1" [(ngModel)]="d.amount" required></div>
            }
            <div class="form-field"><label for="o-aud">Public</label><select id="o-aud" name="audience" [(ngModel)]="d.audience">
              @for (a of audiences; track a) { <option [value]="a">{{ audienceLabels[a] }}</option> }</select></div>
            <div class="form-field"><label for="o-max">Achats par joueur, au plus</label><input id="o-max" name="maxPerPlayer" type="number" min="1" [(ngModel)]="d.maxPerPlayer" placeholder="Sans limite"></div>
            <div class="form-field"><label for="o-from">Début</label><input id="o-from" name="startsAt" type="date" [(ngModel)]="d.startsAt"></div>
            <div class="form-field"><label for="o-to">Fin</label><input id="o-to" name="endsAt" type="date" [(ngModel)]="d.endsAt"><small>Le jour même, l'offre n'est plus en vente.</small></div>
            <div class="form-field"><label for="o-order">Ordre</label><input id="o-order" name="order" type="number" min="0" [(ngModel)]="d.order" required></div>
          </div>
          @if (d.currency === Currency.Euro) {
            <div class="warning-box">L'achat en euros n'est pas encore branché dans l'application : l'offre se prépare ici, mais les joueurs ne la voient pas.</div>
          }
        </section>

        <div class="card foot">
          <p>Le joueur reçoit <b>{{ summary(d) }}</b> pour <b>{{ price(d) }}</b>.</p>
          @if (!archived()) {
            <div class="btn-row">
              <button class="btn btn-secondary" [disabled]="busy() || !d.title.trim()">Enregistrer</button>
              @if (status() !== 'active') { <button type="button" class="btn btn-primary" (click)="save(true)" [disabled]="busy() || !d.title.trim()">Enregistrer et mettre en vente</button> }
            </div>
          }
        </div>
      </form>
    }
  `,
  styles: [`
    .line { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 12px; }
    .line .form-field { flex: 1 1 180px; }
    .line .qty { flex: 0 1 120px; }
    .foot { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
    .form-check { margin-top: var(--sp-4); }
  `],
})
export class OfferFormComponent implements OnInit {
  private readonly service = inject(OfferService);
  private readonly binders = inject(BinderModelService);
  private readonly publications = inject(PublicationService);
  private readonly action = inject(ActionService);
  private readonly router = inject(Router);

  readonly id = input<string>();
  readonly Kind = OfferContentKind;
  readonly Currency = OfferCurrency;
  readonly categories = Object.values(OfferCategory);
  readonly kinds = Object.values(OfferContentKind);
  readonly audiences = Object.values(OfferAudience);
  readonly categoryLabels = CATEGORY_LABELS;
  readonly kindLabels = KIND_LABELS;
  readonly audienceLabels = AUDIENCE_LABELS;
  readonly price = describePrice;
  readonly max = CONTENTS_MAX;
  readonly models = signal<BinderModel[]>([]);
  readonly status = signal<OfferStatus>(OfferStatus.Draft);
  readonly busy = signal(false);
  readonly archived = () => this.status() === OfferStatus.Archived;
  /** L'offre telle qu'elle a été lue. */
  private current: Offer | null = null;
  draft: OfferDraft | null = null;

  async ngOnInit(): Promise<void> {
    void this.action.run(() => this.binders.list()).then((r) => { if (r) this.models.set(r.value); });
    const id = this.id();
    if (!id) {
      this.draft = {
        title: '', description: '', category: OfferCategory.Plan, contents: [{ kind: OfferContentKind.VipDays, quantity: 30 }],
        currency: OfferCurrency.Diamonds, amount: 100, audience: OfferAudience.All, maxPerPlayer: null, startsAt: null, endsAt: null,
        highlight: false, order: 0, products: {},
      };
      return;
    }
    const found = await this.action.run(() => this.service.read(id));
    if (!found) return;
    this.current = found.value;
    const { _id, status, version, ...offer } = found.value;
    this.status.set(status);
    this.draft = { ...offer, startsAt: offer.startsAt?.slice(0, 10) ?? null, endsAt: offer.endsAt?.slice(0, 10) ?? null, products: { ...offer.products } };
  }

  summary(d: OfferDraft): string { return describeContents(d.contents, this.models()); }
  add(d: OfferDraft): void { d.contents.push({ kind: OfferContentKind.Scans, quantity: 50 }); }
  remove(d: OfferDraft, content: OfferContent): void { d.contents = d.contents.filter((c) => c !== content); }
  setEuros(d: OfferDraft, euros: number | null): void { d.amount = Math.round((euros ?? 0) * 100); }

  kindChanged(content: OfferContent): void {
    if (content.kind === OfferContentKind.Binder) {
      content.modelId = this.models()[0]?._id;
      content.quantity = 1;
    } else {
      delete content.modelId;
    }
  }

  async save(sell: boolean): Promise<void> {
    const draft = this.draft;
    if (!draft) return;
    this.busy.set(true);
    const body = { ...draft, startsAt: draft.startsAt || null, endsAt: draft.endsAt || null };
    const saved = await this.action.run(() => this.service.save(this.current, body));
    const live = saved && sell ? await this.action.run(() => this.service.setStatus(saved.value._id, OfferStatus.Active)) : saved;
    this.busy.set(false);
    if (!saved) return;
    // Mise en vente refusée : l'offre est enregistrée, on reste dessus pour la compléter.
    if (!live) { await this.router.navigate(['/offers', saved.value._id]); return; }
    if (live.value.status === OfferStatus.Active) await this.action.run(() => this.publications.announce());
    await this.router.navigate(['/offers']);
  }
}
