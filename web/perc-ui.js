// Symphony panel: static one-canvas ensemble map + phase view + voice inspector.
// No animation loop: paint happens once per track eval / resize / selection.
import { parseVoicesManifest } from '/web/voice-manifest.js';
import {
  normalizeTimeline,
  collectVoiceEvents,
  busiestSection,
  sectionIndexForBar,
  voiceKnobs,
  findVoiceCodeLine,
  sectionEventsTotal,
} from '/web/perc-model.js';
import { PERC_PLANS } from '/web/perc-patterns.js';

const FALLBACK_COLORS = ['#d4ff3f', '#7fb0ff', '#ffb46a', '#c89bff', '#6fe3b0', '#ff8a7a'];
let deps = {};
let inited = false;
let manifest = null;
let activity = null;
let timeline = [];
let selectedId = '';
let groupFilter = '';
let phaseSec = -1;
let dataKey = '';
let paintCount = 0;
let geom = null;
let els = {};
let resizeRaf = 0;
let ro = null;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function visibleVoices() {
  const all = manifest?.voices || [];
  return groupFilter ? all.filter((v) => v.group === groupFilter) : all;
}

function ensureVisibleSelection() {
  const vis = visibleVoices();
  if (!vis.length) return;
  if (!selectedId || !manifest?.byId?.has(selectedId) || !vis.some((v) => v.id === selectedId)) {
    selectedId = vis[0].id;
  }
}

function colorForGroup(groupId) {
  const list = manifest?.groups || [];
  const idx = Math.max(0, list.findIndex((g) => g.id === groupId));
  const g = manifest?.groupById?.get?.(groupId);
  return (g?.color) || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

function colorForVoice(v) {
  if (v?.color) return v.color;
  return colorForGroup(v?.group);
}

function rgba(hex, alpha) {
  const c = String(hex || '#d4ff3f').trim();
  let r = 212, g = 255, b = 63;
  if (/^#[0-9a-f]{3}$/i.test(c)) {
    r = parseInt(c[1] + c[1], 16);
    g = parseInt(c[2] + c[2], 16);
    b = parseInt(c[3] + c[3], 16);
  } else if (/^#[0-9a-f]{6}$/i.test(c)) {
    r = parseInt(c.slice(1, 3), 16);
    g = parseInt(c.slice(3, 5), 16);
    b = parseInt(c.slice(5, 7), 16);
  }
  return `rgba(${r},${g},${b},${alpha})`;
}

function cssVar(name, fallback) {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  } catch {
    return fallback;
  }
}

function gateValue(sec, voice) {
  if (!voice?.gate) return undefined;
  return sec?.values?.[voice.gate];
}

function renderVoiceList() {
  const wrap = els.voices;
  if (!wrap || !manifest) return;
  wrap.innerHTML = '';
  for (const g of manifest.groups) {
    if (groupFilter && g.id !== groupFilter) continue;
    const voices = manifest.voices.filter((v) => v.group === g.id);
    if (!voices.length) continue;
    const row = document.createElement('div');
    row.className = 'perc-vgroup';
    const cap = document.createElement('span');
    cap.className = 'perc-vgroup-name';
    cap.textContent = g.name;
    const chips = document.createElement('div');
    chips.className = 'perc-vchips';
    for (const v of voices) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'perc-vchip' + (v.id === selectedId ? ' sel' : '');
      b.dataset.voice = v.id;
      b.title = `${v.name} · ${v.engine || 'native code'}${v.cycle ? ` · cycle ${v.cycle} bar${v.cycle === 1 ? '' : 's'}` : ''}`;
      b.style.setProperty('--pc', colorForVoice(v));
      const dot = document.createElement('i');
      dot.className = 'perc-dot';
      const nm = document.createElement('span');
      nm.textContent = v.name;
      b.append(dot, nm);
      chips.appendChild(b);
    }
    row.append(cap, chips);
    wrap.appendChild(row);
  }
}

