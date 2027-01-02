import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { STATUS_LABELS } from '../models/status-labels';

@Component({
  selector: 'bo-status-badge',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<span class="badge {{ label().tone }}">{{ label().text }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly label = computed(() => STATUS_LABELS[this.status()] ?? { text: this.status(), tone: 'draft' });
}
