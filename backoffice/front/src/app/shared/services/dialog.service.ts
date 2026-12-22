/* =============================================================================
 * BACK-OFFICE · shared/dialog.service — POPUPS du back-office.
 * -----------------------------------------------------------------------------
 * Remplace `alert()`, `confirm()` et `prompt()` du navigateur (interdits dans
 * le back-office) par des fenêtres au thème de l'application, riches en
 * informations : titre, message, liste de détails (conséquences, défauts,
 * avertissements), conseil, bloc technique repliable, mot-clé à retaper pour
 * une action irréversible.
 *
 * Toutes les méthodes renvoient une Promise :
 *   • `alert` / `info` / `success` / `warn` / `error` → résolue à la fermeture ;
 *   • `confirm` → `true` si l'admin confirme, `false` sinon ;
 *   • `prompt`  → la valeur saisie, ou `null` si l'admin annule.
 * `toast()` affiche une notification non bloquante (succès d'une action) ;
 * : elle peut porter une action (« Annuler »).
 *
 * Le rendu est assuré par UN hôte (`<k-dialog-host />`, monté dans
 * `app.component`). Les demandes sont mises en FILE : une seule fenêtre à la
 * fois, dans l'ordre d'arrivée.
 * ========================================================================== */
import { Injectable, signal } from '@angular/core';

import { describeError, type DialogDetail, type DialogTone } from './dialog-errors';

export type { DescribedError, DialogDetail, DialogTone } from './dialog-errors';
export { describeError } from './dialog-errors';

export interface DialogOptions {
  title: string;
  message?: string;
  /** Points à lister : conséquences, défauts, avertissements, champs fautifs… */
  details?: (string | DialogDetail)[];
  /** Conseil affiché en bas (« Que faire ? »). */
  hint?: string;
  /** Bloc technique repliable (réponse du serveur, pile, JSON…). */
  technical?: string;
  tone?: DialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Mot à retaper pour armer le bouton (action irréversible). */
  confirmWord?: string;
}

export interface PromptOptions extends DialogOptions {
  label?: string;
  placeholder?: string;
  value?: string;
  inputType?: 'text' | 'password' | 'number';
  /** Message d'erreur si la saisie est refusée, `null` si elle est valide. */
  validate?: (value: string) => string | null;
}

export type DialogKind = 'alert' | 'confirm' | 'prompt';

export interface DialogRequest {
  id: number;
  kind: DialogKind;
  opts: PromptOptions;
  resolve: (value: boolean | string | null) => void;
}

/** Action facultative d'un toast (« Annuler » un retrait de favori…). */
export interface ToastAction {
  label: string;
  run: () => void;
}

export interface ToastItem {
  id: number;
  text: string;
  tone: DialogTone;
  action?: ToastAction;
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  /** File d'attente : l'hôte affiche toujours la première demande. */
  readonly queue = signal<DialogRequest[]>([]);
  readonly toasts = signal<ToastItem[]>([]);
  private seq = 0;

  alert(opts: DialogOptions): Promise<void> {
    return this.open('alert', { tone: 'info', confirmLabel: 'Compris', ...opts }).then(() => undefined);
  }
  info(title: string, message?: string, more: Partial<DialogOptions> = {}): Promise<void> {
    return this.alert({ title, message, tone: 'info', ...more });
  }
  success(title: string, message?: string, more: Partial<DialogOptions> = {}): Promise<void> {
    return this.alert({ title, message, tone: 'success', ...more });
  }
  warn(title: string, message?: string, more: Partial<DialogOptions> = {}): Promise<void> {
    return this.alert({ title, message, tone: 'warning', ...more });
  }
  /** Erreur : `err` peut être une réponse HTTP, une Error ou un texte. */
  error(title: string, err?: unknown, more: Partial<DialogOptions> = {}): Promise<void> {
    const d = describeError(err);
    const { details: extra, ...rest } = more;
    return this.alert({
      title, tone: 'error', message: d.message, technical: d.technical,
      ...rest, details: [...d.details, ...(extra ?? [])],
    });
  }
  confirm(opts: DialogOptions): Promise<boolean> {
    return this.open('confirm', { tone: 'warning', confirmLabel: 'Confirmer', cancelLabel: 'Annuler', ...opts }).then((v) => v === true);
  }
  prompt(opts: PromptOptions): Promise<string | null> {
    return this.open('prompt', { tone: 'info', confirmLabel: 'Valider', cancelLabel: 'Annuler', ...opts })
      .then((v) => (typeof v === 'string' ? v : null));
  }

  toast(text: string, tone: DialogTone = 'success', ms = 4500, action?: ToastAction): void {
    const id = ++this.seq;
    this.toasts.update((t) => [...t, { id, text, tone, action }]);
    setTimeout(() => this.dismissToast(id), ms);
  }
  /** Appelé par l'hôte : exécute l'action du toast puis le ferme. */
  runToastAction(id: number): void {
    const toast = this.toasts().find((t) => t.id === id);
    this.dismissToast(id);
    toast?.action?.run();
  }
  dismissToast(id: number): void {
    this.toasts.update((t) => t.filter((x) => x.id !== id));
  }

  /** Appelé par l'hôte : ferme la fenêtre courante avec sa valeur. */
  close(id: number, value: boolean | string | null): void {
    const req = this.queue().find((r) => r.id === id);
    this.queue.update((q) => q.filter((r) => r.id !== id));
    req?.resolve(value);
  }

  private open(kind: DialogKind, opts: PromptOptions): Promise<boolean | string | null> {
    return new Promise((resolve) => {
      this.queue.update((q) => [...q, { id: ++this.seq, kind, opts, resolve }]);
    });
  }
}
