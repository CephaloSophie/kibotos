import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { GoalCard, GoalDraft, PrintingMode } from '../models/goal.model';
import { draftCount, planOf, printingsOf } from '../services/goal-draft';
import { GoalCardsComponent } from './goal-cards.component';

/** Un objectif : l'activer, dire quelles cartes et quels tirages, et voir aussitôt combien cela fait. */
@Component({
  selector: 'bo-goal-editor',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, GoalCardsComponent],
  template: `
    <section class="card stack">
      <div class="head">
        <label class="form-check"><input type="checkbox" [ngModel]="draft().on" (ngModelChange)="turn($event)" [disabled]="readonly()"><span><b>{{ plan().name }}</b><small>{{ plan().hint }}</small></span></label>
        @if (draft().on && count(); as n) {
          <p class="btn-row"><span class="badge gold">{{ n.cards }} cartes</span>@if (n.total !== n.cards) { <span class="badge info">{{ n.total }} à réunir, tirages compris</span> }</p>
        }
      </div>
      @if (draft().on) {
        <fieldset [disabled]="readonly()" class="stack">
          <div class="form-field"><label [for]="id('cards')">Quelles cartes</label>
            <input [id]="id('cards')" [ngModel]="draft().cards" (ngModelChange)="edit({ cards: $event })" [attr.aria-invalid]="!count()?.cards">
            @if (!count()) { <small class="wrong">Écrivez des positions ou des intervalles, séparés par des virgules.</small> }
            @else if (!count()?.cards) { <small class="wrong">Aucune carte de la série à ces positions.</small> }
            @else { <small>Positions dans la série : « 1-103, 141 », ou « * » pour toutes.</small> }
          </div>
          <bo-goal-cards [cards]="cards()" [positions]="draft().cards" [printed]="printed()" (changed)="edit({ cards: $event })" />
          @if (printings().length > 1) {
            <div role="radiogroup" [attr.aria-label]="'Tirages demandés : ' + plan().name" class="stack tight">
              @for (m of modes; track m.id) {
                <label class="form-check"><input type="radio" [name]="id('mode')" [value]="m.id" [ngModel]="draft().mode" (ngModelChange)="choose($event)"><span>{{ m.label }}</span></label>
              }
            </div>
            @if (draft().mode === 'some') {
              <div class="btn-row printings">
                @for (v of printings(); track v.name) {
                  <label class="form-check"><input type="checkbox" [ngModel]="draft().versions.includes(v.name)" (ngModelChange)="ask(v.name, $event)"><span>{{ v.name }} <span class="muted">({{ v.cards }})</span></span></label>
                }
              </div>
            }
          }
          <div class="form-field"><label [for]="id('note')">Ce que le collectionneur lit</label>
            <input [id]="id('note')" [ngModel]="draft().note" (ngModelChange)="edit({ note: $event })" maxlength="160"><small>Une phrase courte, facultative.</small></div>
        </fieldset>
      }
    </section>
  `,
  styles: [`
    fieldset { border: 0; min-width: 0; }
    .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-3); }
    .tight { gap: var(--sp-2); }
    .printings { gap: var(--sp-4); padding-left: var(--sp-5); }
    .form-field .wrong { color: var(--danger); }
  `],
})
export class GoalEditorComponent {
  readonly draft = input.required<GoalDraft>();
  readonly cards = input.required<readonly GoalCard[]>();
  readonly printed = input(0);
  readonly readonly = input(false);
  readonly changed = output<GoalDraft>();

  readonly modes: { id: PrintingMode; label: string }[] = [
    { id: 'one', label: 'Un seul exemplaire de chaque carte suffit' },
    { id: 'some', label: 'Les tirages que je choisis' },
    { id: 'all', label: 'Tous les tirages de chaque carte' },
  ];
  readonly plan = computed(() => planOf(this.draft().key));
  readonly count = computed(() => draftCount(this.draft(), this.cards()));
  readonly printings = computed(() => printingsOf(this.cards()).map((name) => ({ name, cards: this.cards().filter((c) => c.versions.includes(name)).length })));

  id(field: string): string { return `goal-${this.draft().key}-${field}`; }
  edit(change: Partial<GoalDraft>): void { this.changed.emit({ ...this.draft(), ...change }); }
  turn(on: boolean): void { this.edit({ on, cards: this.draft().cards || '*' }); }

  choose(mode: PrintingMode): void {
    const first = this.printings().slice(0, 2).map((v) => v.name);
    this.edit({ mode, versions: this.draft().versions.length ? this.draft().versions : first });
  }

  ask(name: string, wanted: boolean): void {
    const versions = this.printings().map((v) => v.name).filter((v) => (v === name ? wanted : this.draft().versions.includes(v)));
    this.edit({ versions });
  }
}
