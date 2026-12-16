// GLITCH MASTER — IDM breaker for a live stereo bus.
// All layers run at the same time and are mixed together ("месиво"):
//   repeat (beat-repeat), reverse, tape-stop/pitch, grain cloud, stutter-gate, crush
// + optional synthetic broken kick / snare laid over the top (sliders, off by default).

const CAP: i32 = 1 << 18;
const MASK: i32 = CAP - 1;
const BLK: i32 = 1024;
const TWO_PI: f64 = 6.283185307179586;

const bufL = new StaticArray<f32>(CAP);
const bufR = new StaticArray<f32>(CAP);
const inL = new StaticArray<f32>(BLK);
const inR = new StaticArray<f32>(BLK);
const outL = new StaticArray<f32>(BLK);
const outR = new StaticArray<f32>(BLK);
const params = new StaticArray<f64>(32);

export function inLPtr(): usize { return changetype<usize>(inL); }
export function inRPtr(): usize { return changetype<usize>(inR); }
export function outLPtr(): usize { return changetype<usize>(outL); }
export function outRPtr(): usize { return changetype<usize>(outR); }
export function blockSize(): i32 { return BLK; }

// param ids
const P_AMOUNT: i32 = 0;   // global glitch intensity
const P_BPM: i32 = 1;
const P_REPEAT: i32 = 2;
const P_REVERSE: i32 = 3;
const P_GRAIN: i32 = 4;
const P_STUTTER: i32 = 5;
const P_TAPE: i32 = 6;
const P_CRUSH: i32 = 7;
const P_CHAOS: i32 = 8;
const P_MIX: i32 = 9;
const P_KICK: i32 = 10;    // kick density
const P_KTONE: i32 = 11;
const P_KDEC: i32 = 12;
const P_KDRIVE: i32 = 13;
const P_SNARE: i32 = 14;   // snare density
const P_STONE: i32 = 15;
const P_SDEC: i32 = 16;
const P_DRUMGL: i32 = 17;  // how much the synthetic drums are fed into the glitch buffer
const P_DRUMLVL: i32 = 18;
const P_OUTGAIN: i32 = 19;

export function setParam(i: i32, v: f64): void {
  if (i >= 0 && i < 32) unchecked(params[i] = v);
}
@inline function P(i: i32): f64 { return unchecked(params[i]); }

let sr: f64 = 48000.0;
let wi: i32 = 0;
let rs: u32 = 0x9E3779B9;

@inline function rnd(): f64 {
  rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5;
  return <f64>(rs >>> 8) / 16777216.0;
}
function pick(a: StaticArray<f64>): f64 {
  return unchecked(a[<i32>(rnd() * <f64>a.length) % a.length]);
}
@inline function clamp(x: f64, lo: f64, hi: f64): f64 { return x < lo ? lo : (x > hi ? hi : x); }
@inline function soft(x: f64): f64 {            // fast tanh-ish
  const c = clamp(x, -3.0, 3.0);
  return c * (27.0 + c * c) / (27.0 + 9.0 * c * c);
}
function rd(b: StaticArray<f32>, pos: f64): f64 {
  const fl = Math.floor(pos);
  const i = <i32>fl;
  const fr = pos - fl;
  const a = <f64>unchecked(b[i & MASK]);
  const c = <f64>unchecked(b[(i + 1) & MASK]);
  return a + (c - a) * fr;
}

// ---------- clock ----------
let tickLen: f64 = 3000.0; // 1/32 note in samples
let tickPos: f64 = 0.0;
let tick: i32 = 0;         // 0..31 inside a bar
let bar: i32 = 0;

