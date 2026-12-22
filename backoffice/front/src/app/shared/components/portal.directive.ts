/* =============================================================================
 * SHARED · portal.directive.ts — `kPortal` : une fenêtre au niveau du DOCUMENT.
 * -----------------------------------------------------------------------------
 * Une fenêtre modale (voile `position: fixed` + boîte) ouverte DANS une section
 * du back-office restait prisonnière du plan d'empilement de cette section :
 * chaque `.card` porte `position: relative; z-index: 1` (styles.scss), donc
 * toutes les sections suivantes — « Prix », « Réduction temporaire »… —
 * passaient DEVANT le sélecteur de cartes, quel que soit son `z-index: 900`.
 *
 * La directive déplace l'élément sous `<body>` dès son affichage : il ne
 * dépend plus d'aucun ancêtre et son `z-index` vaut pour toute la page (les
 * boîtes du `DialogService`, à 3 000, restent au-dessus). Angular garde la
 * main sur l'élément (liaisons, évènements, styles du composant : ses
 * sélecteurs portent un attribut, pas une ascendance) et le retire lui-même
 * quand la vue disparaît. À poser sur la RACINE d'une fenêtre (voile), ou sur
 * l'hôte d'un composant fenêtre par `hostDirectives`.
 * ========================================================================== */
import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';

@Directive({ selector: '[kPortal]', standalone: true })
export class PortalDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);

  ngOnInit(): void {
    const node = this.el.nativeElement;
    if (typeof document !== 'undefined' && node.parentNode !== document.body) document.body.appendChild(node);
  }

  ngOnDestroy(): void {
    // Angular retire l'élément de son parent COURANT ; ceinture et bretelles si la vue l'a oublié.
    this.el.nativeElement.remove();
  }
}
