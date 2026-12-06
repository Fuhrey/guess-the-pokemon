import { GAME_TITLE, MAX_GUESSES } from '../config.js';

/** Emoji square per comparison status. */
export const STATUS_EMOJI = Object.freeze({ correct: '🟩', partial: '🟨', wrong: '⬛' });

/** Marker appended to the header when any hint was used. */
export const HINT_EMOJI = '💡';

/**
 * Spoiler-free share text: header, one row of 7 squares per guess, then the page URL.
 *
 *   Guess the Pokémon #12 4/8 💡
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
 * @param {number} [params.maxGuesses=MAX_GUESSES]
 * @returns {string}
 */
export function buildShareText({ puzzleNumber, rows, won, hintsUsed = false, url = '', maxGuesses = MAX_GUESSES }) {
  const score = won ? rows.length : 'X';
  const header = `${GAME_TITLE} #${puzzleNumber} ${score}/${maxGuesses}${hintsUsed ? ` ${HINT_EMOJI}` : ''}`;
  const grid = rows.map((cells) => cells.map((c) => STATUS_EMOJI[c.status]).join(''));
  return [header, ...grid, url].filter(Boolean).join('\n');
}
