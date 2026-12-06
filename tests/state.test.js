import { test, assert, assertEqual } from './runner.js';
import {
  createDailyGame, createPracticeGame, restoreDailyGame, restorePracticeGame, applyGuess,
  useHint, getUnlockedHints, guessesUntilHint, shouldRollOver, serializeGame, isFinished,
} from '../src/game/state.js';
import { getDailyPokemonId } from '../src/game/daily.js';

const wrongIds = (game, n) =>
  Array.from({ length: 151 }, (_, i) => i + 1).filter((id) => id !== game.targetId).slice(0, n);

function play(game, ids) {
  return ids.reduce((g, id) => applyGuess(g, id).game, game);
}

test('state: daily game targets the daily Pokémon', () => {
  const game = createDailyGame(42);
  assertEqual(game.targetId, getDailyPokemonId(42));
  assertEqual(game.status, 'playing');
});

test('state: win, duplicate, invalid and finished guesses', () => {
  const game = createDailyGame(3);
  const [wrong] = wrongIds(game, 1);
  const first = applyGuess(game, wrong);
  assert(first.ok);
  assertEqual(game.guesses, [], 'input not mutated');
  assertEqual(applyGuess(first.game, wrong).error, 'duplicate');
  assertEqual(applyGuess(first.game, 999).error, 'invalid');
  const won = applyGuess(first.game, game.targetId).game;
  assertEqual(won.status, 'won');
  assertEqual(applyGuess(won, wrongIds(game, 2)[1]).error, 'finished');
});

test('state: daily loses after 8 wrong guesses; practice is unlimited', () => {
  const daily = play(createDailyGame(5), wrongIds(createDailyGame(5), 8));
  assertEqual(daily.status, 'lost');
  assert(isFinished(daily));
  const practice = createPracticeGame({ random: () => 0.5 });
  assertEqual(play(practice, wrongIds(practice, 20)).status, 'playing');
});

test('state: practice target avoids excludeId', () => {
  let calls = 0;
  const random = () => (calls++ === 0 ? 0 : 0.5); // first pick would be id 1
  assert(createPracticeGame({ excludeId: 1, random }).targetId !== 1);
});

test('state: hints unlock after 4 and 6 wrong guesses', () => {
  const base = createDailyGame(7);
  const after3 = play(base, wrongIds(base, 3));
  assertEqual(getUnlockedHints(after3), []);
  assertEqual(useHint(after3, 'silhouette'), after3, 'locked hint is a no-op');
  assertEqual(guessesUntilHint(after3, 'silhouette'), 1);
  const after4 = play(base, wrongIds(base, 4));
  assertEqual(getUnlockedHints(after4), ['silhouette']);
  const after6 = play(base, wrongIds(base, 6));
  assertEqual(getUnlockedHints(after6), ['silhouette', 'genus']);
  const used = useHint(useHint(after6, 'genus'), 'genus');
  assertEqual(used.hintsUsed, ['genus']);
});

test('state: restore keeps same-day progress and recomputes status', () => {
  const game = play(createDailyGame(10), [1, 2, 3].filter((id) => id !== getDailyPokemonId(10)));
  const restored = restoreDailyGame({ ...serializeGame(game), status: 'won', targetId: 999 }, 10);
  assertEqual(restored.guesses, game.guesses);
  assertEqual(restored.status, 'playing');
  assertEqual(restored.targetId, getDailyPokemonId(10));
});

test('state: restore resets on date mismatch or garbage', () => {
  const saved = serializeGame(play(createDailyGame(10), [getDailyPokemonId(10)]));
  assertEqual(restoreDailyGame(saved, 11), createDailyGame(11));
  assertEqual(restoreDailyGame(null, 11), createDailyGame(11));
  assertEqual(restoreDailyGame({ day: 11, guesses: 'x', hintsUsed: 5 }, 11), createDailyGame(11));
});

test('state: restore sanitizes guesses (dupes, bad ids, cap)', () => {
  const target = getDailyPokemonId(20);
  const others = Array.from({ length: 151 }, (_, i) => i + 1).filter((id) => id !== target);
  const restored = restoreDailyGame({ day: 20, guesses: [others[0], others[0], 0, 'a', ...others.slice(1, 12)] }, 20);
  assertEqual(restored.guesses.length, 8);
  assertEqual(restored.status, 'lost');
});

test('state: practice restore keeps target or creates a new game', () => {
  const restored = restorePracticeGame({ targetId: 25, guesses: [1, 25], hintsUsed: [] });
  assertEqual(restored.status, 'won');
  assertEqual(restored.mode, 'practice');
  const fresh = restorePracticeGame({ targetId: 0 }, { random: () => 0 });
  assertEqual(fresh.targetId, 1);
});

test('state: rollover only when finished or not started', () => {
  const unstarted = createDailyGame(1);
  assert(shouldRollOver(unstarted, 2));
  assert(!shouldRollOver(unstarted, 1));
  const inProgress = play(unstarted, wrongIds(unstarted, 1));
  assert(!shouldRollOver(inProgress, 2));
  assert(shouldRollOver(applyGuess(inProgress, unstarted.targetId).game, 2));
});
