// The overlay studio menu. It sits above every other layer and blurs the
// background the same way the intro warning does.
const $ = (id) => document.getElementById(id);

let lastFocus = null;

export function openAppMenu(tab) {
  const overlay = $('appMenu');
  if (!overlay) return;
  lastFocus = document.activeElement;
  overlay.hidden = false;
  $('appMenuBtn')?.setAttribute('aria-expanded', 'true');
  if (tab) selectMenuTab(tab);
  $('appMenuClose')?.focus();
}

export function closeAppMenu() {
  const overlay = $('appMenu');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  $('appMenuBtn')?.setAttribute('aria-expanded', 'false');
  if (lastFocus instanceof HTMLElement) lastFocus.focus();
}

export function selectMenuTab(name) {
  const overlay = $('appMenu');
  if (!overlay) return;
  for (const btn of overlay.querySelectorAll('[data-menu-tab]')) {
    btn.classList.toggle('on', btn.dataset.menuTab === name);
  }
  for (const pane of overlay.querySelectorAll('[data-menu-panel]')) {
    pane.hidden = pane.dataset.menuPanel !== name;
  }
}

export function initAppMenu() {
  $('appMenuBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if ($('appMenu')?.hidden) openAppMenu();
    else closeAppMenu();
  });
  $('appMenuClose')?.addEventListener('click', closeAppMenu);
  $('appMenu')?.addEventListener('click', (e) => {
    if (e.target === $('appMenu')) closeAppMenu();
  });
  for (const btn of document.querySelectorAll('[data-menu-tab]')) {
    btn.addEventListener('click', () => selectMenuTab(btn.dataset.menuTab));
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('appMenu')?.hidden) {
      e.preventDefault();
      closeAppMenu();
    }
  });
}
