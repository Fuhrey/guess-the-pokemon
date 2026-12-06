import { STORAGE_KEY } from './config.js';

/** Used when localStorage is unavailable (private mode, blocked cookies, quota). */
const memoryStore = new Map();

function getLocalStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // Accessing localStorage itself can throw when storage is blocked.
  }
}

/**
 * Read and parse the saved game data.
 * @param {string} [key=STORAGE_KEY]
 * @returns {object|null} The parsed object, or null if nothing (valid) is saved.
 */
export function loadSave(key = STORAGE_KEY) {
  let raw = memoryStore.get(key) ?? null;
  try {
    raw = getLocalStorage()?.getItem(key) ?? raw;
  } catch {
    // Fall back to the in-memory copy.
  }
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Serialize and save game data. Always succeeds in memory for this page session.
 * @param {object} value Plain JSON-serializable object.
 * @param {string} [key=STORAGE_KEY]
 * @returns {boolean} true if the data was persisted to localStorage.
 */
export function writeSave(value, key = STORAGE_KEY) {
  const raw = JSON.stringify(value);
  memoryStore.set(key, raw);
  try {
    const storage = getLocalStorage();
    if (!storage) return false;
    storage.setItem(key, raw);
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove saved data (mainly for tests and a possible "reset" action).
 * @param {string} [key=STORAGE_KEY]
 */
export function clearSave(key = STORAGE_KEY) {
  memoryStore.delete(key);
  try {
    getLocalStorage()?.removeItem(key);
  } catch {
    // Nothing else to do.
  }
}
