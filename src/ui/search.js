import { findPokemonByName, searchPokemon } from '../game/search.js';
import { el, sprite } from './dom.js';

/**
 * Accessible combobox (ARIA 1.2 "list autocomplete") for picking a Pokémon.
 * Suggestions show only sprite + name so they never leak attributes.
 *
 * @param {object} options
 * @param {HTMLFormElement} options.form
 * @param {HTMLInputElement} options.input   role="combobox"
 * @param {HTMLUListElement} options.list    role="listbox"
 * @param {() => number[]} options.getExcludedIds  Already guessed ids (hidden from results).
 * @param {(id: number) => void} options.onPick    Called with the chosen Pokédex id.
 * @param {(text: string) => void} options.onInvalid  Called when the text matches no Pokémon.
 */
export function createSearch({ form, input, list, getExcludedIds, onPick, onInvalid }) {
  let results = [];
  let active = -1;

  const optionId = (index) => `${list.id}-opt-${index}`;
  const isOpen = () => !list.hidden;

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  function setActive(index) {
    active = index;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
    if (index < 0) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    input.setAttribute('aria-activedescendant', optionId(index));
    list.children[index].scrollIntoView({ block: 'nearest' });
  }

  function update() {
    results = searchPokemon(input.value, getExcludedIds());
    list.replaceChildren(...results.map((pokemon, i) =>
      el('li', {
        id: optionId(i),
        class: 'option',
        role: 'option',
        'aria-selected': 'false',
        onPointerdown: (event) => event.preventDefault(), // keep focus in the input
        onClick: () => pick(i),
      },
      sprite(pokemon.id, { className: 'option__sprite', size: 40, lazy: true }),
      el('span', { class: 'option__name', text: pokemon.name }))));
    if (!results.length) {
      close();
      return;
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    setActive(0); // Enter picks the best match right away
  }

  function pick(index) {
    const pokemon = results[index];
    close();
    if (pokemon) onPick(pokemon.id);
  }

  function submit() {
    if (isOpen() && active >= 0) return pick(active);
    const exact = findPokemonByName(input.value);
    if (exact) return onPick(exact.id);
    onInvalid(input.value.trim());
  }

  input.addEventListener('input', update);
  input.addEventListener('focus', () => input.value && update());
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (event) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!isOpen()) update();
        else setActive((active + 1) % results.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (isOpen()) setActive((active - 1 + results.length) % results.length);
        break;
      case 'Escape':
        if (isOpen()) {
          event.preventDefault();
          close();
        } else input.value = '';
        break;
      default:
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  return {
    clear() {
      input.value = '';
      close();
    },
    focus: () => input.focus({ preventScroll: true }),
  };
}
