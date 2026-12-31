/* =============================================================================
 * NAVIGATION · drag-reorder.ts — Réordonner au glisser (PUR + petit contrôleur).
 * -----------------------------------------------------------------------------
 * Les favoris se réordonnent à la souris (barre du haut, menu,
 * Accueil) avec des événements `pointer*` — aucune dépendance (pas d'Angular
 * CDK). Les décisions sont pures et testées :
 *
 *   • `dropSlot` : où s'insère l'élément tiré, d'après le centre des autres ;
 *   • `gridSlot` : idem dans une GRILLE (tuiles de l'Accueil) — l'élément le
 *     plus proche du pointeur, avant ou après lui selon son centre ;
 *   • `slotToIndex` : la position finale une fois l'élément retiré de sa place.
 *
 * `DragReorder` branche ces décisions sur les événements du navigateur :
 * seuil de 5 px avant de commencer (un simple clic reste un clic), et le clic
 * qui suit un glisser est avalé (une puce est un lien).
 * ========================================================================== */

/** Emplacement d'insertion (0…n) : avant le premier élément dont le centre dépasse `pos`. */
export function dropSlot(centers: readonly number[], pos: number): number {
  const i = centers.findIndex((c) => pos < c);
  return i < 0 ? centers.length : i;
}

export interface Box { left: number; top: number; width: number; height: number }

/** Emplacement d'insertion dans une grille : avant / après l'élément le plus proche du pointeur. */
export function gridSlot(boxes: readonly Box[], x: number, y: number): number {
  let best = -1;
  let dist = Infinity;
  boxes.forEach((b, i) => {
    const dx = Math.max(b.left - x, 0, x - (b.left + b.width));
    const dy = Math.max(b.top - y, 0, y - (b.top + b.height));
    const d = dx * dx + dy * dy;
    if (d < dist) { dist = d; best = i; }
  });
  if (best < 0) return 0;
  const b = boxes[best]!;
  return x > b.left + b.width / 2 ? best + 1 : best;
}

/** Position finale d'un élément tiré de `from` et lâché dans l'emplacement `slot`. */
export function slotToIndex(from: number, slot: number): number {
  return slot > from ? slot - 1 : slot;
}

export interface DragHandlers {
  /** Éléments réordonnables, dans l'ordre (relu à chaque glisser). */
  items: () => HTMLElement[];
  axis: 'x' | 'y' | 'grid';
  /** Pendant le glisser : emplacement visé (pour l'indicateur), `null` à la fin. */
  onSlot: (slot: number | null, from: number) => void;
  /** Lâché : déplacer l'élément `from` à `to`. */
  onDrop: (from: number, to: number) => void;
}

/** Contrôleur d'un glisser-déposer sur une liste d'éléments. */
export class DragReorder {
  private from = -1;
  private start = 0;
  private startX = 0;
  private dragging = false;
  private slot: number | null = null;
  private swallowClick = false;

  constructor(private readonly h: DragHandlers) {}

  /** À brancher sur `pointerdown` d'un élément réordonnable. */
  down(event: PointerEvent, index: number): void {
    if (event.button !== 0) return;
    this.from = index;
    this.startX = event.clientX;
    this.start = this.h.axis === 'y' || this.h.axis === 'grid' ? event.clientY : event.clientX;
    this.dragging = false;
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up, { once: true });
    window.addEventListener('pointercancel', this.cancel, { once: true });
  }

  /** À brancher sur `click` (phase de capture) : avale le clic qui termine un glisser. */
  click(event: Event): void {
    if (!this.swallowClick) return;
    this.swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  get active(): boolean { return this.dragging; }

  private readonly move = (event: PointerEvent): void => {
    const pos = this.h.axis === 'y' ? event.clientY : event.clientX;
    const moved = this.h.axis === 'grid' ? Math.hypot(event.clientX - this.startX, event.clientY - this.start) : Math.abs(pos - this.start);
    if (!this.dragging && moved < 5) return;
    this.dragging = true;
    event.preventDefault();
    const rects = this.h.items().map((el) => el.getBoundingClientRect());
    const slot = this.h.axis === 'grid'
      ? gridSlot(rects, event.clientX, event.clientY)
      : dropSlot(rects.map((r) => (this.h.axis === 'x' ? r.left + r.width / 2 : r.top + r.height / 2)), pos);
    if (slot !== this.slot) { this.slot = slot; this.h.onSlot(slot, this.from); }
  };

  private readonly up = (): void => {
    const { dragging, slot, from } = this;
    this.cleanup();
    if (!dragging || slot === null) return;
    this.swallowClick = true;
    setTimeout(() => { this.swallowClick = false; }, 0);
    const to = slotToIndex(from, slot);
    if (to !== from) this.h.onDrop(from, to);
  };

  private readonly cancel = (): void => this.cleanup();

  private cleanup(): void {
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.cancel);
    this.dragging = false;
    this.slot = null;
    this.h.onSlot(null, this.from);
  }
}
