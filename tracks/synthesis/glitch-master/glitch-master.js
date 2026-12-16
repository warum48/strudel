// GlitchMaster — main-thread wrapper + panel.
//   const g = await GlitchMaster.create(ctx, { base: './' });
//   g.insertAfter(yourMasterGainNode);        // or g.hijackDestination(ctx) BEFORE audio starts
//   g.mountPanel(document.body);
export const PARAMS = {
  amount: 0, bpm: 1, repeat: 2, reverse: 3, grain: 4, stutter: 5, tape: 6, crush: 7, chaos: 8, mix: 9,
  kick: 10, kickTone: 11, kickDecay: 12, kickDrive: 13, snare: 14, snareTone: 15, snareDecay: 16,
  drumGlitch: 17, drumLevel: 18, outGain: 19,
};
const DEFAULTS = { amount: .6, bpm: 120, repeat: .5, reverse: .4, grain: .45, stutter: .35, tape: .3, crush: .3, chaos: .5, mix: 1,
  kick: 0, kickTone: .3, kickDecay: .5, kickDrive: .35, snare: 0, snareTone: .4, snareDecay: .45, drumGlitch: .5, drumLevel: .7, outGain: 1 };

export class GlitchMaster {
  static async create(ctx, { base = './' } = {}) {
    await ctx.audioWorklet.addModule(base + 'glitch-worklet.js');
    const module = await WebAssembly.compileStreaming(fetch(base + 'glitch.wasm'));
    const init = {}; for (const k in DEFAULTS) init[PARAMS[k]] = DEFAULTS[k];
    const node = new AudioWorkletNode(ctx, 'glitch-master', {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
      processorOptions: { module, params: init },
    });
    return new GlitchMaster(ctx, node);
  }
  constructor(ctx, node) { this.ctx = ctx; this.node = node; this.values = { ...DEFAULTS }; this.input = node; this.output = node; }
  set(name, v) { this.values[name] = v; this.node.port.postMessage({ p: [PARAMS[name], v] }); }
  setBpmFromCps(cps, beatsPerCycle = 4) { this.set('bpm', cps * 60 * beatsPerCycle); }

  /** Put the glitcher between `source` (e.g. Strudel's master gain) and the speakers. */
  insertAfter(source, destination = this.ctx.destination) {
    try { source.disconnect(destination); } catch (_) { try { source.disconnect(); } catch (_) {} }
    source.connect(this.node); this.node.connect(destination);
  }
  /** Route EVERYTHING that is connected to ctx.destination from now on through the glitcher.
   *  Must run before the app wires its output (patches AudioNode.prototype.connect). */
  hijackDestination() {
    const ctx = this.ctx, node = this.node, orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...a) {
      if (dest === ctx.destination && this !== node) return orig.call(this, node, ...a);
      return orig.call(this, dest, ...a);
    };
    orig.call(node, ctx.destination);
  }

  mountPanel(parent = document.body) {
    const groups = [
      ['GLITCH (all layers at once)', [['amount', 'Amount'], ['repeat', 'Beat repeat'], ['reverse', 'Reverse'], ['tape', 'Tape stop / pitch'],
        ['grain', 'Grain cloud'], ['stutter', 'Stutter gate'], ['crush', 'Crush'], ['chaos', 'Chaos'], ['mix', 'Dry/Wet']]],
      ['KICK (muffled, semi-hardcore)', [['kick', 'Density'], ['kickTone', 'Pitch'], ['kickDecay', 'Decay'], ['kickDrive', 'Drive']]],
      ['SNARE (broken)', [['snare', 'Density'], ['snareTone', 'Tone'], ['snareDecay', 'Decay']]],
      ['DRUMS BUS', [['drumLevel', 'Level'], ['drumGlitch', 'Glitch the drums too']]],
      ['MASTER', [['outGain', 'Out gain', 0, 1.5], ['bpm', 'BPM', 60, 220, 1]]],
    ];
    const root = document.createElement('div');
    root.style.cssText = 'font:12px system-ui;background:#111;color:#ddd;padding:10px;border-radius:8px;max-width:340px';
    for (const [title, items] of groups) {
      const h = document.createElement('div'); h.textContent = title; h.style.cssText = 'margin:8px 0 4px;color:#8f8;font-weight:600'; root.appendChild(h);
      for (const [key, label, min = 0, max = 1, step = 0.01] of items) {
        const row = document.createElement('label'); row.style.cssText = 'display:flex;gap:6px;align-items:center;margin:2px 0';
        const s = document.createElement('span'); s.textContent = label; s.style.width = '130px';
        const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = this.values[key]; r.style.flex = 1;
        const v = document.createElement('span'); v.textContent = (+r.value).toFixed(2); v.style.width = '38px';
        r.oninput = () => { const x = +r.value; v.textContent = x.toFixed(2); this.set(key, x); };
        row.append(s, r, v); root.appendChild(row);
      }
    }
    parent.appendChild(root); this.panel = root; return root;
  }
}
