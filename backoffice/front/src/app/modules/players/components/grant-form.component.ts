import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActionService } from '../../../shared/services/action.service';
import type { BinderModel } from '../../binders/models/binder-model.model';
import { BinderModelService } from '../../binders/services/binder-model.service';
import type { Grant } from '../models/grant.model';
import { PlayerService } from '../services/player.service';

const EMPTY: Grant = { diamonds: 0, vipDays: 0, scans: 0, modelId: '', reason: '' };

/** Un don de l'équipe : le motif est exigé, il reste au journal. */
@Component({
  selector: 'bo-grant-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  template: `
    <form class="card stack" (ngSubmit)="give()">
      <div><h2 class="section-title">Faire un don</h2><p class="section-sub">Un nombre de diamants négatif corrige une erreur.</p></div>
      <div class="fields">
        <div class="form-field"><label for="g-dia">Diamants</label><input id="g-dia" name="diamonds" type="number" [(ngModel)]="grant.diamonds"></div>
        <div class="form-field"><label for="g-vip">Jours VIP</label><input id="g-vip" name="vipDays" type="number" min="0" [(ngModel)]="grant.vipDays"></div>
        <div class="form-field"><label for="g-scan">Scans</label><input id="g-scan" name="scans" type="number" min="0" [(ngModel)]="grant.scans"></div>
        <div class="form-field"><label for="g-bind">Classeur</label><select id="g-bind" name="modelId" [(ngModel)]="grant.modelId"><option value="">Aucun</option>
          @for (m of models(); track m._id) { <option [value]="m._id">{{ m.name }}</option> }</select></div>
        <div class="form-field wide"><label for="g-why">Motif</label><input id="g-why" name="reason" [(ngModel)]="grant.reason" maxlength="200" required></div>
      </div>
      <div class="btn-row end"><button class="btn btn-primary" [disabled]="busy() || !grant.reason.trim()">Donner</button></div>
    </form>
  `,
})
export class GrantFormComponent {
  private readonly players = inject(PlayerService);
  private readonly action = inject(ActionService);
  readonly playerId = input.required<string>();
  readonly given = output<void>();
  readonly models = signal<BinderModel[]>([]);
  readonly busy = signal(false);
  grant: Grant = { ...EMPTY };
  /** Gardé tant qu'on ignore si le don a abouti : un nouvel essai ne donne pas deux fois. Refusé, il a servi. */
  private opId = crypto.randomUUID();

  constructor() {
    const binders = inject(BinderModelService);
    void this.action.run(() => binders.list()).then((r) => { if (r) this.models.set(r.value); });
  }

  async give(): Promise<void> {
    this.busy.set(true);
    if (await this.action.run(() => this.send(), 'Don enregistré')) {
      this.grant = { ...EMPTY };
      this.opId = crypto.randomUUID();
      this.given.emit();
    }
    this.busy.set(false);
  }

  private async send(): Promise<unknown> {
    try {
      return await this.players.grant(this.playerId(), this.opId, this.grant);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status >= 400 && err.status < 500) this.opId = crypto.randomUUID();
      throw err;
    }
  }
}
