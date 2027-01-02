/* =============================================================================
 * SHARED · icon.component.ts
 * -----------------------------------------------------------------------------
 * Système d'icônes SVG INLINE — pas de CDN, pas de dépendance externe.
 * Style Lucide (stroke 2, coins arrondis). Le trait suit `currentColor` : la
 * couleur d'une icône = la couleur CSS de son parent.
 *
 * Ajouter une icône = ajouter une entrée dans `icon-paths.ts`. Le nom est libre.
 * ========================================================================== */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { ICON_PATHS } from './icon-paths';


@Component({
  selector: 'k-icon',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
  // On INJECTE le SVG COMPLET (racine + enfants) comme trusted-HTML
  // dans un wrapper `<span>`. Avant, on ne mettait que les enfants dans
  // `[innerHTML]` sur le `<svg>`, mais Angular sanitize l'innerHTML d'un
  // élément SVG et supprime les path/rect/circle par intermittence — d'où
  // les icônes qui n'apparaissaient qu'après un hover (re-render forcé).
  // Les icônes sont TRUSTED (définies en dur dans `ICON_PATHS`), donc
  // `bypassSecurityTrustHtml` est safe ici.
  // Une icône sans `label` est DÉCORATIVE : masquée aux lecteurs
  // d'écran (avant, son nom technique — « home », « star » — s'ajoutait au nom
  // accessible de chaque bouton et lien du menu).
  template: `<span class="k-icon-wrap" [innerHTML]="svg()"
                   [attr.aria-label]="label || null"
                   [attr.aria-hidden]="label ? null : 'true'"
                   [attr.role]="label ? 'img' : null"></span>`,
  styles: [`
    :host { display: inline-flex; align-items: center; justify-content: center; line-height: 0; }
    .k-icon-wrap { display: inline-flex; }
    .k-icon-wrap svg { display: block; flex-shrink: 0; }
  `],
})
export class IconComponent {
  private readonly sanitizer = inject(DomSanitizer);

  @Input() name = 'help';
  @Input() size: number | string = 18;
  @Input() strokeWidth: number = 2;
  @Input() label?: string;
  /** Forme PLEINE (`fill: currentColor`) : l'étoile d'un favori. */
  @Input() filled = false;

  svg(): SafeHtml {
    const path = ICON_PATHS[this.name];
    if (!path) {
      console.warn(`[k-icon] icône inconnue : ${this.name}. Voir icon-paths.ts.`);
    }
    const children = path ?? ICON_PATHS['help'];
    const html = `<svg xmlns="http://www.w3.org/2000/svg" width="${this.size}" height="${this.size}"`
      + ` viewBox="0 0 24 24" fill="${this.filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${this.strokeWidth}"`
      + ` stroke-linecap="round" stroke-linejoin="round">${children}</svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