// ---------- repeat ----------
let rActive = false; let rStart: f64 = 0.0; let rLen: i32 = 1000; let rPh: i32 = 0; let rTicks: i32 = 0; let rG: f64 = 0.0;
// ---------- reverse ----------
let vActive = false; let vPos: f64 = 0.0; let vRate: f64 = 1.0; let vRemain: i32 = 0; let vG: f64 = 0.0;
// ---------- tape ----------
let tActive = false; let tPos: f64 = 0.0; let tRate: f64 = 1.0; let tKind: i32 = 0; let tT: i32 = 0; let tDur: i32 = 1; let tG: f64 = 0.0;
// ---------- grains ----------
const NG: i32 = 10;
const gPos = new StaticArray<f64>(NG); const gRate = new StaticArray<f64>(NG);
const gAge = new StaticArray<i32>(NG); const gLen = new StaticArray<i32>(NG);
const gL = new StaticArray<f64>(NG); const gR = new StaticArray<f64>(NG);
let gcTicks: i32 = 0; let gcG: f64 = 0.0; let gAcc: f64 = 0.0;
// ---------- stutter gate ----------
let sgTicks: i32 = 0; let sgPeriod: f64 = 1000.0; let sgPh: f64 = 0.0; let sgDuty: f64 = 0.5; let sgS: f64 = 1.0;
// ---------- crush ----------
let cTicks: i32 = 0; let cHold: i32 = 4; let cCnt: i32 = 0; let cQ: f64 = 64.0; let cM: f64 = 0.0;
let cHL: f64 = 0.0; let cHR: f64 = 0.0;

// ---------- drums ----------
let kAct = false; let kT: f64 = 0.0; let kVel: f64 = 1.0; let kPh: f64 = 0.0; let kLp1: f64 = 0.0; let kLp2: f64 = 0.0;
let sAct = false; let sT: f64 = 0.0; let sVel: f64 = 1.0; let sPh: f64 = 0.0; let sJit: f64 = 1.0;
let sLowL: f64 = 0.0; let sBandL: f64 = 0.0; let sLowR: f64 = 0.0; let sBandR: f64 = 0.0;
let snRoll: i32 = 0; let snRollVel: f64 = 0.5;

const KW = new StaticArray<f64>(16);
const SW = new StaticArray<f64>(16);

const LEN_REP = new StaticArray<f64>(8);
const HOLD_REP = new StaticArray<f64>(6);
const LEN_REV = new StaticArray<f64>(6);
const RATIO = new StaticArray<f64>(6);
const GATE_P = new StaticArray<f64>(4);

export function init(sampleRate: f64): void {
  sr = sampleRate;
  const kw: f64[] = [1.0, 0.15, 0.25, 0.1, 0.35, 0.1, 0.55, 0.2, 0.7, 0.1, 0.3, 0.15, 0.3, 0.25, 0.5, 0.15];
  const sw: f64[] = [0.0, 0.0, 0.1, 0.05, 0.9, 0.1, 0.15, 0.3, 0.1, 0.05, 0.2, 0.1, 0.85, 0.15, 0.3, 0.4];
  for (let i = 0; i < 16; i++) { KW[i] = kw[i]; SW[i] = sw[i]; }
  const lr: f64[] = [0.5, 1.0, 1.0, 1.5, 2.0, 3.0, 4.0, 8.0];
  for (let i = 0; i < 8; i++) LEN_REP[i] = lr[i];
  const hr: f64[] = [2.0, 4.0, 6.0, 8.0, 12.0, 16.0];
  for (let i = 0; i < 6; i++) HOLD_REP[i] = hr[i];
  const lv: f64[] = [2.0, 3.0, 4.0, 6.0, 8.0, 12.0];
  for (let i = 0; i < 6; i++) LEN_REV[i] = lv[i];
  const rt: f64[] = [0.5, 0.7071, 0.8409, 1.1892, 1.4142, 2.0];
  for (let i = 0; i < 6; i++) RATIO[i] = rt[i];
  const gp: f64[] = [0.5, 0.75, 1.0, 1.5];
  for (let i = 0; i < 4; i++) GATE_P[i] = gp[i];

  const d: f64[] = [0.6, 120.0, 0.5, 0.4, 0.45, 0.35, 0.3, 0.3, 0.5, 1.0, 0.0, 0.3, 0.5, 0.35, 0.0, 0.4, 0.45, 0.5, 0.7, 1.0];
  for (let i = 0; i < d.length; i++) params[i] = d[i];
}

// ---------- drum triggers ----------
function trigKick(vel: f64): void { kAct = true; kT = 0.0; kPh = 0.0; kVel = vel; }
function trigSnare(vel: f64): void { sAct = true; sT = 0.0; sPh = 0.0; sVel = vel; sJit = 0.92 + rnd() * 0.18; }

