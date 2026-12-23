import { stories } from './data/stories.js';
import { newPlan } from './domain/plan.js';
import { recommendedTrip } from './domain/recommend.js';
import { remember, setPhase, state } from './state.js';
import {
  buildCalendar,
  clearCalendar,
  focusMonth,
  initCalendar,
  syncOffer,
} from './ui/calendar.js';
import { initCoupon } from './ui/coupon.js';
import { focus, page } from './ui/dom.js';
import { fadeIn, fadePhoto } from './ui/motion.js';
import { initPicker, pickerButton } from './ui/picker.js';
import { renderReader } from './ui/reader.js';
import { cancelYear, playYear } from './ui/year.js';

/** Фотография и её кадрирование. Без обещания показываем обложку journey. */
function showPortrait(id) {
  const { paper, portrait } = page;
  paper.dataset.story = id ?? 'journey';
  portrait.src = `./assets/promises/${paper.dataset.story}.webp`;
  if (id) {
    const { wide, narrow = wide } = stories[id].photoPosition;
    paper.style.setProperty('--photo-wide', wide);
    paper.style.setProperty('--photo-narrow', narrow);
  } else {
    paper.style.removeProperty('--photo-wide');
    paper.style.removeProperty('--photo-narrow');
  }
}

/** Возвращает лист в исходный вид из любой фазы. */
function resetSheet() {
  cancelYear();
  setPhase('choose');
  page.sheet.hidden = false;
  page.sheet.inert = false;
  page.december.hidden = true;
  page.december.inert = false;
  page.scrap.hidden = true;
  page.hope.hidden = true;
  page.heading.hidden = false;
  page.gift.hidden = true;
  page.live.textContent = '';
}

/** Показывает план поездки, а для null — список обещаний. */
function present(plan, { keyboard = false } = {}) {
  const previous = state.plan;
  const wasHope = state.phase === 'hope';
  resetSheet();
  state.plan = plan;
  page.picker.hidden = Boolean(plan);
  page.reader.hidden = !plan;
  showPortrait(plan?.id);

  if (!plan) {
    clearCalendar();
    scrollTo(0, 0);
    if (keyboard) focus(previous ? pickerButton(previous.id) : page.heading);
    fadeIn(page.picker);
    fadePhoto(page.portrait);
    return;
  }

  const changed = previous?.id !== plan.id;
  buildCalendar();
  renderReader();
  if (changed || wasHope) {
    scrollTo(0, 0);
    if (keyboard) focus(page.heading);
  }
  if (changed) {
    fadePhoto(page.portrait);
    fadeIn(page.reader, 270);
  }
  if (plan.i !== null) syncOffer();
}

function pickStory(id, keyboard) {
  present(newPlan(id), { keyboard });
  remember({ push: true });
}

function selectMonth(i, keyboard) {
  const previous = state.plan.i;
  state.plan.i = i;
  remember({ push: true });
  renderReader();
  syncOffer({ keyboard });
  if (i === null && keyboard && previous !== null) focusMonth(previous);
}

function returnToPicker(keyboard) {
  present(null, { keyboard });
  remember({ push: true });
}

function returnToTrip() {
  if (state.phase !== 'hope') return;
  const { plan } = state;
  const best = recommendedTrip(plan);
  if (best) {
    plan.i = best.i;
    plan.dates[best.i] = best.day;
    plan.recommended = best.i;
  }
  present(plan);
  remember();
  focusMonth(plan.i);
  fadeIn(page.reader, 390);
}

initPicker({ onPick: pickStory });
initCalendar({ onSelect: selectMonth, onLater: playYear });
initCoupon();

page.back.addEventListener('click', returnToTrip);
page.choose.addEventListener('click', event => {
  if (state.phase === 'choose') returnToPicker(event.detail === 0);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !state.plan || state.phase !== 'choose') return;
  if (event.target.matches('select')) return;
  if (state.plan.i !== null) selectMonth(null, true);
  else returnToPicker(true);
});
window.addEventListener('popstate', event => {
  state.gifted ||= Boolean(event.state?.gifted);
  present(event.state?.promiseCalendar ?? null);
});

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
remember();
