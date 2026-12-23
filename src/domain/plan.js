import { stories } from '../data/stories.js';
import { fridayOnOrAfter, months } from './dates.js';

/**
 * План поездки. Хранится в history.state, поэтому содержит только простые данные.
 *
 * @typedef {object} Plan
 * @property {string} id ключ обещания из stories.js
 * @property {number|null} i выбранный месяц, 0–11
 * @property {string} from
 * @property {string} to
 * @property {number} age возраст ребёнка
 * @property {number[]} dates день отправления для каждого месяца
 * @property {number} [recommended] рекомендованный месяц, 0–11
 */

/** @returns {Plan} */
export function newPlan(id) {
  return {
    id,
    i: null,
    from: 'Москва',
    to: stories[id].to,
    age: 7,
    dates: months.map((_, month) => fridayOnOrAfter(month, 8)),
  };
}
