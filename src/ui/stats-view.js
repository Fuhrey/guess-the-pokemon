import { getDisplayStreak, getWinRate } from '../game/stats.js';
import { el } from './dom.js';

const statBox = (value, label) =>
  el('div', { class: 'stat' },
    el('span', { class: 'stat__value', text: String(value) }),
    el('span', { class: 'stat__label', text: label }));

/** Played / Win % / Streak boxes. */
export function renderStatSummary(stats, today, { compact = false } = {}) {
  const boxes = [
    statBox(stats.played, 'Played'),
    statBox(getWinRate(stats), 'Win %'),
    statBox(getDisplayStreak(stats, today), 'Streak'),
  ];
  if (!compact) boxes.push(statBox(stats.maxStreak, 'Best streak'));
  return el('div', { class: `stats${compact ? ' stats--compact' : ''}` }, boxes);
}

/**
 * Guess distribution as horizontal bars.
 * @param {number[]} dist
 * @param {number} highlightIndex  Bar of today's win, or -1.
 */
export function renderDistribution(dist, highlightIndex = -1) {
  const max = Math.max(1, ...dist);
  return el('ol', { class: 'dist', 'aria-label': 'Guess distribution' },
    dist.map((count, i) =>
      el('li', { class: `dist__row${i === highlightIndex ? ' dist__row--today' : ''}` },
        el('span', { class: 'dist__guess', text: String(i + 1) }),
        el('span', { class: 'dist__track' },
          el('span', {
            class: 'dist__bar',
            style: { '--w': `${Math.max(8, (count / max) * 100)}%` },
            'aria-label': `${count} ${count === 1 ? 'win' : 'wins'} in ${i + 1}`,
          }, el('span', { text: String(count) }))))));
}

/**
 * Fill the stats dialog body.
 * @param {HTMLElement} container
 * @param {{ stats: object, today: number, highlightIndex: number, countdown: boolean }} data
 */
export function renderStatsDialog(container, { stats, today, highlightIndex, countdown }) {
  const parts = [
    renderStatSummary(stats, today),
    el('h3', { class: 'dialog__subhead', text: 'Guess distribution' }),
    stats.wins
      ? renderDistribution(stats.dist, highlightIndex)
      : el('p', { class: 'muted', text: 'Win a daily puzzle to start your distribution.' }),
    countdown && el('p', { class: 'next-daily' },
      'Next Pokémon in ', el('strong', { class: 'countdown', dataset: { countdown: '' } })),
  ];
  container.replaceChildren(...parts.filter(Boolean));
}
