// Shared popup chrome.
// One close button for every dialog: the phrase editor, the groove editor,
// section popups, the MOD popover and the SFX popup all use the same corner ×.
// Styles live once in index.html under `.pop-close`.

const escAttr = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;');

export function closeButton({ id = '', label = 'close', className = '', onClick = null } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `pop-close${className ? ` ${className}` : ''}`;
  if (id) btn.id = id;
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.textContent = '×';
  if (onClick) btn.addEventListener('click', onClick);
  return btn;
}

// Same button as markup, for popups built from an innerHTML template.
export function closeButtonHTML({ id = '', label = 'close', className = '' } = {}) {
  const cls = `pop-close${className ? ` ${className}` : ''}`;
  return `<button type="button"${id ? ` id="${escAttr(id)}"` : ''} class="${escAttr(cls)}" title="${escAttr(label)}" aria-label="${escAttr(label)}">×</button>`;
}

// Shared yes/no modal for destructive actions. One element for the whole app;
// resolves true on confirm and false on cancel / Escape / backdrop click.
// Outside a browser (Node checks) it resolves true so headless code never hangs.
let confirmEl = null;
let confirmDone = null;

export function confirmAction({ title = 'Delete?', text = '', ok = 'Delete', cancel = 'Cancel' } = {}) {
  if (typeof document === 'undefined') return Promise.resolve(true);
  if (!confirmEl) {
    confirmEl = document.createElement('div');
    confirmEl.className = 'confirm-pop';
    confirmEl.hidden = true;
    confirmEl.innerHTML = `
      <div class="confirm-box" role="dialog" aria-modal="true">
        <div class="confirm-title"></div>
        <div class="confirm-text"></div>
        <div class="confirm-actions">
          <button type="button" class="confirm-cancel"></button>
          <button type="button" class="confirm-ok"></button>
        </div>
      </div>`;
    document.body.appendChild(confirmEl);
    confirmEl._finish = (v) => {
      if (!confirmDone) return;
      const done = confirmDone;
      confirmDone = null;
      confirmEl.hidden = true;
      done(v);
    };
    confirmEl.querySelector('.confirm-cancel').addEventListener('click', () => confirmEl._finish(false));
    confirmEl.querySelector('.confirm-ok').addEventListener('click', () => confirmEl._finish(true));
    confirmEl.addEventListener('pointerdown', (e) => { if (e.target === confirmEl) confirmEl._finish(false); });
    document.addEventListener('keydown', (e) => {
      if (confirmEl.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); confirmEl._finish(false); }
      else if (e.key === 'Enter') { e.preventDefault(); confirmEl._finish(true); }
    }, true);
  }
  if (confirmDone) confirmEl._finish(false); // a second ask cancels the first
  confirmEl.querySelector('.confirm-title').textContent = title;
  confirmEl.querySelector('.confirm-text').textContent = text;
  confirmEl.querySelector('.confirm-ok').textContent = ok;
  confirmEl.querySelector('.confirm-cancel').textContent = cancel;
  confirmEl.hidden = false;
  confirmEl.querySelector('.confirm-ok').focus?.();
  return new Promise((resolve) => { confirmDone = resolve; });
}
