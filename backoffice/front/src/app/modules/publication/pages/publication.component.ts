import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EmptyComponent } from '../../../shared/components/empty.component';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { PublicationStatus } from '../enums/publication-status.enum';
import type { PublicationView } from '../models/publication.model';
import { PublicationService } from '../services/publication.service';

const LABELS: Record<PublicationStatus, { text: string; tone: string }> = {
  [PublicationStatus.Sent]: { text: 'Appliquée', tone: 'success' },
  [PublicationStatus.Pending]: { text: 'En attente', tone: 'pending' },
  [PublicationStatus.Superseded]: { text: 'Remplacée', tone: 'draft' },
  [PublicationStatus.Rejected]: { text: 'Refusée', tone: 'danger' },
};

@Component({
  selector: 'bo-publication',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, DatePipe, IconComponent, PageHeaderComponent],
  template: `
    <k-page-header title="Envoi des réglages" icon="send" subtitle="Comptes, récompenses, classeurs, offres et publicité partent ensemble vers Kibôtos, à chaque enregistrement.">
      <button class="btn btn-primary" (click)="send()" [disabled]="busy()"><k-icon name="send" [size]="14" /> Renvoyer</button>
    </k-page-header>
    @if (view(); as v) {
      @if (!v.revision) { <div class="info-box">Aucun réglage enregistré : Kibôtos fonctionne comme avant le back-office.</div> }
      @if (v.lastError && v.status !== 'sent') { <div class="warning-box" role="status">{{ v.lastError }}</div> }
      <div class="card table-card">
        <table>
          <thead><tr><th>Révision</th><th>État</th><th>Par</th><th>Enregistrée</th><th>Appliquée</th><th class="num">Essais</th></tr></thead>
          <tbody>
            @for (p of v.history; track p._id) {
              <tr>
                <td><span class="strong">n° {{ p.revision }}</span><span class="cell-sub mono">{{ p.hash.slice(0, 10) }}</span></td>
                <td><span class="badge {{ labels[p.status].tone }}">{{ labels[p.status].text }}</span></td>
                <td>{{ p.createdBy }}</td>
                <td>{{ p.createdAt | date: 'd MMM y, HH:mm' }}</td>
                <td>{{ p.sentAt ? (p.sentAt | date: 'd MMM y, HH:mm') : '—' }}</td>
                <td class="num">{{ p.attempts }}</td>
              </tr>
            } @empty { <tr><td colspan="6" class="empty-state"><bo-empty>Aucun envoi.</bo-empty></td></tr> }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class PublicationComponent {
  private readonly publications = inject(PublicationService);
  private readonly action = inject(ActionService);
  readonly labels = LABELS;
  readonly view = signal<PublicationView | null>(null);
  readonly busy = signal(false);

  constructor() {
    void this.action.run(() => this.publications.read()).then((r) => { if (r) this.view.set(r.value); });
  }

  async send(): Promise<void> {
    this.busy.set(true);
    const sent = await this.action.run(() => this.publications.send());
    if (sent) {
      this.view.set(sent.value);
      await this.publications.announce();
    }
    this.busy.set(false);
  }
}
