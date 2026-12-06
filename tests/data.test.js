import { test, assert, assertEqual } from './runner.js';
import { POKEMON } from '../src/data/pokemon.js';

const byName = (name) => POKEMON.find((p) => p.name === name);

test('data: 151 entries with ids 1..151', () => {
  assertEqual(POKEMON.length, 151);
  POKEMON.forEach((p, i) => assertEqual(p.id, i + 1, 'id order'));
});

test('data: every entry has 1-2 types, stage 1-3, positive size', () => {
  for (const p of POKEMON) {
    assert(p.types.length === 1 || p.types.length === 2, `${p.name} types`);
    assert([1, 2, 3].includes(p.stage), `${p.name} stage`);
    assert(p.height > 0 && p.weight > 0, `${p.name} size`);
    assert(p.genus && !p.genus.includes('Pokémon'), `${p.name} genus`);
  }
});

test('data: current typings and Gen-1-only stages', () => {
  assertEqual(byName('Clefairy').types, ['fairy']);
  assertEqual(byName('Magnemite').types, ['electric', 'steel']);
  assertEqual(byName('Pikachu').stage, 1);
  assertEqual(byName('Raichu').stage, 2);
  assertEqual(byName('Charizard').stage, 3);
  assertEqual(byName('Vaporeon').stage, 2);
  assertEqual(byName('Onix').weight, 210);
});

test('data: special display names and slugs', () => {
  assertEqual(POKEMON[28].name, 'Nidoran♀');
  assertEqual(POKEMON[28].slug, 'nidoran-f');
  assertEqual(POKEMON[31].name, 'Nidoran♂');
  assertEqual(POKEMON[121].name, 'Mr. Mime');
  assertEqual(POKEMON[82].name, "Farfetch'd");
});
