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
