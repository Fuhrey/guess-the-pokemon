import { test, assertEqual } from './runner.js';
import { loadSave, writeSave, clearSave } from '../src/storage.js';

const KEY = 'gtp:test';

test('storage: round-trips JSON and clears', () => {
  clearSave(KEY);
  assertEqual(loadSave(KEY), null);
  writeSave({ daily: { day: 1, guesses: [4] } }, KEY);
  assertEqual(loadSave(KEY), { daily: { day: 1, guesses: [4] } });
  clearSave(KEY);
  assertEqual(loadSave(KEY), null);
});

test('storage: corrupt data loads as null', () => {
  try {
    localStorage.setItem(KEY, '{not json');
  } catch {
    return; // storage unavailable in this environment
  }
  assertEqual(loadSave(KEY), null);
  clearSave(KEY);
});
