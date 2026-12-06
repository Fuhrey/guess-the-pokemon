import { el } from './dom.js';

/**
 * Small transient messages that replace alert(). The container is a polite
 * live region, so screen readers announce each toast once.
 */

const TOAST_MS = 2400;
let container;

/**
 * @param {string} message
 * @param {{ tone?: 'info'|'error', duration?: number }} [options]
 */
export function showToast(message, { tone = 'info', duration = TOAST_MS } = {}) {
  container ??= document.getElementById('toasts');
  bringToFront(container);
  const toast = el('div', { class: `toast toast--${tone}`, text: message });
  container.append(toast);
  while (container.children.length > 3) container.firstElementChild.remove();
  setTimeout(() => {
    toast.classList.add('toast--leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    setTimeout(() => toast.remove(), 400); // fallback when animations are disabled
  }, duration);
}

/** Re-open the popover so toasts sit above any modal dialog opened since (top layer order). */
function bringToFront(node) {
  if (typeof node.showPopover !== 'function') return;
  if (node.matches(':popover-open')) node.hidePopover();
  node.showPopover();
}
