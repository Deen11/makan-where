// One bottom sheet at a time. Closes by swipe, backdrop, Escape or the back button.
import { HOST } from './host.js';
import { icon, esc } from './ui.js';

let current = null;

export function openSheet({ title, body, footer = '', kind = '', onClose }) {
  const replacing = Boolean(current);
  const returnTo = current ? current.returnTo : document.activeElement;
  current?.destroy();

  const root = document.createElement('div');
  root.className = `sheet-layer ${kind}${replacing ? ' swapped' : ''}`;
  root.innerHTML = `
    <div class="backdrop"></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
      <header class="sheet-head">
        <span class="grip" aria-hidden="true"></span>
        <button type="button" class="sheet-close" aria-label="Close">${icon('close')}</button>
      </header>
      <div class="sheet-body">${body}</div>
      ${footer ? `<footer class="sheet-foot">${footer}</footer>` : ''}
    </section>`;
  document.getElementById('sheet-root').append(root);
  const panel = root.querySelector('.sheet');
  const app = document.getElementById('app');
  app.inert = true;

  const sheet = {
    el: root,
    returnTo,
    body: root.querySelector('.sheet-body'),
    close: () => {
      if (current !== sheet) return;
      if (HOST.ownPage && history.state?.sheet) history.back();
      else dismiss();
    },
    destroy: () => {
      onClose?.();
      root.remove();
      current = null;
    },
  };
  current = sheet;
  if (HOST.ownPage && !history.state?.sheet) history.pushState({ sheet: true }, '');

  root.querySelector('.backdrop').addEventListener('click', sheet.close);
  root.querySelector('.sheet-close').addEventListener('click', sheet.close);

  // Drag the top of the sheet downwards to dismiss it.
  const head = root.querySelector('.sheet-head');
  let drag = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { y: e.clientY, t: e.timeStamp, by: 0 };
    head.setPointerCapture(e.pointerId);
    panel.style.transition = 'none';
  });
  head.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.by = Math.max(0, e.clientY - drag.y);
    panel.style.transform = `translateY(${drag.by}px)`;
  });
  const drop = (e) => {
    if (!drag) return;
    const fast = drag.by / Math.max(1, e.timeStamp - drag.t) > 0.5;
    const far = drag.by > 110;
    drag = null;
    panel.style.transition = '';
    panel.style.transform = '';
    if (far || (fast && e.type === 'pointerup')) sheet.close();
  };
  head.addEventListener('pointerup', drop);
  head.addEventListener('pointercancel', drop);

  panel.focus({ preventScroll: true });
  return sheet;
}

function dismiss() {
  if (!current) return;
  const { el, returnTo } = current;
  const ghost = el;
  current.destroy();
  // Let it slide away instead of vanishing.
  ghost.classList.add('leaving');
  ghost.classList.remove('swapped');
  document.getElementById('sheet-root').append(ghost);
  setTimeout(() => ghost.remove(), 260);
  document.getElementById('app').inert = false;
  returnTo?.focus?.({ preventScroll: true });
}

export const closeSheet = () => current?.close();

addEventListener('popstate', dismiss);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSheet();
});
