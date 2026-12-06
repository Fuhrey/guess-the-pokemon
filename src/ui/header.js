/**
 * Daily / Practice mode switch (two toggle buttons with aria-pressed).
 * @param {HTMLElement} root  Contains buttons with data-mode="daily|practice".
 * @param {(mode: 'daily'|'practice') => void} onChange
 */
export function createModeSwitch(root, onChange) {
  const buttons = [...root.querySelectorAll('[data-mode]')];
  const dailyLabel = root.querySelector('[data-puzzle-number]');

  for (const button of buttons) {
    button.addEventListener('click', () => onChange(button.dataset.mode));
  }

  return {
    /**
     * @param {{ mode: string, puzzleNumber: number, dailyPending: boolean }} state
     *   dailyPending adds a dot on Daily while practicing with today's puzzle unsolved.
     */
    update({ mode, puzzleNumber, dailyPending }) {
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
      dailyLabel.textContent = `#${puzzleNumber}`;
      root.classList.toggle('mode-switch--pending', dailyPending && mode !== 'daily');
    },
  };
}

/**
 * Hard-mode switch (a button with role="switch"). While locked it stays focusable and
 * uses aria-disabled, so a click can still explain why (via onLockedClick).
 * @param {HTMLButtonElement} button
 * @param {{ onToggle: (hard: boolean) => void, onLockedClick: () => void }} handlers
 */
export function createHardToggle(button, { onToggle, onLockedClick }) {
  const note = button.querySelector('[data-hard-note]');
  let state = { checked: false, locked: false };

  button.addEventListener('click', () => {
    if (state.locked) onLockedClick();
    else onToggle(!state.checked);
  });

  return {
    /**
     * @param {{ checked: boolean, locked: boolean, lockedReason?: string }} next
     */
    update({ checked, locked, lockedReason = '' }) {
      state = { checked, locked };
      button.setAttribute('aria-checked', String(checked));
      button.setAttribute('aria-disabled', String(locked));
      button.title = locked ? lockedReason : checked ? 'Hard mode is on: 6 guesses, no hints' : 'Turn on hard mode: 6 guesses, no hints';
      note.textContent = locked ? lockedReason : '';
    },
  };
}
