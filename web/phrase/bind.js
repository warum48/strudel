// Populate the cross-module function registry once, at load time.
// Every module depends only on state.js (plus /web/*), so the graph is a DAG.
import { S } from './state.js';
import * as apply from './apply.js';
import * as bars from './bars.js';
import * as drafts from './drafts.js';
import * as drumPicker from './drum-picker.js';
import * as drumsView from './drums-view.js';
import * as gen from './gen.js';
import * as geometry from './geometry.js';
import * as history from './history.js';
import * as load from './load.js';
import * as modes from './modes.js';
import * as notesModel from './notes-model.js';
import * as notesPointer from './notes-pointer.js';
import * as notesView from './notes-view.js';
import * as popup from './popup.js';
Object.assign(S.fn,
  apply,
  bars,
  drafts,
  drumPicker,
  drumsView,
  gen,
  geometry,
  history,
  load,
  modes,
  notesModel,
  notesPointer,
  notesView,
  popup
);
