/**
 * Game-wide constants. Changing EPOCH or DAILY_SEED after launch changes
 * every daily puzzle, so treat them as frozen once the game is live.
 */

/** Display title, also used as the share-text header. */
export const GAME_TITLE = 'Guess the Pokémon';

/** Number of Pokémon in the pool (Gen 1, Pokédex ids 1..151). */
export const POKEMON_COUNT = 151;

/** UTC timestamp of day 0 (2026-12-01). Puzzle #1 is played on this date. */
export const EPOCH_UTC = Date.UTC(2026, 11, 1);

/** Milliseconds in a calendar day without DST shifts. */
export const DAY_MS = 86_400_000;

/** Base seed for the daily order shuffle. Never change after launch. */
export const DAILY_SEED = 0x6b7a1151;

/** Guesses allowed in daily mode. Practice mode is unlimited. */
export const MAX_GUESSES = 8;

/** Guesses allowed in a hard-mode daily (no hints either). */
export const HARD_MAX_GUESSES = 6;

/**
 * Wrong guesses needed before each hint unlocks. Key order is the unlock (and display) order.
 * The silhouette nearly gives the answer away, so it is a last-guess lifeline.
 */
export const HINT_THRESHOLDS = Object.freeze({ genus: 5, silhouette: 7 });

/** Relative distance to the target (0.25 = 25%) that still counts as "close" for height/weight. */
export const CLOSE_RATIO = 0.25;

/** Pokédex-number distance that still counts as "close". */
export const CLOSE_DEX_RANGE = 10;

/** Maximum number of suggestions returned by the search. */
export const SEARCH_LIMIT = 8;

/** localStorage key; bump the version when the saved shape changes incompatibly. */
export const STORAGE_KEY = 'gtp:v1';
