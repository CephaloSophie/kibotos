/* =============================================================================
 * BACK-OFFICE · shared/dialog-host — rendu des POPUPS et NOTIFICATIONS.
 * -----------------------------------------------------------------------------
 * Monté UNE fois dans `app.component`. Affiche la première demande de la file
 * du `DialogService` (alerte, confirmation, saisie) et la pile de toasts.
 * Clavier : Échap = annuler / fermer, Entrée = valider (hors zone de texte).
 * Le focus est posé sur le bouton principal (ou le champ de saisie).
 * ========================================================================== */
import { Component, ElementRef, HostListener, ViewChild, effect, inject } from '@angular/core';
// AUD-084 — liaison native (`[value]` / `(input)`) : toujours monté, cet hôte n'embarque plus
// `@angular/forms` dans le chargement initial du back-office.
import { DialogService, type DialogDetail, type DialogRequest, type DialogTone } from '../services/dialog.service';
import { IconComponent } from './icon.component';

const ICONS: Record<DialogTone, string> = {
  info: 'info', success: 'check-circle', warning: 'alert', danger: 'trash', error: 'x',
};
const TONE_LABEL: Record<DialogTone, string> = {
  info: 'Information', success: 'Succès', warning: 'Attention', danger: 'Action irréversible', error: 'Erreur',
};

