import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../../shared/components/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';
import { DialogService } from '../../../shared/services/dialog.service';
import { StaffRole } from '../enums/staff-role.enum';
import type { StaffDraft, StaffMember } from '../models/staff-member.model';
import { StaffService } from '../services/staff.service';

const PASSWORD_MIN = 12;

@Component({
  selector: 'bo-staff',
  imports: [DatePipe, FormsModule, IconComponent, PageHeaderComponent],
  template: `
    <k-page-header title="Équipe" icon="shield" subtitle="Qui accède au back-office. Ces comptes n'ont rien à voir avec ceux des joueurs.">
      <button class="btn btn-primary" (click)="edit(null)"><k-icon name="plus" [size]="14" /> Nouveau membre</button>
    </k-page-header>
    @if (draft; as d) {
      <form class="card stack" (ngSubmit)="save()">
        <h2 class="section-title">{{ editing ? 'Modifier ' + editing.displayName : 'Nouveau membre' }}</h2>
        <div class="fields">
          <div class="form-field"><label for="s-user">Identifiant</label><input id="s-user" name="username" [(ngModel)]="d.username" [disabled]="!!editing" autocomplete="off" required></div>
          <div class="form-field"><label for="s-name">Nom affiché</label><input id="s-name" name="displayName" [(ngModel)]="d.displayName" maxlength="60"></div>
          <div class="form-field"><label for="s-mail">Adresse e-mail (facultatif)</label><input id="s-mail" name="email" type="email" [(ngModel)]="d.email"></div>
          <div class="form-field"><label for="s-role">Rôle</label><select id="s-role" name="role" [(ngModel)]="d.role">
            @for (r of roles; track r.value) { <option [value]="r.value">{{ r.label }}</option> }</select><small>{{ hint(d.role) }}</small></div>
          @if (!editing) {
            <div class="form-field"><label for="s-pass">Mot de passe</label><input id="s-pass" name="password" type="password" [(ngModel)]="d.password" autocomplete="new-password" required><small>12 caractères au moins.</small></div>
          }
        </div>
        @if (editing) { <label class="form-check"><input type="checkbox" name="active" [(ngModel)]="d.active"><span>Compte actif<small>Décoché, la personne est déconnectée tout de suite.</small></span></label> }
        <div class="btn-row end">
          <button type="button" class="btn btn-ghost" (click)="draft = null">Annuler</button>
          <button class="btn btn-primary" [disabled]="busy()">Enregistrer</button>
        </div>
      </form>
    }
    <div class="card table-card">
      <table>
        <thead><tr><th>Membre</th><th>Rôle</th><th>État</th><th>Dernière connexion</th><th></th></tr></thead>
        <tbody>
          @for (m of members(); track m._id) {
            <tr>
              <td><span class="strong">{{ m.displayName }}</span><span class="cell-sub">{{ m.username }}</span></td>
              <td>{{ m.roleLabel }}</td>
              <td><span class="badge {{ m.status === 'active' ? 'success' : 'danger' }}">{{ m.status === 'active' ? 'Actif' : 'Désactivé' }}</span></td>
              <td>{{ m.lastLoginAt ? (m.lastLoginAt | date: 'd MMM y, HH:mm') : 'Jamais' }}</td>
              <td><div class="btn-row end">
                <button class="btn btn-ghost btn-sm" (click)="password(m)" title="Nouveau mot de passe" [attr.aria-label]="'Nouveau mot de passe pour ' + m.displayName"><k-icon name="lock" [size]="14" /></button>
                <button class="btn btn-ghost btn-sm" (click)="edit(m)" title="Modifier" [attr.aria-label]="'Modifier ' + m.displayName"><k-icon name="edit" [size]="14" /></button>
              </div></td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class StaffComponent {
  private readonly service = inject(StaffService);
  private readonly action = inject(ActionService);
  private readonly dialog = inject(DialogService);
  readonly members = signal<StaffMember[]>([]);
  readonly busy = signal(false);
  readonly roles = [
    { value: StaffRole.Editor, label: 'Contributeur', hint: 'Prépare des séries et les envoie en validation.' },
    { value: StaffRole.Admin, label: 'Administrateur', hint: 'Valide aussi les séries et lit tout le journal.' },
    { value: StaffRole.SuperAdmin, label: 'Super administrateur', hint: 'Tout : joueurs, prix, boutique, intégrations, équipe.' },
  ];
  editing: StaffMember | null = null;
  draft: StaffDraft | null = null;

  constructor() { void this.load(); }

  hint(role: StaffRole): string { return this.roles.find((r) => r.value === role)?.hint ?? ''; }

  edit(member: StaffMember | null): void {
    this.editing = member;
    this.draft = {
      username: member?.username ?? '', displayName: member?.displayName ?? '', email: member?.email ?? '',
      role: member?.role ?? StaffRole.Editor, password: '', active: member?.status !== 'disabled',
    };
  }

  async save(): Promise<void> {
    const { draft, editing } = this;
    if (!draft) return;
    this.busy.set(true);
    if (await this.action.run<unknown>(() => (editing ? this.service.update(editing._id, draft) : this.service.create(draft)), 'Membre enregistré')) {
      this.draft = null;
      await this.load();
    }
    this.busy.set(false);
  }

  async password(member: StaffMember): Promise<void> {
    const value = await this.dialog.prompt({
      title: `Nouveau mot de passe pour ${member.displayName}`, message: 'Ses sessions ouvertes seront fermées.', inputType: 'password',
      validate: (v) => (v.length < PASSWORD_MIN ? '12 caractères au moins' : null),
    });
    if (value) await this.action.run(() => this.service.setPassword(member._id, value), 'Mot de passe changé');
  }

  private async load(): Promise<void> {
    const list = await this.action.run(() => this.service.list());
    if (list) this.members.set(list.value);
  }
}
