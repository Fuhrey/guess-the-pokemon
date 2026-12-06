import { test, assertEqual } from './runner.js';
import { buildShareText } from '../src/game/share.js';

const row = (...statuses) => statuses.map((status) => ({ status }));
const W = 'wrong', P = 'partial', C = 'correct';

test('share: win with hints', () => {
  const text = buildShareText({
    puzzleNumber: 12,
    rows: [row(C, P, W, W, C, P, W), row(C, C, C, C, C, C, C)],
    won: true,
    hintsUsed: true,
    url: 'https://example.com/gtp/',
  });
  assertEqual(text, 'Guess the Pokémon #12 2/8 💡\n🟩🟨⬛⬛🟩🟨⬛\n🟩🟩🟩🟩🟩🟩🟩\nhttps://example.com/gtp/');
});

test('share: loss shows X/8 and no hint marker', () => {
  const rows = Array.from({ length: 8 }, () => row(W, W, W, W, W, W, W));
  const lines = buildShareText({ puzzleNumber: 1, rows, won: false, url: 'u' }).split('\n');
  assertEqual(lines[0], 'Guess the Pokémon #1 X/8');
  assertEqual(lines.length, 10);
  assertEqual(lines[9], 'u');
});

test('share: url omitted when empty', () => {
  assertEqual(buildShareText({ puzzleNumber: 3, rows: [row(C, C, C, C, C, C, C)], won: true }),
    'Guess the Pokémon #3 1/8\n🟩🟩🟩🟩🟩🟩🟩');
});

test('share: hard mode header shows /6 Hard and never a hint marker', () => {
  const rows = [row(W, W, W, W, W, W, W), row(C, P, W, W, C, P, W), row(W, W, P, W, W, W, W), row(C, C, C, C, C, C, C)];
  const win = buildShareText({ puzzleNumber: 7, rows, won: true, hard: true, maxGuesses: 6, hintsUsed: true });
  assertEqual(win.split('\n')[0], 'Guess the Pokémon #7 4/6 Hard');
  const lossRows = Array.from({ length: 6 }, () => row(W, W, W, W, W, W, W));
  const loss = buildShareText({ puzzleNumber: 7, rows: lossRows, won: false, hard: true, maxGuesses: 6 });
  assertEqual(loss.split('\n')[0], 'Guess the Pokémon #7 X/6 Hard');
  assertEqual(loss.split('\n').length, 7);
});