@Component({
  selector: 'k-dialog-host',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (current; as r) {
      <div class="backdrop" (mousedown)="backdropDown = $event.target === $event.currentTarget"
           (click)="backdropDown && $event.target === $event.currentTarget && cancel(r)">
        <div class="dialog" [class]="'tone-' + tone(r)" role="alertdialog" aria-modal="true"
             [attr.aria-labelledby]="'dlg-t-' + r.id" [attr.aria-describedby]="'dlg-m-' + r.id">
          <header>
            <span class="badge"><k-icon [name]="icon(r)" [size]="18" /></span>
            <div class="titles">
              <small>{{ toneLabel(r) }}</small>
              <h3 [id]="'dlg-t-' + r.id">{{ r.opts.title }}</h3>
            </div>
            <button type="button" class="close" (click)="cancel(r)" aria-label="Fermer"><k-icon name="x" [size]="16" /></button>
          </header>

          <div class="body" [id]="'dlg-m-' + r.id">
            @if (r.opts.message) { <p class="message">{{ r.opts.message }}</p> }
            @if (r.opts.details?.length) {
              <ul class="details">
                @for (d of detailsOf(r); track $index) {
                  <li [class]="'d-' + (d.tone ?? 'neutral')">
                    <k-icon [name]="d.tone === 'error' ? 'x' : d.tone === 'warning' ? 'alert' : d.tone === 'success' ? 'check' : 'chevron-right'" [size]="12" />
                    <span>@if (d.label) { <b>{{ d.label }}</b> — }{{ d.text }}</span>
                  </li>
                }
              </ul>
            }
            @if (r.kind === 'prompt') {
              <label class="field">
                @if (r.opts.label) { <span>{{ r.opts.label }}</span> }
                <input #field class="input" [type]="r.opts.inputType ?? 'text'" [placeholder]="r.opts.placeholder ?? ''"
                       [value]="value" (input)="value = $any($event.target).value; promptError = ''" autocomplete="off" spellcheck="false" />
              </label>
              @if (promptError) { <p class="field-error"><k-icon name="alert" [size]="12" /> {{ promptError }}</p> }
            }
            @if (r.opts.confirmWord) {
              <label class="field word">
                <span>Pour confirmer, tapez <code>{{ r.opts.confirmWord }}</code> :</span>
                <input #field class="input mono" [value]="typed" (input)="typed = $any($event.target).value" autocomplete="off" spellcheck="false" placeholder="Saisir le mot-clé exact" />
              </label>
            }
            @if (r.opts.hint) { <p class="hint"><k-icon name="help" [size]="13" /> {{ r.opts.hint }}</p> }
            @if (r.opts.technical) {
              <details class="tech">
                <summary>Détails techniques</summary>
                <pre>{{ r.opts.technical }}</pre>
                <button type="button" class="btn btn-ghost btn-sm" (click)="copy(r.opts.technical)">
                  <k-icon name="copy" [size]="12" /> {{ copied ? 'Copié' : 'Copier' }}
                </button>
              </details>
            }
          </div>

          <footer>
            @if (r.kind !== 'alert') {
              <button type="button" class="btn btn-secondary" (click)="cancel(r)">{{ r.opts.cancelLabel ?? 'Annuler' }}</button>
            }
            <button #primary type="button" class="btn" [class]="primaryClass(r)" [disabled]="!armed(r)" (click)="ok(r)">
              {{ r.opts.confirmLabel ?? 'OK' }}
            </button>
          </footer>
        </div>
      </div>
    }

    <div class="toasts" role="status" aria-live="polite">
      @for (t of dialog.toasts(); track t.id) {
        <div class="toast" [class]="'tone-' + t.tone" (click)="dialog.dismissToast(t.id)">
          <k-icon [name]="iconOf(t.tone)" [size]="14" /> <span>{{ t.text }}</span>
          @if (t.action) {
            <button type="button" class="toast-action" (click)="$event.stopPropagation(); dialog.runToastAction(t.id)" data-testid="toast-action">{{ t.action.label }}</button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: contents; }
    .backdrop { position: fixed; inset: 0; z-index: 3000; background: rgba(0,0,0,.62); backdrop-filter: blur(2px);
      display: flex; align-items: center; justify-content: center; padding: var(--sp-4); animation: fade .12s ease-out; }
    .dialog { --tone: var(--info); --tone-bg: var(--info-bg);
      width: 100%; max-width: 560px; max-height: 88vh; display: flex; flex-direction: column;
      background: var(--bg-elevated, var(--bg-card)); border: 1px solid var(--border-strong); border-top: 3px solid var(--tone);
      border-radius: var(--radius); box-shadow: 0 24px 48px rgba(0,0,0,.45); animation: pop .14s ease-out; }
    .tone-success { --tone: var(--success); --tone-bg: var(--success-bg); }
    .tone-warning { --tone: var(--warning); --tone-bg: var(--warning-bg); }
    .tone-danger, .tone-error { --tone: var(--danger); --tone-bg: var(--danger-bg); }
    header { display: flex; align-items: center; gap: 12px; padding: 14px 16px 10px; }
    .badge { width: 34px; height: 34px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--tone-bg); color: var(--tone); }
    .titles { flex: 1; min-width: 0; }
    .titles small { display: block; font-size: var(--fs-xs); color: var(--tone); font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
    .titles h3 { margin: 0; font-size: var(--fs-lg); line-height: 1.3; }
    .close { background: transparent; border: 0; color: var(--text-muted); cursor: pointer; padding: 4px; border-radius: var(--radius-sm); }
    .close:hover { color: var(--text-primary); background: var(--bg-input); }
    .body { padding: 4px 16px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .message { margin: 0; white-space: pre-line; color: var(--text-primary); font-size: var(--fs-md); line-height: 1.5; }
    .details { margin: 0; padding: 8px 10px; list-style: none; background: var(--bg-input); border: 1px solid var(--border); border-radius: var(--radius-sm);
      display: flex; flex-direction: column; gap: 5px; font-size: var(--fs-sm); color: var(--text-secondary); }
    .details li { display: flex; gap: 6px; align-items: baseline; }
    .details li k-icon { flex: none; position: relative; top: 1px; }
    .details b { color: var(--text-primary); }
    .d-error { color: var(--danger); } .d-error span { color: var(--text-primary); }
    .d-warning k-icon { color: var(--warning); } .d-success k-icon { color: var(--success); } .d-info k-icon { color: var(--info); }
    .field { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-sm); color: var(--text-secondary); }
    .field code { color: var(--danger); background: var(--bg-input); padding: 1px 6px; border-radius: var(--radius-xs); user-select: all; font-weight: 700; }
    .input { width: 100%; box-sizing: border-box; padding: 8px 10px; background: var(--bg-input); border: 1px solid var(--border-strong);
      border-radius: var(--radius-sm); color: var(--text-primary); font-size: var(--fs-md); }
    .input:focus { outline: 2px solid var(--border-focus); outline-offset: -1px; }
    .mono { font-family: var(--font-mono); }
    .field-error { margin: 0; color: var(--danger); font-size: var(--fs-sm); display: flex; gap: 4px; align-items: center; }
    .hint { margin: 0; display: flex; gap: 6px; align-items: baseline; font-size: var(--fs-sm); color: var(--text-secondary);
      border-left: 3px solid var(--primary); padding: 4px 10px; background: var(--primary-glow); border-radius: 0 var(--radius-sm) var(--radius-sm) 0; }
    .tech summary { cursor: pointer; font-size: var(--fs-xs); color: var(--text-muted); }
    .tech pre { margin: 6px 0; max-height: 220px; overflow: auto; background: var(--bg-input); border: 1px solid var(--border);
      border-radius: var(--radius-sm); padding: 8px; font-family: var(--font-mono); font-size: var(--fs-xs); white-space: pre-wrap; word-break: break-word; }
    footer { display: flex; justify-content: flex-end; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--border); background: var(--bg-input);
      border-radius: 0 0 var(--radius) var(--radius); }
    .btn-danger { background: var(--danger); color: #fff; border-color: var(--danger); }
    .btn-warning { background: var(--warning); color: #1a1300; border-color: var(--warning); }
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .toasts { position: fixed; right: 18px; bottom: 18px; z-index: 3100; display: flex; flex-direction: column; gap: 8px; max-width: 420px; pointer-events: none; }
    .toast { --tone: var(--success); pointer-events: auto; cursor: pointer; display: flex; gap: 8px; align-items: center;
      background: var(--bg-elevated, var(--bg-card)); border: 1px solid var(--border-strong); border-left: 4px solid var(--tone);
      border-radius: var(--radius-sm); padding: 10px 14px; font-size: var(--fs-sm); box-shadow: 0 10px 24px rgba(0,0,0,.35); animation: slide .16s ease-out; }
    .toast k-icon { color: var(--tone); }
    .toast-action { margin-left: auto; background: none; border: 1px solid var(--border-strong); color: var(--text-primary); border-radius: var(--radius-sm); padding: 2px 10px; font-weight: 600; font-size: var(--fs-sm); cursor: pointer; }
    .toast-action:hover { border-color: var(--primary); color: var(--primary); }
    .toast.tone-info { --tone: var(--info); } .toast.tone-warning { --tone: var(--warning); }
    .toast.tone-error, .toast.tone-danger { --tone: var(--danger); }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.98); } }
    @keyframes slide { from { opacity: 0; transform: translateX(16px); } }
  `],
})
export class DialogHostComponent {
  readonly dialog = inject(DialogService);
  @ViewChild('primary') primary?: ElementRef<HTMLButtonElement>;
  @ViewChild('field') field?: ElementRef<HTMLInputElement>;

  value = '';
  typed = '';
  promptError = '';
  copied = false;
  backdropDown = false;
  private shownId = 0;

  constructor() {
    // Nouvelle fenêtre : remet la saisie à zéro et pose le focus.
    effect(() => {
      const r = this.dialog.queue()[0];
      if (!r || r.id === this.shownId) return;
      this.shownId = r.id;
      this.value = r.opts.value ?? '';
      this.typed = '';
      this.promptError = '';
      this.copied = false;
      setTimeout(() => (this.field ?? this.primary)?.nativeElement.focus(), 0);
    });
  }

  get current(): DialogRequest | undefined { return this.dialog.queue()[0]; }

  tone(r: DialogRequest): DialogTone { return r.opts.tone ?? 'info'; }
  icon(r: DialogRequest): string { return ICONS[this.tone(r)]; }
  iconOf(t: DialogTone): string { return ICONS[t]; }
  toneLabel(r: DialogRequest): string { return TONE_LABEL[this.tone(r)]; }
  detailsOf(r: DialogRequest): DialogDetail[] {
    return (r.opts.details ?? []).map((d) => (typeof d === 'string' ? { text: d } : d));
  }
  primaryClass(r: DialogRequest): string {
    const t = this.tone(r);
    if (r.kind === 'alert') return 'btn-primary';
    return t === 'danger' || t === 'error' ? 'btn-danger' : t === 'warning' ? 'btn-warning' : 'btn-primary';
  }
  armed(r: DialogRequest): boolean {
    return !r.opts.confirmWord || this.typed.trim() === r.opts.confirmWord;
  }

  ok(r: DialogRequest): void {
    if (!this.armed(r)) return;
    if (r.kind === 'prompt') {
      const err = r.opts.validate?.(this.value) ?? null;
      if (err) { this.promptError = err; return; }
      this.dialog.close(r.id, this.value);
      return;
    }
    this.dialog.close(r.id, r.kind === 'confirm' ? true : null);
  }

  cancel(r: DialogRequest): void {
    this.dialog.close(r.id, r.kind === 'confirm' ? false : null);
  }

  copy(text: string | undefined): void {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => { this.copied = true; }, () => undefined);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    const r = this.current;
    if (!r) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.cancel(r); }
    else if (e.key === 'Enter' && !(e.target instanceof HTMLTextAreaElement)) {
      // Entrée sur « Annuler » (focus clavier) garde son sens.
      if (e.target instanceof HTMLButtonElement && e.target !== this.primary?.nativeElement) return;
      e.preventDefault(); this.ok(r);
    }
  }
}
