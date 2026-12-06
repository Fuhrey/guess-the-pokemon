/**
 * Tiny DOM helpers shared by the UI modules.
 */

/**
 * Create an element. `attrs` keys: `class`, `text`, `dataset`, `style` (object of
 * custom properties / styles), `on<Event>` listeners, anything else becomes an attribute.
 * `false`, `null` and `undefined` attribute values and children are skipped.
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...(Node|string|null|undefined|false)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') {
      for (const [prop, v] of Object.entries(value)) node.style.setProperty(prop, v);
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }
  return node;
}

/** Sprite path for a Pokédex id (relative, so it works under a sub-path). */
export const spriteUrl = (id) => `images/pokemon/${id}.png`;

/** Sprite `<img>` with fixed intrinsic size so layout never jumps. */
export function sprite(id, { alt = '', className = 'sprite', size = 96, lazy = false } = {}) {
  return el('img', {
    class: className,
    src: spriteUrl(id),
    alt,
    width: size,
    height: size,
    loading: lazy ? 'lazy' : null,
    decoding: 'async',
    draggable: 'false',
  });
}

/** Whether the user asked the OS for less motion. Read live so toggling takes effect. */
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Coarse pointer = phone/tablet; used to prefer the native share sheet. */
export const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches;

/** Restart a one-shot CSS animation class (e.g. shake) on an element. */
export function replayAnimation(node, className) {
  node.classList.remove(className);
  void node.offsetWidth; // force reflow so the animation restarts
  node.classList.add(className);
  node.addEventListener('animationend', () => node.classList.remove(className), { once: true });
}
