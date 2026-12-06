import { el, sprite, prefersReducedMotion } from './dom.js';
import { COLUMNS, cellMarker, describeCell, formatCellValue } from './format.js';

/**
 * The guess board: a sticky column header plus one row of 8 tiles per guess,
 * newest guess on top so the latest result sits right under the input.
 */

const STAGGER_MS = 110;
const FLIP_MS = 450;

/** How long a freshly added row takes to finish revealing (0 with reduced motion). */
export function revealDuration() {
  return prefersReducedMotion() ? 0 : COLUMNS.length * STAGGER_MS + FLIP_MS;
}

function headerRow() {
  const label = (long, short, unit) =>
    el('div', { class: 'board__label', role: 'columnheader' },
      el('span', { class: 'only-wide', text: long }),
      el('span', { class: 'only-narrow', 'aria-hidden': 'true' },
        short, unit && el('span', { class: 'board__unit', text: ` ${unit}` })));
  return el('div', { class: 'board__head', role: 'row' },
    label('Pokémon', 'Mon'),
    COLUMNS.map((c) => label(c.label, c.short, c.unit)));
}

function attributeTile(cell, index) {
  const text = formatCellValue(cell);
  const marker = cellMarker(cell);
  return el('div', {
    class: `tile tile--${cell.status}`,
    role: 'cell',
    dataset: { key: cell.key },
    style: { '--i': String(index) },
  },
  el('span', { class: 'visually-hidden', text: describeCell(cell) }),
  el('span', { class: 'tile__value', 'aria-hidden': 'true' },
    cell.key === 'color' && el('i', { class: `swatch swatch--${cell.value}` }),
    el('span', { class: 'only-wide', text: text.long }),
    el('span', { class: 'only-narrow', text: text.short })),
  marker && el('span', { class: 'tile__mark', 'aria-hidden': 'true', text: marker }));
}

/**
 * One guess row.
 * @param {import('../data/pokemon.js').Pokemon} pokemon  The guessed Pokémon.
 * @param {import('../game/compare.js').Cell[]} cells     compareGuess() result.
 * @param {{ animate?: boolean, isWin?: boolean }} [options]
 */
export function createGuessRow(pokemon, cells, { animate = false, isWin = false } = {}) {
  const classes = ['row', animate && 'row--reveal', isWin && 'row--win'].filter(Boolean).join(' ');
  return el('div', { class: classes, role: 'row' },
    el('div', { class: 'tile tile--mon', role: 'cell', title: pokemon.name, style: { '--i': '0' } },
      sprite(pokemon.id, { className: 'tile__sprite', size: 48 }),
      el('span', { class: 'tile__name', text: pokemon.name })),
    cells.map((cell, i) => attributeTile(cell, i + 1)));
}

/**
 * Render the board.
 * @param {HTMLElement} root
 * @param {{ pokemon: object, cells: object[], isWin: boolean }[]} rows  Oldest first (game order).
 * @param {{ animateLatest?: boolean, emptyText?: string }} [options]
 */
export function renderBoard(root, rows, { animateLatest = false, emptyText = '' } = {}) {
  const body = rows
    .map((row, i) => createGuessRow(row.pokemon, row.cells, {
      isWin: row.isWin,
      animate: animateLatest && i === rows.length - 1,
    }))
    .reverse();
  root.replaceChildren(
    headerRow(),
    ...(body.length ? body : [el('div', { class: 'board__empty', role: 'row' }, el('span', { role: 'cell', text: emptyText }))]),
  );
}
