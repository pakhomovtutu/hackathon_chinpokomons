'use strict';

// Name, railway slug (if served), flight search ID and optional flight slug.
// Search links are built locally. The actual inventory and checkout live on Туту.
const places = [
  ['Москва', 'Moskva', 491],
  ['Санкт-Петербург', 'Sankt-peterburg', 75],
  ['Адлер', 'Adler'],
  ['Анапа', 'Anapa'],
  ['Барнаул', 'Barnaul', 14],
  ['Владивосток', 'Vladivostok', 21],
  ['Волгоград', 'Volgograd', 23],
  ['Воронеж', 'Voronezh'],
  ['Горно-Алтайск', null, 10105, 'Gorno-altaysk'],
  ['Екатеринбург', 'Ekaterinburg', 29],
  ['Иркутск', 'Irkutsk', 31],
  ['Казань', 'Kazan', 33],
  ['Калининград', 'Kaliningrad', 34],
  ['Кисловодск', 'Kislovodsk'],
  ['Краснодар', 'Krasnodar', 39],
  ['Красноярск', 'Krasnoyarsk', 6],
  ['Минеральные Воды', 'Mineralnye-Vody', 47, 'Mineralnie_vodi'],
  ['Мурманск', 'Murmansk', 49],
  ['Нижний Новгород', 'Nizhnij-Novgorod', 55, 'Nijniy_novgorod'],
  ['Новосибирск', 'Novosibirsk', 58],
  ['Омск', 'Omsk', 62],
  ['Пермь', 'Perm', 68],
  ['Ростов-на-Дону', 'Rostov-na-Donu'],
  ['Рязань', 'Ryazan'],
  ['Самара', 'Samara', 74],
  ['Сочи', 'Sochi', 78],
  ['Тверь', 'Tver'],
  ['Тула', 'Tula'],
  ['Тюмень', 'Tyumen', 86],
  ['Уфа', 'Ufa', 93],
  ['Челябинск', 'Chelyabinsk', 98],
  ['Ярославль', 'Yaroslavl', 552],
];
const cities = new Map(
  places.map(([name, train, code, air = train]) => [name, { name, train, code, air }]),
);
const flyFirst = new Set([
  'Горно-Алтайск',
  'Иркутск',
  'Барнаул',
  'Красноярск',
  'Владивосток',
  'Калининград',
  'Новосибирск',
  'Омск',
  'Тюмень',
]);
const railHubs = new Set(['Москва', 'Санкт-Петербург']);
const previews = {
  Сочи: 'waves',
  Адлер: 'shore',
  'Санкт-Петербург': 'friends0',
  Мурманск: 'whale0',
  Ярославль: 'love0',
  'Горно-Алтайск': 'altai0',
  Казань: 'solo0',
  Тула: 'home0',
};

const year = 2027;
const genitive =
  'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const weekdays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const pad = n => String(n).padStart(2, '0');
const dayOfWeek = (i, d) => new Date(Date.UTC(year, i, d)).getUTCDay();
const daysIn = i => new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
const suggestedDay = i => 8 + ((5 - dayOfWeek(i, 8) + 7) % 7);
const dateText = (i, d) => d + ' ' + genitive[i] + ', ' + weekdays[dayOfWeek(i, d)];

function newPlan(id) {
  return {
    id,
    i: null,
    from: 'Москва',
    to: stories[id].to,
    age: 7,
    dates: months.map((_, i) => suggestedDay(i)),
  };
}
function transport(from, to) {
  if (from === to) return null;
  const a = cities.get(from),
    b = cities.get(to);
  const air = a.code && b.code;
  const rail = a.train && b.train;
  if (
    air &&
    (!rail || flyFirst.has(from) || flyFirst.has(to) || (!railHubs.has(from) && !railHubs.has(to)))
  )
    return 'air';
  return rail ? 'train' : null;
}
function ticketLink({ id, from, to, i, dates, age }) {
  const a = cities.get(from),
    b = cities.get(to),
    mode = transport(from, to);
  if (!mode || i === null) return null;
  const { adults, child } = stories[id];
  const date = [pad(dates[i]), pad(i + 1), year];
  const url =
    mode === 'air'
      ? new URL('https://avia.tutu.ru/f/' + a.air + '/' + b.air + '/')
      : new URL('https://www.tutu.ru/poezda/' + a.train + '/' + b.train + '/');
  if (mode === 'air') {
    url.searchParams.set('class', 'Y');
    url.searchParams.set('route[0]', a.code + '-' + date.join('') + '-' + b.code);
  } else {
    url.searchParams.set('date', date.join('.'));
  }
  url.searchParams.set('travelers', child ? adults + '.' + age : adults);
  return url.href;
}

// Month recommendations for the prototype. One-based calendar months.
// First narrow the dates to the trip's season. Prefer historically lower
// demand dates within that window. No fares, savings or guarantees in the UI.
const seasons = {
  beach: [9, 6, 7, 8],
  north: [4, 5, 6, 7, 8],
  mountains: [1, 2, 3, 5, 9],
  city: [2, 11, 3, 4, 10],
  weekend: [11, 4, 10, 5, 9],
  visits: [1, 2, 3, 4, 11],
  walk: [10, 4, 5, 6, 9],
  coast: [9, 5, 6, 7, 8],
  lakes: [2, 3, 7, 8],
  inland: [2, 3, 4, 9, 10, 11],
};
const destinationSeason = {
  Сочи: 'beach',
  Анапа: 'beach',
  Адлер: 'beach',
  Мурманск: 'north',
  'Горно-Алтайск': 'mountains',
  Барнаул: 'mountains',
  Иркутск: 'lakes',
  Владивосток: 'coast',
  Калининград: 'coast',
  Кисловодск: 'walk',
  'Минеральные Воды': 'walk',
  'Санкт-Петербург': 'city',
  Ярославль: 'weekend',
  Казань: 'walk',
  Тула: 'visits',
};
// Order based on historical off-peak periods, not a quote for a given train.
// September estimates apply to the second half of the month only.
const seasonalOrder = [1, 2, 11, 3, 9, 10, 4, 12, 5, 6, 7, 8];
function recommendedTrip({ id, from, to }, today = new Date()) {
  const todayStamp = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const mode = transport(from, to);
  const citySeason = destinationSeason[to] || (id === 'home' ? 'visits' : 'inland');
  const season = seasons[citySeason];
  const order =
    mode === 'air'
      ? [...season, ...seasonalOrder]
      : [...seasonalOrder.filter(m => season.includes(m)), ...seasonalOrder];
  for (const month of new Set(order)) {
    const i = month - 1;
    const start = month === 9 ? 18 : month === 1 ? 12 : 8;
    let d = start + ((5 - dayOfWeek(i, start) + 7) % 7);
    while (d <= daysIn(i) && Date.UTC(year, i, d) <= todayStamp) d += 7;
    if (d <= daysIn(i)) return { i, day: d };
  }
  return null;
}
function recommendationCopy(plan) {
  const story = stories[plan.id];
  const tip = story.to === plan.to ? story.tip : story.otherTip || story.tip;
  return months[plan.i] + ' — лучший месяц, чтобы ' + tip + '.';
}
