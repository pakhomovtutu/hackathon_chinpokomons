import { page } from './ui/dom.js';

/**
 * choose   — выбор обещания, месяца и параметров поездки
 * playing  — месяцы зачёркиваются один за другим
 * tearing  — лист отрывается
 * december — год закончился
 * hope     — промокод и возврат к поездке
 *
 * @typedef {'choose'|'playing'|'tearing'|'december'|'hope'} Phase
 */

export const state = {
  /** @type {import('./domain/plan.js').Plan|null} null — обещание ещё не выбрано */
  plan: null,
  /** @type {Phase} */
  phase: 'choose',
  /** Промокод уже получен. */
  gifted: false,
};

/** Меняет фазу. Анимации в style.css привязаны к data-phase. */
export function setPhase(/** @type {Phase} */ phase) {
  state.phase = phase;
  page.paper.dataset.phase = phase;
}

/** Сохраняет план в истории браузера, чтобы работали «Назад» и «Вперёд». */
export function remember({ push = false } = {}) {
  const entry = { promiseCalendar: state.plan, gifted: state.gifted };
  try {
    if (push) history.pushState(entry, '');
    else history.replaceState(entry, '');
  } catch {
    // История может быть недоступна, например во встроенном окне. Сайт работает и без неё.
  }
}
