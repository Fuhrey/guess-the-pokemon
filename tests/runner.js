/**
 * Minimal in-browser test runner (no dependencies).
 * Test files call `test(name, fn)`; index.html calls `run()` after importing them.
 */
const tests = [];

/** Register a test. `fn` may be async. */
export function test(name, fn) {
  tests.push({ name, fn });
}

export class AssertionError extends Error {}

/** Assert a condition is truthy. */
export function assert(condition, message = 'assertion failed') {
  if (!condition) throw new AssertionError(message);
}

/** Assert strict equality, or deep equality for arrays/objects (via JSON). */
export function assertEqual(actual, expected, message = '') {
  const same =
    typeof expected === 'object' && expected !== null
      ? JSON.stringify(actual) === JSON.stringify(expected)
      : Object.is(actual, expected);
  if (!same) {
    throw new AssertionError(
      `${message ? `${message}: ` : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

/** Run all registered tests and render the results into the page. */
export async function run() {
  const failures = [];
  const list = document.getElementById('results');
  for (const { name, fn } of tests) {
    const item = document.createElement('li');
    try {
      await fn();
      item.textContent = `PASS ${name}`;
      item.className = 'pass';
    } catch (error) {
      failures.push(`${name}: ${error.message}`);
      item.textContent = `FAIL ${name} — ${error.message}`;
      item.className = 'fail';
    }
    list.append(item);
  }
  const summary = failures.length
    ? `${failures.length} OF ${tests.length} TESTS FAILED: ${failures.join(' | ')}`
    : `ALL TESTS PASSED (${tests.length})`;
  document.getElementById('summary').textContent = summary;
  document.title = summary;
}
