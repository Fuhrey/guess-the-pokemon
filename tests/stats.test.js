import { test, assertEqual } from './runner.js';
import { createStats, recordResult, restoreStats, getDisplayStreak, getWinRate } from '../src/game/stats.js';

test('stats: consecutive wins build a streak and distribution', () => {
  let s = createStats();
  s = recordResult(s, 10, true, 3);
  s = recordResult(s, 11, true, 3);
  s = recordResult(s, 12, true, 8);
  assertEqual([s.played, s.wins, s.currentStreak, s.maxStreak], [3, 3, 3, 3]);
  assertEqual(s.dist, [0, 0, 2, 0, 0, 0, 0, 1]);
  assertEqual(s.lastWonDay, 12);
});

test('stats: a gap resets the streak to 1', () => {
  let s = recordResult(recordResult(createStats(), 10, true, 2), 11, true, 2);
  s = recordResult(s, 13, true, 4);
  assertEqual([s.currentStreak, s.maxStreak], [1, 2]);
});

test('stats: a loss resets the streak to 0 and does not touch dist', () => {
  let s = recordResult(createStats(), 10, true, 2);
  s = recordResult(s, 11, false, 8);
  assertEqual([s.played, s.wins, s.currentStreak, s.maxStreak], [2, 1, 0, 1]);
  assertEqual(s.dist, [0, 1, 0, 0, 0, 0, 0, 0]);
  s = recordResult(s, 12, true, 5);
  assertEqual(s.currentStreak, 1);
});

test('stats: recording the same day twice counts once', () => {
  const once = recordResult(createStats(), 10, true, 2);
  assertEqual(recordResult(once, 10, true, 2), once);
  assertEqual(recordResult(once, 10, false, 8), once);
  assertEqual(recordResult(once, 9, true, 1), once, 'older day ignored');
});

test('stats: input is not mutated', () => {
  const s = createStats();
  recordResult(s, 1, true, 1);
  assertEqual(s, createStats());
});

test('stats: display streak expires after a missed day', () => {
  const s = recordResult(createStats(), 10, true, 2);
  assertEqual(getDisplayStreak(s, 10), 1);
  assertEqual(getDisplayStreak(s, 11), 1);
  assertEqual(getDisplayStreak(s, 12), 0);
});

test('stats: restore and win rate', () => {
  assertEqual(restoreStats(null), createStats());
  const r = restoreStats({ played: 3, wins: 2, dist: [1, -1, 'x'], lastWonDay: 4.5 });
  assertEqual(r.dist, [1, 0, 0, 0, 0, 0, 0, 0]);
  assertEqual(r.lastWonDay, null);
  assertEqual(getWinRate(r), 67);
  assertEqual(getWinRate(createStats()), 0);
});
