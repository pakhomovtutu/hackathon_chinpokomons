/**
 * Всё о городе в одном месте. Порядок записей — порядок в выпадающем списке.
 *
 * @typedef {object} City
 * @property {string} name
 * @property {string} [train] слаг в ссылках на поезда; нет поля — нет поездов
 * @property {number} [code] ID города в поиске авиабилетов; нет поля — нет рейсов
 * @property {string} [air] слаг в ссылках на авиа, если отличается от train
 * @property {boolean} [flyFirst] далеко: при выборе предпочитаем самолёт
 * @property {boolean} [railHub] отсюда и сюда удобно ехать поездом
 * @property {string} [season] ключ из seasons.js
 * @property {string} [photo] имя файла в assets/routes без расширения
 */

/** @type {City[]} */
const list = [
  { name: 'Москва', train: 'Moskva', code: 491, railHub: true },
  {
    name: 'Санкт-Петербург',
    train: 'Sankt-peterburg',
    code: 75,
    railHub: true,
    season: 'city',
    photo: 'friends0',
  },
  { name: 'Адлер', train: 'Adler', season: 'beach', photo: 'shore' },
  { name: 'Анапа', train: 'Anapa', season: 'beach' },
  { name: 'Барнаул', train: 'Barnaul', code: 14, flyFirst: true, season: 'mountains' },
  { name: 'Владивосток', train: 'Vladivostok', code: 21, flyFirst: true, season: 'coast' },
  { name: 'Волгоград', train: 'Volgograd', code: 23 },
  { name: 'Воронеж', train: 'Voronezh' },
  {
    name: 'Горно-Алтайск',
    code: 10105,
    air: 'Gorno-altaysk',
    flyFirst: true,
    season: 'mountains',
    photo: 'altai0',
  },
  { name: 'Екатеринбург', train: 'Ekaterinburg', code: 29 },
  { name: 'Иркутск', train: 'Irkutsk', code: 31, flyFirst: true, season: 'lakes' },
  { name: 'Казань', train: 'Kazan', code: 33, season: 'walk', photo: 'solo0' },
  { name: 'Калининград', train: 'Kaliningrad', code: 34, flyFirst: true, season: 'coast' },
  { name: 'Кисловодск', train: 'Kislovodsk', season: 'walk' },
  { name: 'Краснодар', train: 'Krasnodar', code: 39 },
  { name: 'Красноярск', train: 'Krasnoyarsk', code: 6, flyFirst: true },
  {
    name: 'Минеральные Воды',
    train: 'Mineralnye-Vody',
    code: 47,
    air: 'Mineralnie_vodi',
    season: 'walk',
  },
  { name: 'Мурманск', train: 'Murmansk', code: 49, season: 'north', photo: 'whale0' },
  { name: 'Нижний Новгород', train: 'Nizhnij-Novgorod', code: 55, air: 'Nijniy_novgorod' },
  { name: 'Новосибирск', train: 'Novosibirsk', code: 58, flyFirst: true },
  { name: 'Омск', train: 'Omsk', code: 62, flyFirst: true },
  { name: 'Пермь', train: 'Perm', code: 68 },
  { name: 'Ростов-на-Дону', train: 'Rostov-na-Donu' },
  { name: 'Рязань', train: 'Ryazan' },
  { name: 'Самара', train: 'Samara', code: 74 },
  { name: 'Сочи', train: 'Sochi', code: 78, season: 'beach', photo: 'waves' },
  { name: 'Тверь', train: 'Tver' },
  { name: 'Тула', train: 'Tula', season: 'visits', photo: 'home0' },
  { name: 'Тюмень', train: 'Tyumen', code: 86, flyFirst: true },
  { name: 'Уфа', train: 'Ufa', code: 93 },
  { name: 'Челябинск', train: 'Chelyabinsk', code: 98 },
  { name: 'Ярославль', train: 'Yaroslavl', code: 552, season: 'weekend', photo: 'love0' },
];

/** @type {Map<string, City>} */
export const cities = new Map(list.map(city => [city.name, city]));
