import { getMaxGuesses, getUnlockedHints, guessesUntilHint, hintsAllowed, HINT_IDS } from '../game/state.js';
import { el, sprite } from './dom.js';

/**
 * The status strip above the input: guesses left (as tiny balls), hint buttons,
 * revealed hints, and the end-of-game banner that replaces the input.
 */

const HINT_LABELS = { silhouette: 'Silhouette', genus: 'Category' };

/** Daily: one ball per guess, spent ones dimmed. Hidden in practice. */
export function renderMeter(root, game) {
  root.hidden = game.mode === 'practice'; // practice is unlimited; the board shows the count
  if (root.hidden) return;
  const used = game.guesses.length;
  const max = getMaxGuesses(game);
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', `${max - used} of ${max} guesses left`);
  root.replaceChildren(
    el('span', { class: 'meter__label', 'aria-hidden': 'true' }, 'Left ',
      el('strong', { text: String(max - used) })),
    el('span', { class: 'balls', 'aria-hidden': 'true' },
      Array.from({ length: max }, (_, i) => el('i', { class: `ball${i < used ? ' ball--spent' : ''}` }))),
  );
}

/**
 * Hint buttons (hidden once used) plus the revealed hints themselves, in unlock order.
 * Hard-mode games show a "Hard mode" note instead.
 * @param {HTMLElement} buttonsRoot
 * @param {HTMLElement} revealRoot
 * @param {import('../game/state.js').Game} game
 * @param {import('../data/pokemon.js').Pokemon} target
 * @param {(hint: string) => void} onHint
 */
export function renderHints(buttonsRoot, revealRoot, game, target, onHint) {
  const finished = game.status !== 'playing';
  const unlocked = getUnlockedHints(game);

  if (!hintsAllowed(game)) {
    buttonsRoot.replaceChildren(el('span', { class: 'hard-note', title: 'Hard mode: no hints' },
      el('span', { class: 'hard-note__badge', text: 'Hard mode' }),
      el('span', { class: 'hard-note__text', text: 'no hints' })));
    revealRoot.hidden = true;
    revealRoot.replaceChildren();
    return;
  }

  const buttons = finished ? [] : HINT_IDS
    .filter((hint) => !game.hintsUsed.includes(hint))
    .map((hint) => {
      const ready = unlocked.includes(hint);
      const wait = guessesUntilHint(game, hint);
      return el('button', {
        class: `hint-btn${ready ? ' hint-btn--ready' : ''}`,
        type: 'button',
        disabled: !ready,
        title: ready ? `Reveal the ${HINT_LABELS[hint].toLowerCase()} hint` : `Unlocks after ${wait} more wrong ${wait === 1 ? 'guess' : 'guesses'}`,
        onClick: () => onHint(hint),
      },
      el('span', { class: 'hint-btn__icon', 'aria-hidden': 'true', text: ready ? '💡' : '🔒' }),
      HINT_LABELS[hint],
      !ready && el('span', { class: 'hint-btn__wait' }, el('span', { class: 'visually-hidden', text: 'unlocks in ' }), String(wait)));
    });
  buttonsRoot.replaceChildren(...buttons);

  const shown = finished ? [] : HINT_IDS.filter((hint) => game.hintsUsed.includes(hint));
  revealRoot.hidden = shown.length === 0;
  revealRoot.replaceChildren(...shown.map((hint) => (hint === 'silhouette'
    ? el('figure', { class: 'hint-card hint-card--silhouette' },
      sprite(target.id, { className: 'silhouette', size: 96 }),
      el('figcaption', { text: 'Silhouette' }))
    : el('figure', { class: 'hint-card' },
      el('span', { class: 'hint-card__genus', text: `The ${target.genus} Pokémon` }),
      el('figcaption', { text: 'Category' })))));
}

/**
 * Compact summary shown in place of the input after a game ends.
 * @param {HTMLElement} root
 * @param {{ game: object, target: object, onOpen: Function, onNewPractice: Function }} data
 */
export function renderEndBanner(root, { game, target, onOpen, onNewPractice }) {
  const finished = game.status !== 'playing';
  root.hidden = !finished;
  if (!finished) return root.replaceChildren();
  const won = game.status === 'won';
  const n = game.guesses.length;
  root.replaceChildren(
    sprite(target.id, { className: 'end-banner__sprite', alt: '', size: 64 }),
    el('div', { class: 'end-banner__text' },
      el('strong', { text: won ? `${target.name} caught!` : `It was ${target.name}` }),
      el('span', { class: 'muted' }, game.mode === 'daily'
        ? ['Next in ', el('span', { class: 'countdown', dataset: { countdown: '' } })]
        : `${n} ${n === 1 ? 'guess' : 'guesses'}`)),
    el('div', { class: 'end-banner__actions' },
      game.mode === 'daily'
        ? el('button', { class: 'btn btn--primary btn--sm', type: 'button', onClick: onOpen }, 'Results')
        : el('button', { class: 'btn btn--primary btn--sm', type: 'button', onClick: onNewPractice }, 'New Pokémon')),
  );
}
