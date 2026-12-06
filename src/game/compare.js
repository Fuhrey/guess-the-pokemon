import { CLOSE_DEX_RANGE, CLOSE_RATIO } from '../config.js';

/**
 * @typedef {'correct'|'partial'|'wrong'} Status
 * @typedef {'up'|'down'|null} Direction  "up" = the target's value is higher.
 * @typedef {{ key: AttributeKey, value: string|number|null, status: Status, direction: Direction }} Cell
 * @typedef {'type1'|'type2'|'stage'|'color'|'height'|'weight'|'dex'} AttributeKey
 */

/** Attribute columns in display order (the Pokémon name/sprite column is not included). */
export const ATTRIBUTE_KEYS = Object.freeze(['type1', 'type2', 'stage', 'color', 'height', 'weight', 'dex']);

/** Tolerance for float rounding (e.g. 0.4 - 0.3 > 0.1 in IEEE 754). */
const EPSILON = 1e-9;

function directionTo(guessValue, targetValue) {
  if (guessValue === targetValue) return null;
  return targetValue > guessValue ? 'up' : 'down';
}

function cell(key, value, status, direction = null) {
  return { key, value, status, direction };
}

/** Type slot: exact slot match, or the guessed type sits in the target's other slot. */
function compareTypeSlot(key, guessTypes, targetTypes, slot) {
  const guess = guessTypes[slot] ?? null;
  const target = targetTypes[slot] ?? null;
  const otherTarget = targetTypes[1 - slot] ?? null;
  if (guess === target) return cell(key, guess, 'correct');
  if (guess !== null && guess === otherTarget) return cell(key, guess, 'partial');
  return cell(key, guess, 'wrong');
}

function compareExact(key, guess, target) {
  return cell(key, guess, guess === target ? 'correct' : 'wrong');
}

function compareNumber(key, guess, target, isClose) {
  if (guess === target) return cell(key, guess, 'correct');
  const status = isClose(Math.abs(guess - target), target) ? 'partial' : 'wrong';
  return cell(key, guess, status, directionTo(guess, target));
}

const withinRatio = (distance, target) => distance <= target * CLOSE_RATIO + EPSILON;
const withinDexRange = (distance) => distance <= CLOSE_DEX_RANGE;

/**
 * Compare a guessed Pokémon with the target, one cell per attribute column.
 * `value` is always the guessed Pokémon's value (type2 is null for mono-types).
 * @param {import('../data/pokemon.js').Pokemon} guess
 * @param {import('../data/pokemon.js').Pokemon} target
 * @returns {Cell[]} 7 cells in ATTRIBUTE_KEYS order.
 */
export function compareGuess(guess, target) {
  return [
    compareTypeSlot('type1', guess.types, target.types, 0),
    compareTypeSlot('type2', guess.types, target.types, 1),
    compareExact('stage', guess.stage, target.stage),
    compareExact('color', guess.color, target.color),
    compareNumber('height', guess.height, target.height, withinRatio),
    compareNumber('weight', guess.weight, target.weight, withinRatio),
    compareNumber('dex', guess.id, target.id, withinDexRange),
  ];
}
