export const $ = selector => document.querySelector(selector);

/** Постоянные элементы страницы из index.html. */
export const page = {
  paper: $('.paper'),
  sheet: $('#sheet'),
  portrait: $('#portrait'),
  heading: $('#title'),
  picker: $('#picker'),
  list: $('#list'),
  reader: $('#reader'),
  instruction: $('#instruction'),
  calendar: $('#calendar'),
  choose: $('#choose'),
  keep: $('#keep'),
  hope: $('#hope'),
  hopeTitle: $('#hope-title'),
  ending: $('#ending'),
  coupon: $('#coupon'),
  gift: $('#gift'),
  back: $('#return'),
  december: $('#december'),
  finalTitle: $('#final-title'),
  scrap: $('.scrap'),
  fragment: $('#fragment'),
  live: $('#live'),
};

export function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

export const focus = el => el.focus({ preventScroll: true });
