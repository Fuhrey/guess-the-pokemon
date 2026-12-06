import { DAILY_SEED, DAY_MS, EPOCH_UTC, POKEMON_COUNT } from '../config.js';

/**
 * Day number of a date's LOCAL calendar day, counted from EPOCH_UTC (day 0).
 * Uses only the local year/month/day, so DST shifts never skip or repeat a day.
 * @param {Date} [date=new Date()]
 * @returns {number} Integer, negative before the epoch.
 */
export function getDayNumber(date = new Date()) {
  const localMidnightAsUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((localMidnightAsUtc - EPOCH_UTC) / DAY_MS);
}

/**
 * Puzzle number shown to players (1-based).
 * @param {number} day
 * @returns {number}
 */
export function getPuzzleNumber(day) {
  return day + 1;
}

/**
 * Milliseconds until the next local midnight (23h or 25h worth on DST days).
 * @param {Date} [date=new Date()]
 * @returns {number}
 */
export function msUntilNextDay(date = new Date()) {
  const nextMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return nextMidnight.getTime() - date.getTime();
}

/**
 * mulberry32: tiny, fast, deterministic 32-bit PRNG.
 * @param {number} seed
 * @returns {() => number} Function returning floats in [0, 1).
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fisher–Yates shuffle returning a new array.
 * @template T
 * @param {T[]} items
 * @param {() => number} random Function returning floats in [0, 1).
 * @returns {T[]}
 */
export function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const ALL_IDS = Array.from({ length: POKEMON_COUNT }, (_, i) => i + 1);
const cycleCache = new Map();

function rawCycleOrder(cycle) {
  return shuffle(ALL_IDS, mulberry32(DAILY_SEED + cycle));
}

/**
 * The order of Pokémon ids for one 151-day cycle. Every id appears exactly once,
 * and a cycle never starts with the Pokémon that ended the previous one.
 * @param {number} cycle
 * @returns {readonly number[]}
 */
export function getCycleOrder(cycle) {
  if (!cycleCache.has(cycle)) {
    const order = rawCycleOrder(cycle);
    // Only indices 0 and 1 are ever swapped, so the previous cycle's last id is unaffected.
    const previousLast = rawCycleOrder(cycle - 1).at(-1);
    if (order[0] === previousLast) [order[0], order[1]] = [order[1], order[0]];
    cycleCache.set(cycle, Object.freeze(order));
  }
  return cycleCache.get(cycle);
}

/**
 * The target Pokémon id for a day number.
 * @param {number} day
 * @returns {number} Pokédex id 1..151.
 */
export function getDailyPokemonId(day) {
  const cycle = Math.floor(day / POKEMON_COUNT);
  const index = ((day % POKEMON_COUNT) + POKEMON_COUNT) % POKEMON_COUNT;
  return getCycleOrder(cycle)[index];
}
