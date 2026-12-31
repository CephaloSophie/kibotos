import { Layers } from 'lucide-react';
import { labelWindow } from '../../domain/binderThemes.js';

/** « ×3 », ou « 2/3 » sur le classeur n° 2 d'une série faite trois fois. */
export function CoverBadge({ theme, badge }) {
  if (!badge) return null;
  return (
    <span
      className="tabular inline-flex items-center gap-0.5 rounded-md px-1 py-px text-[0.64rem] font-semibold"
      style={{ background: labelWindow(theme), color: theme.ink }}
      title={badge.hint}
    >
      <Layers className="size-2.5" /> {badge.text}
    </span>
  );
}
