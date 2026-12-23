import { cities } from '../data/cities.js';
import { stories } from '../data/stories.js';
import { YEAR } from './dates.js';

const pad = n => String(n).padStart(2, '0');

/**
 * Чем ехать между городами.
 * @returns {'air'|'train'|null} null — маршрут недоступен
 */
export function transport(from, to) {
  if (from === to) return null;
  const a = cities.get(from);
  const b = cities.get(to);
  if (!a || !b) return null;

  const hasAir = Boolean(a.code && b.code);
  const hasRail = Boolean(a.train && b.train);
  const isFar = a.flyFirst || b.flyFirst;
  const avoidsHubs = !a.railHub && !b.railHub;

  if (hasAir && (!hasRail || isFar || avoidsHubs)) return 'air';
  return hasRail ? 'train' : null;
}

/**
 * Ссылка на поиск Туту. Наличие мест и цены проверяются уже на стороне Туту.
 * @param {import('./plan.js').Plan} plan
 * @returns {string|null}
 */
export function ticketLink({ id, from, to, i, dates, age }) {
  const mode = transport(from, to);
  if (!mode || i === null) return null;

  const a = cities.get(from);
  const b = cities.get(to);
  const { adults, child } = stories[id];
  const date = [pad(dates[i]), pad(i + 1), YEAR];

  let url;
  if (mode === 'air') {
    url = new URL(`https://avia.tutu.ru/f/${a.air ?? a.train}/${b.air ?? b.train}/`);
    url.searchParams.set('class', 'Y');
    url.searchParams.set('route[0]', `${a.code}-${date.join('')}-${b.code}`);
  } else {
    url = new URL(`https://www.tutu.ru/poezda/${a.train}/${b.train}/`);
    url.searchParams.set('date', date.join('.'));
  }
  url.searchParams.set('travelers', child ? `${adults}.${age}` : String(adults));
  return url.href;
}
