import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { cities } from '../src/data/cities.js';
import { lowDemandOrder, seasons } from '../src/data/seasons.js';
import { stories } from '../src/data/stories.js';
import { transport } from '../src/domain/tickets.js';

const hasAsset = path => existsSync(new URL(`../assets/${path}`, import.meta.url));

test('у каждого города есть транспорт, известный сезон и файл фото', () => {
  for (const { name, train, code, air, season, photo } of cities.values()) {
    assert.ok(train || (code && air), `${name}: нет ни поезда, ни рейса`);
    if (season) assert.ok(seasons[season], `${name}: неизвестный сезон ${season}`);
    if (photo) assert.ok(hasAsset(`routes/${photo}.jpg`), `${name}: нет фото ${photo}`);
  }
});

test('у каждого обещания есть фото, маршрут из Москвы и корректные поля', () => {
  for (const [id, story] of Object.entries(stories)) {
    assert.ok(hasAsset(`promises/${id}.webp`), `${id}: нет фото`);
    assert.ok(transport('Москва', story.to), `${id}: нет маршрута в ${story.to}`);
    assert.ok(story.photoPosition.wide, `${id}: нет кадрирования`);
    if (story.keepTogether) assert.ok(story.title.endsWith(story.keepTogether), id);
    if (story.fallbackSeason) assert.ok(seasons[story.fallbackSeason], id);
    for (const month of Object.keys(story.reasons)) {
      assert.ok(month >= 1 && month <= 12, `${id}: месяц ${month}`);
    }
  }
});

test('порядок спроса содержит каждый месяц один раз', () => {
  assert.deepEqual(
    [...lowDemandOrder].sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  );
});
