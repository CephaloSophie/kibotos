import { round2 } from '../../../core/numbers.js';

/** Ce que vaut un lot : chaque ligne au prix de sa carte, fois sa quantité. */
export const linesValue = (lines) => round2(lines.reduce((sum, line) => sum + (line.card.priceEur ?? 0) * line.quantity, 0));