// ---------- per-tick scheduling (1/32 note) ----------
function onTick(): void {
  const amt = P(P_AMOUNT);
  const chaos = P(P_CHAOS);
  const t = tick;
  const odd = (t & 1) == 1;

  // ---- drums ----
  const kd = P(P_KICK); const sd = P(P_SNARE);
  if (!odd) {
    const s16 = t >> 1;
    if (kd > 0.001 && rnd() < kd * unchecked(KW[s16]) * 1.3) trigKick(0.65 + rnd() * 0.35);
    if (sd > 0.001) {
      if (rnd() < sd * unchecked(SW[s16]) * 1.3) trigSnare(0.65 + rnd() * 0.35);
      if (snRoll == 0 && rnd() < sd * 0.012) { snRoll = 3 + <i32>(rnd() * 4.0); snRollVel = 0.35; }
    }
  } else {
    if (kd > 0.001 && rnd() < kd * (0.06 + 0.1 * chaos)) trigKick(0.4 + rnd() * 0.2);
    if (sd > 0.001 && rnd() < sd * (0.08 + 0.14 * chaos)) trigSnare(0.3 + rnd() * 0.25);
  }
  if (snRoll > 0) { trigSnare(snRollVel); snRollVel = Math.min(1.0, snRollVel + 0.12); snRoll--; }

  // ---- repeat ----
  if (rActive) {
    rTicks--; if (rTicks <= 0) rActive = false;
  } else if (rnd() < P(P_REPEAT) * amt * 0.22) {
    let len = pick(LEN_REP) * tickLen * (1.0 + (rnd() - 0.5) * chaos * 0.5);
    if (len < 64.0) len = 64.0;
    rLen = <i32>len;
    const back = <f64>(<i32>(rnd() * chaos * 4.0)) * tickLen * 2.0;
    rStart = <f64>wi - len - back;
    rPh = 0; rTicks = <i32>pick(HOLD_REP); rActive = true;
  }
  // ---- reverse ----
  if (!vActive && rnd() < P(P_REVERSE) * amt * 0.15) {
    vRate = rnd() < chaos * 0.35 ? (rnd() < 0.5 ? 0.5 : 2.0) : 1.0;
    vRemain = <i32>(pick(LEN_REV) * tickLen);
    vPos = <f64>wi - 1.0; vActive = true;
  }
  // ---- tape ----
  if (!tActive && rnd() < P(P_TAPE) * amt * 0.05) {
    tT = 0; tActive = true;
    if (rnd() < 0.5) {
      tKind = 0; tRate = 1.0;
      tDur = <i32>(pick(LEN_REV) * tickLen * 2.0);
      tPos = <f64>wi - 2.0;
    } else {
      tKind = 1; tRate = pick(RATIO);
      tDur = <i32>(pick(LEN_REV) * tickLen);
      const over = tRate > 1.0 ? <f64>tDur * (tRate - 1.0) : 0.0;
      tPos = <f64>wi - 2.0 - over;
    }
  }
  // ---- grain cloud bursts ----
  if (gcTicks > 0) gcTicks--;
  else if (rnd() < P(P_GRAIN) * amt * 0.07) gcTicks = 4 + <i32>(rnd() * 20.0);
  // ---- stutter gate ----
  if (sgTicks > 0) sgTicks--;
  else if (rnd() < P(P_STUTTER) * amt * 0.12) {
    sgTicks = 2 + <i32>(rnd() * 6.0);
    sgPeriod = pick(GATE_P) * tickLen; sgDuty = 0.35 + rnd() * 0.3; sgPh = 0.0;
  }
  // ---- crush ----
  if (cTicks > 0) cTicks--;
  else if (rnd() < P(P_CRUSH) * amt * 0.1) {
    cTicks = 2 + <i32>(rnd() * 8.0);
    cHold = 2 + <i32>(rnd() * 18.0);
    cQ = Math.pow(2.0, 3.0 + rnd() * 6.0);
  }
}

function spawnGrain(): void {
  for (let i = 0; i < NG; i++) {
    if (unchecked(gAge[i]) >= unchecked(gLen[i])) {
      const chaos = P(P_CHAOS);
      const len = (0.015 + rnd() * 0.09 * (0.3 + chaos)) * sr;
      let st: f64;
      const r = rnd();
      if (r < 0.6) { const a: f64[] = [0.0, 0.0, 12.0, -12.0, 7.0, 5.0, -5.0]; st = a[<i32>(rnd() * 7.0) % 7]; }
      else st = (rnd() * 2.0 - 1.0) * 14.0;
      const rate = Math.pow(2.0, st / 12.0);
      const lag = Math.max(0.03 * sr, len * (rate - 1.0) + 64.0) + rnd() * rnd() * 1.0 * sr;
      unchecked(gPos[i] = <f64>wi - lag);
      unchecked(gRate[i] = rate);
      unchecked(gLen[i] = <i32>len);
      unchecked(gAge[i] = 0);
      const pan = rnd();
      unchecked(gL[i] = Math.cos(pan * 1.5707963));
      unchecked(gR[i] = Math.sin(pan * 1.5707963));
      return;
    }
  }
}

