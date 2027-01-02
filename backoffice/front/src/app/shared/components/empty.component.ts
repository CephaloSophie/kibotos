import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActionService } from '../services/action.service';

/** Ce qu'une liste vide dit : rien tant que la réponse n'est pas là, puis pourquoi elle est vide. */
@Component({
  selector: 'bo-empty',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `@if (action.running()) { Chargement… } @else { <ng-content /> }`,
})
export class EmptyComponent {
  readonly action = inject(ActionService);
}
