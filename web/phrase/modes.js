// Mode registry: the phrase shell works through the active mode object,
// never by branching on notes-vs-drums itself.
import { NOTES_MODE } from './mode-notes.js';
import { DRUMS_MODE } from './mode-drums.js';
import { S } from './state.js';

export const MODES = { notes: NOTES_MODE, drums: DRUMS_MODE };

export const modeFor = (phrase) => (phrase?.kind === 'drums' ? DRUMS_MODE : NOTES_MODE);
export const curMode = () => modeFor(S.phSel);
