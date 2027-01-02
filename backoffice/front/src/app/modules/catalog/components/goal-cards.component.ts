import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { GoalCard } from '../models/goal.model';
import { cardsAt, positionsOf } from '../services/card-positions';
import { printedCards } from '../services/goal-draft';

interface CardGroup { readonly name: string; readonly cards: readonly GoalCard[]; readonly all: boolean }

/** Quelles cartes un objectif demande : en un geste, par rareté, ou une par une. */
@Component({
  selector: 'bo-goal-cards',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="btn-row">
      @if (printedOnly().length) { <button type="button" class="btn btn-secondary btn-sm" (click)="choose(printedOnly())">Jusqu'au total imprimé ({{ printedOnly().length }})</button> }
      <button type="button" class="btn btn-secondary btn-sm" (click)="choose(cards())">Toutes ({{ cards().length }})</button>
      @for (g of rarities(); track g.name) {
        <button type="button" class="btn btn-ghost btn-sm pick" [attr.aria-pressed]="g.all" (click)="toggle(g.cards)" [title]="(g.all ? 'Retirer : ' : 'Ajouter : ') + g.name">{{ g.name }} ({{ g.cards.length }})</button>
      }
    </div>
    <details>
      <summary>Carte par carte</summary>
      <ul>
        @for (c of cards(); track c.index) {
          <li><button type="button" class="pick mono" [attr.aria-pressed]="inside().has(c)" (click)="toggle([c])" [title]="c.number + ' — ' + c.name + (c.versions.length > 1 ? ' (' + c.versions.join(', ') + ')' : '')">{{ c.number.split('/')[0] }}</button></li>
        }
      </ul>
    </details>
  `,
  styles: [`
    details { margin-top: var(--sp-3); }
    summary { cursor: pointer; width: fit-content; padding: 6px 0; font-size: var(--fs-sm); color: var(--text-secondary); }
    ul { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(54px, 1fr)); gap: 4px; max-height: 300px; overflow-y: auto; padding: var(--sp-2); border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-input); }
    li button { width: 100%; height: 36px; padding: 0 2px; overflow: hidden; border-radius: var(--radius-xs); background: transparent; font-size: var(--fs-xs); }
    .pick { border: 1px dashed var(--border-strong); color: var(--text-secondary); }
    .pick[aria-pressed="true"] { border: 1px solid var(--primary); background: var(--primary-glow); color: var(--text-primary); }
  `],
})
export class GoalCardsComponent {
  readonly cards = input.required<readonly GoalCard[]>();
  readonly positions = input.required<string>();
  readonly printed = input(0);
  readonly changed = output<string>();

  readonly inside = computed(() => new Set(cardsAt(this.cards(), this.positions()) ?? []));
  readonly printedOnly = computed(() => printedCards(this.cards(), this.printed()));
  readonly rarities = computed((): CardGroup[] => {
    const names = [...new Set(this.cards().map((c) => c.rarity).filter((r) => r !== null))];
    return names.map((name) => {
      const cards = this.cards().filter((c) => c.rarity === name);
      return { name, cards, all: cards.every((c) => this.inside().has(c)) };
    });
  });

  choose(chosen: readonly GoalCard[]): void { this.changed.emit(positionsOf(chosen, this.cards())); }

  /** Ajoute ces cartes, ou les retire si toutes y sont déjà. */
  toggle(group: readonly GoalCard[]): void {
    const inside = this.inside();
    const remove = group.every((c) => inside.has(c));
    this.choose(this.cards().filter((c) => (group.includes(c) ? !remove : inside.has(c))));
  }
}
