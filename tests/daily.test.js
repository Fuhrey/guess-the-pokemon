import { test, assert, assertEqual } from './runner.js';
import { getDayNumber, getDailyPokemonId, getPuzzleNumber, msUntilNextDay, getCycleOrder } from '../src/game/daily.js';

const HOUR = 3_600_000;

test('daily: epoch date is day 0, puzzle #1', () => {
  assertEqual(getDayNumber(new Date(2026, 11, 1, 0, 0)), 0);
  assertEqual(getDayNumber(new Date(2026, 11, 1, 23, 59)), 0);
  assertEqual(getDayNumber(new Date(2026, 11, 2, 0, 0)), 1);
  assertEqual(getDayNumber(new Date(2026, 10, 30, 12)), -1);
  assertEqual(getPuzzleNumber(0), 1);
});

test('daily: no repeats within the 151 consecutive days of a cycle', () => {
  // Each cycle (days 151k..151k+150) is reshuffled, so only cycle-aligned windows are repeat-free.
  for (const start of [0, 151, 302, 151 * 20]) {
    const ids = new Set();
    for (let d = start; d < start + 151; d++) ids.add(getDailyPokemonId(d));
    assert(ids.size === 151, `window starting ${start} only has ${ids.size} unique`);
  }
});

test('daily: each cycle is a permutation of 1..151', () => {
  for (const cycle of [0, 1, 2, 10]) {
    assertEqual([...getCycleOrder(cycle)].sort((a, b) => a - b), Array.from({ length: 151 }, (_, i) => i + 1));
  }
});

test('daily: cycle boundary never repeats the previous day', () => {
  for (let cycle = 1; cycle <= 200; cycle++) {
    const boundary = cycle * 151;
    assert(getDailyPokemonId(boundary) !== getDailyPokemonId(boundary - 1), `repeat at day ${boundary}`);
  }
});

test('daily: deterministic and not in Pokédex order', () => {
  const first = Array.from({ length: 30 }, (_, d) => getDailyPokemonId(d));
  const again = Array.from({ length: 30 }, (_, d) => getDailyPokemonId(d));
  assertEqual(first, again);
  assert(first.some((id, i) => i > 0 && Math.abs(id - first[i - 1]) > 1), 'order looks sequential');
});

test('daily: consecutive day numbers across DST changes (2027-03-28, 2027-10-31)', () => {
  for (const [y, m, d] of [[2027, 2, 28], [2027, 9, 31]]) {
    const before = getDayNumber(new Date(y, m, d - 1, 12));
    assertEqual(getDayNumber(new Date(y, m, d, 0, 30)), before + 1, 'early on DST day');
    assertEqual(getDayNumber(new Date(y, m, d, 23, 30)), before + 1, 'late on DST day');
    assertEqual(getDayNumber(new Date(y, m, d + 1, 0, 30)), before + 2, 'day after');
  }
});

test('daily: msUntilNextDay counts to local midnight', () => {
  assertEqual(msUntilNextDay(new Date(2027, 0, 10, 23, 0)), HOUR);
  assertEqual(msUntilNextDay(new Date(2027, 0, 10, 12, 0)), 12 * HOUR);
});

test('daily: DST day lengths in Europe/Amsterdam (23h and 25h)', () => {
  if (Intl.DateTimeFormat().resolvedOptions().timeZone !== 'Europe/Amsterdam') return; // only meaningful there
  assertEqual(msUntilNextDay(new Date(2027, 2, 28, 0, 0)), 23 * HOUR);
  assertEqual(msUntilNextDay(new Date(2027, 9, 31, 0, 0)), 25 * HOUR);
});
