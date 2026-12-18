// Grids visualizer for the GRIDS complex instrument.
//
// Mirrors web/riff-viz.js: reads the live TONE controls, calls the same pure
// planLoop() the helper plays, and draws
//   - the 32-step x 3-part drum grid (level bars, hits, accents, playhead),
//   - the 5 x 5 node map with the X / Y crosshair,
//   - level/threshold meters for the current step,
//   - header/footer with map position, chaos, seed, loop and hit counts.
//
// All instances share one rAF loop; hidden groups are skipped.

import { PART_NAMES, STEPS, planLoop } from '/web/grids.js';
import { GRIDS_MAP, GRIDS_NODES } from '/web/grids-data.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  cell: '#0a0d08',
  text: '#8b9a7a',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  accent: '#ff8a3d',
  part: ['#a9c72a', '#7fb0ff', '#e8d24a'],
};

// Average brightness of one map cell (four corner nodes, all parts, all steps).
function cellShade(i, j) {
  let sum = 0
  for (const di of [0, 1]) {
    for (const dj of [0, 1]) {
      const node = GRIDS_NODES[GRIDS_MAP[i + di][j + dj]]
      for (let k = 0; k < node.length; k++) sum += node[k]
    }
  }
  return sum / (4 * 96 * 255)
}

function drawMap(ctx, x0, y0, size, x, y) {
  const cell = size / 4
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const shade = cellShade(i, j)
      ctx.fillStyle = `rgba(169, 199, 42, ${(0.05 + shade * 0.55).toFixed(3)})`
      ctx.fillRect(x0 + i * cell + 0.5, y0 + j * cell + 0.5, cell - 1, cell - 1)
    }
  }
  ctx.strokeStyle = COLORS.grid
  ctx.lineWidth = 1
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, size - 1, size - 1)
  // node lattice
  ctx.fillStyle = COLORS.textDim
  for (let i = 0; i <= 4; i++) {
    for (let j = 0; j <= 4; j++) {
      ctx.fillRect(x0 + i * cell - 0.5, y0 + j * cell - 0.5, 1.5, 1.5)
    }
  }
  // X / Y crosshair
  const px = x0 + (x / 255) * size
  const py = y0 + (y / 255) * size
  ctx.strokeStyle = COLORS.playhead
  ctx.globalAlpha = 0.5
  ctx.beginPath()
  ctx.moveTo(x0, Math.round(py) + 0.5)
  ctx.lineTo(x0 + size, Math.round(py) + 0.5)
  ctx.moveTo(Math.round(px) + 0.5, y0)
  ctx.lineTo(Math.round(px) + 0.5, y0 + size)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = COLORS.playhead
  ctx.beginPath()
  ctx.arc(px, py, 2.5, 0, Math.PI * 2)
  ctx.fill()
}

