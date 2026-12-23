import { cities } from '../data/cities.js';
import { lowDemandOrder, seasons } from '../data/seasons.js';
import { stories } from '../data/stories.js';
import { YEAR, daysIn, fridayOnOrAfter, months } from './dates.js';
import { transport } from './tickets.js';

/** С какого числа искать пятницу: после январских праздников и во второй половине сентября. */
const EARLIEST_DAY = { 1: 12, 9: 18 };
const DEFAULT_EARLIEST_DAY = 8;

/**
 * Лучший месяц и день поездки: сначала сезон направления, внутри него — низкий спрос.
 * Прошедшие даты пропускаются.
 *
 * @param {Pick<import('./plan.js').Plan, 'id'|'from'|'to'>} plan
 * @param {Date} [today]
 * @returns {{i: number, day: number}|null}
 */
export function recommendedTrip({ id, from, to }, today = new Date()) {
  const todayStamp = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const season = seasons[cities.get(to)?.season ?? stories[id].fallbackSeason ?? 'inland'];
  const preferred =
    transport(from, to) === 'air' ? season : lowDemandOrder.filter(month => season.includes(month));

  for (const month of new Set([...preferred, ...lowDemandOrder])) {
    const i = month - 1;
    let day = fridayOnOrAfter(i, EARLIEST_DAY[month] ?? DEFAULT_EARLIEST_DAY);
    while (day <= daysIn(i) && Date.UTC(YEAR, i, day) <= todayStamp) day += 7;
    if (day <= daysIn(i)) return { i, day };
  }
  return null;
}

/** @param {import('./plan.js').Plan} plan */
export function recommendationCopy(plan) {
  const story = stories[plan.id];
  const tip = story.to === plan.to ? story.tip : story.otherTip || story.tip;
  return `${months[plan.i]} — лучший месяц, чтобы ${tip}.`;
}
