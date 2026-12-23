'use strict';

const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const calendar = $('#calendar'),
  reader = $('#reader'),
  picker = $('#picker'),
  live = $('#live');
const choose = $('#choose'),
  back = $('#return'),
  instruction = $('#instruction');
const paper = $('.paper'),
  sheet = $('#sheet'),
  portrait = $('#portrait'),
  heading = $('#title');
const december = $('#december'),
  hope = $('#hope'),
  fragment = $('#fragment'),
  scrap = $('.scrap');
const gift = $('#gift'),
  keep = $('#keep'),
  coupon = $('#coupon');
let plan = null,
  phase = 'choose',
  gifted = false;
const columns = 3;
let entries = [],
  slots = [],
  active = null;
let crossed = 0,
  note = -1,
  sequence = 0,
  transition = 0;
const focus = el => el.focus({ preventScroll: true });
const behavior = () => (reduced.matches ? 'instant' : 'smooth');
const element = (tag, cls, text) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  return node;
};
function fadeIn(el, duration = 280) {
  if (!reduced.matches)
    el.animate(
      [
        { opacity: 0, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration, easing: 'cubic-bezier(.22,.67,.34,1)' },
    );
}
function remember(push = false) {
  try {
    history[push ? 'pushState' : 'replaceState']({ promiseCalendar: plan, gifted }, '');
  } catch {}
}
function makeGrid() {
  calendar.replaceChildren();
  entries = [];
  slots = [];
  active = null;
  for (let n = 0; n < 12; n += columns) {
    const row = element('div', 'months');
    const slot = element('div', 'slot');
    slot.id = 'trip-' + n;
    slot.inert = true;
    const fold = element('div', 'fold');
    slot.append(fold);
    slots.push(slot);
    for (let i = n; i < n + columns; i++) {
      const button = element('button', 'month');
      button.type = 'button';
      button.setAttribute('aria-controls', slot.id);
      const note = element('span', 'note', stories[plan.id].reasons[i + 1]);
      note.setAttribute('aria-hidden', 'true');
      button.append(element('span', 'name', months[i]), note);
      button.addEventListener('click', ev => {
        if (phase !== 'choose' || calendar.classList.contains('moving')) return;
        selectMonth(plan.i === i ? null : i, ev.detail === 0);
      });
      button.addEventListener('keydown', ev => {
        const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -columns, ArrowDown: columns }[
          ev.key
        ];
        if (delta) {
          ev.preventDefault();
          entries[Math.min(11, Math.max(0, i + delta))].focus();
        }
      });
      entries.push(button);
      row.append(button);
    }
    calendar.append(row, slot);
  }
}
function draw() {
  const locked = phase !== 'choose';
  for (let i = 0; i < entries.length; i++) {
    const current = !locked && plan.i === i;
    const el = entries[i];
    el.disabled = locked;
    el.setAttribute('aria-expanded', String(current));
    el.classList.toggle('current', current);
    el.classList.toggle('passed', i < crossed);
    el.classList.toggle('caption', i === note);
  }
}
function setPhase(value) {
  phase = value;
  paper.dataset.phase = value;
}
function renderHeader() {
  const playing = phase === 'playing';
  const story = stories[plan.id];
  paper.dataset.story = plan.id;
  instruction.textContent = playing
    ? 'Если каждый раз выбирать «позже»…'
    : plan.i === null
      ? 'Выберите месяц поездки'
      : story.title;
  calendar.setAttribute('aria-label', playing ? 'Как проходит год' : 'Выберите месяц поездки');
  reader.setAttribute('aria-label', 'В этом году точно ' + story.title);
  choose.hidden = playing;
  keep.hidden = !gifted || playing;
  if (!keep.hidden && gift.parentElement !== keep) keep.append(gift);
  gift.hidden = keep.hidden;
  draw();
}
function inlineSelect(label, choices, value, update, cls = '') {
  const wrap = element('label', 'inline-pick ' + cls);
  const current = element('span', 'selected-value');
  current.setAttribute('aria-hidden', 'true');
  const field = element('select', 'pick');
  field.setAttribute('aria-label', label);
  for (const [k, v] of choices) field.add(new Option(v, k));
  field.value = String(value);
  current.textContent = field.selectedOptions[0].text;
  field.addEventListener('change', () => {
    if (phase !== 'choose') return;
    current.textContent = field.selectedOptions[0].text;
    update(field.value);
    remember();
  });
  wrap.append(current, field);
  return wrap;
}
function makeOffer() {
  const view = $('#open-row').content.firstElementChild.cloneNode(true);
  const { id, i } = plan;
  const { adults, child } = stories[id];
  const photo = view.querySelector('.photo');
  const ticket = view.querySelector('.cta');
  const details = view.querySelector('.details');
  const route = view.querySelector('.route');
  if (adults === 1 && !child) ticket.textContent = 'Забронировать билет';
  const tip = view.querySelector('.tip');
  const destinations = Array.from(cities.keys(), name => [name, name]);
  const city = (key, title) =>
    inlineSelect(
      title,
      destinations,
      plan[key],
      value => {
        if (
          !cities.has(value) ||
          !transport(key === 'from' ? value : plan.from, key === 'to' ? value : plan.to)
        ) {
          const wrap = key === 'from' ? from : to;
          const field = wrap.querySelector('select');
          field.value = plan[key];
          wrap.querySelector('.selected-value').textContent = plan[key];
          return;
        }
        plan[key] = value;
        if (gifted) plan.recommended = recommendedTrip(plan)?.i;
        update();
      },
      'city ' + key,
    );
  const from = city('from', 'Город отправления');
  const to = city('to', 'Город прибытия');
  const dash = element('span', 'dash', '—');
  dash.setAttribute('aria-hidden', 'true');
  route.append(from, dash, to);
  const dates = Array.from({ length: daysIn(i) }, (_, k) => [k + 1, dateText(i, k + 1)]);
  const day = inlineSelect('Дата отправления', dates, plan.dates[i], value => {
    plan.dates[i] = Number(value);
    update();
  });
  const point = element('span', 'divider', '·');
  point.setAttribute('aria-hidden', 'true');
  details.append(day, point);
  if (child) {
    const ages = Array.from({ length: 12 }, (_, k) => [
      k,
      k === 0 ? 'до года' : k + ' ' + (k === 1 ? 'год' : k < 5 ? 'года' : 'лет'),
    ]);
    const passengers = element('span', 'passengers', 'Взрослый и ребёнок ');
    passengers.append(
      inlineSelect('Возраст ребёнка', ages, plan.age, value => {
        plan.age = Number(value);
        update();
      }),
    );
    details.append(passengers);
    view.classList.add('family');
  } else {
    details.append(
      element('span', 'passengers', adults + ' ' + (adults === 1 ? 'пассажир' : 'пассажира')),
    );
  }
  function update() {
    for (const option of from.querySelector('select').options)
      option.disabled = !transport(option.value, plan.to);
    for (const option of to.querySelector('select').options)
      option.disabled = !transport(plan.from, option.value);
    view.classList.toggle('long-route', plan.from.length + plan.to.length > 20);
    const thumbnail = previews[plan.to];
    // Use the personal photograph for routes with no dedicated landscape.
    photo.classList.toggle('crop-mom', !thumbnail && id === 'mom');
    photo.src = thumbnail
      ? './assets/routes/' + thumbnail + '.jpg'
      : './assets/promises/' + id + '.webp';
    const url = ticketLink(plan);
    if (url) ticket.href = url;
    else ticket.removeAttribute('href');
    tip.hidden = !(gifted && i === plan.recommended);
    tip.textContent = tip.hidden ? '' : recommendationCopy(plan);
    const summary = plan.from + ' — ' + plan.to + ', ' + dateText(i, plan.dates[i]);
    ticket.setAttribute(
      'aria-label',
      ticket.textContent + ' на Туту, ' + summary + '. В новой вкладке',
    );
    live.textContent = tip.textContent + ' ' + summary;
  }
  update();
  view.querySelector('.later').addEventListener('click', () => {
    if (active?.view === view && phase === 'choose') startYear();
  });
  return view;
}
function scrollToSelection() {
  if (!active || phase !== 'choose') return;
  const top = entries[plan.i].getBoundingClientRect().top - 12;
  const excess = active.slot.getBoundingClientRect().bottom + 18 - innerHeight;
  const distance = top < 0 ? top : Math.min(top, Math.max(0, excess));
  if (Math.abs(distance) > 1) scrollBy({ top: distance, behavior: behavior() });
}
function showOffer(key = false, follow = true) {
  const token = ++transition;
  const prev = active;
  const i = phase === 'choose' ? plan.i : null;
  const slot = i !== null ? slots[Math.floor(i / columns)] : null;
  if (prev && prev.slot !== slot) {
    prev.slot.inert = true;
    prev.slot.classList.remove('open');
    prev.view.classList.add('leaving');
    const old = prev.view;
    setTimeout(() => old.remove(), 350);
  }
  active = null;
  if (slot) {
    const view = makeOffer();
    slot.firstChild.replaceChildren(view);
    slot.classList.add('open');
    slot.inert = false;
    active = { slot, view };
    fadeIn(view, 310);
  }
  let settled = false;
  const done = () => {
    if (token !== transition || settled) return;
    settled = true;
    calendar.classList.remove('moving');
    if (phase !== 'choose') return;
    if (follow) scrollToSelection();
    if (key && active) focus(active.view.querySelector('select'));
  };
  if (slot === prev?.slot || reduced.matches) return done();
  calendar.classList.add('moving');
  // A low frame rate must not leave the buttons locked after the panel opens.
  setTimeout(done, 380);
  requestAnimationFrame(() => {
    if (token !== transition || settled) return;
    const motions = slots.flatMap(s => s.getAnimations().map(anim => anim.finished));
    Promise.allSettled(motions).then(done);
  });
}
function selectMonth(i, keyboard = false, push = true) {
  if (phase !== 'choose') return;
  const previous = plan.i;
  plan.i = i;
  if (push) remember(true);
  renderHeader();
  showOffer(keyboard);
  if (i === null && keyboard && previous !== null) focus(entries[previous]);
}

