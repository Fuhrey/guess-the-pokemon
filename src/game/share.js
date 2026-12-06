import { GAME_TITLE, MAX_GUESSES } from '../config.js';

/** Emoji square per comparison status. */
export const STATUS_EMOJI = Object.freeze({ correct: '🟩', partial: '🟨', wrong: '⬛' });

/** Marker appended to the header when any hint was used. */
export const HINT_EMOJI = '💡';

/** Label appended to the header for hard-mode games. */
export const HARD_LABEL = 'Hard';

/**
 * Spoiler-free share text: header, one row of 7 squares per guess, then the page URL.
 *
 *   Guess the Pokémon #12 4/8 💡      (hard mode: "Guess the Pokémon #12 4/6 Hard", never a 💡)
 *   🟩🟨⬛⬛🟩🟨⬛
 *   ...
 *   https://example.com/guess-the-pokemon/
 *
 * @param {object} params
 * @param {number} params.puzzleNumber  getPuzzleNumber(day).
 * @param {import('./compare.js').Cell[][]} params.rows  compareGuess() result per guess, oldest first.
 * @param {boolean} params.won
 * @param {boolean} [params.hintsUsed=false]
 * @param {string} [params.url='']       Omitted from the text when empty.
 * @param {number} [params.maxGuesses=MAX_GUESSES]  getMaxGuesses(game).
 * @param {boolean} [params.hard=false]
 * @returns {string}
 */
export function buildShareText({ puzzleNumber, rows, won, hintsUsed = false, url = '', maxGuesses = MAX_GUESSES, hard = false }) {
  const score = won ? rows.length : 'X';
  const marker = hard ? ` ${HARD_LABEL}` : hintsUsed ? ` ${HINT_EMOJI}` : '';
  const header = `${GAME_TITLE} #${puzzleNumber} ${score}/${maxGuesses}${marker}`;
  const grid = rows.map((cells) => cells.map((c) => STATUS_EMOJI[c.status]).join(''));
  return [header, ...grid, url].filter(Boolean).join('\n');
}
