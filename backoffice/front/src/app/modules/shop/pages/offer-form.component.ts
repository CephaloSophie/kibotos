import { ChangeDetectionStrategy, Component, inject, input, signal, type OnInit } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, RouterLink, IconComponent, PageHeaderComponent],
  templateUrl: './offer-form.component.html',
  styleUrl: './offer-form.component.scss',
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
