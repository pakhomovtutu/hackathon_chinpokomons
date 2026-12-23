import { stories } from '../data/stories.js';
import { state } from '../state.js';
import { drawMonths } from './calendar.js';
import { page } from './dom.js';

function instructionText(story) {
  if (state.phase === 'playing') return 'Если каждый раз выбирать «позже»…';
  return state.plan.i === null ? 'Выберите месяц поездки' : story.title;
}

/** Подписи вокруг календаря, промокод в подвале и вид месяцев. */
export function renderReader() {
  const playing = state.phase === 'playing';
  const story = stories[state.plan.id];
  page.instruction.textContent = instructionText(story);
  page.calendar.setAttribute('aria-label', playing ? 'Как проходит год' : 'Выберите месяц поездки');
  page.reader.setAttribute('aria-label', `В этом году точно ${story.title}`);
  page.choose.hidden = playing;

  const showGift = state.gifted && !playing;
  page.keep.hidden = !showGift;
  page.gift.hidden = !showGift;
  if (showGift && page.gift.parentElement !== page.keep) page.keep.append(page.gift);
  drawMonths();
}