function renderDetail() {
  const box = els.detail;
  if (!box || !manifest) return;
  box.innerHTML = '';
  const v = manifest.byId.get(selectedId);
  if (!v) return;
  const color = colorForVoice(v);
  const head = document.createElement('div');
  head.className = 'perc-d-head';
  const dot = document.createElement('i');
  dot.className = 'perc-dot';
  dot.style.setProperty('--pc', color);
  const nm = document.createElement('b');
  nm.textContent = v.name;
  const badge = document.createElement('span');
  badge.className = 'perc-badge' + (v.engine ? ' engine' : '');
  badge.textContent = v.engine || 'native code';
  head.append(dot, nm, badge);
  box.appendChild(head);

  const sub = document.createElement('div');
  sub.className = 'perc-d-sub';
  const grp = manifest.groupById?.get?.(v.group)?.name || v.group;
  const bits = [grp];
  if (v.inst) bits.push(v.inst);
  if (v.gate) bits.push(`gate ${v.gate}`);
  if (v.sound) bits.push(`sound ${v.sound}`);
  if (v.pattern) bits.push(`pattern ${v.pattern}`);
  if (v.cycle) bits.push(`cycle ${v.cycle}b`);
  sub.textContent = bits.join(' · ');
  box.appendChild(sub);
  if (v.desc) {
    const d = document.createElement('div');
    d.className = 'perc-d-desc';
    d.textContent = v.desc;
    box.appendChild(d);
  }
  const knobs = voiceKnobs(deps.getKnobs?.() || [], v);
  if (v.engine && PERC_PLANS[v.engine]) {
    try {
      const P = {};
      for (const k of knobs) P[k.key] = Number(k.value);
      const evs = PERC_PLANS[v.engine](P, 0) || [];
      const planEl = document.createElement('div');
      planEl.className = 'perc-d-plan';
      planEl.textContent = `plan · ${evs.length} event${evs.length === 1 ? '' : 's'} on bar 1`;
      planEl.title = `${v.engine}.plan(params, bar) — the same pure score used by tests; the canvas shows real evaluated events`;
      box.appendChild(planEl);
    } catch {}
  }

  const actions = document.createElement('div');
  actions.className = 'perc-d-actions';
  if (v.inst) {
    for (const which of ['m', 's']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `perc-ms ${which}` + (deps.msOn?.('main', v.inst, which) ? ' on' : '');
      b.dataset.ms = which;
      b.dataset.msScope = 'main';
      b.dataset.msId = v.inst;
      b.textContent = which === 'm' ? 'M' : 'S';
      b.title = which === 'm' ? `mute ${v.name}` : `solo ${v.name}`;
      actions.appendChild(b);
    }
  }
  const codeBtn = document.createElement('button');
  codeBtn.type = 'button';
  codeBtn.className = 'perc-open-code';
  codeBtn.textContent = 'open code';
  codeBtn.title = 'jump to this voice in the editor';
  actions.appendChild(codeBtn);
  box.appendChild(actions);

  if (v.gate) {
    const gates = document.createElement('div');
    gates.className = 'perc-gates';
    const cap = document.createElement('span');
    cap.className = 'perc-sec-cap';
    cap.textContent = 'gates';
    gates.appendChild(cap);
    for (const sec of timeline) {
      const val = gateValue(sec, v);
      const chip = document.createElement('span');
      const on = val === undefined ? true : Number(val) > 0;
      chip.className = 'perc-gate' + (on ? ' on' : ' off');
      chip.title = `${sec.name}: ${v.gate} × ${val === undefined ? '—' : val}`;
      chip.textContent = `${sec.name} ${val === undefined ? '—' : val}`;
      gates.appendChild(chip);
    }
    box.appendChild(gates);
  }

  if (knobs.length) {
    const wrap = document.createElement('div');
    wrap.className = 'perc-knobs';
    const cap = document.createElement('span');
    cap.className = 'perc-sec-cap';
    cap.textContent = 'sliders';
    wrap.appendChild(cap);
    for (const k of knobs) {
      const row = document.createElement('label');
      row.className = 'perc-knob-row';
      const name = document.createElement('span');
      name.className = 'perc-knob-name';
      name.textContent = k.label || k.key;
      name.title = k.path;
      const min = Number.isFinite(Number(k.min)) ? Number(k.min) : 0;
      const max = Number.isFinite(Number(k.max)) ? Number(k.max) : 1;
      const step = Number.isFinite(Number(k.step)) && Number(k.step) > 0 ? Number(k.step) : (max - min) / 100;
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = String(step);
      inp.value = String(Number.isFinite(Number(k.value)) ? Number(k.value) : min);
      inp.dataset.knobPath = k.path;
      const out = document.createElement('span');
      out.className = 'perc-knob-val';
      out.textContent = fmtKnob(inp.value, step);
      row.append(name, inp, out);
      wrap.appendChild(row);
    }
    box.appendChild(wrap);
  } else {
    const no = document.createElement('div');
    no.className = 'perc-d-empty';
    no.textContent = 'no panel sliders for this voice';
    box.appendChild(no);
  }
}

