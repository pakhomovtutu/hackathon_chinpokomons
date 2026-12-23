const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export const isReduced = () => reduced.matches;
export const scrollBehavior = () => (isReduced() ? 'instant' : 'smooth');

/** Паузы сцены «год проходит» в миллисекундах: обычные и для reduced-motion. */
const BEATS = {
  closeOffer: { full: 350, reduced: 50 },
  beforeJanuary: { full: 265, reduced: 40 },
  quietMonth: { full: 330, reduced: 130 },
  monthWithReason: { full: 1310, reduced: 1310 },
  afterDecember: { full: 540, reduced: 540 },
  scrollToTop: { full: 390, reduced: 390 },
  tearSheet: { full: 855, reduced: 50 }, // равно длительности анимации tear в style.css
  showDecember: { full: 3210, reduced: 2450 },
  showHope: { full: 720, reduced: 10 },
};

/** @param {keyof typeof BEATS} name */
export const beat = name => BEATS[name][isReduced() ? 'reduced' : 'full'];

/** Длительность раскрытия строки календаря. Единственный источник — --row-time в style.css. */
export const rowTime = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--row-time'));

export function fadeIn(el, duration = 280) {
  if (isReduced()) return;
  el.animate(
    [
      { opacity: 0, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration, easing: 'cubic-bezier(.22,.67,.34,1)' },
  );
}

export function fadePhoto(el) {
  if (isReduced()) return;
  el.animate([{ opacity: 0.42 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
}
