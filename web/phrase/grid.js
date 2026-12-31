// Shared step-grid pieces used by both notes and drums modes.
import { S, phWinIndices, phWinStartMax } from './state.js';

// Build the two-row header (bar numbers + step numbers) shared by both grids.
export function buildGridHead(cornerText) {
  const vis = phWinIndices();
  if (vis.length && !vis.includes(S.phActiveBar)) S.phActiveBar = vis[0];
  const thead = document.createElement('thead');

  const barRow = document.createElement('tr');
  barRow.className = 'ph-bars';
  const corner = document.createElement('th');
  corner.className = 'ph-corner';
  corner.rowSpan = 2;
  corner.textContent = cornerText;
  barRow.appendChild(corner);
  for (const b of vis) {
    const th = document.createElement('th');
    th.className = 'ph-barhead';
    th.colSpan = S.phBarSteps[b] || 1;
    th.dataset.bar = String(b);
    th.title = `select bar ${b + 1}`;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  stepRow.className = 'ph-steps';
  for (const b of vis) {
    const steps = S.phBarSteps[b] || 1;
    for (let s = 0; s < steps; s++) {
      const th = document.createElement('th');
      th.className = 'ph-step'
        + (s === 0 ? ' ph-bar' : '')
        + (s % 4 === 0 ? ' ph-4' : '');
      th.textContent = String(s + 1);
      stepRow.appendChild(th);
    }
  }
  thead.appendChild(stepRow);
  return { thead, vis };
}

// Clamp the window start into range and return the visible bar indices.
export function visibleBars() {
  S.phWinStart = Math.min(Math.max(0, S.phWinStart), phWinStartMax());
  const vis = phWinIndices();
  if (vis.length && !vis.includes(S.phActiveBar)) S.phActiveBar = vis[0];
  return vis;
}