function fmtKnob(v, step) {
  const n = Number(v);
  const decimals = step >= 1 ? 0 : Math.min(4, Math.max(0, Math.ceil(-Math.log10(step))));
  return Number.isFinite(n) ? n.toFixed(decimals) : String(v);
}

function selectVoice(id) {
  if (!manifest?.byId?.has(id) || id === selectedId) return;
  selectedId = id;
  renderVoiceList();
  renderDetail();
  drawCanvas();
}

function updateSummary() {
  if (!els.summary || !manifest) return;
  const totalBars = activity?.totalBars || Math.max(0, ...timeline.map((s) => s.at + s.length));
  const hits = activity ? ` · ${activity.totalEvents} hits` : '';
  const vis = visibleVoices().length;
  const vc = groupFilter ? `${vis}/${manifest.voices.length} voices` : `${manifest.voices.length} voices`;
  els.summary.textContent = `${vc} · ${manifest.groups.length} groups · ${totalBars} bars${hits}`;
}

function populatePhaseSelect() {
  const sel = els.phaseSel;
  if (!sel) return;
  sel.innerHTML = '';
  timeline.forEach((sec, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${sec.name} · ${sec.at}–${sec.at + sec.length}`;
    sel.appendChild(o);
  });
  if (phaseSec >= 0 && phaseSec < timeline.length) sel.value = String(phaseSec);
}

function setPhaseSection(idx) {
  const n = Number(idx);
  if (!Number.isFinite(n) || n < 0 || n >= timeline.length || n === phaseSec) return;
  phaseSec = n;
  if (els.phaseSel) els.phaseSel.value = String(phaseSec);
  drawCanvas();
}

function populateGroupSelect() {
  const sel = els.groupSel;
  if (!sel) return;
  sel.innerHTML = '';
  const all = document.createElement('option');
  all.value = '';
  all.textContent = `all (${manifest?.voices?.length || 0})`;
  sel.appendChild(all);
  for (const g of manifest?.groups || []) {
    const n = (manifest.voices || []).filter((v) => v.group === g.id).length;
    if (!n) continue;
    const o = document.createElement('option');
    o.value = g.id;
    o.textContent = `${g.name} (${n})`;
    sel.appendChild(o);
  }
  if (groupFilter && ![...sel.options].some((o) => o.value === groupFilter)) groupFilter = '';
  sel.value = groupFilter;
}

function setGroupFilter(value) {
  const next = String(value || '');
  if (next === groupFilter) return;
  groupFilter = next;
  ensureVisibleSelection();
  populateGroupSelect();
  updateSummary();
  renderVoiceList();
  renderDetail();
  drawCanvas();
}

export function refreshPercPanel() {
  if (!inited) return;
  const src = deps.getSource?.() || '';
  const next = parseVoicesManifest(src, { labels: deps.getLabels?.() || {} });
  if (!next) {
    manifest = null;
    activity = null;
    timeline = [];
    dataKey = '';
    selectedId = '';
    groupFilter = '';
    if (els.panel) els.panel.hidden = true;
    return;
  }
  manifest = next;
  timeline = normalizeTimeline(deps.getTimeline?.() || []);
  if (!timeline.length) {
    timeline = [{ at: 0, length: 8, name: 'ALL', values: {} }];
  }
  const key = src + '\u0000' + JSON.stringify(timeline.map((s) => [s.at, s.length, s.name, s.values]));
  if (key !== dataKey) {
    dataKey = key;
    activity = null;
    phaseSec = -1;
  }
  ensureVisibleSelection();
  if (!activity) {
    const pat = deps.getPattern?.();
    if (pat && typeof pat.queryArc === 'function') {
      activity = collectVoiceEvents(manifest, timeline, (a, b) => pat.queryArc(a, b));
    }
  }
  if (phaseSec < 0 || phaseSec >= timeline.length) {
    phaseSec = activity ? busiestSection(activity, manifest) : 0;
    if (phaseSec < 0) phaseSec = 0;
  }
  populatePhaseSelect();
  populateGroupSelect();
  if (els.panel) els.panel.hidden = false;
  updateSummary();
  renderVoiceList();
  renderDetail();
  if (els.panel?.open !== false) drawCanvas();
}

function drawMap(ctx, W, x0, x1, mapTop, rowH, voices) {
  const totalBars = Math.max(1, activity?.totalBars || Math.max(0, ...timeline.map((s) => s.at + s.length)));
  const mapW = Math.max(40, x1 - x0);
  const barW = mapW / totalBars;
  const accent = cssVar('--accent', '#d4ff3f');
  const text = cssVar('--text', '#e8ecdf');
  const dim = cssVar('--dim', '#8a9480');
  const line = cssVar('--line', '#2a3324');

  // section backgrounds + names
  timeline.forEach((sec, i) => {
    const sx = x0 + sec.at * barW;
    const sw = Math.max(1, sec.length * barW);
    ctx.fillStyle = i === phaseSec ? 'rgba(212,255,63,0.055)' : (i % 2 ? 'rgba(255,255,255,0.018)' : 'rgba(255,255,255,0.035)');
    ctx.fillRect(sx, mapTop - 12, sw, voices.length * rowH + 12);
    ctx.strokeStyle = i === phaseSec ? rgba(accent, 0.55) : line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(sx) + 0.5, mapTop - 12);
    ctx.lineTo(Math.round(sx) + 0.5, mapTop + voices.length * rowH);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx + 2, 0, Math.max(0, sw - 4), 22);
    ctx.clip();
    ctx.fillStyle = i === phaseSec ? accent : dim;
    ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(sec.name, sx + sw / 2, 11);
    ctx.restore();
  });

  // bar grid lines every 4 bars
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  for (let b = 0; b <= totalBars; b += 4) {
    const x = Math.round(x0 + b * barW) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, mapTop - 2);
    ctx.lineTo(x, mapTop + voices.length * rowH);
    ctx.stroke();
  }

  voices.forEach((v, vi) => {
    const y = mapTop + vi * rowH;
    const color = colorForVoice(v);
    const sel = v.id === selectedId;
    if (sel) {
      ctx.fillStyle = rgba(color, 0.08);
      ctx.fillRect(0, y, W, rowH);
    }
    // left label
    ctx.fillStyle = rgba(color, 0.95);
    ctx.beginPath();
    ctx.arc(8, y + rowH / 2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sel ? text : '#b7c0ab';
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(v.name.slice(0, 14), 16, y + rowH / 2);

    const bars = activity?.voices?.[v.id] || [];
    let maxCount = 1;
    for (const c of bars) maxCount = Math.max(maxCount, c?.count || 0);
    for (let b = 0; b < totalBars; b++) {
      const x = x0 + b * barW;
      const w = Math.max(1, barW - 1);
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      ctx.fillRect(x, y + 1, w, rowH - 3);
      const secIdx = sectionIndexForBar(timeline, b);
      const sec = timeline[secIdx];
      const gv = gateValue(sec, v);
      const active = gv === undefined || Number(gv) > 0;
      const cell = bars[b];
      if (cell && cell.count > 0) {
        const k = 0.25 + 0.75 * Math.sqrt(Math.min(1, cell.count / maxCount));
        ctx.fillStyle = rgba(color, k * 0.8);
        ctx.fillRect(x, y + 1, w, rowH - 3);
        if (sel && barW >= 4) {
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          for (const ev of cell.events) {
            const tx = x + clamp(ev.pos, 0, 1) * w;
            ctx.fillRect(Math.round(tx), y + 3, 1, rowH - 7);
          }
        }
      } else if (!activity && active) {
        ctx.fillStyle = rgba(color, 0.22 * clamp(gv === undefined ? 1 : Number(gv), 0.1, 1));
        ctx.fillRect(x, y + 1, w, rowH - 3);
      }
    }
  });
  return { x0, x1, mapW, barW, mapTop, rowH, totalBars };
}

function drawPhase(ctx, W, x0, x1, phaseTop, pRowH, voices) {
  const accent = cssVar('--accent', '#d4ff3f');
  const dim = cssVar('--dim', '#8a9480');
  const text = cssVar('--text', '#e8ecdf');
  const sec = timeline[phaseSec] || timeline[0];
  if (!sec) return;
  const phaseW = Math.max(40, x1 - x0);
  const headY = phaseTop + 10;
  ctx.fillStyle = dim;
  ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`Phase · ${sec.name} · ${sec.length} bar${sec.length === 1 ? '' : 's'}`, x0, headY);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(138,148,128,0.75)';
  ctx.fillText('click map to change section', x1, headY);

  const rowsTop = phaseTop + 22;
  // grid
  for (let b = 0; b <= sec.length; b++) {
    const x = x0 + (b / sec.length) * phaseW;
    ctx.strokeStyle = b === 0 || b === sec.length ? 'rgba(212,255,63,0.4)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, rowsTop);
    ctx.lineTo(Math.round(x) + 0.5, rowsTop + voices.length * pRowH);
    ctx.stroke();
    for (let q = 1; q < 4; q++) {
      const qx = x + (q / 4) * (phaseW / sec.length);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.beginPath();
      ctx.moveTo(Math.round(qx) + 0.5, rowsTop);
      ctx.lineTo(Math.round(qx) + 0.5, rowsTop + voices.length * pRowH);
      ctx.stroke();
    }
  }
  voices.forEach((v, vi) => {
    const y = rowsTop + vi * pRowH;
    const color = colorForVoice(v);
    const sel = v.id === selectedId;
    if (sel) {
      ctx.fillStyle = rgba(color, 0.075);
      ctx.fillRect(0, y, W, pRowH);
    }
    ctx.fillStyle = rgba(color, 0.95);
    ctx.beginPath();
    ctx.arc(8, y + pRowH / 2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sel ? text : '#9fa895';
    ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(v.name.slice(0, 13), 16, y + pRowH / 2);

    const secTotal = activity ? sectionEventsTotal(activity, v.id, sec) : 0;
    if (!activity) {
      const gv = gateValue(sec, v);
      const on = gv === undefined || Number(gv) > 0;
      if (on) {
        ctx.fillStyle = rgba(color, 0.24);
        ctx.fillRect(x0, y + 2, phaseW, pRowH - 4);
      }
      return;
    }
    if (!secTotal) return;
    const rings = phaseW / sec.length;
    for (let b = sec.at; b < sec.at + sec.length; b++) {
      const cell = activity.voices?.[v.id]?.[b];
      if (!cell?.count) continue;
      const off = (b - sec.at) * rings;
      for (const ev of cell.events) {
        const x = x0 + off + clamp(ev.pos, 0, 1) * rings;
        const vel = clamp(Number.isFinite(ev.vel) ? ev.vel : 1, 0.1, 1.5);
        const a = Math.min(1, 0.4 + vel * 0.5);
        ctx.fillStyle = rgba(color, a * (ev.gain > 0.001 ? 1 : 0.25));
        ctx.fillRect(Math.round(x), y + 2, sel ? 2 : 1, pRowH - 4);
      }
    }
  });
  return { rowsTop, pRowH, phaseLeft: x0, phaseRight: x1, sec };
}

function drawCanvas() {
  if (!inited || !manifest || !els.canvas) return;
  if (els.panel?.hidden || els.panel?.open === false) return;
  const canvas = els.canvas;
  const wrap = canvas.parentElement;
  const W = Math.max(360, Math.floor(wrap?.clientWidth || canvas.clientWidth || 900));
  const voices = visibleVoices();
  if (!voices.length) return;
  const rowH = 17;
  const pRowH = 15;
  const mapTop = 24;
  const mapH = mapTop + voices.length * rowH + 10;
  const phaseTop = mapH + 6;
  const H = phaseTop + 22 + voices.length * pRowH + 10;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.round(W * dpr);
  const ch = Math.round(H * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0b0d0a';
  ctx.fillRect(0, 0, W, H);
  const x0 = 108;
  const x1 = W - 10;
  const map = drawMap(ctx, W, x0, x1, mapTop, rowH, voices);
  const phase = drawPhase(ctx, W, x0, x1, phaseTop, pRowH, voices);
  geom = { W, H, ...map, ...phase };
  canvas.dataset.phase = timeline[phaseSec]?.name || '';
  paintCount++;
  if (typeof window !== 'undefined') window.__percPaintCount = paintCount;
  if (els.panel) els.panel.dataset.paints = String(paintCount);
}

function onCanvasClick(e) {
  if (!geom || !manifest) return;
  const voices = visibleVoices();
  const rect = els.canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const viMap = Math.floor((y - geom.mapTop) / geom.rowH);
  const inMapRows = y >= geom.mapTop && viMap >= 0 && viMap < voices.length;
  const viPhase = Math.floor((y - geom.rowsTop) / geom.pRowH);
  const inPhaseRows = geom.rowsTop !== undefined && y >= geom.rowsTop && viPhase >= 0 && viPhase < voices.length;
  if (y < geom.mapTop && x >= geom.x0) {
    const bar = clamp(Math.floor((x - geom.x0) / Math.max(0.001, geom.barW)), 0, geom.totalBars - 1);
    const next = sectionIndexForBar(timeline, bar);
    if (next >= 0) setPhaseSection(next);
    return;
  }
  if (inMapRows) {
    const v = voices[viMap];
    let changed = false;
    if (v && v.id !== selectedId) {
      selectedId = v.id;
      changed = true;
    }
    if (x >= geom.x0) {
      const bar = clamp(Math.floor((x - geom.x0) / Math.max(0.001, geom.barW)), 0, geom.totalBars - 1);
      const next = sectionIndexForBar(timeline, bar);
      if (next >= 0 && next !== phaseSec) {
        phaseSec = next;
        changed = true;
      }
    }
    if (changed) {
      renderVoiceList();
      renderDetail();
      drawCanvas();
    }
    return;
  }
  if (inPhaseRows) {
    const v = voices[viPhase];
    if (v) selectVoice(v.id);
  }
}

function bind() {
  els.panel = document.getElementById('percPanel');
  els.summary = document.getElementById('percSummary');
  els.voices = document.getElementById('percVoices');
  els.detail = document.getElementById('percDetail');
  els.canvas = document.getElementById('percCanvas');
  els.phaseSel = document.getElementById('percPhaseSel');
  els.groupSel = document.getElementById('percGroupSel');
  if (!els.panel || !els.canvas) return false;
  els.phaseSel?.addEventListener('pointerdown', (e) => e.stopPropagation());
  els.phaseSel?.addEventListener('click', (e) => e.stopPropagation());
  els.phaseSel?.addEventListener('change', () => setPhaseSection(Number(els.phaseSel.value)));
  els.groupSel?.addEventListener('pointerdown', (e) => e.stopPropagation());
  els.groupSel?.addEventListener('click', (e) => e.stopPropagation());
  els.groupSel?.addEventListener('change', () => setGroupFilter(els.groupSel.value));
  // Clicking a Timeline section also moves the phase window there (capture
  // phase so we see the block before the Timeline rebuilds its children).
  document.getElementById('tlSections')?.addEventListener('click', (e) => {
    const block = e.target?.closest?.('.tl-block');
    if (!block) return;
    const host = document.getElementById('tlSections');
    const idx = [...(host?.children || [])].indexOf(block);
    if (idx >= 0) setPhaseSection(idx);
  }, true);
  els.panel.addEventListener('toggle', () => { if (els.panel.open) drawCanvas(); });
  els.voices?.addEventListener('click', (e) => {
    const b = e.target.closest?.('button[data-voice]');
    if (b) selectVoice(b.dataset.voice);
  });
  els.detail?.addEventListener('click', (e) => {
    const ms = e.target.closest?.('button[data-ms]');
    if (ms) {
      const v = manifest?.byId?.get(selectedId);
      if (v?.inst) {
        deps.toggleMs?.('main', v.inst, ms.dataset.ms);
        renderDetail();
      }
      return;
    }
    if (e.target.closest?.('.perc-open-code')) {
      const v = manifest?.byId?.get(selectedId);
      if (v) deps.openLine?.(findVoiceCodeLine(deps.getSource?.() || '', v));
    }
  });
  els.detail?.addEventListener('input', (e) => {
    const inp = e.target.closest?.('input[data-knob-path]');
    if (!inp) return;
    const v = Number(inp.value);
    deps.setKnobPath?.(inp.dataset.knobPath, v);
    const out = inp.closest('.perc-knob-row')?.querySelector('.perc-knob-val');
    const step = Number(inp.step) || 0.01;
    if (out) out.textContent = fmtKnob(v, step);
  });
  els.canvas.addEventListener('pointerdown', onCanvasClick);
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => {
      if (!inited || resizeRaf || els.panel?.open === false) return;
      resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; drawCanvas(); });
    });
    ro.observe(els.canvas.parentElement || els.canvas);
  } else {
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; drawCanvas(); });
    });
  }
  return true;
}

export function initPercPanel(d = {}) {
  deps = { ...deps, ...d };
  if (inited) return;
  if (!bind()) return;
  inited = true;
  refreshPercPanel();
}

export function getPercPaintCount() {
  return paintCount;
}
