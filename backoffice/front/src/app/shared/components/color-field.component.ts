/* =============================================================================
 * SHARED · color-field.component.ts — Une couleur : pastille ET code hexadécimal.
 * -----------------------------------------------------------------------------
 * Le sélecteur natif seul ne permet ni de coller un code (#c8102e), ni de
 * revenir à « automatique ». Ce champ réunit les deux :
 *   • la pastille ouvre le sélecteur du navigateur ;
 *   • le code se tape ou se colle (seul un code valide est retenu) ;
 *   • `optional` : un champ vide veut dire « automatique » (bouton ×).
 * Usage : `<k-color-field label="Papier" [(value)]="style.faceColor" />`.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

@Component({
  selector: 'k-color-field',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="cf" [attr.data-testid]="testid || null">
      <span class="cf-label">{{ label }}</span>
      <span class="cf-row">
        <input type="color" class="cf-swatch" [ngModel]="swatch()" (ngModelChange)="valueChange.emit($event)" [attr.aria-label]="label" />
        <input type="text" class="cf-hex" [ngModel]="value" (ngModelChange)="typed($event)" maxlength="9" spellcheck="false"
               [placeholder]="optional ? autoLabel : '#rrggbb'" [attr.aria-label]="label + ' (code)'" />
        @if (optional && value) {
          <button type="button" class="cf-clear" (click)="valueChange.emit('')" [title]="'Revenir à : ' + autoLabel">×</button>
        }
      </span>
    </div>
  `,
  styles: [`
    .cf { display:flex; flex-direction:column; gap:4px; margin-bottom:var(--sp-3); font-size:var(--fs-sm); color:var(--text-secondary); min-width:0; }
    .cf-row { display:flex; align-items:center; gap:6px; min-width:0; }
    .cf-swatch { width:38px; height:32px; flex:none; padding:2px; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--bg-input); cursor:pointer; }
    .cf-hex { flex:1; min-width:0; height:32px; font-family:var(--font-mono); font-size:var(--fs-xs); }
    .cf-clear { flex:none; width:26px; height:26px; border-radius:50%; border:1px solid var(--border); background:var(--bg-input); color:var(--text-secondary); cursor:pointer; line-height:1; }
    .cf-clear:hover { color:var(--text-primary); border-color:var(--primary); }
  `],
})
export class ColorFieldComponent {
  @Input() label = '';
  @Input() value = '';
  /** Champ vide autorisé (« automatique »). */
  @Input() optional = false;
  /** Libellé de la valeur automatique. */
  @Input() autoLabel = 'automatique';
  /** Couleur montrée par la pastille quand le champ est vide. */
  @Input() fallback = '#ffffff';
  @Input() testid = '';
  @Output() readonly valueChange = new EventEmitter<string>();

  swatch(): string {
    const v = this.value;
    if (!v) return this.fallback;
    // Le sélecteur natif ne connaît que #rrggbb.
    if (/^#[0-9a-f]{3}$/i.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
    return v.slice(0, 7);
  }

  typed(raw: string): void {
    const v = String(raw ?? '').trim();
    if (HEX.test(v) || (this.optional && v === '')) this.valueChange.emit(v);
  }
}
