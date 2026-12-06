import { test, assert, assertEqual } from './runner.js';
import {
  createDailyGame, createPracticeGame, restoreDailyGame, restorePracticeGame, applyGuess,
  useHint, getUnlockedHints, guessesUntilHint, shouldRollOver, serializeGame, isFinished,
  getMaxGuesses, hintsAllowed, canChangeHard, applyHardSetting, restoreSettings, HINT_IDS,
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

test('state: category unlocks after 5 wrong guesses, silhouette after 7', () => {
  assertEqual(HINT_IDS, ['genus', 'silhouette'], 'category comes first');
  const base = createDailyGame(7);
  const after4 = play(base, wrongIds(base, 4));
  assertEqual(getUnlockedHints(after4), []);
  assertEqual(useHint(after4, 'genus'), after4, 'locked hint is a no-op');
  assertEqual(guessesUntilHint(after4, 'genus'), 1);
  assertEqual(guessesUntilHint(after4, 'silhouette'), 3);
  const after5 = play(base, wrongIds(base, 5));
  assertEqual(getUnlockedHints(after5), ['genus']);
  assertEqual(useHint(after5, 'silhouette'), after5, 'silhouette still locked');
  const after7 = play(base, wrongIds(base, 7));
  assertEqual(after7.status, 'playing', 'silhouette is a last-guess lifeline');
  assertEqual(getUnlockedHints(after7), ['genus', 'silhouette']);
  const used = useHint(useHint(after7, 'genus'), 'genus');
  assertEqual(used.hintsUsed, ['genus']);
});

test('state: hard daily allows 6 guesses; practice and normal daily unchanged', () => {
  const hard = createDailyGame(5, { hard: true });
  assertEqual(hard.hard, true);
  assertEqual(getMaxGuesses(hard), 6);
  assertEqual(getMaxGuesses(createDailyGame(5)), 8);
  assertEqual(getMaxGuesses(createPracticeGame({ random: () => 0.5 })), Infinity);
  const after5 = play(hard, wrongIds(hard, 5));
  assertEqual(after5.status, 'playing');
  const lost = play(hard, wrongIds(hard, 6));
  assertEqual(lost.status, 'lost');
  assertEqual(applyGuess(lost, hard.targetId).error, 'finished');
  assertEqual(applyGuess(after5, hard.targetId).game.status, 'won');
});

test('state: hints are blocked on hard', () => {
  const hard = createDailyGame(9, { hard: true });
  assert(!hintsAllowed(hard));
  assert(hintsAllowed(createDailyGame(9)));
  const after5 = play(hard, wrongIds(hard, 5));
  assertEqual(getUnlockedHints(after5), []);
  assertEqual(guessesUntilHint(after5, 'genus'), Infinity);
  assertEqual(useHint(after5, 'genus'), after5);
});

test('state: hard toggle only before the first guess or after the game', () => {
  const fresh = createDailyGame(12);
  assert(canChangeHard(fresh));
  const switched = applyHardSetting(fresh, true);
  assertEqual(switched.hard, true);
  assertEqual(fresh.hard, false, 'input not mutated');
  const started = play(switched, wrongIds(switched, 1));
  assert(!canChangeHard(started));
  assertEqual(applyHardSetting(started, false), started, 'started game keeps its difficulty');
  const finished = applyGuess(started, started.targetId).game;
  assert(canChangeHard(finished));
  assertEqual(applyHardSetting(finished, false).hard, true, 'finished game keeps its record');
});

test('state: hard flag survives save/restore; old saves are normal games', () => {
  const hard = play(createDailyGame(14, { hard: true }), wrongIds(createDailyGame(14), 2));
  const saved = serializeGame(hard);
  assertEqual(saved.hard, true);
  const restored = restoreDailyGame(saved, 14, { hard: false });
  assertEqual(restored.hard, true, 'started game keeps hard even if the setting is off');
  assertEqual(getMaxGuesses(restored), 6);
  const { hard: _omit, ...oldSave } = serializeGame(play(createDailyGame(14), wrongIds(createDailyGame(14), 7)));
  const old = restoreDailyGame(oldSave, 14, { hard: true });
  assertEqual(old.hard, false, 'v1 save without hard flag stays normal');
  assertEqual(old.status, 'playing', '7 guesses is not a loss in a normal game');
  const oldHints = restoreDailyGame({ ...oldSave, guesses: oldSave.guesses.slice(0, 5), hintsUsed: ['silhouette', 'genus'] }, 14);
  assertEqual(oldHints.hintsUsed, ['genus'], 'old silhouette before the new threshold is dropped');
  const unstarted = restoreDailyGame({ day: 14, guesses: [] }, 14, { hard: true });
  assertEqual(unstarted.hard, true, 'unstarted game follows the setting');
  assertEqual(restoreDailyGame(null, 15, { hard: true }).hard, true, 'new day follows the setting');
  const capped = restoreDailyGame({ ...saved, guesses: wrongIds(hard, 9) }, 14);
  assertEqual(capped.guesses.length, 6);
  assertEqual(capped.status, 'lost');
});

test('state: settings restore defaults for old or malformed saves', () => {
  assertEqual(restoreSettings(undefined), { hard: false });
  assertEqual(restoreSettings({ hard: 'yes' }), { hard: false });
  assertEqual(restoreSettings({ hard: true }), { hard: true });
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
