import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, FormsModule, IconComponent, PageHeaderComponent],
  templateUrl: './staff.component.html',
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