function drawGrids(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9)
  const frac = clamp01(now - bar)
  const stepInBar = Math.min(15, Math.floor(frac * 16))
  const absolute = bar * 16 + stepInBar
  const loop = Math.floor(absolute / STEPS)
  const step = ((absolute % STEPS) + STEPS) % STEPS
  const plan = planLoop(controls, loop)
  const cur = plan.steps[step]

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)

  const left = 24
  const top = 5
  const rowH = 13
  const plotW = Math.max(60, w - left - 6)
  const colW = plotW / STEPS
  const gridH = rowH * 3

  // current column
  if (playing) {
    ctx.globalAlpha = 0.1
    ctx.fillStyle = COLORS.playhead
    ctx.fillRect(left + step * colW, top, colW, gridH)
    ctx.globalAlpha = 1
  }

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (let r = 0; r < 3; r++) {
    const y = top + r * rowH
    ctx.fillStyle = COLORS.part[r]
    ctx.fillText(PART_NAMES[r], left - 4, y + rowH / 2 + 0.5)
    for (let s = 0; s < STEPS; s++) {
      const p = plan.steps[s].parts[r]
      const x = left + s * colW
      ctx.fillStyle = COLORS.cell
      ctx.fillRect(x + 0.5, y + 0.5, colW - 1, rowH - 1)
      const bh = (rowH - 2) * (p.level / 255)
      ctx.globalAlpha = 0.22
      ctx.fillStyle = COLORS.part[r]
      ctx.fillRect(x + 1, y + 1 + (rowH - 2 - bh), colW - 2, bh)
      ctx.globalAlpha = 1
      if (p.on) {
        ctx.globalAlpha = p.accent ? 1 : 0.85
        ctx.fillStyle = p.accent ? COLORS.accent : COLORS.part[r]
        ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2)
        ctx.globalAlpha = 1
      }
      if (playing && s === step) {
        ctx.strokeStyle = COLORS.playhead
        ctx.strokeRect(x + 1.5, y + 1.5, colW - 3, rowH - 3)
      }
    }
    ctx.strokeStyle = COLORS.grid
    ctx.beginPath()
    ctx.moveTo(left, y + rowH + 0.5)
    ctx.lineTo(left + plotW, y + rowH + 0.5)
    ctx.stroke()
  }
  // bar / beat lines
  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW
    ctx.strokeStyle = s % 16 === 0 ? COLORS.beat : COLORS.grid
    ctx.beginPath()
    ctx.moveTo(Math.round(x) + 0.5, top)
    ctx.lineTo(Math.round(x) + 0.5, top + gridH)
    ctx.stroke()
  }

  // map + meters
  const mapY = top + gridH + 10
  const size = Math.min(68, h - mapY - 4)
  drawMap(ctx, 6, mapY, size, plan.x, plan.y)

  const mx = 6 + size + 14
  ctx.textAlign = 'left'
  for (let r = 0; r < 3; r++) {
    const y = mapY + r * (size / 3) + 5
    const p = cur.parts[r]
    ctx.fillStyle = COLORS.part[r]
    ctx.fillText(PART_NAMES[r], mx, y)
    const trackX = mx + 16
    const trackW = Math.max(20, w - trackX - 8)
    ctx.fillStyle = '#141910'
    ctx.fillRect(trackX, y - 2, trackW, 4)
    ctx.globalAlpha = 0.3
    ctx.fillStyle = COLORS.part[r]
    ctx.fillRect(trackX, y - 2, trackW * (p.level / 255), 4)
    ctx.globalAlpha = 1
    if (p.on) {
      ctx.fillStyle = p.accent ? COLORS.accent : COLORS.part[r]
      ctx.fillRect(trackX, y - 2, trackW * (p.level / 255), 4)
    }
    // density threshold
    const tx = trackX + trackW * ((255 - p.density * 255) / 255)
    ctx.fillStyle = COLORS.textDim
    ctx.fillRect(tx, y - 4, 1, 8)
    ctx.fillStyle = p.on ? COLORS.playhead : COLORS.textDim
    ctx.fillText('+' + p.perturb, trackX + trackW - 15, y)
  }

  return { plan, step, loop, cur }
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export const pokeGridsViz = vizLoop.poke;

export function createGridsViz(opts) {
  const el = document.createElement('div');
  el.className = 'grids-viz';
  const head = document.createElement('div');
  head.className = 'gd-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'gd-canvas';
  const foot = document.createElement('div');
  foot.className = 'gd-foot';
  el.append(head, canvas, foot);

  const ctx = canvas.getContext('2d');
  const readControls = () => (typeof opts.controls === 'function' ? opts.controls() : (opts.controls || {}));

  let destroyed = false;
  let onScreen = true;
  let lastHead = '';
  let lastFoot = '';

  const observer = canObserve
    ? new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      if (onScreen) ensureLoop();
    })
    : null;
  observer?.observe(el);

  const visible = () => {
    if (destroyed) return false;
    if (!onScreen) return false;
    if (!el.getClientRects().length) return false;
    return true;
  };

  const update = (now) => {
    if (destroyed) return;
    const width = Math.max(160, Math.floor((el.clientWidth || 280) - 12));
    const height = 168;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const controls = readControls();
    const playing = !!opts.isPlaying?.();
    const { plan, step, loop, cur } = drawGrids(ctx, width, height, controls, now, playing);

    const x = Math.round(plan.x);
    const y = Math.round(plan.y);
    const chaos = Math.round(clamp01(num(controls.chaos, 0)) * 100);
    const seed = Math.round(num(controls.seed, 0));
    const headText = `Grids · X ${x} Y ${y} · chaos ${chaos} · seed ${seed}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const trig = cur.parts.map((p, i) => (p.on ? PART_NAMES[i] : null)).filter(Boolean).join(' ') || '–';
    const footText = `loop ${loop} · step ${step + 1}/${STEPS} · ${trig}`
      + ` · hits ${plan.hits[0]}/${plan.hits[1]}/${plan.hits[2]} · accents ${plan.accents}`;
    if (footText !== lastFoot) {
      foot.textContent = footText;
      lastFoot = footText;
    }
  };

  const instance = {
    el,
    now: () => opts.getNow?.(),
    playing: () => !!opts.isPlaying?.(),
    visible,
    update,
    poke() {
      onScreen = true;
      ensureLoop();
    },
    destroy() {
      destroyed = true;
      observer?.disconnect();
      instances.delete(instance);
    },
  };
  instances.add(instance);
  ensureLoop();

  return { el, destroy: () => instance.destroy() };
}
