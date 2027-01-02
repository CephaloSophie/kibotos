import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EmptyComponent } from './empty.component';
import { ACTION_LABELS, FIELD_LABELS } from '../models/audit-labels';
import type { AuditLine } from '../models/audit-line.model';

/** Lignes de journal : qui, quoi, quand, et le détail avant → après. */
@Component({
  selector: 'bo-audit-list',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [EmptyComponent, DatePipe],
  template: `
    <ul>
      @for (line of lines(); track line._id) {
        <li>
          <p><b>{{ line.actor.displayName }}</b> {{ action(line.action) }} <span class="strong">{{ line.target.label }}</span>
            <time [attr.datetime]="line.at">{{ line.at | date: 'd MMM y, HH:mm' }}</time></p>
          @for (c of line.changes ?? []; track c.field) {
            <p class="change">{{ field(c.field) }} : <s>{{ show(c.from) }}</s> → <span class="strong">{{ show(c.to) }}</span></p>
          }
          @if (line.comment) { <p class="change">« {{ line.comment }} »</p> }
        </li>
      } @empty { <li class="empty-state"><bo-empty>Rien dans le journal.</bo-empty></li> }
    </ul>
  `,
  styles: [`
    ul { list-style: none; }
    li { padding: 12px var(--sp-4); border-bottom: 1px solid var(--border); }
    li:last-child { border-bottom: 0; }
    p { font-size: var(--fs-sm); color: var(--text-secondary); }
    b { color: var(--text-primary); }
    time { float: right; font-size: var(--fs-xs); color: var(--text-muted); }
    .change { font-size: var(--fs-xs); margin-top: 3px; overflow-wrap: anywhere; }
  `],
})
export class AuditListComponent {
  readonly lines = input.required<readonly AuditLine[]>();

  action(name: string): string { return ACTION_LABELS[name] ?? name; }
  field(name: string): string { return FIELD_LABELS[name] ?? name; }

  show(value: unknown): string {
    if (value === null || value === undefined || value === '') return 'vide';
    if (typeof value === 'boolean') return value ? 'oui' : 'non';
    if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value)) return new Date(value).toLocaleDateString('fr-FR');
    if (Array.isArray(value)) return value.map((v) => this.show(v)).join(', ') || 'vide';
    if (typeof value === 'object') return Object.entries(value).map(([k, v]) => `${this.field(k)} ${this.show(v)}`).join(' · ');
    return String(value);
  }
}