let wetL: f64 = 0.0;
let wetR: f64 = 0.0;

export function process(n: i32, sampleRateNow: f64): void {
  if (sampleRateNow != sr) sr = sampleRateNow;
  const bpm = clamp(P(P_BPM), 40.0, 300.0);
  tickLen = sr * 60.0 / bpm / 8.0;
  const mix = P(P_MIX);
  const feed = P(P_DRUMGL);
  const dlvl = P(P_DRUMLVL);
  const og = P(P_OUTGAIN);
  const repL = P(P_REPEAT); const revL = P(P_REVERSE);
  const gr = P(P_GRAIN);
  // kick/snare voice params
  const f0 = 36.0 + P(P_KTONE) * 34.0;
  const kTau = 0.05 + P(P_KDEC) * 0.28;
  const kDrv = P(P_KDRIVE);
  const kLpC = 1.0 - Math.exp(-TWO_PI * f0 * (4.0 + kDrv * 6.0) / sr);
  const fcS = 900.0 + P(P_STONE) * 2400.0;
  const fS = 2.0 * Math.sin(3.14159265 * Math.min(fcS, sr * 0.2) / sr);
  const fb = 150.0 + P(P_STONE) * 110.0;
  const sTau = 0.03 + P(P_SDEC) * 0.18;
  const invSr = 1.0 / sr;

  for (let i = 0; i < n; i++) {
    const xl = <f64>unchecked(inL[i]);
    const xr = <f64>unchecked(inR[i]);

    // clock
    tickPos += 1.0;
    if (tickPos >= tickLen) {
      tickPos -= tickLen;
      onTick();
      tick++; if (tick >= 32) { tick = 0; bar++; }
    }

    // ---- drums ----
    let dL = 0.0; let dR = 0.0;
    if (kAct) {
      const t = kT * invSr;
      const f = f0 + f0 * 2.6 * Math.exp(-t / 0.022);
      kPh += f * invSr; if (kPh >= 1.0) kPh -= 1.0;
      const env = Math.exp(-t / kTau) * Math.min(1.0, t / 0.003);
      let s = Math.sin(TWO_PI * kPh) * env;
      s = soft(s * (1.0 + kDrv * 7.0)) * (1.0 / (1.0 + kDrv * 1.2));
      kLp1 += kLpC * (s - kLp1); kLp2 += kLpC * (kLp1 - kLp2);
      const o = kLp2 * kVel * 1.25;
      dL += o; dR += o;
      kT += 1.0;
      if (t > kTau * 7.0) kAct = false;
    }
    if (sAct) {
      const t = sT * invSr;
      const nzL = rnd() * 2.0 - 1.0; const nzR = rnd() * 2.0 - 1.0;
      sLowL += fS * sBandL; const hL = nzL - sLowL - 0.8 * sBandL; sBandL += fS * hL;
      sLowR += fS * sBandR; const hR = nzR - sLowR - 0.8 * sBandR; sBandR += fS * hR;
      const attack = Math.min(1.0, t / 0.0015);
      const envN = Math.exp(-t / sTau) * attack;
      sPh += fb * sJit * (1.0 + 0.8 * Math.exp(-t / 0.012)) * invSr; if (sPh >= 1.0) sPh -= 1.0;
      const body = Math.sin(TWO_PI * sPh) * Math.exp(-t / 0.055) * attack;
      const oL = soft((sBandL * envN * 1.8 + body * 0.55) * 1.5) * sVel * 0.6;
      const oR = soft((sBandR * envN * 1.8 + body * 0.55) * 1.5) * sVel * 0.6;
      dL += oL; dR += oR;
      sT += 1.0;
      if (t > sTau * 7.0) { sAct = false; sLowL = 0.0; sBandL = 0.0; sLowR = 0.0; sBandR = 0.0; }
    }
    dL *= dlvl; dR *= dlvl;

    const busL = xl + dL; const busR = xr + dR;

    // ---- record ----
    unchecked(bufL[wi] = <f32>(xl + dL * feed));
    unchecked(bufR[wi] = <f32>(xr + dR * feed));

    // ---- layers (all at once) ----
    rG += ((rActive ? 1.0 : 0.0) - rG) * 0.012;
    vG += ((vActive ? 1.0 : 0.0) - vG) * 0.012;
    tG += ((tActive ? 1.0 : 0.0) - tG) * 0.012;
    gcG += ((gcTicks > 0 ? 1.0 : 0.0) - gcG) * 0.004;

    let rpL = 0.0; let rpR = 0.0;
    if (rG > 0.0005) {
      const p = rStart + <f64>rPh;
      const fade = Math.min(1.0, Math.min(<f64>rPh, <f64>(rLen - rPh)) / 16.0);
      rpL = rd(bufL, p) * fade; rpR = rd(bufR, p) * fade;
      rPh++; if (rPh >= rLen) rPh = 0;
    }
    let vpL = 0.0; let vpR = 0.0;
    if (vG > 0.0005) {
      vpL = rd(bufL, vPos); vpR = rd(bufR, vPos);
      if (vActive) {
        vPos -= vRate; vRemain--;
        if (vRemain <= 0) vActive = false;
      } else vPos -= vRate;
    }
    let tpL = 0.0; let tpR = 0.0;
    if (tG > 0.0005) {
      tpL = rd(bufL, tPos); tpR = rd(bufR, tPos);
      if (tKind == 0) {
        const u = <f64>tT / <f64>tDur;
        tRate = Math.max(0.0, (1.0 - u) * (1.0 - u));
      }
      tPos += tRate;
      const lim = <f64>wi - 2.0;
      if (tPos > lim) tPos = lim;
      if (tActive) { tT++; if (tT >= tDur) tActive = false; }
    }
    let grL = 0.0; let grR = 0.0;
    if (gcTicks > 0) {
      gAcc += (6.0 + 70.0 * gr) * invSr;
      if (gAcc >= 1.0) { gAcc -= 1.0; spawnGrain(); }
    }
    for (let g = 0; g < NG; g++) {
      const age = unchecked(gAge[g]); const len = unchecked(gLen[g]);
      if (age < len) {
        const w = Math.sin(3.14159265 * <f64>age / <f64>len);
        const p = unchecked(gPos[g]);
        grL += rd(bufL, p) * w * unchecked(gL[g]);
        grR += rd(bufR, p) * w * unchecked(gR[g]);
        unchecked(gPos[g] = p + unchecked(gRate[g]));
        unchecked(gAge[g] = age + 1);
      }
    }
    const gLvl = gr * 0.8;
    grL *= gLvl; grR *= gLvl;

    // ---- combine: replace-layers share the dry, grains add on top ----
    const tot = rG + vG + tG;
    const sc = tot > 1.0 ? 1.0 / tot : 1.0;
    const dryG = Math.max(0.0, 1.0 - Math.min(1.0, tot)) * (1.0 - gcG * gr * 0.35);
    let wL = busL * dryG + sc * (rpL * rG + vpL * vG + tpL * tG) + grL * gcG;
    let wR = busR * dryG + sc * (rpR * rG + vpR * vG + tpR * tG) + grR * gcG;

    // ---- stutter gate ----
    let gTarget = 1.0;
    if (sgTicks > 0) {
      sgPh += 1.0; if (sgPh >= sgPeriod) sgPh -= sgPeriod;
      gTarget = sgPh < sgPeriod * sgDuty ? 1.0 : 0.0;
    }
    sgS += (gTarget - sgS) * 0.03;
    wL *= sgS; wR *= sgS;

    // ---- crush ----
    cM += ((cTicks > 0 ? 1.0 : 0.0) - cM) * 0.01;
    if (cM > 0.002) {
      cCnt--;
      if (cCnt <= 0) { cCnt = cHold; cHL = Math.floor(wL * cQ) / cQ; cHR = Math.floor(wR * cQ) / cQ; }
      wL = wL * (1.0 - cM) + cHL * cM;
      wR = wR * (1.0 - cM) + cHR * cM;
    }

    const oL = soft((busL * (1.0 - mix) + wL * mix) * og);
    const oR = soft((busR * (1.0 - mix) + wR * mix) * og);
    unchecked(outL[i] = <f32>oL);
    unchecked(outR[i] = <f32>oR);

    wi = (wi + 1) & MASK;
  }
}
