import { stories } from '../data/stories.js';
import { months } from '../domain/dates.js';
import { remember, setPhase, state } from '../state.js';
import { drawMonths, keepMonthVisible, syncOffer } from './calendar.js';
import { focus, page } from './dom.js';
import { beat, scrollBehavior } from './motion.js';
import { renderReader } from './reader.js';

/** Номер текущего показа. Пауза отменённого показа возвращает false. */
let currentRun = 0;

export function cancelYear() {
  currentRun++;
}

/** Пауза сцены. Время идёт, только пока вкладка видна. */
function waitForBeat(name, run) {
  return new Promise(resolve => {
    let remaining = beat(name);
    let timer;
    let started = null;
    function start() {
      if (document.hidden) return;
      started = performance.now();
      timer = setTimeout(() => {
        document.removeEventListener('visibilitychange', onVisibility);
        resolve(currentRun === run);
      }, remaining);
    }
    function onVisibility() {
      if (!document.hidden) {
        start();
        return;
      }
      clearTimeout(timer);
      if (started !== null) remaining = Math.max(0, remaining - (performance.now() - started));
    }
    document.addEventListener('visibilitychange', onVisibility);
    start();
  });
}

function scrollToWholeYear() {
  const top = page.heading.getBoundingClientRect().top - 10;
  const bottom = page.calendar.getBoundingClientRect().bottom + 14;
  if (top >= 0 && bottom <= innerHeight) return;
  scrollBy({ top: Math.min(bottom - innerHeight, top), behavior: scrollBehavior() });
}

/** Показывает, как год проходит, если каждый раз выбирать «Позже». */
export async function playYear() {
  if (state.phase !== 'choose' || state.plan.i === null) return;
  const run = ++currentRun;
  if (!(await crossOutMonths(run))) return;
  if (!(await tearSheet(run))) return;
  await showHope(run);
}

async function crossOutMonths(run) {
  const { reasons } = stories[state.plan.id];
  setPhase('playing');
  page.fragment.src = page.portrait.src;
  syncOffer();
  renderReader();
  focus(page.instruction);
  page.live.textContent = page.instruction.textContent;
  if (!(await waitForBeat('closeOffer', run))) return false;
  scrollToWholeYear();
  if (!(await waitForBeat('beforeJanuary', run))) return false;

  for (let i = 0; i < months.length; i++) {
    const reason = reasons[i + 1];
    drawMonths({ crossed: i + 1, note: reason ? i : null });
    if (reason) page.live.textContent = `${months[i]}. ${reason}`;
    keepMonthVisible(i);
    if (!(await waitForBeat(reason ? 'monthWithReason' : 'quietMonth', run))) return false;
  }

  page.live.textContent = 'Декабрь. Весь год зачёркнут.';
  if (!(await waitForBeat('afterDecember', run))) return false;
  if (window.scrollY <= 2) return true;
  scrollTo({ top: 0, behavior: scrollBehavior() });
  return waitForBeat('scrollToTop', run);
}

async function tearSheet(run) {
  setPhase('tearing');
  page.sheet.inert = true;
  page.december.hidden = false;
  // Под скрепкой остаётся верхний край выбранной фотографии.
  page.scrap.hidden = false;
  if (!(await waitForBeat('tearSheet', run))) return false;

  page.sheet.hidden = true;
  setPhase('december');
  focus(page.finalTitle);
  page.live.textContent = 'Вот и год закончился…';
  return waitForBeat('showDecember', run);
}

async function showHope(run) {
  state.gifted = true;
  setPhase('hope');
  page.ending.textContent = stories[state.plan.id].ending;
  page.heading.hidden = true;
  page.reader.hidden = true;
  page.hope.hidden = false;
  page.coupon.append(page.gift);
  page.gift.hidden = false;
  page.sheet.hidden = false;
  page.sheet.inert = false;
  page.december.inert = true;
  remember();
  focus(page.hopeTitle);
  page.live.textContent = `${page.hopeTitle.innerText} Ваш промокод СЕЙЧАС.`;
  if (!(await waitForBeat('showHope', run))) return;
  page.december.hidden = true;
  page.scrap.hidden = true;
}