// The scene clock only runs while this document is visible.
function waitForBeat(ms, run) {
  return new Promise(resolve => {
    let timer, started;
    function tick() {
      if (document.hidden) return;
      started = performance.now();
      timer = setTimeout(() => {
        document.removeEventListener('visibilitychange', visibility);
        resolve(sequence === run);
      }, ms);
    }
    function visibility() {
      if (!document.hidden) {
        tick();
        return;
      }
      clearTimeout(timer);
      if (started != null) ms = Math.max(0, ms - (performance.now() - started));
    }
    document.addEventListener('visibilitychange', visibility);
    tick();
  });
}
function frameYear() {
  const top = heading.getBoundingClientRect().top - 10;
  const bottom = calendar.getBoundingClientRect().bottom + 14;
  if (top < 0 || bottom > innerHeight)
    scrollBy({ top: Math.min(bottom - innerHeight, top), behavior: behavior() });
}
async function startYear() {
  if (phase !== 'choose' || plan.i === null) return;
  const run = ++sequence;
  setPhase('playing');
  crossed = 0;
  note = -1;
  fragment.src = portrait.src;
  showOffer(false, false);
  renderHeader();
  focus(instruction);
  live.textContent = instruction.textContent;
  if (!(await waitForBeat(reduced.matches ? 50 : 350, run))) return;
  frameYear();
  if (!(await waitForBeat(reduced.matches ? 40 : 265, run))) return;
  const reasons = stories[plan.id].reasons;
  for (let i = 0; i < 12; i++) {
    crossed = i + 1;
    note = reasons[i + 1] ? i : -1;
    draw();
    if (note !== -1) live.textContent = months[i] + '. ' + reasons[i + 1];
    if (entries[i].getBoundingClientRect().bottom > innerHeight - 8) {
      entries[i].scrollIntoView({ block: 'center', behavior: behavior() });
    }
    if (!(await waitForBeat(note === -1 ? (reduced.matches ? 130 : 330) : 1310, run))) return;
  }
  live.textContent = 'Декабрь. Весь год зачёркнут.';
  if (!(await waitForBeat(540, run))) return;
  if (window.scrollY > 2) {
    scrollTo({ top: 0, behavior: behavior() });
    if (!(await waitForBeat(390, run))) return;
  }
  finishYear(run);
}
async function finishYear(run) {
  if (phase !== 'playing' || sequence !== run) return;
  setPhase('tearing');
  sheet.inert = true;
  december.hidden = false;
  scrap.hidden = false;
  // The fragment held by the clip is the top edge of the selected picture.
  if (!(await waitForBeat(reduced.matches ? 50 : 855, run))) return;
  sheet.hidden = true;
  setPhase('december');
  focus($('#final-title'));
  live.textContent = 'Вот и год закончился…';
  if (!(await waitForBeat(reduced.matches ? 2450 : 3210, run))) return;

  gifted = true;
  setPhase('hope');
  $('#ending').textContent = stories[plan.id].ending;
  heading.hidden = true;
  reader.hidden = true;
  hope.hidden = false;
  coupon.append(gift);
  gift.hidden = false;
  sheet.hidden = false;
  sheet.inert = false;
  december.inert = true;
  remember();
  focus($('#hope-title'));
  live.textContent = $('#hope-title').innerText + ' Ваш промокод СЕЙЧАС.';
  if (!(await waitForBeat(reduced.matches ? 10 : 720, run))) return;
  december.hidden = true;
  scrap.hidden = true;
}
function returnToTrip() {
  if (phase !== 'hope') return;
  const best = recommendedTrip(plan);
  if (best) {
    plan.i = best.i;
    plan.dates[best.i] = best.day;
    plan.recommended = best.i;
  }
  present(plan);
  remember();
  focus(entries[plan.i]);
  fadeIn(reader, 390);
}
function present(next, keyboard = false) {
  sequence++;
  transition++;
  const previous = plan;
  const wasHope = phase === 'hope';
  setPhase('choose');
  crossed = 0;
  note = -1;
  calendar.classList.remove('moving');
  sheet.hidden = false;
  sheet.inert = false;
  december.hidden = scrap.hidden = hope.hidden = true;
  december.inert = false;
  heading.hidden = false;
  gift.hidden = true;
  plan = next;
  live.textContent = '';
  picker.hidden = !!plan;
  reader.hidden = !plan;
  paper.dataset.story = plan?.id || 'journey';
  portrait.src = './assets/promises/' + paper.dataset.story + '.webp';
  if (!plan) {
    active = null;
    calendar.replaceChildren();
    scrollTo(0, 0);
    if (keyboard) focus(previous ? $('#list [data-id="' + previous.id + '"]') : heading);
    fadeIn(picker);
    repositionPhoto();
    return;
  }
  const changed = previous?.id !== plan.id;
  makeGrid();
  renderHeader();
  if (changed || wasHope) {
    scrollTo(0, 0);
    if (keyboard) focus(heading);
    if (changed) {
      repositionPhoto();
      fadeIn(reader, 270);
    }
  }
  if (plan.i !== null) showOffer();
}
function repositionPhoto() {
  if (!reduced.matches)
    portrait.animate([{ opacity: 0.42 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
}
function returnToPicker(keyboard) {
  present(null, keyboard);
  remember(true);
}
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || !plan || ev.target.matches('select') || phase !== 'choose') return;
  if (plan.i !== null) selectMonth(null, true);
  else returnToPicker(true);
});
choose.addEventListener('click', ev => {
  if (phase === 'choose') returnToPicker(ev.detail === 0);
});
back.addEventListener('click', returnToTrip);
let feedbackTimer;
$('.code').addEventListener('click', async () => {
  const button = $('.code');
  const status = $('.copy-feedback');
  const code = button.querySelector('span');
  let done = false;
  try {
    await navigator.clipboard.writeText(code.textContent);
    done = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      done = document.execCommand('copy');
    } catch {}
    if (done) selection.removeAllRanges();
  }
  button.classList.toggle('copied', done);
  status.textContent = done ? 'Промокод скопирован' : 'Скопируйте выделенный код';
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    button.classList.remove('copied');
    status.textContent = '';
  }, 2600);
});
for (const [id, story] of Object.entries(stories)) {
  const row = element('button', 'option');
  row.type = 'button';
  row.dataset.id = id;
  const label = element('span', '', story.title);
  if (id === 'home') {
    label.textContent = 'наконец навещу ';
    label.append(element('span', 'family-name', 'бабушку и дедушку'));
  }
  row.append(label);
  row.addEventListener('click', ev => {
    present(newPlan(id), ev.detail === 0);
    remember(true);
  });
  $('#list').append(row);
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
remember();
window.addEventListener('popstate', ev => {
  gifted = gifted || !!ev.state?.gifted;
  present(ev.state?.promiseCalendar || null);
});
