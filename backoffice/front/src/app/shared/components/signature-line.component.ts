import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Signature } from '../models/signature.model';

@Component({
  selector: 'bo-signature',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe],
  template: `@if (by(); as who) { <span class="cell-sub">{{ verb() }} {{ who.displayName }}@if (at()) {, {{ at() | date: 'd MMM y, HH:mm' }}}</span> }`,
})
export class SignatureLineComponent {
  readonly by = input<Signature | null | undefined>();
  readonly at = input<string | null | undefined>();
  readonly verb = input('Par');
}
