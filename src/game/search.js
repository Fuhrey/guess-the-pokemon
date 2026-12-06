import { SEARCH_LIMIT } from '../config.js';
import { POKEMON } from '../data/pokemon.js';

/**
 * Normalize text for matching: lowercase, no accents, gender symbols spelled out
 * (♀ → f, ♂ → m), and only letters/digits kept. "Mr. Mime" → "mrmime", "Farfetch'd" → "farfetchd".
 * @param {string} text
 * @returns {string}
 */
export function normalize(text) {
  return String(text)
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const BY_ID = new Map(POKEMON.map((p) => [p.id, p]));
const SEARCH_KEYS = new Map(POKEMON.map((p) => [p.id, [normalize(p.name), normalize(p.slug)]]));

/**
 * Look up a Pokémon by Pokédex id.
 * @param {number} id
 * @returns {import('../data/pokemon.js').Pokemon|undefined}
 */
export function getPokemonById(id) {
  return BY_ID.get(id);
}

/**
 * Find the Pokémon whose name matches the input exactly after normalization
 * (used when the player submits typed text instead of picking a suggestion).
 * @param {string} input
 * @returns {import('../data/pokemon.js').Pokemon|undefined}
 */
export function findPokemonByName(input) {
  const query = normalize(input);
  if (!query) return undefined;
  return POKEMON.find((p) => SEARCH_KEYS.get(p.id).includes(query));
}

/**
 * Suggestions for a search query: an exact name match first (so typing "mew" and pressing
 * Enter picks Mew, not Mewtwo), then prefix matches, then substring matches, each group in Pokédex order. Excluded ids (already guessed) are left out.
 * @param {string} query
 * @param {Iterable<number>} [excludeIds=[]]
 * @param {number} [limit=SEARCH_LIMIT]
 * @returns {import('../data/pokemon.js').Pokemon[]}
 */
export function searchPokemon(query, excludeIds = [], limit = SEARCH_LIMIT) {
  const q = normalize(query);
  if (!q) return [];
  const excluded = new Set(excludeIds);
  const exact = [];
  const prefix = [];
  const substring = [];
  for (const pokemon of POKEMON) {
    if (excluded.has(pokemon.id)) continue;
    const keys = SEARCH_KEYS.get(pokemon.id);
    if (keys.includes(q)) exact.push(pokemon);
    else if (keys.some((k) => k.startsWith(q))) prefix.push(pokemon);
    else if (keys.some((k) => k.includes(q))) substring.push(pokemon);
  }
  return [...exact, ...prefix, ...substring].slice(0, limit);
}
