import { HINT_THRESHOLDS, MAX_GUESSES, POKEMON_COUNT } from '../config.js';
import { getDailyPokemonId } from './daily.js';

/**
 * Pure game-state reducers. Every function returns a new object and never mutates its input.
 *
 * @typedef {'daily'|'practice'} Mode
 * @typedef {'playing'|'won'|'lost'} GameStatus
 * @typedef {'silhouette'|'genus'} HintId
 * @typedef {object} Game
 * @property {Mode} mode
 * @property {number|null} day        Day number for daily games, null for practice.
 * @property {number} targetId        Pokédex id of the answer.
 * @property {number[]} guesses       Guessed Pokédex ids, oldest first.
 * @property {GameStatus} status
 * @property {HintId[]} hintsUsed     Hints revealed, in the order they were used.
 *
 * @typedef {'finished'|'invalid'|'duplicate'} GuessError
 * @typedef {{ ok: true, game: Game } | { ok: false, error: GuessError, game: Game }} GuessResult
 */

/** Hint ids in unlock order. */
export const HINT_IDS = Object.freeze(Object.keys(HINT_THRESHOLDS));

const isValidId = (id) => Number.isInteger(id) && id >= 1 && id <= POKEMON_COUNT;

/**
 * Maximum guesses for a game (Infinity in practice mode).
 * @param {Game} game
 * @returns {number}
 */
export function getMaxGuesses(game) {
  return game.mode === 'daily' ? MAX_GUESSES : Infinity;
}

function deriveStatus(mode, targetId, guesses) {
  if (guesses.includes(targetId)) return 'won';
  if (mode === 'daily' && guesses.length >= MAX_GUESSES) return 'lost';
  return 'playing';
}

/**
 * New daily game for a day number.
 * @param {number} day
 * @returns {Game}
 */
export function createDailyGame(day) {
  return { mode: 'daily', day, targetId: getDailyPokemonId(day), guesses: [], status: 'playing', hintsUsed: [] };
}

/**
 * New practice game with a random target.
 * @param {{ excludeId?: number|null, random?: () => number }} [options]
 *   excludeId avoids repeating the previous target; random defaults to Math.random.
 * @returns {Game}
 */
export function createPracticeGame({ excludeId = null, random = Math.random } = {}) {
  let targetId;
  do {
    targetId = 1 + Math.floor(random() * POKEMON_COUNT);
  } while (targetId === excludeId);
  return { mode: 'practice', day: null, targetId, guesses: [], status: 'playing', hintsUsed: [] };
}

/**
 * Sanitize saved guesses: valid ids, no duplicates, nothing after the winning guess, capped in daily.
 */
function sanitizeGuesses(mode, targetId, saved) {
  const guesses = [];
  for (const id of Array.isArray(saved) ? saved : []) {
    if (!isValidId(id) || guesses.includes(id)) continue;
    if (mode === 'daily' && guesses.length >= MAX_GUESSES) break;
    guesses.push(id);
    if (id === targetId) break;
  }
  return guesses;
}

function sanitizeHints(saved) {
  return HINT_IDS.filter((hint) => Array.isArray(saved) && saved.includes(hint));
}

/**
 * Restore today's daily game from saved data, or start a fresh one when the saved
 * game is missing, malformed or from another day. The target is always recomputed
 * from the day number and the status from the guesses, so tampered saves can't break the game.
 * @param {unknown} saved  The `daily` object from storage.
 * @param {number} today   Current day number.
 * @returns {Game}
 */
export function restoreDailyGame(saved, today) {
  const fresh = createDailyGame(today);
  if (!saved || typeof saved !== 'object' || saved.day !== today) return fresh;
  const guesses = sanitizeGuesses('daily', fresh.targetId, saved.guesses);
  return {
    ...fresh,
    guesses,
    status: deriveStatus('daily', fresh.targetId, guesses),
    hintsUsed: sanitizeHints(saved.hintsUsed),
  };
}

/**
 * Restore the practice game, or start a new one if the saved data is unusable.
 * @param {unknown} saved  The `practice` object from storage.
 * @param {{ random?: () => number }} [options]
 * @returns {Game}
 */
export function restorePracticeGame(saved, { random = Math.random } = {}) {
  if (!saved || typeof saved !== 'object' || !isValidId(saved.targetId)) {
    return createPracticeGame({ random });
  }
  const guesses = sanitizeGuesses('practice', saved.targetId, saved.guesses);
  return {
    mode: 'practice',
    day: null,
    targetId: saved.targetId,
    guesses,
    status: deriveStatus('practice', saved.targetId, guesses),
    hintsUsed: sanitizeHints(saved.hintsUsed),
  };
}

/**
 * Add a guess. Rejected guesses return the unchanged game with an error code.
 * @param {Game} game
 * @param {number} guessId  Pokédex id of the guessed Pokémon.
 * @returns {GuessResult}
 */
export function applyGuess(game, guessId) {
  if (game.status !== 'playing') return { ok: false, error: 'finished', game };
  if (!isValidId(guessId)) return { ok: false, error: 'invalid', game };
  if (game.guesses.includes(guessId)) return { ok: false, error: 'duplicate', game };
  const guesses = [...game.guesses, guessId];
  return { ok: true, game: { ...game, guesses, status: deriveStatus(game.mode, game.targetId, guesses) } };
}

/**
 * Number of guesses that were not the answer.
 * @param {Game} game
 * @returns {number}
 */
export function countWrongGuesses(game) {
  return game.guesses.filter((id) => id !== game.targetId).length;
}

/**
 * Hints currently unlocked (used or not), in unlock order.
 * @param {Game} game
 * @returns {HintId[]}
 */
export function getUnlockedHints(game) {
  const wrong = countWrongGuesses(game);
  return HINT_IDS.filter((hint) => wrong >= HINT_THRESHOLDS[hint]);
}

/**
 * Wrong guesses still needed to unlock a hint (0 if already unlocked).
 * @param {Game} game
 * @param {HintId} hint
 * @returns {number}
 */
export function guessesUntilHint(game, hint) {
  return Math.max(0, HINT_THRESHOLDS[hint] - countWrongGuesses(game));
}

/**
 * Mark a hint as used. No-op if it is locked or was already used.
 * @param {Game} game
 * @param {HintId} hint
 * @returns {Game}
 */
export function useHint(game, hint) {
  if (!getUnlockedHints(game).includes(hint) || game.hintsUsed.includes(hint)) return game;
  return { ...game, hintsUsed: [...game.hintsUsed, hint] };
}

/**
 * Whether the game is over (won or lost).
 * @param {Game} game
 * @returns {boolean}
 */
export function isFinished(game) {
  return game.status !== 'playing';
}

/**
 * Whether an open page should replace the shown daily game with today's.
 * A game in progress is kept until it finishes, so a player is never cut off mid-guess.
 * @param {Game} game   The daily game currently shown.
 * @param {number} today Current day number.
 * @returns {boolean}
 */
export function shouldRollOver(game, today) {
  return game.day !== today && (isFinished(game) || game.guesses.length === 0);
}

/**
 * Plain JSON shape for storage (ids only).
 * @param {Game} game
 * @returns {{ day: number|null, targetId: number, guesses: number[], status: GameStatus, hintsUsed: HintId[] }}
 */
export function serializeGame(game) {
  const { day, targetId, guesses, status, hintsUsed } = game;
  return { day, targetId, guesses: [...guesses], status, hintsUsed: [...hintsUsed] };
}
