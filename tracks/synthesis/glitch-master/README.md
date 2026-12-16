# Glitch Master (WASM)

Files: glitch.wasm · glitch-worklet.js · glitch-master.js · demo.html · src-assembly/index.ts
Build: `npm i assemblyscript && npx asc assembly/index.ts -o glitch.wasm --runtime stub --optimize --noAssert --initialMemory 64 --maximumMemory 64`
Try: serve this folder over http (e.g. `npx serve .`), open demo.html.

Integration:
  const g = await GlitchMaster.create(ctx, { base: '/glitch/' });
  g.insertAfter(masterGainNode);   // or g.hijackDestination() before the app wires its output
  g.mountPanel(el);
  g.setBpmFromCps(cps);            // keeps the 1/32 grid locked to Strudel's tempo
