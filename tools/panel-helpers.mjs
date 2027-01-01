// Complex-instrument helpers that web/panel.js registers in the Strudel eval
// scope. Node checkers spread these into their vm context so tracks calling
// windchimes(...) / idmDrummer(...) / technoRiff(...) / aetherPads(...) run outside the browser too.
import { makeWindchimes } from '../web/windchimes.js';
import { makeIdmDrummer } from '../web/idm-drummer.js';
import { makeBaliDrummer } from '../web/bali-drummer.js';
import { makeKhmerDrummer } from '../web/khmer-drummer.js';
import { makeKoreanDrummer } from '../web/korean-drummer.js';
import { makeEweDrummer } from '../web/ewe-drummer.js';
import { makeRobots } from '../web/robots.js';
import { makeAliens } from '../web/aliens.js';
import { makeInsects } from '../web/insects.js';
import { makeDub } from '../web/dub.js';
import { makeInferno } from '../web/inferno.js';
import { makeThaiDrummer } from '../web/thai-drummer.js';
import { makeTestSignal } from '../web/signal.js';
import { makeDnbDrummer } from '../web/dnb-drummer.js';
import { makeJungleDrummer } from '../web/jungle-drummer.js';
import { makeDubstep } from '../web/dubstep.js';
import { makePsy } from '../web/psy.js';
import { makeHakken } from '../web/hakken.js';
import { makeGabber } from '../web/gabber-machine.js';
import { makeChopper } from '../web/chopper.js';
import { makeAmon } from '../web/amon.js';
import { makeMorphTable } from '../web/morph-table.js';
import { makeBreaksDrummer } from '../web/breaks-drummer.js';
import { makeTechnoRiff } from '../web/techno-riff.js';
import { makeTechnoPhrase } from '../web/techno-phrase.js';
import { makeMinimalist } from '../web/minimalist.js';
import { makeBirds } from '../web/birds.js';
import { makeAetherPads } from '../web/complex-pads.js';
import { makeFm6Synth } from '../web/fm6.js';
import { makeDrone } from '../web/drone.js';
import { makeSakamoto } from '../web/sakamoto.js';
import { makeAkkordMachine } from '../web/akkord-machine.js';
import { makeDarkDrone } from '../web/dark-drone.js';
import { makeGrids } from '../web/grids.js';
import { makeBenjolin } from '../web/benjolin.js';
import { makeRings } from '../web/rings.js';
import { makeMarbles } from '../web/marbles.js';
import { makeMarblesCv } from '../web/marbles.js';
import { makeGranular } from '../web/granular.js';
import { makeJazzPad } from '../web/jazz-pad.js';
import { makeJazzBass } from '../web/jazz-bass.js';
import { makeJazzSolo } from '../web/jazz-solo.js';
import { makeJazzDrummer } from '../web/jazz-drummer.js';
import { makePercPatterns } from '../web/perc-patterns.js';
import { clearBuses } from '../web/cv-bus.js';

export function panelHelpers(core, mini) {
  clearBuses();
  const perc = makePercPatterns({ core, mini });
  return {
    windchimes: makeWindchimes({ core, mini }),
    idmDrummer: makeIdmDrummer({ core, mini }),
    baliDrummer: makeBaliDrummer({ core, mini }),
    khmerDrummer: makeKhmerDrummer({ core, mini }),
    koreanDrummer: makeKoreanDrummer({ core, mini }),
    eweDrummer: makeEweDrummer({ core, mini }),
    robots: makeRobots({ core, mini }),
    aliens: makeAliens({ core, mini }),
    insects: makeInsects({ core, mini }),
    dub: makeDub({ core, mini }),
    inferno: makeInferno({ core, mini }),
    thaiDrummer: makeThaiDrummer({ core, mini }),
    testsignal: makeTestSignal({ core, mini }),
    dnbDrummer: makeDnbDrummer({ core, mini }),
    jungleDrummer: makeJungleDrummer({ core, mini }),
    dubstep: makeDubstep({ core, mini }),
    psy: makePsy({ core, mini }),
    hakken: makeHakken({ core, mini }),
    gabber: makeGabber({ core, mini }),
    chopper: makeChopper({ core, mini }),
    amon: makeAmon({ core, mini }),
    morphTable: makeMorphTable({ core, mini }),
    breaksDrummer: makeBreaksDrummer({ core, mini }),
    technoRiff: makeTechnoRiff({ core, mini }),
    technoPhrase: makeTechnoPhrase({ core, mini }),
    minimalist: makeMinimalist({ core, mini }),
    birds: makeBirds({ core, mini }),
    aetherPads: makeAetherPads({ core, mini }),
    fm6Synth: makeFm6Synth({ core, mini }),
    drone: makeDrone({ core, mini }),
    sakamoto: makeSakamoto({ core, mini }),
    akkordMachine: makeAkkordMachine({ core, mini }),
    darkDrone: makeDarkDrone({ core, mini }),
    grids: makeGrids({ core, mini }),
    benjolin: makeBenjolin({ core, mini }),
    rings: makeRings({ core, mini }),
    marbles: makeMarbles({ core, mini }),
    marblesCv: makeMarblesCv({ core, mini }),
    granular: makeGranular({ core, mini }),
    jazzPad: makeJazzPad({ core, mini }),
    jazzBass: makeJazzBass({ core, mini }),
    jazzSolo: makeJazzSolo({ core, mini }),
    jazzDrummer: makeJazzDrummer({ core, mini }),
    glassHat: perc.glassHat,
    ghostWood: perc.ghostWood,
    foleyBed: perc.foleyBed,
  };
}
