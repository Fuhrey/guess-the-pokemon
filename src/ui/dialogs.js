import { compareGuess } from '../game/compare.js';
import { getPokemonById } from '../game/search.js';
import { createGuessRow } from './board.js';

/**
 * Native <dialog> helpers: Esc and focus return come from the platform;
 * we add close buttons ([data-close]) and click-outside-to-close.
 */

/** @param {HTMLDialogElement} dialog */
export function setupDialog(dialog, { onClose } = {}) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
  if (onClose) dialog.addEventListener('close', onClose);
}

/** @param {HTMLDialogElement} dialog */
export function openDialog(dialog) {
  if (!dialog.open) dialog.showModal();
}

/** Example for How to play: guessing Clefairy when the answer is Jigglypuff shows every cue. */
const EXAMPLE = { guessId: 35, targetId: 39 };

export function renderHelpExample(container) {
  const guess = getPokemonById(EXAMPLE.guessId);
  const cells = compareGuess(guess, getPokemonById(EXAMPLE.targetId));
  container.replaceChildren(createGuessRow(guess, cells));
}
