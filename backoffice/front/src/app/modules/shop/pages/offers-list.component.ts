import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ChipGroupComponent, type ChipItem } from '../../../shared/components/chip-group.component';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import type { BinderModel } from '../../binders/models/binder-model.model';
import { BinderModelService } from '../../binders/services/binder-model.service';
import { PublicationService } from '../../publication/services/publication.service';
import { OfferStatus } from '../enums/offer-status.enum';
import { AUDIENCE_LABELS, CATEGORY_LABELS, STATUS_LABELS } from '../models/offer-labels';
import type { Offer } from '../models/offer.model';
import { describeContents, describePrice } from '../services/describe-offer';
import { OfferService } from '../services/offer.service';

@Component({
  selector: 'bo-offers-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, DatePipe, RouterLink, ChipGroupComponent, IconComponent, PageHeaderComponent],
  template: `
    <k-page-header title="Boutique" icon="bag" subtitle="Classeurs, jours VIP, scans et plans à vendre.">
      <a class="btn btn-primary" routerLink="/offers/new"><k-icon name="plus" [size]="14" /> Nouvelle offre</a>
    </k-page-header>
    <div class="filters"><k-chip-group [items]="chips" [value]="status()" (valueChange)="filter($event)" ariaLabel="État" /></div>
    <div class="card table-card">
      <table>
        <thead><tr><th>Offre</th><th>Rayon</th><th>État</th><th>Public</th><th class="num">Prix</th><th></th></tr></thead>
        <tbody>
          @for (o of offers(); track o._id) {
            <tr>
              <td><a class="strong" [routerLink]="['/offers', o._id]">{{ o.title }}</a>&ngsp;
                @if (o.highlight) { <k-icon name="star" [size]="12" [filled]="true" class="gold" /> }
                <span class="cell-sub">{{ contents(o) }}</span>
                @if (o.startsAt || o.endsAt) { <span class="cell-sub">{{ o.startsAt ? 'du ' + (o.startsAt | date: 'd MMM y') : '' }} {{ o.endsAt ? 'au ' + (o.endsAt | date: 'd MMM y') : '' }}</span> }</td>
              <td>{{ categories[o.category] }}</td>
              <td><span class="badge {{ states[o.status].tone }}">{{ states[o.status].text }}</span></td>
              <td>{{ audiences[o.audience] }}</td>
              <td class="num strong">{{ price(o) }}</td>
              <td><div class="btn-row end">
                @if (o.status === 'active') { <button class="btn btn-ghost btn-sm" (click)="setStatus(o, Status.Paused)" title="Mettre en pause" [attr.aria-label]="'Mettre en pause ' + o.title"><k-icon name="pause" [size]="14" /></button> }
                @if (o.status === 'draft' || o.status === 'paused') { <button class="btn btn-ghost btn-sm" (click)="setStatus(o, Status.Active)" title="Mettre en vente" [attr.aria-label]="'Mettre en vente ' + o.title"><k-icon name="play" [size]="14" /></button> }
                <button class="btn btn-ghost btn-sm" (click)="duplicate(o)" title="Dupliquer" [attr.aria-label]="'Dupliquer ' + o.title"><k-icon name="copy" [size]="14" /></button>
                @if (o.status !== 'archived') { <button class="btn btn-ghost btn-sm" (click)="archive(o)" title="Archiver" [attr.aria-label]="'Archiver ' + o.title"><k-icon name="archive" [size]="14" /></button> }
              </div></td>
            </tr>
          } @empty { <tr><td colspan="6" class="empty-state"><bo-empty>Aucune offre ici.</bo-empty></td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class OffersListComponent {
  private readonly service = inject(OfferService);
  private readonly binders = inject(BinderModelService);
  private readonly publications = inject(PublicationService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  private readonly router = inject(Router);

  readonly Status = OfferStatus;
  readonly categories = CATEGORY_LABELS;
  readonly audiences = AUDIENCE_LABELS;
  readonly states = STATUS_LABELS;
  readonly price = describePrice;
  readonly offers = signal<Offer[]>([]);
  readonly models = signal<BinderModel[]>([]);
  readonly status = signal('');
  readonly chips: ChipItem[] = [
    { value: '', label: 'Toutes' },
    { value: OfferStatus.Active, label: 'En vente' },
    { value: OfferStatus.Draft, label: 'Brouillons' },
    { value: OfferStatus.Paused, label: 'En pause' },
    { value: OfferStatus.Archived, label: 'Archivées' },
  ];

  constructor() {
    void this.action.run(() => this.binders.list()).then((r) => { if (r) this.models.set(r.value); });
    void this.load();
  }

  contents(offer: Offer): string { return describeContents(offer.contents, this.models()); }

  filter(status: string): void {
    this.status.set(status);
    void this.load();
  }

  async setStatus(offer: Offer, status: OfferStatus): Promise<void> {
    if (!(await this.action.run(() => this.service.setStatus(offer._id, status)))) return;
    await this.load();
    await this.action.run(() => this.publications.announce());
  }

  async archive(offer: Offer): Promise<void> {
    const sure = await this.dialog.confirm({ title: 'Archiver cette offre ?', message: `« ${offer.title} » ne reviendra plus en vente. Ce qui a été acheté reste aux joueurs.`, confirmLabel: 'Archiver' });
    if (sure) await this.setStatus(offer, OfferStatus.Archived);
  }

  async duplicate(offer: Offer): Promise<void> {
    const copy = await this.action.run(() => this.service.duplicate(offer._id), 'Copie créée, en brouillon');
    if (copy) await this.router.navigate(['/offers', copy.value._id]);
  }

  private async load(): Promise<void> {
    const list = await this.action.run(() => this.service.list(this.status()));
    if (list) this.offers.set(list.value);
  }
}
