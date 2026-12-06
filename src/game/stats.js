import { MAX_GUESSES } from '../config.js';

/**
 * @typedef {object} Stats
 * @property {number} played
 * @property {number} wins
 * @property {number} currentStreak       Consecutive daily wins as of lastWonDay.
 * @property {number} maxStreak
 * @property {number[]} dist              dist[i] = wins in i + 1 guesses (length MAX_GUESSES).
 * @property {number|null} lastCompletedDay
 * @property {number|null} lastWonDay
 */

/**
 * Empty stats.
 * @returns {Stats}
 */
export function createStats() {
  return {
    played: 0,
    wins: 0,
    currentStreak: 0,
    maxStreak: 0,
    dist: Array(MAX_GUESSES).fill(0),
    lastCompletedDay: null,
    lastWonDay: null,
  };
}

const count = (value) => (Number.isInteger(value) && value >= 0 ? value : 0);
const dayOrNull = (value) => (Number.isInteger(value) ? value : null);

/**
 * Merge saved stats over defaults, dropping malformed fields.
 * @param {unknown} saved
 * @returns {Stats}
 */
export function restoreStats(saved) {
  const base = createStats();
  if (!saved || typeof saved !== 'object') return base;
  return {
    played: count(saved.played),
    wins: count(saved.wins),
    currentStreak: count(saved.currentStreak),
    maxStreak: count(saved.maxStreak),
    dist: base.dist.map((_, i) => count(Array.isArray(saved.dist) ? saved.dist[i] : 0)),
    lastCompletedDay: dayOrNull(saved.lastCompletedDay),
    lastWonDay: dayOrNull(saved.lastWonDay),
  };
}

/**
 * Record a finished daily game. Each day counts at most once: results for a day
 * at or before lastCompletedDay return the stats unchanged.
 * A win continues the streak only if the previous win was the day before; a loss resets it.
 * @param {Stats} stats
 * @param {number} day         Day number of the finished game (not necessarily today).
 * @param {boolean} won
 * @param {number} guessCount  Guesses used (1..MAX_GUESSES).
 * @returns {Stats}
 */
export function recordResult(stats, day, won, guessCount) {
  if (stats.lastCompletedDay !== null && day <= stats.lastCompletedDay) return stats;
  const next = { ...stats, dist: [...stats.dist], played: stats.played + 1, lastCompletedDay: day };
  if (!won) return { ...next, currentStreak: 0 };
  const currentStreak = stats.lastWonDay === day - 1 ? stats.currentStreak + 1 : 1;
  const slot = Math.min(Math.max(guessCount, 1), MAX_GUESSES) - 1;
  next.dist[slot] += 1;
  return {
    ...next,
    wins: stats.wins + 1,
    currentStreak,
    maxStreak: Math.max(stats.maxStreak, currentStreak),
    lastWonDay: day,
  };
}

/**
 * Streak to display today: a streak is broken once a full day passes without a win.
 * @param {Stats} stats
 * @param {number} today
 * @returns {number}
 */
export function getDisplayStreak(stats, today) {
  return stats.lastWonDay !== null && stats.lastWonDay >= today - 1 ? stats.currentStreak : 0;
}

/**
 * Win percentage, rounded to a whole number (0 when nothing is played).
 * @param {Stats} stats
 * @returns {number}
 */
export function getWinRate(stats) {
  return stats.played === 0 ? 0 : Math.round((stats.wins / stats.played) * 100);
}
