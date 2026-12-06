import { getMaxGuesses } from '../game/state.js';
import { el, sprite } from './dom.js';
import { capitalize, formatDex } from './format.js';
import { renderStatSummary } from './stats-view.js';

function summaryText(game) {
  const n = game.guesses.length;
  const hint = game.hintsUsed.length ? ' with a hint' : '';
  if (game.status === 'lost') return `Out of guesses. A new Pokémon appears tomorrow.`;
  if (game.mode === 'daily') return `Caught in ${n} of ${getMaxGuesses(game)} guesses${game.hard ? ' on hard mode' : hint}.`;
  return `Caught in ${n} ${n === 1 ? 'guess' : 'guesses'}${hint}.`;
}

/**
 * Fill the result dialog body.
 * @param {HTMLElement} container
 * @param {object} data
 * @param {import('../game/state.js').Game} data.game
 * @param {import('../data/pokemon.js').Pokemon} data.target
 * @param {number|null} data.puzzleNumber  Daily only.
 * @param {object} data.stats
 * @param {number} data.today
 * @param {boolean} data.dailyFinished  Whether today's daily is done (for the practice CTA label).
 * @param {{ share: Function, practice: Function, newPractice: Function, daily: Function }} data.actions
 */
export function renderResult(container, { game, target, puzzleNumber, stats, today, dailyFinished, actions }) {
  const won = game.status === 'won';
  const isDaily = game.mode === 'daily';

  const hero = el('div', { class: `result__hero${won ? ' result__hero--won' : ''}` },
    sprite(target.id, { className: 'result__sprite', alt: target.name, size: 192 }));

  const identity = el('div', { class: 'result__identity' },
    el('p', { class: 'result__kicker', text: isDaily ? `Daily #${puzzleNumber}${game.hard ? ' · Hard' : ''}` : 'Practice' }),
    el('h2', { class: 'result__title', id: 'result-title', text: won ? 'Gotcha!' : 'It got away…' }),
    el('p', { class: 'result__name' },
      el('span', { text: target.name }),
      el('span', { class: 'result__dex', text: formatDex(target.id) })),
    el('p', { class: 'result__genus', text: `The ${target.genus} Pokémon` }),
    el('ul', { class: 'pills', 'aria-label': 'Types' },
      target.types.map((t) => el('li', { class: 'pill', text: capitalize(t) }))));

  const summary = el('p', { class: 'result__summary', text: summaryText(game) });

  const buttons = isDaily
    ? [
      el('button', { class: 'btn btn--primary', type: 'button', autofocus: true, onClick: actions.share }, 'Share result'),
      el('button', { class: 'btn', type: 'button', onClick: actions.practice }, 'Play practice'),
    ]
    : [
      el('button', { class: 'btn btn--primary', type: 'button', autofocus: true, onClick: actions.newPractice }, 'New Pokémon'),
      el('button', { class: 'btn', type: 'button', onClick: actions.daily },
        dailyFinished ? 'Back to daily' : "Today's daily"),
    ];

  const parts = [
    hero,
    identity,
    summary,
    isDaily && renderStatSummary(stats, today, { compact: true }),
    el('div', { class: 'result__actions' }, buttons),
    el('p', { class: 'next-daily' },
      'Next daily Pokémon in ', el('strong', { class: 'countdown', dataset: { countdown: '' } })),
  ];
  container.replaceChildren(...parts.filter(Boolean));
}
