// Complex-instrument helpers that web/panel.js registers in the Strudel eval
// scope. Node checkers spread these into their vm context so tracks calling
// windchimes(...) / idmDrummer(...) / technoRiff(...) run outside the browser too.
import { makeWindchimes } from '../web/windchimes.js';
import { makeIdmDrummer } from '../web/idm-drummer.js';
import { makeTechnoRiff } from '../web/techno-riff.js';
import { makeGrids } from '../web/grids.js';
import { makeBenjolin } from '../web/benjolin.js';
import { makeRings } from '../web/rings.js';
import { makeMarbles } from '../web/marbles.js';
import { makeMarblesCv } from '../web/marbles.js';

export function panelHelpers(core, mini) {
  return {
    windchimes: makeWindchimes({ core, mini }),
    idmDrummer: makeIdmDrummer({ core, mini }),
    technoRiff: makeTechnoRiff({ core, mini }),
    grids: makeGrids({ core, mini }),
    benjolin: makeBenjolin({ core, mini }),
    rings: makeRings({ core, mini }),
    marbles: makeMarbles({ core, mini }),
    marblesCv: makeMarblesCv({ core, mini }),
  };
}
