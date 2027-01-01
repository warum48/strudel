// Strudex DSP - AudioWorklet glue (generated file: edit js/worklet.template.js).
// One processor per module: strudex-clouds, -monsoon, -glitch, -braids, -buchla259.
// The compiled WebAssembly.Module arrives in processorOptions (the worklet scope has no fetch).
const MANIFEST = {
 "acid303": {
  "title": "Acid 303 W",
  "kind": "synth",
  "description": "Persistent monophonic acid voice: slide, stacking accent, 4x oversampled ladder and split-band drive.",
  "actions": [
   "noteOn",
   "noteOff"
  ],
  "params": [
   {
    "id": 0,
    "name": "wave",
    "label": "Wave",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 1,
    "name": "cut",
    "label": "Cutoff",
    "min": 50,
    "max": 12000,
    "default": 420,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Acid"
   },
   {
    "id": 2,
    "name": "res",
    "label": "Resonance",
    "min": 0,
    "max": 1,
    "default": 0.72,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 3,
    "name": "env",
    "label": "Env amount",
    "min": 0,
    "max": 1,
    "default": 0.55,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 4,
    "name": "decay",
    "label": "Decay",
    "min": 0.02,
    "max": 2,
    "default": 0.28,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 5,
    "name": "accent",
    "label": "Accent",
    "min": 0,
    "max": 1,
    "default": 0.65,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 6,
    "name": "slide",
    "label": "Slide time",
    "min": 0.01,
    "max": 0.4,
    "default": 0.07,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 7,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 8,
    "name": "tone",
    "label": "Tone",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 9,
    "name": "body",
    "label": "Body",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 10,
    "name": "sub",
    "label": "Sub",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 11,
    "name": "beef",
    "label": "Beef",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 12,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 13,
    "name": "attack",
    "label": "Attack",
    "min": 0.001,
    "max": 0.08,
    "default": 0.003,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 14,
    "name": "release",
    "label": "Release",
    "min": 0.01,
    "max": 0.8,
    "default": 0.06,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 15,
    "name": "drift",
    "label": "Drift (cents)",
    "min": 0,
    "max": 15,
    "default": 4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   },
   {
    "id": 16,
    "name": "level",
    "label": "Level",
    "min": 0,
    "max": 1.5,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Acid"
   }
  ]
 },
 "clouds": {
  "title": "Clouds",
  "kind": "effect",
  "description": "Granular texture processor: records its stereo input and replays it as grains, a WSOLA pitch-shifter / time-stretcher, a looping delay or a spectral processor.",
  "actions": [
   "trigger"
  ],
  "params": [
   {
    "id": 0,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 3,
    "default": 0,
    "type": "switch",
    "options": [
     "granular",
     "pitch / stretch",
     "looping delay",
     "spectral"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 1,
    "name": "quality",
    "label": "Quality",
    "min": 0,
    "max": 3,
    "default": 0,
    "type": "switch",
    "options": [
     "16 bit stereo (1 s)",
     "16 bit mono (2 s)",
     "8 bit stereo (4 s)",
     "8 bit mono (8 s)"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 2,
    "name": "freeze",
    "label": "Freeze",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "live",
     "freeze"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 3,
    "name": "in_gain",
    "label": "In gain",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Main"
   },
   {
    "id": 4,
    "name": "position",
    "label": "Position",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 5,
    "name": "size",
    "label": "Size",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 6,
    "name": "pitch",
    "label": "Pitch",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Grains"
   },
   {
    "id": 7,
    "name": "density",
    "label": "Density",
    "min": 0,
    "max": 1,
    "default": 0.75,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains",
    "hint": "0.5 = no grains, left random, right regular"
   },
   {
    "id": 8,
    "name": "texture",
    "label": "Texture",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 13,
    "name": "stretch",
    "label": "Stretch",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Grains",
    "hint": "pitch / stretch mode: analysis speed, 1 = real time"
   },
   {
    "id": 14,
    "name": "pitch_quant",
    "label": "Pitch quantise",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "free",
     "semitones"
    ],
    "rate": "k",
    "group": "Grains"
   },
   {
    "id": 9,
    "name": "blend",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 10,
    "name": "spread",
    "label": "Spread",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 11,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 12,
    "name": "reverb",
    "label": "Reverb",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 15,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Main"
   }
  ]
 },
 "monsoon": {
  "title": "Parasites Monsoon",
  "kind": "effect",
  "description": "Full Parasites Clouds DSP (MIT, original 32 kHz core + resampling): granular, stretch, looping delay, spectral, Oliverb and Resonestor. Records stereo input; feedback, reverb, freeze, reverse.",
  "actions": [
   "trigger"
  ],
  "params": [
   {
    "id": 0,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 5,
    "default": 0,
    "type": "switch",
    "options": [
     "granular",
     "stretch",
     "looping delay",
     "spectral",
     "oliverb",
     "resonestor"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 1,
    "name": "quality",
    "label": "Quality",
    "min": 0,
    "max": 3,
    "default": 0,
    "type": "switch",
    "options": [
     "16 bit stereo (1 s)",
     "16 bit mono (2 s)",
     "8 bit stereo (4 s)",
     "8 bit mono (8 s)"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 2,
    "name": "freeze",
    "label": "Freeze",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "live",
     "freeze"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 3,
    "name": "reverse",
    "label": "Grains",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "forward",
     "reverse"
    ],
    "rate": "k",
    "group": "Main"
   },
   {
    "id": 4,
    "name": "position",
    "label": "Position",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 5,
    "name": "size",
    "label": "Size",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 6,
    "name": "pitch",
    "label": "Pitch",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Grains"
   },
   {
    "id": 7,
    "name": "density",
    "label": "Density",
    "min": 0,
    "max": 1,
    "default": 0.75,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains",
    "hint": "0.5 = no grains, left random, right regular"
   },
   {
    "id": 8,
    "name": "texture",
    "label": "Texture",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 9,
    "name": "dry_wet",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 10,
    "name": "stereo_spread",
    "label": "Spread",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 11,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 12,
    "name": "reverb",
    "label": "Reverb",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 13,
    "name": "in_gain",
    "label": "In gain",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Main"
   },
   {
    "id": 14,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Main"
   }
  ]
 },
 "glitch": {
  "title": "Glitch Master",
  "kind": "effect",
  "description": "IDM bus breaker: records the live stereo input and layers beat-repeat, reverse, tape stop / pitch, grain cloud, stutter gate, crush and chaos all at once, plus optional synthetic broken kick / snare.",
  "actions": [],
  "tempo": {
   "switch": "tempo",
   "bpm": "bpm",
   "beatsPerCycle": 4
  },
  "params": [
   {
    "id": 0,
    "name": "amount",
    "label": "Amount",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 20,
    "name": "tempo",
    "label": "Tempo",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "track",
     "live"
    ],
    "rate": "k",
    "group": "Glitch",
    "hint": "track = follow the track tempo; live = use the BPM knob (also the fallback)"
   },
   {
    "id": 1,
    "name": "bpm",
    "label": "BPM",
    "min": 40,
    "max": 300,
    "default": 120,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "BPM",
    "group": "Glitch",
    "hint": "live / fallback BPM; 1/32 grid (follows the track tempo in track mode)"
   },
   {
    "id": 2,
    "name": "repeat",
    "label": "Beat repeat",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 3,
    "name": "reverse",
    "label": "Reverse",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 4,
    "name": "grain",
    "label": "Grain cloud",
    "min": 0,
    "max": 1,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 5,
    "name": "stutter",
    "label": "Stutter gate",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 6,
    "name": "tape",
    "label": "Tape stop / pitch",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 7,
    "name": "crush",
    "label": "Crush",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 8,
    "name": "chaos",
    "label": "Chaos",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 9,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Glitch"
   },
   {
    "id": 10,
    "name": "kick",
    "label": "Kick density",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Kick"
   },
   {
    "id": 11,
    "name": "kick_tone",
    "label": "Kick pitch",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Kick"
   },
   {
    "id": 12,
    "name": "kick_decay",
    "label": "Kick decay",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Kick"
   },
   {
    "id": 13,
    "name": "kick_drive",
    "label": "Kick drive",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Kick"
   },
   {
    "id": 14,
    "name": "snare",
    "label": "Snare density",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Snare"
   },
   {
    "id": 15,
    "name": "snare_tone",
    "label": "Snare tone",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Snare"
   },
   {
    "id": 16,
    "name": "snare_decay",
    "label": "Snare decay",
    "min": 0,
    "max": 1,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Snare"
   },
   {
    "id": 17,
    "name": "drum_glitch",
    "label": "Glitch the drums too",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Drums"
   },
   {
    "id": 18,
    "name": "drum_level",
    "label": "Drum level",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Drums"
   },
   {
    "id": 19,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Master"
   }
  ]
 },
 "shred": {
  "title": "Noise Shredder",
  "kind": "effect",
  "description": "Noise-first micro-glitch: stochastic crackle impulses, random read-head tears, sample-and-hold decimation, dropout gates and a short chaotic feedback loop. Free-running at audio rate, not tempo-locked.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "switch",
    "options": [
     "crackle",
     "shred",
     "wall"
    ],
    "rate": "k",
    "group": "Main",
    "hint": "crackle = impulse static; shred = torn buffer + clicks; wall = dense feedback noise"
   },
   {
    "id": 1,
    "name": "density",
    "label": "Density",
    "min": 0,
    "max": 1,
    "default": 0.65,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Crackle",
    "hint": "impulses per second, ~15..5000"
   },
   {
    "id": 2,
    "name": "grain",
    "label": "Grain",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Crackle",
    "hint": "burst length 0.1..12 ms"
   },
   {
    "id": 3,
    "name": "chaos",
    "label": "Chaos",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Tear",
    "hint": "read-head jump rate and dropout frequency"
   },
   {
    "id": 4,
    "name": "tone",
    "label": "Tone",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Tear",
    "hint": "resonant bandpass center, 220 Hz..10 kHz"
   },
   {
    "id": 5,
    "name": "crush",
    "label": "Crush",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Tear",
    "hint": "sample-and-hold + bit decimation"
   },
   {
    "id": 6,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Feedback",
    "hint": "short 0.5..20 ms chaotic feedback loop"
   },
   {
    "id": 7,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Master",
    "hint": "post-noise saturation"
   },
   {
    "id": 8,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Master"
   },
   {
    "id": 9,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Master"
   }
  ]
 },
 "scar": {
  "title": "Data Scar",
  "kind": "effect",
  "description": "Digital fault engine in the spirit of Alva Noto / Pan Sonic: stochastic micro-events (sine data blips, sub pressure, resonant scars, buffer stutters, dropouts, staircase bit faults, electrical bursts) plus a continuous fault bus. Cold, minimal, high dynamic contrast, free-running.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "palette",
    "label": "Palette",
    "min": 0,
    "max": 3,
    "default": 3,
    "type": "switch",
    "options": [
     "data",
     "voltage",
     "fault",
     "all"
    ],
    "rate": "k",
    "group": "Main",
    "hint": "data = blips/bits/drops; voltage = sub/bursts; fault = scars/stutters; all = every archetype"
   },
   {
    "id": 1,
    "name": "rate",
    "label": "Rate",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Events",
    "hint": "events per second, 0.3..3000 (slow to fast)"
   },
   {
    "id": 2,
    "name": "length",
    "label": "Length",
    "min": 0,
    "max": 1,
    "default": 0.55,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Events",
    "hint": "event duration 1 ms..1 s (short clicks to long chunks)"
   },
   {
    "id": 16,
    "name": "wave",
    "label": "Wave",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Events",
    "hint": "share of events that become sustained glitch waves (longer, slow inharmonic drift)"
   },
   {
    "id": 3,
    "name": "scatter",
    "label": "Scatter",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Events",
    "hint": "pitch, timing and stereo randomness"
   },
   {
    "id": 4,
    "name": "register",
    "label": "Register",
    "min": 0,
    "max": 1,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Events",
    "hint": "spectral center 40 Hz..12 kHz"
   },
   {
    "id": 5,
    "name": "amp",
    "label": "Amp",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Events",
    "hint": "event level and dynamic contrast"
   },
   {
    "id": 6,
    "name": "tear",
    "label": "Tear",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "read-head jumps and buffer stutter"
   },
   {
    "id": 7,
    "name": "decim",
    "label": "Decim",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "sample-and-hold 1..64 samples and 8..2 bit reduction"
   },
   {
    "id": 8,
    "name": "drop",
    "label": "Dropouts",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "hard silence windows and edge clicks"
   },
   {
    "id": 9,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "short 0.2..25 ms modulated feedback"
   },
   {
    "id": 10,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "cold overload / voltage saturation"
   },
   {
    "id": 11,
    "name": "tone",
    "label": "Tone",
    "min": 0,
    "max": 1,
    "default": 0.55,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "high-pass tilt: sub pressure to cold hiss"
   },
   {
    "id": 12,
    "name": "space",
    "label": "Space",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "stereo decorrelation and event pan"
   },
   {
    "id": 13,
    "name": "density",
    "label": "Dust",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Fault bus",
    "hint": "fine continuous data dust floor"
   },
   {
    "id": 14,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Master"
   },
   {
    "id": 15,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 0.65,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Master"
   },
   {
    "id": 17,
    "name": "lfo_rate",
    "label": "LFO rate",
    "min": 0,
    "max": 1,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "LFO",
    "hint": "modulation frequency 0.05..200 Hz (exponential)"
   },
   {
    "id": 18,
    "name": "lfo_shape",
    "label": "LFO shape",
    "min": 0,
    "max": 3,
    "default": 1,
    "type": "switch",
    "options": [
     "sine",
     "stepped",
     "ramp",
     "tri"
    ],
    "rate": "k",
    "group": "LFO",
    "hint": "stepped = hard staircase jumps instead of a smooth sine"
   },
   {
    "id": 19,
    "name": "lfo_depth",
    "label": "LFO depth",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "LFO",
    "hint": "pitch, filter and feedback modulation depth"
   },
   {
    "id": 20,
    "name": "lfo_steps",
    "label": "LFO steps",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "LFO",
    "hint": "staircase resolution for stepped shape, 2..16 steps per cycle"
   }
  ]
 },
 "superverb": {
  "title": "Superverb",
  "kind": "effect",
  "description": "Multi-model algorithmic reverb: hall, room, chamber, cathedral, plate, spring, gated, swell, reverse, tremolo, echo, mod, poly, dyna, auto-inf. Shared decay / size / damping / modulation / early reflections, freeze, ducking and filters.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "mode",
    "label": "Model",
    "min": 0,
    "max": 14,
    "default": 0,
    "type": "switch",
    "options": [
     "hall",
     "room",
     "chamber",
     "cathedral",
     "plate",
     "spring",
     "gated",
     "swell",
     "reverse",
     "tremolo",
     "echo",
     "mod",
     "poly",
     "dyna",
     "auto-inf"
    ],
    "rate": "k",
    "group": "Model"
   },
   {
    "id": 1,
    "name": "decay",
    "label": "Decay (T60)",
    "min": 0.1,
    "max": 60,
    "default": 3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "s",
    "scale": "log",
    "group": "Tank"
   },
   {
    "id": 2,
    "name": "size",
    "label": "Size",
    "min": 0.5,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank",
    "hint": "scales the delay lines; spring: spring length"
   },
   {
    "id": 3,
    "name": "predelay",
    "label": "Pre-delay",
    "min": 0,
    "max": 250,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.5,
    "unit": "ms",
    "group": "Tank"
   },
   {
    "id": 4,
    "name": "diffusion",
    "label": "Diffusion",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank",
    "hint": "spring: dispersion (chirp)"
   },
   {
    "id": 5,
    "name": "damping",
    "label": "Damping",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank",
    "hint": "high-frequency decay"
   },
   {
    "id": 6,
    "name": "bass",
    "label": "Bass decay x",
    "min": 0.5,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank",
    "hint": "low-frequency decay multiplier (FDN models)"
   },
   {
    "id": 7,
    "name": "mod_depth",
    "label": "Mod depth",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Motion",
    "hint": "tank modulation; tremolo: tremolo depth"
   },
   {
    "id": 8,
    "name": "mod_rate",
    "label": "Mod rate",
    "min": 0.05,
    "max": 4,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Motion",
    "hint": "tremolo: LFO rate"
   },
   {
    "id": 9,
    "name": "early",
    "label": "Early refl.",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Motion",
    "hint": "level of the early-reflection taps (not plate / spring)"
   },
   {
    "id": 10,
    "name": "character",
    "label": "Character",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Motion",
    "hint": "gated: hold time; swell: ramp time; spring: drive / boing; reverse: grain length; echo: feedback; poly: shifter window"
   },
   {
    "id": 11,
    "name": "freeze",
    "label": "Freeze",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "off",
     "freeze"
    ],
    "rate": "k",
    "group": "Motion"
   },
   {
    "id": 12,
    "name": "duck",
    "label": "Duck",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output",
    "hint": "wet is lowered while the dry signal plays"
   },
   {
    "id": 13,
    "name": "low_cut",
    "label": "Low cut",
    "min": 50,
    "max": 1000,
    "default": 50,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "Hz",
    "scale": "log",
    "group": "Output",
    "hint": "50 = off"
   },
   {
    "id": 14,
    "name": "high_cut",
    "label": "High cut",
    "min": 1000,
    "max": 20000,
    "default": 20000,
    "type": "knob",
    "rate": "k",
    "step": 10,
    "unit": "Hz",
    "scale": "log",
    "group": "Output",
    "hint": "20000 = off"
   },
   {
    "id": 15,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 16,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 17,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "shimmer": {
  "title": "Shimmer",
  "kind": "effect",
  "description": "Pitch-shifting reverb on an FDN tank: classic octave cascade, dual voices, pre-shift, post-shift, granular cloud, swell. Detune, tone, loop low cut, freeze, ducking.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "mode",
    "label": "Model",
    "min": 0,
    "max": 5,
    "default": 0,
    "type": "switch",
    "options": [
     "classic",
     "dual",
     "pre-shift",
     "post-shift",
     "granular",
     "swell"
    ],
    "rate": "k",
    "group": "Model"
   },
   {
    "id": 1,
    "name": "decay",
    "label": "Decay (T60)",
    "min": 0.1,
    "max": 60,
    "default": 6,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "s",
    "scale": "log",
    "group": "Tank"
   },
   {
    "id": 2,
    "name": "size",
    "label": "Size",
    "min": 0.5,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank"
   },
   {
    "id": 3,
    "name": "predelay",
    "label": "Pre-delay",
    "min": 0,
    "max": 250,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.5,
    "unit": "ms",
    "group": "Tank"
   },
   {
    "id": 4,
    "name": "diffusion",
    "label": "Diffusion",
    "min": 0,
    "max": 1,
    "default": 0.75,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank"
   },
   {
    "id": 5,
    "name": "damping",
    "label": "Damping",
    "min": 0,
    "max": 1,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank"
   },
   {
    "id": 13,
    "name": "mod_depth",
    "label": "Mod depth",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tank"
   },
   {
    "id": 6,
    "name": "shimmer",
    "label": "Shimmer",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Shimmer",
    "hint": "amount of shifted signal fed back (pre / post: blended in)"
   },
   {
    "id": 7,
    "name": "pitch",
    "label": "Pitch",
    "min": -24,
    "max": 24,
    "default": 12,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Shimmer"
   },
   {
    "id": 8,
    "name": "pitch2",
    "label": "Pitch 2",
    "min": -24,
    "max": 24,
    "default": 7,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Shimmer",
    "hint": "0 = voice 2 off; dual / granular modes"
   },
   {
    "id": 9,
    "name": "detune",
    "label": "Detune",
    "min": 0,
    "max": 50,
    "default": 8,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "cents",
    "group": "Shimmer",
    "hint": "left +, right - : stereo spread of the shifted voices"
   },
   {
    "id": 10,
    "name": "grain",
    "label": "Window",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Shimmer",
    "hint": "shifter window / grain length, 20..200 ms"
   },
   {
    "id": 19,
    "name": "spread",
    "label": "Spread",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Shimmer",
    "hint": "granular: random pitch spread (0..12 st); swell: ramp time"
   },
   {
    "id": 11,
    "name": "tone",
    "label": "Loop tone",
    "min": 500,
    "max": 16000,
    "default": 7000,
    "type": "knob",
    "rate": "k",
    "step": 10,
    "unit": "Hz",
    "scale": "log",
    "group": "Shimmer",
    "hint": "low pass on the shifted signal"
   },
   {
    "id": 12,
    "name": "low_cut",
    "label": "Loop low cut",
    "min": 50,
    "max": 1000,
    "default": 150,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "Hz",
    "scale": "log",
    "group": "Shimmer",
    "hint": "50 = off"
   },
   {
    "id": 14,
    "name": "freeze",
    "label": "Freeze",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "off",
     "freeze"
    ],
    "rate": "k",
    "group": "Output"
   },
   {
    "id": 15,
    "name": "duck",
    "label": "Duck",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 16,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 17,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 18,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "afterneath": {
  "title": "Afterneath",
  "kind": "effect",
  "description": "Otherworldly smear reverb: a short-delay tank inside the feedback loop of a lo-fi long delay. Drag stretches the tank from a tight room to a giant pitch-smeared cave; tuned modes quantise the smear to a musical scale.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 6,
    "default": 0,
    "type": "switch",
    "options": [
     "free",
     "chromatic",
     "major",
     "minor",
     "pentatonic",
     "whole tone",
     "dorian"
    ],
    "rate": "k",
    "group": "Tuning",
    "hint": "free = continuous Length; the others snap the smear pitch to the scale"
   },
   {
    "id": 1,
    "name": "length",
    "label": "Length",
    "min": 0,
    "max": 1,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Delay",
    "hint": "long delay time, 25 ms .. 800 ms (exponential)"
   },
   {
    "id": 2,
    "name": "drag",
    "label": "Drag",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Smear",
    "hint": "stretches the short-delay tank: tight room -> giant cave"
   },
   {
    "id": 3,
    "name": "diffuse",
    "label": "Diffuse",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Smear"
   },
   {
    "id": 4,
    "name": "reflect",
    "label": "Reflect",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Smear",
    "hint": "feedback; high values self-oscillate"
   },
   {
    "id": 5,
    "name": "dampen",
    "label": "Dampen",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tone"
   },
   {
    "id": 6,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 7,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "rainbow": {
  "title": "Rainbow",
  "kind": "effect",
  "description": "Polyphonic pitch mesmerizer: two pitch-shifted voices over the dry signal with a magic feedback path that glides and self-oscillates.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "pitch1",
    "label": "Pitch 1",
    "min": -24,
    "max": 24,
    "default": 7,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "st",
    "group": "Voices"
   },
   {
    "id": 1,
    "name": "pitch2",
    "label": "Pitch 2",
    "min": -24,
    "max": 24,
    "default": 12,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "st",
    "group": "Voices"
   },
   {
    "id": 2,
    "name": "primary",
    "label": "Primary",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Voices"
   },
   {
    "id": 3,
    "name": "secondary",
    "label": "Secondary",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Voices"
   },
   {
    "id": 4,
    "name": "tracking",
    "label": "Tracking",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Voices",
    "hint": "high tracks fast and grainy, low is smooth"
   },
   {
    "id": 5,
    "name": "tone",
    "label": "Tone",
    "min": 200,
    "max": 12000,
    "default": 6000,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "Hz",
    "scale": "log",
    "group": "Tone"
   },
   {
    "id": 6,
    "name": "magic",
    "label": "Magic",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Magic",
    "hint": "feedback: repeats pile up into glissando / oscillation"
   },
   {
    "id": 7,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.85,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 8,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "avalanche": {
  "title": "Avalanche",
  "kind": "effect",
  "description": "Stereo delay + reverb: a modulated tape-like delay feeding a small FDN reverb.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "time",
    "label": "Time",
    "min": 10,
    "max": 2000,
    "default": 375,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "ms",
    "scale": "log",
    "group": "Delay"
   },
   {
    "id": 1,
    "name": "repeats",
    "label": "Repeats",
    "min": 0,
    "max": 0.95,
    "default": 0.45,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Delay"
   },
   {
    "id": 2,
    "name": "tone",
    "label": "Tone",
    "min": 100,
    "max": 16000,
    "default": 5000,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "Hz",
    "scale": "log",
    "group": "Delay"
   },
   {
    "id": 3,
    "name": "delay_mix",
    "label": "Delay mix",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Delay"
   },
   {
    "id": 4,
    "name": "reverb",
    "label": "Reverb",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Reverb"
   },
   {
    "id": 5,
    "name": "decay",
    "label": "Decay (T60)",
    "min": 0.3,
    "max": 30,
    "default": 4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "s",
    "scale": "log",
    "group": "Reverb"
   },
   {
    "id": 6,
    "name": "mod_depth",
    "label": "Mod depth",
    "min": 0,
    "max": 1,
    "default": 0.15,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Motion"
   },
   {
    "id": 7,
    "name": "mod_rate",
    "label": "Mod rate",
    "min": 0.05,
    "max": 6,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Motion"
   },
   {
    "id": 8,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 9,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 10,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "phase": {
  "title": "Phase",
  "kind": "effect",
  "description": "Classic analog-style phaser: 4 / 6 / 8 allpass stages swept by a sine LFO, with feedback resonance and a stereo LFO offset.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "rate",
    "label": "Rate",
    "min": 0.02,
    "max": 10,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Sweep"
   },
   {
    "id": 1,
    "name": "depth",
    "label": "Depth",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Sweep"
   },
   {
    "id": 2,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 0.95,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Sweep",
    "hint": "resonance of the allpass chain"
   },
   {
    "id": 3,
    "name": "stages",
    "label": "Stages",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "switch",
    "options": [
     "4",
     "6",
     "8"
    ],
    "rate": "k",
    "group": "Sweep"
   },
   {
    "id": 4,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 5,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 6,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "phase12": {
  "title": "Phase 12",
  "kind": "effect",
  "description": "Long 6 / 12-stage phaser with feedback resonance, input drive and a sine or triangle sweep (in the spirit of the 12-stage Moogerfooger).",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "rate",
    "label": "Rate",
    "min": 0.02,
    "max": 10,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Sweep"
   },
   {
    "id": 1,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 1,
    "default": 1,
    "type": "switch",
    "options": [
     "6-stage",
     "12-stage"
    ],
    "rate": "k",
    "group": "Sweep"
   },
   {
    "id": 2,
    "name": "depth",
    "label": "Depth",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Sweep"
   },
   {
    "id": 3,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 0.95,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Sweep"
   },
   {
    "id": 5,
    "name": "shape",
    "label": "Shape",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "sine",
     "triangle"
    ],
    "rate": "k",
    "group": "Sweep"
   },
   {
    "id": 4,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Tone"
   },
   {
    "id": 6,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 7,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "chorus": {
  "title": "Chorus",
  "kind": "effect",
  "description": "Analog BBD-style chorus / vibrato: two modulated short-delay taps per channel, quadrature stereo LFO, warm input low-pass and optional feedback.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "rate",
    "label": "Rate",
    "min": 0.02,
    "max": 12,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Modulation"
   },
   {
    "id": 1,
    "name": "depth",
    "label": "Depth",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation"
   },
   {
    "id": 2,
    "name": "delay",
    "label": "Delay",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation",
    "hint": "base delay, 5..30 ms"
   },
   {
    "id": 3,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 0.9,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation",
    "hint": "0 = chorus, higher = flanger-ish"
   },
   {
    "id": 4,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "chorus",
     "vibrato"
    ],
    "rate": "k",
    "group": "Output"
   },
   {
    "id": 5,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 1,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 6,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 7,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "envelope": {
  "title": "Envelope Filter",
  "kind": "effect",
  "description": "Moog-style ladder low-pass driven by the input envelope: an auto-wah with resonance, input drive and adjustable envelope attack / release.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "cutoff",
    "label": "Cutoff",
    "min": 50,
    "max": 8000,
    "default": 400,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "Hz",
    "scale": "log",
    "group": "Filter"
   },
   {
    "id": 1,
    "name": "env",
    "label": "Env amount",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Filter",
    "hint": "how far the envelope opens the filter (up to 6 octaves)"
   },
   {
    "id": 4,
    "name": "resonance",
    "label": "Resonance",
    "min": 0,
    "max": 0.95,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Filter"
   },
   {
    "id": 5,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Filter"
   },
   {
    "id": 2,
    "name": "attack",
    "label": "Attack",
    "min": 0.0005,
    "max": 1,
    "default": 0.01,
    "type": "knob",
    "rate": "k",
    "step": 0.0005,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 3,
    "name": "release",
    "label": "Release",
    "min": 0.002,
    "max": 2,
    "default": 0.15,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 6,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 7,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "filterbank": {
  "title": "Filter Bank",
  "kind": "effect",
  "description": "Rhythmic resonant filter bank: eight band-pass resonators opened and closed by a step sequencer (sweep, down, pulse, random, chord).",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "rate",
    "label": "Rate",
    "min": 0.02,
    "max": 12,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Sequence"
   },
   {
    "id": 1,
    "name": "mode",
    "label": "Mode",
    "min": 0,
    "max": 4,
    "default": 0,
    "type": "switch",
    "options": [
     "sweep",
     "down",
     "pulse",
     "random",
     "chord"
    ],
    "rate": "k",
    "group": "Sequence"
   },
   {
    "id": 2,
    "name": "depth",
    "label": "Depth",
    "min": 0,
    "max": 1,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Sequence"
   },
   {
    "id": 3,
    "name": "resonance",
    "label": "Resonance",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Filter"
   },
   {
    "id": 4,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 5,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "warps": {
  "title": "Warps",
  "kind": "effect",
  "description": "Meta-modulator: crossfade, wavefold, analog / digital ring mod, XOR, comparator and a Hilbert frequency shifter, driven by the stereo input and an internal carrier oscillator.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "algo",
    "label": "Algorithm",
    "min": 0,
    "max": 6,
    "default": 1,
    "type": "switch",
    "options": [
     "crossfade",
     "wavefold",
     "ring mod",
     "digital ring",
     "xor",
     "comparator",
     "freq shifter"
    ],
    "rate": "k",
    "group": "Modulator"
   },
   {
    "id": 1,
    "name": "mod_src",
    "label": "Modulator",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "switch",
    "options": [
     "oscillator",
     "input (mid)",
     "input (side)"
    ],
    "rate": "k",
    "group": "Modulator"
   },
   {
    "id": 2,
    "name": "wave",
    "label": "Osc wave",
    "min": 0,
    "max": 3,
    "default": 2,
    "type": "switch",
    "options": [
     "sine",
     "triangle",
     "saw",
     "square"
    ],
    "rate": "k",
    "group": "Oscillator"
   },
   {
    "id": 3,
    "name": "pitch",
    "label": "Pitch",
    "min": -36,
    "max": 36,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "st",
    "group": "Oscillator",
    "hint": "relative to A3 (220 Hz)"
   },
   {
    "id": 4,
    "name": "timbre",
    "label": "Timbre",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulator",
    "hint": "fold amount / ring depth / comparator window / shifter blend"
   },
   {
    "id": 5,
    "name": "osc_mix",
    "label": "Osc blend",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Oscillator"
   },
   {
    "id": 6,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulator"
   },
   {
    "id": 7,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 8,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 0.9,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "beads": {
  "title": "Beads",
  "kind": "effect",
  "description": "Granular delay: records the stereo input and replays it as overlapping grains with position, size, pitch, density, window shape, spread, feedback, freeze and three tap modes.",
  "actions": [],
  "params": [
   {
    "id": 0,
    "name": "position",
    "label": "Position",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 1,
    "name": "size",
    "label": "Size",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains",
    "hint": "grain length 20..500 ms"
   },
   {
    "id": 2,
    "name": "pitch",
    "label": "Pitch",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Grains"
   },
   {
    "id": 3,
    "name": "density",
    "label": "Density",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 4,
    "name": "shape",
    "label": "Window",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains",
    "hint": "hann -> triangle"
   },
   {
    "id": 5,
    "name": "spread",
    "label": "Spread",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Grains"
   },
   {
    "id": 6,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 1,
    "default": 0.15,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 7,
    "name": "freeze",
    "label": "Freeze",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "live",
     "freeze"
    ],
    "rate": "k",
    "group": "Blend"
   },
   {
    "id": 8,
    "name": "tap",
    "label": "Tap mode",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "switch",
    "options": [
     "even",
     "scatter",
     "reverse"
    ],
    "rate": "k",
    "group": "Blend"
   },
   {
    "id": 9,
    "name": "mix",
    "label": "Dry / wet",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Blend"
   },
   {
    "id": 10,
    "name": "out_gain",
    "label": "Out gain",
    "min": 0,
    "max": 1.5,
    "default": 0.9,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   },
   {
    "id": 11,
    "name": "in_gain",
    "label": "In gain",
    "min": 0,
    "max": 2,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   }
  ]
 },
 "braids": {
  "title": "Braids",
  "kind": "synth",
  "description": "Macro oscillator, 21 models. Monophonic: noteOn / noteOff drive pitch, gate and the triggered models.",
  "actions": [
   "noteOn",
   "noteOff"
  ],
  "params": [
   {
    "id": 0,
    "name": "model",
    "label": "Model",
    "min": 0,
    "max": 20,
    "default": 0,
    "type": "switch",
    "options": [
     "csaw",
     "morph",
     "saw+square",
     "sine/tri fold",
     "buzz",
     "sync",
     "triple saw",
     "saw swarm",
     "fm",
     "feedback fm",
     "vowel",
     "wavetable",
     "additive",
     "pluck",
     "noise",
     "kick",
     "hat",
     "snare",
     "dust",
     "bells",
     "toy"
    ],
    "rate": "k",
    "group": "Oscillator"
   },
   {
    "id": 1,
    "name": "timbre",
    "label": "Timbre",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Oscillator"
   },
   {
    "id": 2,
    "name": "color",
    "label": "Color",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Oscillator"
   },
   {
    "id": 3,
    "name": "coarse",
    "label": "Coarse",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "st",
    "group": "Pitch"
   },
   {
    "id": 4,
    "name": "fine",
    "label": "Fine",
    "min": -50,
    "max": 50,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "cents",
    "group": "Pitch"
   },
   {
    "id": 5,
    "name": "fm",
    "label": "FM depth",
    "min": 0,
    "max": 48,
    "default": 12,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "st per 1.0",
    "group": "Pitch",
    "hint": "scales the CV pitch input"
   },
   {
    "id": 6,
    "name": "vib_depth",
    "label": "Vibrato",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Pitch"
   },
   {
    "id": 7,
    "name": "vib_rate",
    "label": "Vibrato rate",
    "min": 0.1,
    "max": 20,
    "default": 5,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "Hz",
    "scale": "log",
    "group": "Pitch"
   },
   {
    "id": 8,
    "name": "glide",
    "label": "Glide",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "group": "Pitch"
   },
   {
    "id": 9,
    "name": "level",
    "label": "Level",
    "min": 0,
    "max": 1.5,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   },
   {
    "id": 14,
    "name": "vca_mode",
    "label": "VCA",
    "min": 0,
    "max": 1,
    "default": 1,
    "type": "switch",
    "options": [
     "drone",
     "envelope"
    ],
    "rate": "k",
    "group": "Envelope"
   },
   {
    "id": 10,
    "name": "attack",
    "label": "Attack",
    "min": 0.0005,
    "max": 4,
    "default": 0.005,
    "type": "knob",
    "rate": "k",
    "step": 0.0005,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 11,
    "name": "decay",
    "label": "Decay",
    "min": 0.001,
    "max": 4,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 12,
    "name": "sustain",
    "label": "Sustain",
    "min": 0,
    "max": 1,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Envelope"
   },
   {
    "id": 13,
    "name": "release",
    "label": "Release",
    "min": 0.001,
    "max": 6,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 15,
    "name": "env_timbre",
    "label": "Env > timbre",
    "min": -1,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Envelope"
   },
   {
    "id": 16,
    "name": "env_color",
    "label": "Env > color",
    "min": -1,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Envelope"
   },
   {
    "id": 17,
    "name": "env_pitch",
    "label": "Env > pitch",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "st",
    "group": "Envelope"
   },
   {
    "id": 18,
    "name": "bits",
    "label": "Bits",
    "min": 1,
    "max": 16,
    "default": 16,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Output"
   },
   {
    "id": 19,
    "name": "rate",
    "label": "Rate reduce",
    "min": 1,
    "max": 64,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Output"
   },
   {
    "id": 20,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": -1,
    "name": "cv_timbre",
    "label": "Timbre CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 0,
    "group": "CV inputs"
   },
   {
    "id": -1,
    "name": "cv_color",
    "label": "Color CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 1,
    "group": "CV inputs"
   },
   {
    "id": -1,
    "name": "cv_pitch",
    "label": "Pitch CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 2,
    "group": "CV inputs"
   }
  ]
 },
 "akkord": {
  "title": "Akkord",
  "kind": "synth",
  "description": "Dub chord voice: one note plays a chord, moving harmonics, filter with an envelope echo ladder.",
  "actions": [
   "noteOn",
   "noteOff"
  ],
  "params": [
   {
    "id": 0,
    "name": "chord",
    "label": "Chord",
    "min": 0,
    "max": 8,
    "default": 1,
    "type": "switch",
    "options": [
     "min",
     "m7",
     "m9",
     "7sus4",
     "maj7",
     "m11",
     "5th",
     "maj",
     "single"
    ],
    "rate": "k",
    "group": "Chord"
   },
   {
    "id": 1,
    "name": "inversion",
    "label": "Inversion",
    "min": 0,
    "max": 4,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Osc"
   },
   {
    "id": 2,
    "name": "detune",
    "label": "Detune",
    "min": 0,
    "max": 40,
    "default": 9,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "group": "Osc"
   },
   {
    "id": 3,
    "name": "pulse",
    "label": "Saw > pulse",
    "min": 0,
    "max": 1,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Osc"
   },
   {
    "id": 4,
    "name": "sub",
    "label": "Sub",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Osc"
   },
   {
    "id": 5,
    "name": "noise",
    "label": "Noise",
    "min": 0,
    "max": 1,
    "default": 0.05,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Osc"
   },
   {
    "id": 6,
    "name": "harm",
    "label": "Harmonics",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Osc"
   },
   {
    "id": 7,
    "name": "hratio",
    "label": "Harm ratio",
    "min": 0.001,
    "max": 4,
    "default": 0.01,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Osc"
   },
   {
    "id": 23,
    "name": "filter",
    "label": "Filter",
    "min": 0,
    "max": 5,
    "default": 0,
    "type": "switch",
    "options": [
     "lp12",
     "lp24",
     "bandpass",
     "highpass",
     "notch",
     "phaser"
    ],
    "rate": "k",
    "group": "Filter"
   },
   {
    "id": 24,
    "name": "shaper",
    "label": "Shaper",
    "min": 0,
    "max": 4,
    "default": 0,
    "type": "switch",
    "options": [
     "soft",
     "hard",
     "fold",
     "asym",
     "sine"
    ],
    "rate": "k",
    "group": "Amp"
   },
   {
    "id": 8,
    "name": "cutoff",
    "label": "Cutoff",
    "min": 60,
    "max": 12000,
    "default": 500,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Filter"
   },
   {
    "id": 9,
    "name": "resonance",
    "label": "Resonance",
    "min": 0,
    "max": 1,
    "default": 0.35,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Filter"
   },
   {
    "id": 10,
    "name": "env_amt",
    "label": "Env amount",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Filter"
   },
   {
    "id": 11,
    "name": "fdecay",
    "label": "Filter decay",
    "min": 0.02,
    "max": 2,
    "default": 0.22,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Filter"
   },
   {
    "id": 12,
    "name": "ladder",
    "label": "Echo ladder",
    "min": 0,
    "max": 0.95,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Filter"
   },
   {
    "id": 13,
    "name": "ladder_step",
    "label": "Ladder step (s)",
    "min": 0.02,
    "max": 1,
    "default": 0.333,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Filter"
   },
   {
    "id": 14,
    "name": "pump",
    "label": "Ladder > volume",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Filter"
   },
   {
    "id": 15,
    "name": "lfo",
    "label": "Filter LFO",
    "min": 0,
    "max": 1,
    "default": 0.15,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Filter"
   },
   {
    "id": 16,
    "name": "attack",
    "label": "Attack",
    "min": 0.001,
    "max": 2,
    "default": 0.004,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Amp"
   },
   {
    "id": 17,
    "name": "decay",
    "label": "Decay",
    "min": 0.02,
    "max": 4,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Amp"
   },
   {
    "id": 18,
    "name": "sustain",
    "label": "Sustain",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Amp"
   },
   {
    "id": 19,
    "name": "release",
    "label": "Release",
    "min": 0.02,
    "max": 6,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Amp"
   },
   {
    "id": 20,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.25,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Amp"
   },
   {
    "id": 21,
    "name": "width",
    "label": "Width",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Amp"
   },
   {
    "id": 22,
    "name": "level",
    "label": "Level",
    "min": 0,
    "max": 1.5,
    "default": 0.9,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Amp"
   }
  ]
 },
 "dubecho": {
  "title": "Dub Echo",
  "kind": "effect",
  "description": "Tempo-synced echo with high/low pass and saturation in the feedback loop.",
  "actions": [],
  "tempo": {
   "switch": "tempo",
   "bpm": "bpm",
   "beatsPerCycle": 4
  },
  "params": [
   {
    "id": 0,
    "name": "time",
    "label": "Time",
    "min": 0,
    "max": 5,
    "default": 2,
    "type": "switch",
    "options": [
     "1/16",
     "1/8",
     "3/16",
     "1/4",
     "3/8",
     "1/2"
    ],
    "rate": "k",
    "group": "Echo"
   },
   {
    "id": 1,
    "name": "feedback",
    "label": "Feedback",
    "min": 0,
    "max": 1.15,
    "default": 0.62,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Echo"
   },
   {
    "id": 2,
    "name": "hp",
    "label": "Loop low cut",
    "min": 20,
    "max": 2000,
    "default": 250,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Echo"
   },
   {
    "id": 3,
    "name": "lp",
    "label": "Loop high cut",
    "min": 400,
    "max": 14000,
    "default": 2800,
    "type": "knob",
    "rate": "k",
    "step": 10,
    "group": "Echo"
   },
   {
    "id": 4,
    "name": "drive",
    "label": "Drive",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Echo"
   },
   {
    "id": 5,
    "name": "wobble",
    "label": "Wobble",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Echo"
   },
   {
    "id": 6,
    "name": "pingpong",
    "label": "Stereo",
    "min": 0,
    "max": 1,
    "default": 1,
    "type": "switch",
    "options": [
     "straight",
     "ping-pong"
    ],
    "rate": "k",
    "group": "Echo"
   },
   {
    "id": 7,
    "name": "mix",
    "label": "Echo level",
    "min": 0,
    "max": 1.5,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Echo"
   },
   {
    "id": 8,
    "name": "tempo",
    "label": "Tempo",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "switch",
    "options": [
     "track",
     "live"
    ],
    "rate": "k",
    "group": "Echo"
   },
   {
    "id": 9,
    "name": "bpm",
    "label": "BPM",
    "min": 40,
    "max": 300,
    "default": 120,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "group": "Echo"
   }
  ]
 },
 "buchla259": {
  "title": "Buchla 259",
  "kind": "synth",
  "description": "Complex waveform generator: principal + modulation oscillator (FM / AM / external input), cascaded wavefolder, vactrol low pass gate. Monophonic.",
  "actions": [
   "noteOn",
   "noteOff"
  ],
  "params": [
   {
    "id": 0,
    "name": "coarse",
    "label": "Coarse",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "st",
    "group": "Principal"
   },
   {
    "id": 1,
    "name": "fine",
    "label": "Fine",
    "min": -50,
    "max": 50,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "cents",
    "group": "Principal"
   },
   {
    "id": 18,
    "name": "glide",
    "label": "Glide",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "group": "Principal"
   },
   {
    "id": 21,
    "name": "drift",
    "label": "Drift",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Principal"
   },
   {
    "id": 2,
    "name": "mod_track",
    "label": "Mod range",
    "min": 0,
    "max": 1,
    "default": 1,
    "type": "switch",
    "options": [
     "free (Hz)",
     "ratio"
    ],
    "rate": "k",
    "group": "Modulation"
   },
   {
    "id": 3,
    "name": "mod_ratio",
    "label": "Mod ratio",
    "min": 0.05,
    "max": 16,
    "default": 1.5,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "scale": "log",
    "group": "Modulation"
   },
   {
    "id": 4,
    "name": "mod_freq",
    "label": "Mod freq",
    "min": 0.05,
    "max": 8000,
    "default": 4,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "unit": "Hz",
    "scale": "log",
    "group": "Modulation"
   },
   {
    "id": 5,
    "name": "mod_wave",
    "label": "Mod wave",
    "min": 0,
    "max": 3,
    "default": 0,
    "type": "switch",
    "options": [
     "sine",
     "triangle",
     "square",
     "saw"
    ],
    "rate": "k",
    "group": "Modulation"
   },
   {
    "id": 6,
    "name": "fm_index",
    "label": "FM index",
    "min": 0,
    "max": 12,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation"
   },
   {
    "id": 7,
    "name": "am",
    "label": "AM / ring",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation"
   },
   {
    "id": 8,
    "name": "mod_mix",
    "label": "Mod out",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation"
   },
   {
    "id": 19,
    "name": "mod_ext",
    "label": "External mod",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Modulation",
    "hint": "replaces the mod oscillator with the audio input"
   },
   {
    "id": 9,
    "name": "timbre",
    "label": "Timbre",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Timbre"
   },
   {
    "id": 10,
    "name": "order",
    "label": "Order",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Timbre"
   },
   {
    "id": 11,
    "name": "symmetry",
    "label": "Symmetry",
    "min": -1,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Timbre"
   },
   {
    "id": 12,
    "name": "shape",
    "label": "Fold shape",
    "min": 0,
    "max": 1,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Timbre",
    "hint": "0 sine fold, 1 triangle fold"
   },
   {
    "id": 13,
    "name": "lpg_mode",
    "label": "LPG",
    "min": 0,
    "max": 3,
    "default": 3,
    "type": "switch",
    "options": [
     "off (drone)",
     "vca",
     "low pass",
     "vca + low pass"
    ],
    "rate": "k",
    "group": "Low pass gate"
   },
   {
    "id": 14,
    "name": "lpg_decay",
    "label": "LPG decay",
    "min": 0.005,
    "max": 4,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "scale": "log",
    "group": "Low pass gate"
   },
   {
    "id": 15,
    "name": "lpg_attack",
    "label": "LPG attack",
    "min": 0.0005,
    "max": 0.2,
    "default": 0.003,
    "type": "knob",
    "rate": "k",
    "step": 0.0005,
    "unit": "s",
    "scale": "log",
    "group": "Low pass gate"
   },
   {
    "id": 16,
    "name": "lpg_bright",
    "label": "LPG bright",
    "min": 0,
    "max": 1,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Low pass gate"
   },
   {
    "id": 17,
    "name": "level",
    "label": "Level",
    "min": 0,
    "max": 1.5,
    "default": 1,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   },
   {
    "id": 20,
    "name": "pitch_cv",
    "label": "Pitch CV depth",
    "min": 0,
    "max": 48,
    "default": 12,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "st per 1.0",
    "group": "Output"
   },
   {
    "id": -1,
    "name": "cv_timbre",
    "label": "Timbre CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 0,
    "group": "CV inputs"
   },
   {
    "id": -1,
    "name": "cv_fm",
    "label": "FM index CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 1,
    "group": "CV inputs"
   },
   {
    "id": -1,
    "name": "cv_pitch",
    "label": "Pitch CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 2,
    "group": "CV inputs"
   }
  ]
 },
 "morph": {
  "title": "Morph Table",
  "kind": "synth",
  "description": "Morphing wavetable oscillator: an 8x8 grid of harmonic spectra per bank, bilinear X/Y morph (continuous while a note sounds), tilt, ADSR and a resonant low pass. Monophonic.",
  "actions": [
   "noteOn",
   "noteOff"
  ],
  "params": [
   {
    "id": 0,
    "name": "x",
    "label": "X",
    "min": 0,
    "max": 1,
    "default": 0.3,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Morph"
   },
   {
    "id": 1,
    "name": "y",
    "label": "Y",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Morph"
   },
   {
    "id": 2,
    "name": "bank",
    "label": "Bank",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "switch",
    "options": [
     "A · Clean",
     "B · Formant",
     "C · Metal"
    ],
    "rate": "k",
    "group": "Morph"
   },
   {
    "id": 3,
    "name": "tilt",
    "label": "Tilt",
    "min": 0,
    "max": 1,
    "default": 0.5,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Morph"
   },
   {
    "id": 4,
    "name": "coarse",
    "label": "Coarse",
    "min": -24,
    "max": 24,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 1,
    "unit": "st",
    "group": "Pitch"
   },
   {
    "id": 5,
    "name": "fine",
    "label": "Fine",
    "min": -50,
    "max": 50,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "cents",
    "group": "Pitch"
   },
   {
    "id": 6,
    "name": "glide",
    "label": "Glide",
    "min": 0,
    "max": 2,
    "default": 0,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "group": "Pitch"
   },
   {
    "id": 7,
    "name": "attack",
    "label": "Attack",
    "min": 0.0005,
    "max": 4,
    "default": 0.01,
    "type": "knob",
    "rate": "k",
    "step": 0.0005,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 8,
    "name": "decay",
    "label": "Decay",
    "min": 0.001,
    "max": 4,
    "default": 0.4,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 9,
    "name": "sustain",
    "label": "Sustain",
    "min": 0,
    "max": 1,
    "default": 0.7,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Envelope"
   },
   {
    "id": 10,
    "name": "release",
    "label": "Release",
    "min": 0.001,
    "max": 8,
    "default": 0.6,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "unit": "s",
    "scale": "log",
    "group": "Envelope"
   },
   {
    "id": 11,
    "name": "level",
    "label": "Level",
    "min": 0,
    "max": 1.5,
    "default": 0.8,
    "type": "knob",
    "rate": "k",
    "step": 0.01,
    "group": "Output"
   },
   {
    "id": 12,
    "name": "cutoff",
    "label": "Cutoff",
    "min": 50,
    "max": 12000,
    "default": 6000,
    "type": "knob",
    "rate": "k",
    "step": 10,
    "unit": "Hz",
    "scale": "log",
    "group": "Output"
   },
   {
    "id": 13,
    "name": "resonance",
    "label": "Resonance",
    "min": 0,
    "max": 1,
    "default": 0.2,
    "type": "knob",
    "rate": "k",
    "step": 0.001,
    "group": "Output"
   },
   {
    "id": 14,
    "name": "pitch_cv",
    "label": "Pitch CV depth",
    "min": 0,
    "max": 48,
    "default": 12,
    "type": "knob",
    "rate": "k",
    "step": 0.1,
    "unit": "st per 1.0",
    "group": "Output"
   },
   {
    "id": -1,
    "name": "cv_x",
    "label": "X CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 0,
    "group": "CV inputs"
   },
   {
    "id": -1,
    "name": "cv_y",
    "label": "Y CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 1,
    "group": "CV inputs"
   },
   {
    "id": -1,
    "name": "cv_pitch",
    "label": "Pitch CV",
    "min": -16,
    "max": 16,
    "default": 0,
    "type": "cv",
    "rate": "a",
    "mod": 2,
    "group": "CV inputs"
   }
  ]
 }
};
const WASM_BLOCK = 512;

class StrudexProcessor extends AudioWorkletProcessor {
  constructor(options, name) {
    super();
    const po = (options && options.processorOptions) || {};
    this.def = MANIFEST[name];
    this.alive = true;
    this.events = [];
    try {
      this.instance = new WebAssembly.Instance(po.module, { env: { abort() {} } });
      this.ex = this.instance.exports;
      if (this.ex._initialize) this.ex._initialize();
      this.ex.init(sampleRate);
    } catch (err) {
      // Report the failure on the port: the loader waits for 'ready', and an
      // exception thrown here would leave that promise pending forever.
      this.alive = false;
      try { this.port.postMessage({ type: 'error', message: String((err && err.message) || err) }); } catch {}
      throw err;
    }
    // AssemblyScript modules (glitch) use static inL/outL arrays, setParam and
    // process(n, sampleRate); C modules use in_ptr/out_ptr, set_param, process(n).
    this.legacy = !this.ex.in_ptr && typeof this.ex.inLPtr === 'function';
    this.setWasmParam = this.ex.set_param
      ? (id, v) => this.ex.set_param(id, v)
      : (id, v) => this.ex.setParam(id, v);
    this.params = this.def.params;
    this.last = new Float32Array(this.params.length).fill(NaN);
    this.viewBuf = null;
    this.blocks = 0;
    this.port.onmessage = (e) => this.onMessage(e.data);
    // Lets the loader wait until this processor and its WASM instance exist
    // before posting note events; otherwise an offline render can start early
    // and drop messages still in the port queue.
    this.port.postMessage({ type: 'ready' });
  }

  views() {
    const buf = this.ex.memory.buffer;
    if (buf !== this.viewBuf) {
      const f = (p) => new Float32Array(buf, p, WASM_BLOCK);
      this.viewBuf = buf;
      this.v = this.legacy
        ? {
            in: [f(this.ex.inLPtr()), f(this.ex.inRPtr())],
            out: [f(this.ex.outLPtr()), f(this.ex.outRPtr())],
            mod: [],
          }
        : {
            in: [f(this.ex.in_ptr(0)), f(this.ex.in_ptr(1))],
            out: [f(this.ex.out_ptr(0)), f(this.ex.out_ptr(1))],
            mod: [0, 1, 2, 3].map((k) => f(this.ex.mod_ptr(k))),
          };
    }
    return this.v;
  }

  onMessage(msg) {
    if (!msg) return;
    if (msg.type === 'ping') { this.port.postMessage({ type: 'ack', id: msg.id }); return; }
    if (msg.type === 'noteOn' || msg.type === 'noteOff' || msg.type === 'trigger') {
      const frame = msg.time == null ? 0 : Math.round(msg.time * sampleRate);
      this.events.push({ frame, type: msg.type, note: msg.note, vel: msg.vel == null ? 1 : msg.vel });
      this.events.sort((a, b) => a.frame - b.frame);
    } else if (msg.type === 'reset') {
      this.ex.init(sampleRate);
      this.last.fill(NaN);
      this.events.length = 0;
    } else if (msg.type === 'dispose') {
      this.alive = false;
    }
  }

  apply(ev) {
    if (ev.type === 'noteOn' && this.ex.note_on) this.ex.note_on(ev.note, ev.vel);
    else if (ev.type === 'noteOff' && this.ex.note_off) this.ex.note_off();
    else if (ev.type === 'trigger' && this.ex.trigger) this.ex.trigger();
  }

  process(inputs, outputs, parameters) {
    const out = outputs[0];
    if (!out || !out.length) return this.alive;
    const n = out[0].length;
    const v = this.views();
    const ex = this.ex;

    // control-rate parameters -> WASM (only when changed)
    for (let i = 0; i < this.params.length; i++) {
      const p = this.params[i];
      if (p.rate !== 'k') continue;
      const arr = parameters[p.name];
      const val = arr[0];
      if (val !== this.last[i]) { this.setWasmParam(p.id, val); this.last[i] = val; }
    }

    const inp = inputs[0] || [];
    const inL = inp[0], inR = inp[1] || inp[0];
    const base = currentFrame;
    let start = 0;
    while (start < n) {
      while (this.events.length && this.events[0].frame - base <= start) this.apply(this.events.shift());
      let end = n;
      if (this.events.length) {
        const off = this.events[0].frame - base;
        if (off > start && off < n) end = off;
      }
      const len = end - start;
      for (let j = 0; j < len; j++) {
        v.in[0][j] = inL ? inL[start + j] : 0;
        v.in[1][j] = inR ? inR[start + j] : 0;
      }
      for (let k = 0; k < this.params.length; k++) {
        const p = this.params[k];
        if (p.rate !== 'a') continue;
        const arr = parameters[p.name];
        const dst = v.mod[p.mod];
        if (arr.length > 1) for (let j = 0; j < len; j++) dst[j] = arr[start + j];
        else dst.fill(arr[0], 0, len);
      }
      if (this.legacy) ex.process(len, sampleRate); else ex.process(len);
      out[0].set(v.out[0].subarray(0, len), start);
      if (out[1]) out[1].set(v.out[1].subarray(0, len), start);
      start = end;
    }
    // light meter message about 20 times a second
    if ((++this.blocks & 31) === 0) {
      const m = {};
      if (ex.active_grains) m.grains = ex.active_grains();
      if (ex.get_env) m.env = ex.get_env();
      if (ex.get_lpg) m.lpg = ex.get_lpg();
      this.port.postMessage({ type: 'meter', ...m });
    }
    return this.alive;
  }
}

function descriptors(name) {
  return MANIFEST[name].params.map((p) => ({
    name: p.name,
    defaultValue: p.default,
    minValue: p.min,
    maxValue: p.max,
    automationRate: p.rate === 'a' ? 'a-rate' : 'k-rate',
  }));
}

for (const name of Object.keys(MANIFEST)) {
  const Cls = class extends StrudexProcessor {
    static get parameterDescriptors() { return descriptors(name); }
    constructor(options) { super(options, name); }
  };
  registerProcessor('strudex-' + name, Cls);
}
