import { HARD_MAX_GUESSES, HINT_THRESHOLDS, MAX_GUESSES, POKEMON_COUNT } from '../config.js';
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
 * @property {boolean} hard           Hard mode: fewer daily guesses and no hints. Fixed once the game has a guess.
 *
 * @typedef {object} Settings
 * @property {boolean} hard           Hard mode for new daily games.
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
  return maxGuessesFor(game.mode, game.hard);
}

function maxGuessesFor(mode, hard) {
  if (mode !== 'daily') return Infinity;
  return hard ? HARD_MAX_GUESSES : MAX_GUESSES;
}

function deriveStatus(game, guesses) {
  if (guesses.includes(game.targetId)) return 'won';
  if (guesses.length >= getMaxGuesses(game)) return 'lost';
  return 'playing';
}

/**
 * New daily game for a day number.
 * @param {number} day
 * @param {{ hard?: boolean }} [options]
 * @returns {Game}
 */
export function createDailyGame(day, { hard = false } = {}) {
  return { mode: 'daily', day, targetId: getDailyPokemonId(day), guesses: [], status: 'playing', hintsUsed: [], hard: hard === true };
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
  return { mode: 'practice', day: null, targetId, guesses: [], status: 'playing', hintsUsed: [], hard: false };
}

/**
 * Sanitize saved guesses: valid ids, no duplicates, nothing after the winning guess, capped in daily.
 */
function sanitizeGuesses(maxGuesses, targetId, saved) {
  const guesses = [];
  for (const id of Array.isArray(saved) ? saved : []) {
    if (!isValidId(id) || guesses.includes(id)) continue;
    if (guesses.length >= maxGuesses) break;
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
 * A started game keeps the difficulty it was saved with (saves without `hard` are normal games);
 * a game without guesses follows the current setting.
 * @param {unknown} saved  The `daily` object from storage.
 * @param {number} today   Current day number.
 * @param {{ hard?: boolean }} [settings]  Current settings (see restoreSettings).
 * @returns {Game}
 */
export function restoreDailyGame(saved, today, { hard = false } = {}) {
  const fresh = createDailyGame(today, { hard });
  if (!saved || typeof saved !== 'object' || saved.day !== today) return fresh;
  const savedHard = saved.hard === true;
  const guesses = sanitizeGuesses(maxGuessesFor('daily', savedHard), fresh.targetId, saved.guesses);
  if (guesses.length === 0) return fresh;
  const game = { ...fresh, guesses, hard: savedHard };
  return {
    ...game,
    status: deriveStatus(game, guesses),
    hintsUsed: savedHard ? [] : sanitizeHints(saved.hintsUsed).filter((hint) => getUnlockedHints(game).includes(hint)),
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
  const guesses = sanitizeGuesses(Infinity, saved.targetId, saved.guesses);
  const game = { mode: 'practice', day: null, targetId: saved.targetId, guesses, hard: false };
  return {
    ...game,
    status: deriveStatus(game, guesses),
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
  return { ok: true, game: { ...game, guesses, status: deriveStatus(game, guesses) } };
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
 * Whether the game offers hints at all (not in hard mode).
 * @param {Game} game
 * @returns {boolean}
 */
export function hintsAllowed(game) {
  return game.hard !== true;
}

/**
 * Hints currently unlocked (used or not), in unlock order. Always empty in hard mode.
 * @param {Game} game
 * @returns {HintId[]}
 */
export function getUnlockedHints(game) {
  if (!hintsAllowed(game)) return [];
  const wrong = countWrongGuesses(game);
  return HINT_IDS.filter((hint) => wrong >= HINT_THRESHOLDS[hint]);
}

/**
 * Wrong guesses still needed to unlock a hint (0 if already unlocked, Infinity in hard mode).
 * @param {Game} game
 * @param {HintId} hint
 * @returns {number}
 */
export function guessesUntilHint(game, hint) {
  if (!hintsAllowed(game)) return Infinity;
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
 * Whether the hard-mode setting may be changed now: only before the first guess of the
 * daily or after it is finished (then it applies from the next daily).
 * @param {Game} daily  The current daily game.
 * @returns {boolean}
 */
export function canChangeHard(daily) {
  return daily.guesses.length === 0 || isFinished(daily);
}

/**
 * Apply a new hard-mode setting to the daily game. Only a game without guesses changes;
 * a started or finished game keeps the difficulty it was played on.
 * @param {Game} daily
 * @param {boolean} hard
 * @returns {Game}
 */
export function applyHardSetting(daily, hard) {
  if (daily.mode !== 'daily' || daily.guesses.length > 0 || daily.hard === hard) return daily;
  return { ...daily, hard, hintsUsed: [] };
}

/**
 * Settings from storage, with defaults for missing or malformed values (older saves have none).
 * @param {unknown} saved  The `settings` object from storage.
 * @returns {Settings}
 */
export function restoreSettings(saved) {
  return { hard: Boolean(saved && typeof saved === 'object' && saved.hard === true) };
}

/**
 * Plain JSON shape for storage (ids only).
 * @param {Game} game
 * @returns {{ day: number|null, targetId: number, guesses: number[], status: GameStatus, hintsUsed: HintId[], hard: boolean }}
 */
export function serializeGame(game) {
  const { day, targetId, guesses, status, hintsUsed, hard } = game;
  return { day, targetId, guesses: [...guesses], status, hintsUsed: [...hintsUsed], hard: hard === true };
}
