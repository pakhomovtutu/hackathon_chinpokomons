import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateText, daysIn, fridayOnOrAfter } from '../src/domain/dates.js';
import { newPlan } from '../src/domain/plan.js';
import { recommendationCopy, recommendedTrip } from '../src/domain/recommend.js';
import { ticketLink, transport } from '../src/domain/tickets.js';

const beforeYear = new Date(2026, 11, 23);

test('даты считаются для 2027 года', () => {
  assert.equal(daysIn(1), 28);
  assert.equal(dateText(0, 8), '8 января, пт');
  assert.equal(fridayOnOrAfter(0, 8), 8);
  assert.equal(fridayOnOrAfter(0, 9), 15);
});

test('транспорт зависит от направления', () => {
  assert.equal(transport('Москва', 'Сочи'), 'train');
  assert.equal(transport('Москва', 'Горно-Алтайск'), 'air');
  assert.equal(transport('Казань', 'Сочи'), 'air', 'между городами без хаба летим');
  assert.equal(transport('Тула', 'Горно-Алтайск'), null, 'нет ни поезда, ни рейса');
  assert.equal(transport('Москва', 'Москва'), null);
  assert.equal(transport('Москва', 'Неизвестный'), null);
});

test('ссылка на поезд содержит дату и пассажиров', () => {
  const url = new URL(ticketLink({ ...newPlan('mom'), i: 0 }));
  assert.equal(url.origin + url.pathname, 'https://www.tutu.ru/poezda/Moskva/Sochi/');
  assert.equal(url.searchParams.get('date'), '08.01.2027');
  assert.equal(url.searchParams.get('travelers'), '2');
});

test('ссылка на самолёт содержит коды городов и дату', () => {
  const url = new URL(ticketLink({ ...newPlan('altai'), i: 0 }));
  assert.equal(url.origin + url.pathname, 'https://avia.tutu.ru/f/Moskva/Gorno-altaysk/');
  assert.equal(url.searchParams.get('route[0]'), '491-08012027-10105');
  assert.equal(url.searchParams.get('class'), 'Y');
});

test('возраст ребёнка попадает в ссылку', () => {
  const url = new URL(ticketLink({ ...newPlan('whale'), i: 5, age: 3 }));
  assert.equal(url.searchParams.get('travelers'), '1.3');
});

test('без месяца или маршрута ссылки нет', () => {
  assert.equal(ticketLink(newPlan('mom')), null);
  assert.equal(ticketLink({ ...newPlan('mom'), i: 0, to: 'Москва' }), null);
});

test('рекомендация учитывает сезон направления', () => {
  assert.deepEqual(recommendedTrip(newPlan('mom'), beforeYear), { i: 8, day: 24 });
  assert.deepEqual(recommendedTrip(newPlan('altai'), beforeYear), { i: 0, day: 15 });
});

test('рекомендация пропускает прошедшие даты', () => {
  assert.deepEqual(recommendedTrip(newPlan('mom'), new Date(2027, 8, 25)), { i: 10, day: 12 });
  assert.equal(recommendedTrip(newPlan('mom'), new Date(2028, 0, 1)), null);
});

test('текст рекомендации меняется вместе с городом', () => {
  const plan = { ...newPlan('mom'), i: 8 };
  assert.equal(recommendationCopy(plan), 'Сентябрь — лучший месяц, чтобы продлить маме лето.');
  assert.equal(
    recommendationCopy({ ...plan, to: 'Казань' }),
    'Сентябрь — лучший месяц, чтобы подарить маме время вдвоём.',
  );
});
