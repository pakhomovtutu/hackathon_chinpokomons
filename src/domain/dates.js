/** Год, на который рассчитан календарь. Месяцы в коде — индексы 0–11. */
export const YEAR = 2027;

export const months =
  'Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');

const genitive =
  'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const weekdays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const FRIDAY = 5;

const dayOfWeek = (month, day) => new Date(Date.UTC(YEAR, month, day)).getUTCDay();

export const daysIn = month => new Date(Date.UTC(YEAR, month + 1, 0)).getUTCDate();

/** Первая пятница месяца не раньше указанного числа. */
export const fridayOnOrAfter = (month, day) => day + ((FRIDAY - dayOfWeek(month, day) + 7) % 7);

/** Например: «8 января, пт». */
export const dateText = (month, day) =>
  `${day} ${genitive[month]}, ${weekdays[dayOfWeek(month, day)]}`;
