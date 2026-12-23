import { stories } from '../data/stories.js';
import { element, page } from './dom.js';

/** Список обещаний на первом экране. */
export function initPicker({ onPick }) {
  for (const [id, story] of Object.entries(stories)) {
    const { title, keepTogether } = story;
    const button = element('button', 'option');
    button.type = 'button';
    button.dataset.id = id;

    const label = element('span', '', title);
    if (keepTogether) {
      label.textContent = title.slice(0, -keepTogether.length);
      label.append(element('span', 'keep-together', keepTogether));
    }
    button.append(label);
    button.addEventListener('click', event => onPick(id, event.detail === 0));
    page.list.append(button);
  }
}

export const pickerButton = id => page.list.querySelector(`[data-id="${id}"]`);
