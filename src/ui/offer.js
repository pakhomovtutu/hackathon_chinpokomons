import { cities } from '../data/cities.js';
import { stories } from '../data/stories.js';
import { dateText, daysIn } from '../domain/dates.js';
import { recommendationCopy, recommendedTrip } from '../domain/recommend.js';
import { ticketLink, transport } from '../domain/tickets.js';
import { remember, state } from '../state.js';
import { $, element, page } from './dom.js';

const MAX_CHILD_AGE = 11;
/** Суммарная длина названий, после которой маршрут не помещается в одну строку. */
const LONG_ROUTE = 20;

function ageText(age) {
  if (age === 0) return 'до года';
  if (age === 1) return '1 год';
  return `${age} ${age < 5 ? 'года' : 'лет'}`;
}

function decoration(className, text) {
  const node = element('span', className, text);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

/** Выпадающий список, который выглядит как подчёркнутый текст. */
function inlineSelect({ label, choices, value, onChange, className = '' }) {
  const root = element('label', `inline-pick ${className}`);
  const field = element('select', 'pick');
  field.setAttribute('aria-label', label);
  for (const [key, text] of choices) field.add(new Option(text, key));
  field.value = String(value);
  const current = decoration('selected-value', field.selectedOptions[0].text);

  field.addEventListener('change', () => {
    if (state.phase !== 'choose') return;
    current.textContent = field.selectedOptions[0].text;
    onChange(field.value);
    remember();
  });
  root.append(current, field);
  return { root, field };
}

function passengersView(plan, update) {
  const { adults, child } = stories[plan.id];
  if (!child) {
    const noun = adults === 1 ? 'пассажир' : 'пассажира';
    return element('span', 'passengers', `${adults}\u00a0${noun}`);
  }
  const view = element('span', 'passengers', 'Взрослый и ребёнок\u00a0');
  const age = inlineSelect({
    label: 'Возраст ребёнка',
    choices: Array.from({ length: MAX_CHILD_AGE + 1 }, (_, n) => [n, ageText(n)]),
    value: plan.age,
    onChange: value => {
      plan.age = Number(value);
      update();
    },
  });
  view.append(age.root);
  return view;
}

/** Карточка поездки для выбранного месяца. */
export function makeOffer({ onLater }) {
  const { plan } = state;
  const { id, i } = plan;
  const story = stories[id];

  const view = $('#open-row').content.firstElementChild.cloneNode(true);
  const photo = view.querySelector('.photo');
  const ticket = view.querySelector('.cta');
  const tip = view.querySelector('.tip');
  if (story.adults === 1 && !story.child) ticket.textContent = 'Забронировать билет';
  view.classList.toggle('family', Boolean(story.child));

  // Недоступные города отключены в update(), поэтому выбрать маршрут без билетов нельзя.
  const citySelect = (key, label) =>
    inlineSelect({
      label,
      choices: Array.from(cities.keys(), name => [name, name]),
      value: plan[key],
      className: `city ${key}`,
      onChange: value => {
        plan[key] = value;
        if (state.gifted) plan.recommended = recommendedTrip(plan)?.i;
        update();
      },
    });
  const from = citySelect('from', 'Город отправления');
  const to = citySelect('to', 'Город прибытия');
  view.querySelector('.route').append(from.root, decoration('dash', '—'), to.root);

  const day = inlineSelect({
    label: 'Дата отправления',
    choices: Array.from({ length: daysIn(i) }, (_, n) => [n + 1, dateText(i, n + 1)]),
    value: plan.dates[i],
    onChange: value => {
      plan.dates[i] = Number(value);
      update();
    },
  });
  view
    .querySelector('.details')
    .append(day.root, decoration('divider', '·'), passengersView(plan, update));

  function update() {
    for (const option of from.field.options) option.disabled = !transport(option.value, plan.to);
    for (const option of to.field.options) option.disabled = !transport(plan.from, option.value);
    view.classList.toggle('long-route', plan.from.length + plan.to.length > LONG_ROUTE);

    // Для города без своего фото берём фотографию обещания.
    const cityPhoto = cities.get(plan.to).photo;
    photo.src = cityPhoto ? `./assets/routes/${cityPhoto}.jpg` : `./assets/promises/${id}.webp`;
    photo.classList.toggle('crop-edge', !cityPhoto && Boolean(story.cropEdge));

    const url = ticketLink(plan);
    if (url) ticket.href = url;
    else ticket.removeAttribute('href');

    tip.hidden = !(state.gifted && i === plan.recommended);
    tip.textContent = tip.hidden ? '' : recommendationCopy(plan);

    const summary = `${plan.from} — ${plan.to}, ${dateText(i, plan.dates[i])}`;
    ticket.setAttribute('aria-label', `${ticket.textContent} на Туту, ${summary}. В новой вкладке`);
    page.live.textContent = `${tip.textContent} ${summary}`;
  }

  update();
  view.querySelector('.later').addEventListener('click', () => onLater(view));
  return view;
}
