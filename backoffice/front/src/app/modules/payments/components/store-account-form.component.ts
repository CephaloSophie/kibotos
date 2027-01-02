import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, signal, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActionService } from '../../../shared/services/action.service';
import { StoreProvider } from '../enums/store-provider.enum';
import type { StoreAccount } from '../models/store-account.model';
import { StoreAccountService } from '../services/store-account.service';

/** Le compte d'un store. La clé s'écrit, ne se relit jamais : seule son empreinte revient. */
@Component({
  selector: 'bo-store-account-form',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, FormsModule],
  template: `
    @if (draft; as d) {
      <form class="card stack" (ngSubmit)="save()">
        <div class="head"><h2 class="section-title">{{ google() ? 'Google Play' : 'App Store' }}</h2>
          <span class="badge {{ d.lastCheck?.ok ? 'success' : d.hasKey ? 'pending' : 'draft' }}">{{ d.lastCheck?.ok ? 'Relié' : d.hasKey ? 'À tester' : 'Sans clé' }}</span></div>
        @if (d.lastCheck; as check) { <div class="{{ check.ok ? 'success-box' : 'danger-box' }}">{{ check.message }}, {{ check.at | date: 'd MMM y, HH:mm' }}</div> }
        <div class="fields">
          <div class="form-field"><label [for]="d._id + 'app'">{{ google() ? 'Nom de paquet' : 'Identifiant de l\\'application (bundle)' }}</label>
            <input [id]="d._id + 'app'" name="app" class="mono" [(ngModel)]="d.appIdentifier" placeholder="com.cephalosophie.kibotos"></div>
          <div class="form-field"><label [for]="d._id + 'env'">Environnement</label><select [id]="d._id + 'env'" name="env" [(ngModel)]="d.environment">
            <option value="sandbox">Test (sandbox)</option><option value="production">Production</option></select></div>
          @if (google()) {
            <div class="form-field"><label [for]="d._id + 'iss'">Compte de service</label><input [id]="d._id + 'iss'" [value]="d.issuer || 'Lu dans la clé'" disabled></div>
          } @else {
            <div class="form-field"><label [for]="d._id + 'iss'">Émetteur (Issuer ID)</label><input [id]="d._id + 'iss'" name="issuer" class="mono" [(ngModel)]="d.issuer"></div>
            <div class="form-field"><label [for]="d._id + 'kid'">Identifiant de la clé (Key ID)</label><input [id]="d._id + 'kid'" name="keyId" class="mono" [(ngModel)]="d.keyId"></div>
          }
          <div class="form-field wide"><label [for]="d._id + 'key'">{{ google() ? 'Fichier JSON du compte de service' : 'Contenu du fichier .p8' }}</label>
            <textarea [id]="d._id + 'key'" name="key" rows="4" class="mono" [(ngModel)]="key" spellcheck="false" autocomplete="off" [disabled]="!vaultReady()"
                      [placeholder]="d.hasKey ? 'Clé enregistrée. Collez-en une autre pour la remplacer.' : 'Collez la clé ici'"></textarea>
            @if (d.keyFingerprint) { <small>Empreinte de la clé enregistrée : <span class="mono">{{ d.keyFingerprint }}</span></small> }</div>
        </div>
        <label class="form-check"><input type="checkbox" name="enabled" [(ngModel)]="d.enabled"><span>Compte actif</span></label>
        <div class="btn-row end">
          <button type="button" class="btn btn-secondary" (click)="check()" [disabled]="busy() || !d.hasKey">Tester la clé enregistrée</button>
          <button class="btn btn-primary" [disabled]="busy()">Enregistrer</button>
        </div>
      </form>
    }
  `,
  styles: [`.head { display: flex; justify-content: space-between; align-items: center; }`],
})
export class StoreAccountFormComponent implements OnInit {
  private readonly service = inject(StoreAccountService);
  private readonly action = inject(ActionService);
  readonly account = input.required<StoreAccount>();
  readonly vaultReady = input.required<boolean>();
  readonly busy = signal(false);
  readonly google = () => this.account()._id === StoreProvider.GooglePlay;
  draft: StoreAccount | null = null;
  key = '';

  ngOnInit(): void { this.draft = { ...this.account() }; }

  save(): Promise<void> {
    return this.apply((d) => this.service.save(d, this.key.trim()), 'Compte enregistré');
  }

  check(): Promise<void> {
    return this.apply((d) => this.service.check(d));
  }

  private async apply(task: (draft: StoreAccount) => Promise<StoreAccount>, done?: string): Promise<void> {
    const draft = this.draft;
    if (!draft) return;
    this.busy.set(true);
    const after = await this.action.run(() => task(draft), done);
    if (after) {
      this.draft = after.value;
      this.key = '';
    }
    this.busy.set(false);
  }
}
