'use strict';

const tripPlanner = (() => {
  const panel = document.querySelector('#trip-plan');
  const form = panel.querySelector('form');
  const {origin, destination, departure, returnDate, passengers} = form.elements;
  const results = panel.querySelector('#plan-results');
  const chart = panel.querySelector('#plan-chart');
  const message = panel.querySelector('#plan-message');
  const feedback = panel.querySelector('#copy-feedback');
  const gallery = panel.querySelector('#plan-photos');
  const cities = {
    moscow: {name: 'Москва', lat: 55.76, lon: 37.62},
    mom: {name: 'Сочи', lat: 43.59, lon: 39.72, month: 6, nights: 7, photos: ['waves', 'shore']},
    friends: {name: 'Санкт-Петербург', lat: 59.94, lon: 30.31, month: 4, nights: 2, photos: ['friends0', 'friends1']},
    whale: {name: 'Мурманск', lat: 68.97, lon: 33.08, month: 5, nights: 4, photos: ['whale0', 'whale1']},
    love: {name: 'Ярославль', lat: 57.63, lon: 39.89, month: 5, nights: 2, photos: ['love0', 'love1']},
    altai: {name: 'Горно-Алтайск', lat: 51.96, lon: 85.96, month: 7, nights: 6, photos: ['altai0', 'altai1']},
    solo: {name: 'Казань', lat: 55.79, lon: 49.12, month: 4, nights: 3, photos: ['solo0', 'solo1']},
    home: {name: 'Тула', lat: 54.19, lon: 37.62, month: 8, nights: 2, photos: ['home0', 'home1']}
  };
  const season = [1.13, 0.88, 0.94, 0.98, 1.12, 1.22, 1.38, 1.29, 1.03, 0.93, 0.90, 1.18];
  const dayMs = 86400000;
  const rubles = new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'RUB', maximumFractionDigits: 0});
  const shortDate = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'short', timeZone: 'UTC'});
  const shortMonth = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  const discount = 0.1;
  let storyId;
  let visitorCode;
  const drafts = new Map();

  for (const [id, city] of Object.entries(cities)) {
    origin.add(new Option(city.name, id));
    if (id !== 'moscow') destination.add(new Option(city.name, id));
  }
  for (let count = 1; count <= 9; count++) passengers.add(new Option(count, count));

  function iso(time) {
    return new Date(time).toISOString().slice(0, 10);
  }

  function shiftedDeparture(time, month) {
    const day = Math.min(new Date(time).getUTCDate(), daysIn(month));
    return Date.UTC(2027, month, day);
  }

  function selectDate(month, day) {
    const previousStart = departure.valueAsNumber;
    const previousEnd = returnDate.valueAsNumber;
    const start = Date.UTC(2027, month, day);
    if (Number.isFinite(previousEnd) && previousEnd >= previousStart) {
      returnDate.value = iso(start + previousEnd - previousStart);
    }
    departure.value = iso(start);
    render();
  }

  function selectStory(id) {
    if (id === storyId) return;
    if (storyId) drafts.set(storyId, Object.fromEntries(new FormData(form)));
    storyId = id;
    const city = cities[id];
    const start = Date.UTC(2027, city.month, suggestedDay(city.month));
    const draft = drafts.get(id) || {
      origin: 'moscow', destination: id, departure: iso(start),
      returnDate: iso(start + city.nights * dayMs), passengers: id === 'whale' ? 2 : party[id]
    };
    for (const [key, value] of Object.entries(draft)) form.elements[key].value = value;
    render();
  }

  // This prototype uses a distance-based estimate and seasonal coefficients.
  function baseFare(from, to) {
    const rad = Math.PI / 180;
    const a = Math.sin((to.lat - from.lat) * rad / 2) ** 2 +
      Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin((to.lon - from.lon) * rad / 2) ** 2;
    const km = 12742 * Math.asin(Math.sqrt(a));
    return 650 + km * 3.2;
  }

  function fare(base, time) {
    const date = new Date(time);
    const weekend = [0, 5, 6].includes(date.getUTCDay());
    return Math.round(base * season[date.getUTCMonth()] * (weekend ? 1.06 : 1) / 50) * 50;
  }

  function personLabel(count) {
    return count + ' ' + (count === 1 ? 'пассажир' : count < 5 ? 'пассажира' : 'пассажиров');
  }

  function coupon() {
    if (!visitorCode) {
      try { visitorCode = localStorage.getItem('tutu-promise-visitor'); } catch {}
      if (!/^[A-Z0-9]{6}$/.test(visitorCode || '')) {
        visitorCode = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(6, '0').slice(-6);
        try { localStorage.setItem('tutu-promise-visitor', visitorCode); } catch {}
      }
    }
    return 'TUTU-' + destination.value.toUpperCase() + '-' + visitorCode;
  }

  function showPhotos(id) {
    if (gallery.dataset.city === id) return;
    gallery.dataset.city = id;
    gallery.replaceChildren();
    const city = cities[id];
    panel.querySelector('#plan-gallery-title').textContent = city.name + ' в фотографиях';
    for (const photo of city.photos) {
      const [description, author] = photographs[photo];
      const figure = document.createElement('figure');
      const img = document.createElement('img');
      img.src = './' + photo + '.jpg';
      img.alt = description;
      img.width = 600;
      img.height = 400;
      img.loading = 'lazy';
      const caption = document.createElement('figcaption');
      caption.textContent = description + ' · ' + author;
      figure.append(img, caption);
      gallery.append(figure);
    }
  }

  const bars = months.map((label, month) => {
    const button = document.createElement('button');
    button.type = 'button';
    const value = document.createElement('span');
    value.className = 'bar-value';
    const bar = document.createElement('i');
    bar.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.textContent = shortMonth[month];
    button.append(value, bar, name);
    button.addEventListener('click', () => {
      const date = shiftedDeparture(departure.valueAsNumber, month);
      selectDate(month, new Date(date).getUTCDate());
    });
    chart.append(button);
    return {button, bar, value};
  });

  function render() {
    feedback.textContent = '';
    returnDate.min = departure.value || '2027-01-01';
    const sameCity = origin.value === destination.value;
    const reversed = returnDate.value && returnDate.valueAsNumber < departure.valueAsNumber;
    destination.setCustomValidity(sameCity ? 'Выбери другой город назначения.' : '');
    if (!form.checkValidity()) {
      results.hidden = true;
      message.textContent = sameCity ? 'Города отправления и назначения должны различаться.' :
        reversed ? 'Дата возвращения должна быть в день отправления или позже.' :
        'Выбери город отправления, направление, дату в 2027 году и количество пассажиров.';
      return;
    }
    message.textContent = '';
    const from = cities[origin.value];
    const to = cities[destination.value];
    const start = departure.valueAsNumber;
    const end = returnDate.valueAsNumber;
    const withReturn = Number.isFinite(end);
    const count = Number(passengers.value);
    const base = baseFare(from, to);
    const totals = months.map((_, month) => {
      const outbound = shiftedDeparture(start, month);
      const inbound = withReturn ? fare(base, outbound + end - start) : 0;
      return (fare(base, outbound) + inbound) * count;
    });
    const current = new Date(start).getUTCMonth();
    const full = totals[current];
    const saved = Math.round(full * discount);
    const final = full - saved;
    panel.querySelector('#plan-route').textContent = from.name + ' → ' + to.name;
    panel.querySelector('#plan-itinerary').textContent = shortDate.format(start) +
      (withReturn ? ' — ' + shortDate.format(end) + (new Date(end).getUTCFullYear() !== 2027 ? ' ' + new Date(end).getUTCFullYear() : '') : ' · в одну сторону') +
      ' · ' + personLabel(count);
    panel.querySelector('#plan-total').textContent = '≈ ' + rubles.format(final);
    panel.querySelector('#plan-saving').textContent = 'С промокодом · экономия ' + rubles.format(saved) + ' от ' + rubles.format(full);
    panel.querySelector('#plan-code').textContent = coupon();
    panel.querySelector('#plan-chart-caption').textContent = 'Модельные цены до скидки за ' + (count === 1 ? 'одного' : 'всех') +
      ', ' + (withReturn ? 'туда и обратно' : 'в одну сторону') + '. Выбери месяц для сравнения.';
    const maximum = Math.max(...totals);
    const minimum = Math.min(...totals);
    bars.forEach(({button, bar, value}, index) => {
      const price = rubles.format(totals[index]);
      button.setAttribute('aria-pressed', String(current === index));
      button.setAttribute('aria-label', months[index] + ', ' + price);
      value.textContent = price;
      bar.style.setProperty('--height', (totals[index] / maximum * 100) + '%');
    });
    panel.querySelector('#plan-cheapest').textContent = 'Самая низкая оценка в ' + locative[totals.indexOf(minimum)] +
      ' — ' + rubles.format(minimum) + '.';
    showPhotos(destination.value);
    results.hidden = false;
  }

  function open() {
    panel.focus({preventScroll: true});
    panel.scrollIntoView({block: 'start'});
  }

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', event => event.preventDefault());
  document.querySelector('.planner-jump').addEventListener('click', open);
  panel.querySelector('#copy-plan-code').addEventListener('click', async () => {
    const code = panel.querySelector('#plan-code');
    try {
      await navigator.clipboard.writeText(code.textContent);
      feedback.textContent = 'Промокод скопирован';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Код выделен. Выбери «Копировать».';
    }
  });
  return {selectStory, selectDate, open};
})();
