import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ActionService } from '../../../shared/services/action.service';

@Component({
  selector: 'bo-profile',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, PageHeaderComponent],
  template: `
    <k-page-header title="Mon profil" icon="user" [subtitle]="(auth.staff()?.username ?? '') + ' · ' + (auth.staff()?.roleLabel ?? '')" />
    <form class="card stack" (ngSubmit)="save()">
      <div><h2 class="section-title">Mot de passe</h2><p class="section-sub">Le changer ferme vos autres sessions.</p></div>
      <div class="fields">
        <div class="form-field"><label for="pw-now">Mot de passe actuel</label>
          <input id="pw-now" name="current" type="password" [(ngModel)]="current" autocomplete="current-password"></div>
        <div class="form-field"><label for="pw-new">Nouveau mot de passe</label>
          <input id="pw-new" name="next" type="password" [(ngModel)]="next" autocomplete="new-password"><small>12 caractères au moins.</small></div>
      </div>
      <div class="btn-row end"><button class="btn btn-primary" [disabled]="!current || next.length < 12">Changer le mot de passe</button></div>
    </form>
  `,
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  private readonly action = inject(ActionService);
  current = '';
  next = '';

  async save(): Promise<void> {
    if (await this.action.run(() => this.auth.changePassword(this.current, this.next), 'Mot de passe changé')) this.current = this.next = '';
  }
}
