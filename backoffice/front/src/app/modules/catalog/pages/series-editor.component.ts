import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal, type OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { SignatureLineComponent } from '../../../shared/components/signature-line.component';
import { StatTileComponent } from '../../../shared/components/stat-tile.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { ReviewerPickerComponent } from '../components/reviewer-picker.component';
import { SeriesCardsComponent } from '../components/series-cards.component';
import { SeriesFormComponent } from '../components/series-form.component';
import { SeriesGoalsComponent } from '../components/series-goals.component';
import { SeriesHistoryComponent } from '../components/series-history.component';
import { StatusBadgeComponent } from '../components/status-badge.component';
import { ReviewTarget } from '../enums/review-target.enum';
import type { SeriesDraft } from '../models/series-draft.model';
import type { Series } from '../models/series.model';
import { ReviewService } from '../services/review.service';
import { draftOf } from '../services/series-draft';
import { SeriesService } from '../services/series.service';

type Tab = 'cards' | 'details' | 'goals' | 'history';

@Component({
  selector: 'bo-series-editor',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [CurrencyPipe, DatePipe, RouterLink, IconComponent, PageHeaderComponent, SignatureLineComponent, StatTileComponent, ReviewerPickerComponent, SeriesCardsComponent, SeriesFormComponent, SeriesGoalsComponent, SeriesHistoryComponent, StatusBadgeComponent],
  template: `
    @if (series(); as s) {
      <k-page-header [title]="s.name" icon="library" [subtitle]="(s.category?.name ?? '') + ' · ' + s.setNumber + ' · ' + s.language">
        <a class="btn btn-ghost" routerLink="/series"><k-icon name="arrow-left" [size]="14" /> Séries</a>
        @if (s.rights.withdraw) { <button class="btn btn-secondary" (click)="withdraw(s)">Retirer de la validation</button> }
        @if (s.rights.submit) { <button class="btn btn-secondary" (click)="sending.set(true)" [disabled]="!s.counts.cards">Envoyer en validation</button> }
        @if (s.rights.publish) { <button class="btn btn-primary" (click)="publish(s)" [disabled]="!s.counts.cards">Publier</button> }
        @if (s.rights.delete) { <button class="btn btn-ghost" (click)="remove(s)" aria-label="Supprimer la série" title="Supprimer"><k-icon name="trash" [size]="15" /></button> }
      </k-page-header>
      <div class="stack">
        <div class="btn-row"><bo-status-badge [status]="s.status" /><bo-signature [by]="s.createdBy" [at]="s.createdAt" verb="Créée par" /><bo-signature [by]="s.updatedBy" [at]="s.updatedAt" verb="Modifiée par" />
          @if (s.publishedBy) { <bo-signature [by]="s.publishedBy" [at]="s.publishedAt" verb="Publiée par" /> }</div>
        @if (s.status === 'pending' && s.review) { <div class="info-box">En validation chez {{ s.review.assignedTo.displayName }}, envoyée par {{ s.review.submittedBy.displayName }} le {{ s.review.submittedAt | date: 'd MMMM y' }}.</div> }
        @if (s.status === 'rejected' && s.rejection) { <div class="danger-box">Refusée par {{ s.rejection.by.displayName }} : « {{ s.rejection.comment }} »</div> }
        @if (sending()) { <bo-reviewer-picker [type]="target" (picked)="submit(s, $event)" (cancelled)="sending.set(false)" /> }
        <div class="kpis">
          <k-stat-tile label="Cartes" [value]="s.counts.cards" /><k-stat-tile label="Sans visuel" [value]="s.counts.withoutImage" [tone]="s.counts.withoutImage ? 'warn' : 'default'" />
          <k-stat-tile label="Sans prix" [value]="s.counts.withoutPrice" [tone]="s.counts.withoutPrice ? 'warn' : 'default'" />
          <k-stat-tile label="Valeur" [value]="(s.counts.valueEur | currency: 'EUR') ?? ''" /><k-stat-tile label="Joueurs" [value]="s.counts.collectors" />
        </div>
        <div>
          <div class="tabs" role="tablist">@for (t of tabs; track t.id) { <button role="tab" [attr.aria-selected]="tab() === t.id" (click)="tab.set(t.id)">{{ t.label }}</button> }</div>
          @switch (tab()) {
            @case ('cards') { <bo-series-cards [series]="s" (changed)="load()" /> }
            @case ('details') { <bo-series-form [draft]="draft" [readonly]="!s.rights.edit" [busy]="busy()" (saved)="save(s, $event)" /> }
            @case ('goals') { <bo-series-goals [series]="s" (changed)="load()" /> }
            @case ('history') { <bo-series-history [seriesId]="s._id" /> }
          }
        </div>
      </div>
    }
  `,
})
export class SeriesEditorComponent implements OnInit {
  private readonly service = inject(SeriesService);
  private readonly reviews = inject(ReviewService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  private readonly router = inject(Router);
  readonly id = input.required<string>();
  readonly target = ReviewTarget.Series;
  readonly tabs: { id: Tab; label: string }[] = [{ id: 'cards', label: 'Cartes' }, { id: 'details', label: 'Fiche' }, { id: 'goals', label: 'Objectifs' }, { id: 'history', label: 'Historique' }];
  readonly tab = signal<Tab>('cards');
  readonly series = signal<Series | null>(null);
  readonly sending = signal(false);
  readonly busy = signal(false);
  draft = draftOf(null);

  ngOnInit(): void { void this.load(); }

  async load(): Promise<void> {
    const found = await this.action.run(() => this.service.read(this.id()));
    if (!found) return;
    this.series.set(found.value);
    this.draft = draftOf(found.value);
  }

  async save(s: Series, draft: SeriesDraft): Promise<void> {
    this.busy.set(true);
    await this.then(() => this.service.update(s._id, draft), 'Fiche enregistrée');
    this.busy.set(false);
  }

  async submit(s: Series, { reviewerId, message }: { reviewerId: string; message: string }): Promise<void> {
    if (await this.then(() => this.reviews.submit(this.target, s._id, reviewerId, message), 'Envoyée en validation')) this.sending.set(false);
  }

  withdraw(s: Series): Promise<boolean> {
    return this.then(() => this.service.withdraw(s._id), 'La série redevient un brouillon');
  }

  async publish(s: Series): Promise<void> {
    const sure = await this.dialog.confirm({ title: 'Publier sans validation ?', message: `Tous les joueurs verront « ${s.name} ».`, confirmLabel: 'Publier' });
    if (sure) await this.then(() => this.service.publish(s._id), 'Série publiée');
  }

  async remove(s: Series): Promise<void> {
    const sure = await this.dialog.confirm({
      title: 'Supprimer cette série ?', message: `« ${s.name} » et ses ${s.counts.cards} cartes disparaissent. C'est définitif.`, confirmLabel: 'Supprimer', tone: 'error', confirmWord: s.setNumber,
    });
    if (sure && await this.action.run(() => this.service.remove(s._id), 'Série supprimée')) await this.router.navigate(['/series']);
  }

  private async then(task: () => Promise<unknown>, done: string): Promise<boolean> {
    const ok = await this.action.run(task, done);
    if (ok) await this.load();
    return !!ok;
  }
}
