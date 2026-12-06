import { isTouchDevice } from './dom.js';
import { showToast } from './toast.js';

/**
 * Share result text: the native share sheet on touch devices, otherwise the clipboard.
 * @param {string} text
 */
export async function shareText(text) {
  if (isTouchDevice() && navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // user closed the sheet
    }
  }
  if (await copyToClipboard(text)) showToast('Result copied to clipboard');
  else showToast('Could not copy. Your browser blocked clipboard access.', { tone: 'error' });
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / insecure contexts: fall back to a hidden textarea.
    const area = Object.assign(document.createElement('textarea'), { value: text });
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}
