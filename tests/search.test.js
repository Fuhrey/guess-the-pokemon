import { test, assert, assertEqual } from './runner.js';
import { normalize, searchPokemon, findPokemonByName, getPokemonById } from '../src/game/search.js';

const names = (list) => list.map((p) => p.name);

test('search: normalize strips case, accents and punctuation', () => {
  assertEqual(normalize('Mr. Mime'), 'mrmime');
  assertEqual(normalize("Farfetch'd"), 'farfetchd');
  assertEqual(normalize('Nidoran♀'), 'nidoranf');
  assertEqual(normalize('  Pokémon  '), 'pokemon');
});

test('search: "mr mime", "farfetchd" and "nidoran" match', () => {
  assertEqual(names(searchPokemon('mr mime')), ['Mr. Mime']);
  assertEqual(names(searchPokemon('farfetchd')), ["Farfetch'd"]);
  assertEqual(names(searchPokemon('nidoran')), ['Nidoran♀', 'Nidoran♂']);
  assertEqual(names(searchPokemon('nidoran m')), ['Nidoran♂']);
});

test('search: prefix matches come before substring matches', () => {
  const result = names(searchPokemon('chu'));
  assert(result.includes('Pikachu') && result.includes('Raichu'), 'substring matches');
  const mew = names(searchPokemon('mew'));
  assertEqual(mew[0], 'Mewtwo', 'Pokédex order within prefix group');
  assertEqual(mew.slice(0, 2), ['Mewtwo', 'Mew']);
});

test('search: substring hits rank after prefix hits', () => {
  const result = names(searchPokemon('ra'));
  const firstSubstring = result.findIndex((n) => !normalize(n).startsWith('ra'));
  const lastPrefix = result.map((n) => normalize(n).startsWith('ra')).lastIndexOf(true);
  assert(firstSubstring === -1 || firstSubstring > lastPrefix, 'ordering');
});

test('search: excludes ids, limits to 8, empty query returns nothing', () => {
  assertEqual(names(searchPokemon('nidoran', [29])), ['Nidoran♂']);
  assertEqual(names(searchPokemon('nidoran', new Set([29, 32]))), []);
  assertEqual(searchPokemon('a').length, 8);
  assertEqual(searchPokemon('a', [], 3).length, 3);
  assertEqual(searchPokemon('  ').length, 0);
});

test('search: exact name lookup and id lookup', () => {
  assertEqual(findPokemonByName('mr mime')?.id, 122);
  assertEqual(findPokemonByName('PIKACHU')?.id, 25);
  assertEqual(findPokemonByName('pika'), undefined);
  assertEqual(getPokemonById(6).name, 'Charizard');
});
