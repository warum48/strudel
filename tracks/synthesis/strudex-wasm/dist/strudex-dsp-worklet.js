// Strudex DSP - AudioWorklet glue (generated file: edit js/worklet.template.js).
// One processor per module: strudex-clouds, -monsoon, -glitch, -braids, -buchla259.
// The compiled WebAssembly.Module arrives in processorOptions (the worklet scope has no fetch).
const MANIFEST = {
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
 }
};
const WASM_BLOCK = 512;

class StrudexProcessor extends AudioWorkletProcessor {
  constructor(options, name) {
    super();
    const po = (options && options.processorOptions) || {};
    this.def = MANIFEST[name];
    this.instance = new WebAssembly.Instance(po.module, { env: { abort() {} } });
    this.ex = this.instance.exports;
    if (this.ex._initialize) this.ex._initialize();
    this.ex.init(sampleRate);
    // AssemblyScript modules (glitch) use static inL/outL arrays, setParam and
    // process(n, sampleRate); C modules use in_ptr/out_ptr, set_param, process(n).
    this.legacy = !this.ex.in_ptr && typeof this.ex.inLPtr === 'function';
    this.setWasmParam = this.ex.set_param
      ? (id, v) => this.ex.set_param(id, v)
      : (id, v) => this.ex.setParam(id, v);
    this.params = this.def.params;
    this.last = new Float32Array(this.params.length).fill(NaN);
    this.events = [];
    this.alive = true;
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
