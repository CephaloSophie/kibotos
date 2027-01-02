/* =============================================================================
 * BACK-OFFICE · shared/dialog-host — rendu des POPUPS et NOTIFICATIONS.
 * -----------------------------------------------------------------------------
 * Liaison native (`[value]` / `(input)`) : toujours monté, il n'embarque pas
 * `@angular/forms` dans le chargement initial.
 * Monté UNE fois dans `app.component`. Affiche la première demande de la file
 * du `DialogService` (alerte, confirmation, saisie) et la pile de toasts.
 * Clavier : Échap = annuler / fermer, Entrée = valider (hors zone de texte).
 * Le focus est posé sur le bouton principal (ou le champ de saisie).
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, type ElementRef, HostListener, ViewChild, effect, inject } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [IconComponent],
  templateUrl: './dialog-host.component.html',
  styleUrl: './dialog-host.component.scss',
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
