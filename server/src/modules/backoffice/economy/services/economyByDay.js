import { col } from '../../../../core/database/collections.js';
import { dayOf, shiftDay } from '../../../economy/domain/days.js';

/** Une ligne par jour, jours vides compris : une courbe ne saute pas les creux. */
export async function economyByDay({ query }) {
  const to = DAY.test(query.to) ? query.to : dayOf();
  const from = DAY.test(query.from) ? query.from : shiftDay(to, -29);
  const days = [];
  for (let day = from; day <= to && days.length < MAX_DAYS; day = shiftDay(day, 1)) days.push(day);
  const rows = await col.economyDays().find({ _id: { $in: days } }).toArray();
  const byDay = new Map(rows.map((r) => [r._id, r]));
  return {
    data: days.map((day) => {
      const { _id, ...counters } = byDay.get(day) ?? {};
      return { day, ...counters };
    }),
  };
}

const MAX_DAYS = 370;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
