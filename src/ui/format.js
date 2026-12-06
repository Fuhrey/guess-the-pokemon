/**
 * Display formatting for Pokémon attributes and comparison cells.
 * Kept separate from the DOM so wording lives in one place.
 */

/**
 * Column definitions after the Pokémon column, in ATTRIBUTE_KEYS order.
 * On narrow boards the unit moves from the tiles into the header to save space.
 */
export const COLUMNS = Object.freeze([
  { key: 'type1', label: 'Type 1', short: 'Type 1' },
  { key: 'type2', label: 'Type 2', short: 'Type 2' },
  { key: 'stage', label: 'Stage', short: 'Stage' },
  { key: 'color', label: 'Color', short: 'Color' },
  { key: 'height', label: 'Height', short: 'Ht', unit: 'm' },
  { key: 'weight', label: 'Weight', short: 'Wt', unit: 'kg' },
  { key: 'dex', label: 'Dex #', short: 'Dex' },
]);

const COLOR_ABBR = {
  black: 'BLK', blue: 'BLU', brown: 'BRN', gray: 'GRY', green: 'GRN',
  pink: 'PNK', purple: 'PUR', red: 'RED', white: 'WHT', yellow: 'YEL',
};

export const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** 6.9 → "6.9", 210 → "210" (data has at most one decimal). */
const trimNumber = (n) => String(Math.round(n * 10) / 10);

export const formatDex = (id) => `#${String(id).padStart(3, '0')}`;

/**
 * Text for one cell: `long` for roomy screens, `short` for narrow ones (CSS picks).
 * @param {import('../game/compare.js').Cell} cell
 * @returns {{ long: string, short: string, spoken: string }}
 */
export function formatCellValue({ key, value }) {
  switch (key) {
    case 'type1':
    case 'type2': {
      if (value === null) return { long: 'None', short: 'None', spoken: 'none' };
      return { long: capitalize(value), short: value.slice(0, 3).toUpperCase(), spoken: value };
    }
    case 'stage':
      return { long: String(value), short: String(value), spoken: `stage ${value}` };
    case 'color':
      return { long: capitalize(value), short: COLOR_ABBR[value] ?? value, spoken: value };
    case 'height':
      return { long: `${trimNumber(value)} m`, short: trimNumber(value), spoken: `${trimNumber(value)} metres` };
    case 'weight':
      return { long: `${trimNumber(value)} kg`, short: trimNumber(value), spoken: `${trimNumber(value)} kilograms` };
    case 'dex':
      return { long: formatDex(value), short: `#${value}`, spoken: `number ${value}` };
    default:
      return { long: String(value), short: String(value), spoken: String(value) };
  }
}

const ARROWS = { up: '↑', down: '↓' };
const STATUS_MARK = { correct: '✓', partial: '≈', wrong: '' };

/** Non-color cue shown in the tile: ✓, ≈, ↑/↓ or a combination such as "≈↑". */
export function cellMarker({ status, direction }) {
  return `${STATUS_MARK[status]}${direction ? ARROWS[direction] : ''}`;
}

/** Screen-reader description, e.g. "Height 0.6 metres, close, the answer is lower". */
export function describeCell(cell) {
  const column = COLUMNS.find((c) => c.key === cell.key);
  const parts = [`${column.label} ${formatCellValue(cell).spoken}`];
  if (cell.status === 'correct') parts.push('match');
  else if (cell.status === 'partial') parts.push(cell.key.startsWith('type') ? "in the answer's other type slot" : 'close');
  else parts.push('no match');
  if (cell.direction) parts.push(`the answer is ${cell.direction === 'up' ? 'higher' : 'lower'}`);
  return parts.join(', ');
}

/** Milliseconds → "HH:MM:SS". */
export function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}
