const get = id => document.getElementById(id);
const backdrop = get('backdrop');
const dialogue = get('dialogue');
const text = get('text');
const actions = get('actions');
export const status = get('status');

export function display(label, graphic, message, buttonLabel, action) {
  backdrop.style.backgroundImage = 'url("' + new URL(graphic, import.meta.url).href + '")';
  backdrop.setAttribute('aria-label', label);
  dialogue.className = 'twoRow';
  text.textContent = message;
  const button = document.createElement('button');
  button.textContent = buttonLabel;
  button.addEventListener('click', action);
  actions.replaceChildren(button);
}
