import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'bo-login',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  template: `
    <main class="page">
      <div class="box card">
        <img src="brand/kibotos.svg" alt="" width="56" height="56">
        <h1>Kibôtos</h1>
        <p class="muted">Back-office de l'équipe</p>
        @if (error()) { <div class="danger-box" role="alert">{{ error() }}</div> }
        <form (ngSubmit)="submit()" class="stack">
          <div class="form-field">
            <label for="login-user">Identifiant</label>
            <input id="login-user" name="username" [(ngModel)]="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
          </div>
          <div class="form-field">
            <label for="login-pass">Mot de passe</label>
            <input id="login-pass" name="password" type="password" [(ngModel)]="password" autocomplete="current-password" required>
          </div>
          <button class="btn btn-primary btn-lg btn-block" [disabled]="busy() || !username || !password">{{ busy() ? 'Connexion…' : 'Se connecter' }}</button>
        </form>
      </div>
    </main>
  `,
  styles: [`
    .page { min-height: 100vh; display: grid; place-items: center; padding: 16px; }
    .box { width: 100%; max-width: 380px; padding: 36px 32px; text-align: center; }
    h1 { font-size: var(--fs-2xl); margin-top: 8px; }
    form { text-align: left; margin-top: 22px; }
  `],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  /** La page demandée avant la connexion. */
  readonly suite = input('');
  readonly error = signal('');
  readonly busy = signal(false);
  username = '';
  password = '';

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.login(this.username, this.password);
      // Jamais vers un autre site : un chemin de ce back-office, et rien d'autre.
      const next = this.suite();
      await this.router.navigateByUrl(/^\/(?![/\\])/.test(next) ? next : '/home');
    } catch (err) {
      const said = err instanceof HttpErrorResponse ? (err.error as { error?: string } | null)?.error : null;
      this.error.set(said ?? 'Le serveur ne répond pas');
    } finally {
      this.busy.set(false);
    }
  }
}
