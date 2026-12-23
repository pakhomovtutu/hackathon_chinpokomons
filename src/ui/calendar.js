import { stories } from '../data/stories.js';
import { months } from '../domain/dates.js';
import { state } from '../state.js';
import { element, focus, page } from './dom.js';
import { fadeIn, isReduced, rowTime, scrollBehavior } from './motion.js';
import { makeOffer } from './offer.js';

const COLUMNS = 3;
const ARROWS = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS };

const { calendar } = page;
let buttons = [];
/** Под каждой строкой месяцев есть место, где раскрывается карточка поездки. */
let slots = [];
/** @type {{slot: HTMLElement, view: HTMLElement}|null} */
let active = null;
/** Растёт с каждым переходом, чтобы завершение устаревшего ничего не меняло. */
let transition = 0;
let handlers = { onSelect: () => {}, onLater: () => {} };

export function initCalendar(next) {
  handlers = next;
}

function monthButton(i, slot) {
  const button = element('button', 'month');
  button.type = 'button';
  button.setAttribute('aria-controls', slot.id);
  const note = element('span', 'note', stories[state.plan.id].reasons[i + 1]);
  note.setAttribute('aria-hidden', 'true');
  button.append(element('span', 'name', months[i]), note);

  button.addEventListener('click', event => {
    if (state.phase !== 'choose' || calendar.classList.contains('moving')) return;
    handlers.onSelect(state.plan.i === i ? null : i, event.detail === 0);
  });
  button.addEventListener('keydown', event => {
    const delta = ARROWS[event.key];
    if (!delta) return;
    event.preventDefault();
    buttons[Math.min(months.length - 1, Math.max(0, i + delta))].focus();
  });
  return button;
}

export function clearCalendar() {
  transition++;
  calendar.classList.remove('moving');
  calendar.replaceChildren();
  buttons = [];
  slots = [];
  active = null;
}

export function buildCalendar() {
  clearCalendar();
  for (let first = 0; first < months.length; first += COLUMNS) {
    const row = element('div', 'months');
    const slot = element('div', 'slot');
    slot.id = `trip-${first}`;
    slot.inert = true;
    slot.append(element('div', 'fold'));
    slots.push(slot);
    for (let i = first; i < first + COLUMNS; i++) {
      const button = monthButton(i, slot);
      buttons.push(button);
      row.append(button);
    }
    calendar.append(row, slot);
  }
}

/**
 * Обновляет вид месяцев.
 * @param {{crossed?: number, note?: number|null}} [progress]
 *   сколько месяцев зачеркнуть и под каким показать отговорку
 */
export function drawMonths({ crossed = 0, note = null } = {}) {
  const locked = state.phase !== 'choose';
  buttons.forEach((button, i) => {
    const current = !locked && state.plan.i === i;
    button.disabled = locked;
    button.setAttribute('aria-expanded', String(current));
    button.classList.toggle('current', current);
    button.classList.toggle('passed', i < crossed);
    button.classList.toggle('caption', i === note);
  });
}

export const focusMonth = i => focus(buttons[i]);

export function keepMonthVisible(i) {
  if (buttons[i].getBoundingClientRect().bottom <= innerHeight - 8) return;
  buttons[i].scrollIntoView({ block: 'center', behavior: scrollBehavior() });
}

function scrollToOffer() {
  const top = buttons[state.plan.i].getBoundingClientRect().top - 12;
  const excess = active.slot.getBoundingClientRect().bottom + 18 - innerHeight;
  const distance = top < 0 ? top : Math.min(top, Math.max(0, excess));
  if (Math.abs(distance) > 1) scrollBy({ top: distance, behavior: scrollBehavior() });
}

function closeOffer({ slot, view }) {
  slot.inert = true;
  slot.classList.remove('open');
  view.classList.add('leaving');
  setTimeout(() => view.remove(), rowTime() + 30);
}

function openOffer(slot) {
  const view = makeOffer({
    onLater: source => {
      if (active?.view === source && state.phase === 'choose') handlers.onLater();
    },
  });
  slot.firstChild.replaceChildren(view);
  slot.classList.add('open');
  slot.inert = false;
  fadeIn(view, 310);
  return { slot, view };
}

/** Приводит раскрытую карточку в соответствие с выбранным месяцем и фазой. */
export function syncOffer({ keyboard = false } = {}) {
  const token = ++transition;
  const previous = active;
  const i = state.phase === 'choose' ? state.plan.i : null;
  const slot = i === null ? null : slots[Math.floor(i / COLUMNS)];

  if (previous && previous.slot !== slot) closeOffer(previous);
  active = slot ? openOffer(slot) : null;

  let settled = false;
  const finish = () => {
    if (token !== transition || settled) return;
    settled = true;
    calendar.classList.remove('moving');
    if (state.phase !== 'choose' || !active) return;
    scrollToOffer();
    if (keyboard) focus(active.view.querySelector('select'));
  };

  if (slot === (previous?.slot ?? null) || isReduced()) {
    finish();
    return;
  }
  calendar.classList.add('moving');
  // При низкой частоте кадров кнопки не должны остаться заблокированными.
  setTimeout(finish, rowTime() + 60);
  requestAnimationFrame(() => {
    if (token !== transition || settled) return;
    const motions = slots.flatMap(s => s.getAnimations().map(animation => animation.finished));
    Promise.allSettled(motions).then(finish);
  });
}
