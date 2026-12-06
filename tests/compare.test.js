import { test, assertEqual } from './runner.js';
import { compareGuess, ATTRIBUTE_KEYS } from '../src/game/compare.js';

const mon = (overrides = {}) => ({
  id: 50, name: 'Test', slug: 'test', types: ['water'], stage: 1, color: 'blue',
  height: 1, weight: 10, genus: 'Test', ...overrides,
});
const statuses = (cells) => cells.map((c) => c.status);
const cellFor = (cells, key) => cells.find((c) => c.key === key);

test('compare: identical Pokémon is all correct with no arrows', () => {
  const cells = compareGuess(mon(), mon());
  assertEqual(cells.map((c) => c.key), ATTRIBUTE_KEYS);
  assertEqual(statuses(cells), Array(7).fill('correct'));
  assertEqual(cells.map((c) => c.direction), Array(7).fill(null));
});

test('compare: swapped types are both partial', () => {
  const cells = compareGuess(mon({ types: ['grass', 'poison'] }), mon({ types: ['poison', 'grass'] }));
  assertEqual(statuses(cells).slice(0, 2), ['partial', 'partial']);
});

test('compare: None vs None type 2 is correct, value null', () => {
  const cell = cellFor(compareGuess(mon({ types: ['fire'] }), mon({ types: ['water'] })), 'type2');
  assertEqual(cell.status, 'correct');
  assertEqual(cell.value, null);
});

test('compare: mono type matching target slot 2 is partial; None vs type is wrong', () => {
  const cells = compareGuess(mon({ types: ['grass'] }), mon({ types: ['poison', 'grass'] }));
  assertEqual(statuses(cells).slice(0, 2), ['partial', 'wrong']);
  const reverse = compareGuess(mon({ types: ['poison', 'grass'] }), mon({ types: ['grass'] }));
  assertEqual(statuses(reverse).slice(0, 2), ['wrong', 'partial']);
});

test('compare: same slot match beats other slot', () => {
  const cells = compareGuess(mon({ types: ['normal', 'flying'] }), mon({ types: ['normal', 'fairy'] }));
  assertEqual(statuses(cells).slice(0, 2), ['correct', 'wrong']);
});

test('compare: stage and color are exact only, without arrows', () => {
  const cells = compareGuess(mon({ stage: 2, color: 'red' }), mon({ stage: 3, color: 'blue' }));
  assertEqual(cellFor(cells, 'stage').status, 'wrong');
  assertEqual(cellFor(cells, 'stage').direction, null);
  assertEqual(cellFor(cells, 'color').status, 'wrong');
});

test('compare: height/weight within 25% of target is partial (inclusive)', () => {
  const at = (h) => cellFor(compareGuess(mon({ height: h }), mon({ height: 4 })), 'height');
  assertEqual(at(5).status, 'partial');
  assertEqual(at(3).status, 'partial');
  assertEqual(at(5.1).status, 'wrong');
  assertEqual(at(2.9).status, 'wrong');
  const w = cellFor(compareGuess(mon({ weight: 125 }), mon({ weight: 100 })), 'weight');
  assertEqual(w.status, 'partial');
});

test('compare: 25% boundary survives float rounding (0.3 vs 0.4)', () => {
  assertEqual(cellFor(compareGuess(mon({ height: 0.3 }), mon({ height: 0.4 })), 'height').status, 'partial');
  assertEqual(cellFor(compareGuess(mon({ height: 0.5 }), mon({ height: 0.4 })), 'height').status, 'partial');
});

test('compare: arrows point toward the target', () => {
  const up = compareGuess(mon({ height: 0.5, weight: 1, id: 1 }), mon({ height: 10, weight: 500, id: 151 }));
  assertEqual(['height', 'weight', 'dex'].map((k) => cellFor(up, k).direction), ['up', 'up', 'up']);
  const down = compareGuess(mon({ height: 4.5, weight: 110, id: 55 }), mon({ height: 4, weight: 100, id: 50 }));
  assertEqual(['height', 'weight', 'dex'].map((k) => cellFor(down, k).direction), ['down', 'down', 'down']);
  assertEqual(['height', 'weight', 'dex'].map((k) => cellFor(down, k).status), ['partial', 'partial', 'partial']);
});

test('compare: dex within ±10 is partial, 11 away is wrong', () => {
  const dex = (id) => cellFor(compareGuess(mon({ id }), mon({ id: 50 })), 'dex');
  assertEqual(dex(60).status, 'partial');
  assertEqual(dex(40).status, 'partial');
  assertEqual(dex(61).status, 'wrong');
  assertEqual(dex(39).status, 'wrong');
  assertEqual(dex(39).direction, 'up');
});
