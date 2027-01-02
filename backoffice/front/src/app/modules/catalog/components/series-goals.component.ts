import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, type OnInit } from '@angular/core';
import { ActionService } from '../../../shared/services/action.service';
import type { GoalCard, GoalDraft } from '../models/goal.model';
import type { Series } from '../models/series.model';
import { draftCount, draftsOf, goalsOf, suggestGoals } from '../services/goal-draft';
import { SeriesService } from '../services/series.service';
import { GoalEditorComponent } from './goal-editor.component';

/**
 * Ce que « finir cette série » veut dire : le set principal, le master set et
 * le master ultra set. Rien n'est coché : la série n'a pas d'objectif, et ses
 * collectionneurs ne voient que leur progression sur la série entière.
 */
@Component({
  selector: 'bo-series-goals',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [GoalEditorComponent],
  template: `
    @if (cards(); as list) {
      <div class="stack">
        <div class="info-box">Chaque collectionneur choisit l'objectif qu'il poursuit : son classeur, son pourcentage et ses manquantes le suivent, sur le web comme sur le téléphone.</div>
        @if (!list.length) { <p class="card muted">Ajoutez d'abord les cartes de la série.</p> }
        @else {
          @if (editable() && !anyOn()) { <div class="btn-row"><button type="button" class="btn btn-secondary" (click)="suggest(list)">Proposer les objectifs habituels</button><span class="muted">À relire avant d'enregistrer.</span></div> }
          @for (d of drafts(); track d.key) { <bo-goal-editor [draft]="d" [cards]="list" [printed]="series().printedTotal" [readonly]="!editable()" (changed)="replace($event)" /> }
          @if (editable()) { <div class="btn-row end"><button type="button" class="btn btn-primary" (click)="save()" [disabled]="busy() || !dirty() || wrong()">Enregistrer les objectifs</button></div> }
          @else { <p class="muted">Vous ne pouvez pas modifier cette série dans son état actuel.</p> }
        }
      </div>
    }
  `,
})
export class SeriesGoalsComponent implements OnInit {
  private readonly service = inject(SeriesService);
  private readonly action = inject(ActionService);
  readonly series = input.required<Series>();
  readonly changed = output<void>();

  readonly cards = signal<readonly GoalCard[] | null>(null);
  readonly drafts = signal<readonly GoalDraft[]>([]);
  readonly busy = signal(false);
  private readonly saved = signal('');
  private readonly asked = computed(() => JSON.stringify(goalsOf(this.drafts())));
  readonly editable = computed(() => this.series().rights.edit);
  readonly anyOn = computed(() => this.drafts().some((d) => d.on));
  readonly dirty = computed(() => this.asked() !== this.saved());
  /** Un objectif activé qui ne désigne aucune carte : le serveur le refuserait. */
  readonly wrong = computed(() => this.drafts().some((d) => d.on && !draftCount(d, this.cards() ?? [])?.cards));

  ngOnInit(): void { void this.load(); }

  async load(): Promise<void> {
    const found = await this.action.run(() => this.service.goals(this.series()._id));
    if (!found) return;
    this.cards.set(found.value.cards);
    this.drafts.set(draftsOf(found.value.goals));
    this.saved.set(this.asked());
  }

  replace(next: GoalDraft): void { this.drafts.update((all) => all.map((d) => (d.key === next.key ? next : d))); }
  suggest(cards: readonly GoalCard[]): void { this.drafts.set(suggestGoals(cards, this.series().printedTotal)); }

  async save(): Promise<void> {
    const goals = goalsOf(this.drafts());
    this.busy.set(true);
    const done = await this.action.run(() => this.service.saveGoals(this.series()._id, goals), goals.length ? 'Objectifs enregistrés' : 'La série n\'a plus d\'objectif');
    this.busy.set(false);
    if (!done) return;
    await this.load();
    this.changed.emit();
  }
}
