import { page } from './dom.js';

const FEEDBACK_TIME = 2600;

/** Запасной способ, если Clipboard API недоступен. При неудаче код остаётся выделенным. */
function copyBySelection(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // Пользователь скопирует выделенный код сам.
  }
  if (copied) selection.removeAllRanges();
  return copied;
}

async function copyText(node) {
  try {
    await navigator.clipboard.writeText(node.textContent);
    return true;
  } catch {
    return copyBySelection(node);
  }
}

export function initCoupon() {
  const button = page.gift.querySelector('.code');
  const status = page.gift.querySelector('.copy-feedback');
  const code = button.querySelector('span');
  let timer;

  button.addEventListener('click', async () => {
    const copied = await copyText(code);
    button.classList.toggle('copied', copied);
    status.textContent = copied ? 'Промокод скопирован' : 'Скопируйте выделенный код';
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.classList.remove('copied');
      status.textContent = '';
    }, FEEDBACK_TIME);
  });
}
