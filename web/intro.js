import { clamp01 } from "/web/dom.js";

const GLYPHS = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10000", "10011", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
};

const CELL_W = 5;
const CELL_H = 7;
const TRACKING = 1;
const LEADING = 2;
const SPACE_W = 3;

function pixelLogo(lines) {
  const width = Math.max(
    ...lines.map((line) =>
      [...line].reduce(
        (w, ch) => w + (ch === " " ? SPACE_W : CELL_W) + TRACKING,
        -TRACKING,
      ),
    ),
  );
  const height = lines.length * CELL_H + (lines.length - 1) * LEADING;
  let rects = "";

  lines.forEach((line, row) => {
    let x = 0;
    for (const ch of line) {
      if (ch === " ") {
        x += SPACE_W + TRACKING;
        continue;
      }
      const glyph = GLYPHS[ch];
      if (glyph) {
        const y0 = row * (CELL_H + LEADING);
        for (let gy = 0; gy < CELL_H; gy++) {
          for (let gx = 0; gx < CELL_W; gx++) {
            if (glyph[gy][gx] === "1") {
              rects += `<rect x="${x + gx}" y="${y0 + gy}" width="1" height="1"/>`;
            }
          }
        }
      }
      x += CELL_W + TRACKING;
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" focusable="false" aria-hidden="true">${rects}</svg>`;
}

const CONTENT = {
  en: {
    pages: [
      `
        <p>Chances are you're sitting there thinking, - "what else could I code?". Here's a great offer: music! And this is not about banal track generation in soulless SUNO, no, here music is written in JavaScript! Every parameter can be changed in real time: add, remove, move, twist knobs while the composition plays, put it on hold at a moment you like and modulate, modulate, modulate. Not enough knobs? - add one and modulate again.</p>
        <p>If you already know <a href="https://strudel.cc" target="_blank" rel="noopener">Strudel.cc</a> - this tool will expand your possibilities, just learning - AI is here to help <a href="/llms.txt" target="_blank" rel="noopener">AI welcome to /llms.txt</a>, ask it to change what you want, create a new track from scratch for your mood, play and tweak it endlessly, making it yours and simply sinking into the metamorphoses of waves.</p>
        <p class="se-note">Start by listening to the examples to get a feel for what's possible and sink into the hypnosis of sound.</p>
      `,
      `
        <p>The expander combines the best of two worlds - a visual timeline, fast slider control and fine, extremely flexible detail tweaks in code. Clicking an instrument name scrolls the code to its definition, a slider - to its parameters, a dot on the timeline - to its settings.</p>
        <p>Code can be generated with AI (but don't expect a finished track from the first prompt: AI cannot listen to JavaScript, it will wire up the instruments and set the timeline, but you will be the one steering the sound and the final notes). Give a browser-capable AI agent a prompt like “Open <a href="https://strudex.runyourbiz.dpdns.org/" target="_blank" rel="noopener">https://strudex.runyourbiz.dpdns.org/</a>, write Dark Jazz in F# minor, actively use Rhodes piano” and edit the result until you're satisfied (or delighted).</p>
        <p class="se-green">! This app does not generate vocals and does not imitate live instruments: JavaScript uses the browser's classic oscillators. But you can ask an AI to find and use openly available samples on the internet.</p>
      `,
    ],
    intro: "Intro",
    close: "Close",
    next: "next page",
    back: "back",
    ahead: "next",
    step: "Step",
    pick: "Pick a track",
    language: "Language",
  },
  ru: {
    pages: [
      `
        <p>Скорее всего ты сидишь и думаешь, - "что бы мне еще накодировать?". Вот отличное предложение: музыку! И это не о банальной генерации трека в бездушном SUNO, нет, здесь музыка пишется яваскриптом! Каждый параметр можно поменять в рилтайме, добавить, убрать, подвинуть, покрутить ручки пока играет композиция, поставить ее на холд в понравившемся моменте и модулировать, модулировать, модулировать. Мало ручек? - добавил и снова модулируешь.</p>
        <p>Если ты уже знаешь <a href="https://strudel.cc" target="_blank" rel="noopener">Strudel.cc</a> - этот инструмент расширит твои возможности, только изучаешь - ИИ в помощь <a href="/llms.txt" target="_blank" rel="noopener">AI welcome to /llms.txt</a>, просишь его изменить то что хочется, создать новый трек с нуля под твое настроение и бесконечно его играть и настраивать, делая его своим и просто погружаясь в метаморфозы волн.</p>
        <p class="se-note">Начни с прослушивания примеров, чтобы оценить возможности и погрузиться в гипноз звука.</p>
      `,
      `
        <p>Экспандер сочетает в себе лучшее из двух миров - визуальный таймлайн, быстрое управление слайдерами и тонкие чрезвычайно гибкие настройки деталей кодом. Клик на название инструмента проскроллит код до его определения, на слайдер - до его параметров, точка на таймлайне - до её настроек.</p>
        <p>Код можно генерировать с помощью ИИ (но не надейся на законченный трек с первого промпта, ИИ не умеет слушать Ява-скрипт, он подключит тебе инструменты, настроит таймлайн, но рулевым звука и конечных нот ты будешь сам). Дай ИИ-агенту с доступом к браузеру подобный промпт: «Зайди на <a href="https://strudex.runyourbiz.dpdns.org/" target="_blank" rel="noopener">https://strudex.runyourbiz.dpdns.org/</a>, напиши Dark Jazz в F# minor, активно используй Rhodes piano» и редактируй результат до удовлетворения (ну или восторга).</p>
        <p class="se-green">! Это приложение не генерирует вокал и не имитирует живые инструменты: JavaScript использует классические осцилляторы браузера. Но можно попросить ИИ найти и использовать открытые сэмплы в интернете.</p>
      `,
    ],
    intro: "Интро",
    close: "Закрыть",
    next: "далее",
    back: "назад",
    ahead: "далее",
    step: "Шаг",
    pick: "Выбери трек",
    language: "Язык",
  },
  ai: {
    pages: [
      `
        <p><b>This studio is agent-ready.</b> Every track is one readable JS file; the panel is a live view over that code. There is a small stable API and plain-text docs, so an AI agent can drive it without clicking through the UI.</p>
        <p>Open the site for your agent and say what you want in one line — for example “make me a hip-hop track”. The agent can close this intro, read the template and examples, write the track, and set it live.</p>
        <p>Agent entry point: <a href="/llms.txt" target="_blank" rel="noopener">/llms.txt</a>. Single-file context: <a href="/llms-full.txt" target="_blank" rel="noopener">/llms-full.txt</a>. Template: <code>/docs/prompt-track.en.md</code>. Rules: <code>/docs/rules.en.md</code>, <code>/docs/pitfalls.en.md</code>. Latest form: <code>/tracks/bigbeat/04-acid-breaks-v5.js</code>; legacy starter: <code>/tracks/_selected/new-track.js</code>.</p>
      `,
      `
        <p>Give your agent this prompt:</p>
        <pre class="se-prompt">{PROMPT}</pre>
        <button type="button" class="se-copy-prompt" id="seCopyPrompt">COPY PROMPT</button>
      `,
    ],
    intro: "STRUDEX — for AI agents",
    close: "Close",
    next: "next page",
    back: "back",
    ahead: "next",
    step: "Step",
    pick: "Pick a track",
    language: "Language",
  },
};

let lang = "en";

// Right side of the intro is data-driven. Each column has its own visible
// label (spaces are fine) and `tracks` are the rows: objects with a `path`
// plus optional `title` / `genre` overrides. Anything from /api/tracks that
// is not listed here is appended automatically to a "More" column.
const TRACK_GROUPS = {
  columns: [
    {
      label: "Ambient",
      tracks: [
        { path: "/tracks/ambient/05-endless-field.js" },
        { path: "/tracks/ambient/06-acid-haze-v2.js" },
        { path: "/tracks/ambient/04-phasing-glass-v2.js" },
        { path: "/tracks/external/claude_music_files/boc-hazel-82.js" },
        { path: "/tracks/ambient/bladerunner-cs80-70-v3.js" },
        { path: "/tracks/ambient/fennesz-hecker-60-v2.js" },
        { path: "/tracks/ambient/murcof-meridian-104-v2.js" },
      ],
    },

    {
      label: "Chill out",
      tracks: [
        { path: "/tracks/external/claude_music_files/bonobo-96-v3.js" },
        { path: "/tracks/_selected/01-mekong-sunrise.js" }, // same as /tracks/techno/18-khmer-dub-v5.js
        { path: "/tracks/_selected/02-bodhi.js" }, // same as /tracks/techno/17-halfstep-dub-v3.js
        { path: "/tracks/external/night-cartel-fsharp-minor-v4.js" },
        { path: "/tracks/techno/14-acid-jazz-v2.js" },
        { path: "/tracks/dubstep/burial-dusk-134.js" },
      ],
    },

    {
      label: "IDM, Breaks",
      tracks: [
        { path: "/tracks/external/claude_music_files/idm-dark-122-v4.js" },
        { path: "/tracks/external/claude_music_files/jazzidm-112.js" },
        { path: "/tracks/external/claude_music_files/mathidm-118.js" },
        { path: "/tracks/idm/xenolith-dark-idm-v4.js" },
        { path: "/tracks/idm/idm-dark-122-v3.js" },
      ],
    },

    {
      label: "Dancehall",
      tracks: [
        { path: "/tracks/_selected/05-bright-road.js" }, // same as /tracks/psytrance/02-acid-euphoria.js
        {
          path: "/tracks/external/claude_music_files/09-voidfire-gabber-160.js",
        },
        { path: "/tracks/psytrance/darkhakken-175.js" },
        { path: "/tracks/psytrance/forest-158-v2.js" },
        { path: "/tracks/external/claude_music_files/darkpsy-148.js" },
      ],
    },
    {
      label: "SynthWave",
      tracks: [
        { path: "/tracks/_selected/03-cold-rooms.js" }, // same as /tracks/coldwave/03-cold-rooms-v3.js
        { path: "/tracks/_selected/04-ein-fest.js" }, // same as /tracks/darkwave/01-static-confession.js
        { path: "/tracks/darkwave/02-neon-requiem-v3.js" },
        { path: "/tracks/external/claude_music_files/darkwave-120.js" },
        { path: "/tracks/external/claude_music_files/dm-violet-112-v2.js" },
      ],
    },
    {
      label: "DNB, Dubstep",
      tracks: [
        { path: "/tracks/dnb/goodlooking-drift-168.js" },
        { path: "/tracks/_selected/00-jazzy-breaks.js" }, // same as /tracks/bigbeat/04-acid-breaks-v4.js
        { path: "/tracks/bigbeat/04-acid-breaks-v5.js" }, // latest native arrange reference
        { path: "/tracks/external/claude_music_files/atmos-dnb-165_2.js" },
        { path: "/tracks/dnb/dnb-neurofunk-174.js" },
        { path: "/tracks/dnb/dnb-xeno-172.js" },
        { path: "/tracks/dubstep/dubstep_140-v2.js" },
        { path: "/tracks/dubstep/dubstep-ironjaw-140.js" },
      ],
    },

    {
      label: "Experimental Synth",
      tracks: [
        { path: "/instruments/strudel/bia/bia-lite-animated.js" },
        { path: "/instruments/strudel/moog/model-d-100.js" },
        { path: "/instruments/strudel/moog/model-d-02-kabel.js" },
        //{ path: "/instruments/strudel/studies/voice-switch.js" },
        //{ path: "/instruments/strudel/plaits/plaits-engine.js" },
        //{ path: "/instruments/strudel/plaits/plaits-lab.js" },
        //{ path: "/instruments/strudel/plaits/plaits-drums.js" },
        //{ path: "/instruments/strudel/plaits/plaits-new.js" },
        //{ path: "/instruments/strudel/plaits/plaits-template.js" },
        //{ path: "/instruments/strudel/plaits/plaits-demo.js" },
        //{ path: "/instruments/strudel/vox/vox.js" },
        //{ path: "/instruments/strudel/vox/vox2.js" },
        //{ path: "/instruments/wasm/plaits/plaits-faithful.js" },
        { path: "/instruments/strudel/granular/granular-trio-animated.js" },
        { path: "/tracks/experimental/02-complex-bass-showcase.js" },
        { path: "/instruments/strudel/studies/01-fm-sine.js" },
        { path: "/tracks/techno/24-saw-partials-ramp.js" },
        //{ path: "/tracks/hip-hop/04-black-ice-v4.js" },
      ],
    },
  ],
};

const MAX_AUTO_TRACKS = 0;

const EXCLUDED_TRACKS = new Set(["/tracks/_selected/new-track.js", "/tracks/_selected/new-live.js"]);

// Green → yellow → orange → red → pink → purple → blue. The middle stops keep
// the shades the intro used before; only the first one is the green accent.
const TRACK_PALETTE = [
  [179, 216, 13],
  [224, 205, 48],
  [232, 134, 58],
  [224, 86, 86],
  [230, 90, 160],
  [157, 107, 230],
  [82, 104, 255],
];

const FALLBACK_TRACKS = TRACK_GROUPS.columns.flatMap((col) =>
  (col.tracks || []).map((row) => row.path),
);

const STYLE = `
  body.intro-open #sampleProg { display: none !important; }
  .se-intro {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: grid;
    place-items: center;
    padding: 24px;
    background: rgba(5, 7, 4, 0.76);
    -webkit-backdrop-filter: blur(9px) saturate(0.85);
    backdrop-filter: blur(9px) saturate(0.85);
    animation: se-fade 0.18s ease;
  }
  .se-intro .se-modal {
    position: relative;
    width: min(1080px, 100%);
    height: min(700px, 100%);
    display: grid;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
    background: #141712;
    border: 1px solid #31382a;
    box-shadow: 0 32px 90px rgba(0, 0, 0, 0.65), inset 0 0 0 1px rgba(179, 216, 13, 0.04);
    animation: se-rise 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .se-intro button { font: inherit; }

  .se-intro .se-x {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 3;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    padding: 0;
    background: transparent;
    border: 1px solid #2b3226;
    border-radius: 50%;
    color: #7d8776;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
  }
  .se-intro .se-x:hover { color: #e8e8e8; border-color: #b3d80d; }

  .se-intro .se-left {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 38px 40px 28px;
    overflow: hidden;
  }
  .se-intro .se-brand { flex: none; margin-bottom: 18px; }
  .se-intro .se-brand svg {
    display: block;
    width: min(100%, 336px);
    height: auto;
    filter: drop-shadow(0 0 10px rgba(179, 216, 13, 0.2));
  }
  .se-intro .se-brand rect { fill: #b3d80d; }
  .se-intro .se-brand .se-tagline {
    display: block;
    margin-top: 10px;
    color: #b3d80d;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    letter-spacing: 0.32em;
    text-transform: uppercase;
    opacity: 0.85;
  }
  .se-intro .se-brand::after {
    content: '';
    display: block;
    width: 72px;
    height: 2px;
    margin-top: 16px;
    background: #b3d80d;
    opacity: 0.7;
  }
  .se-intro .se-copy {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding-right: 10px;
    font-size: 13px;
    line-height: 1.6;
    color: #ccd3c3;
    scrollbar-width: thin;
    scrollbar-color: #3a4234 transparent;
  }
  .se-intro .se-copy::-webkit-scrollbar { width: 8px; }
  .se-intro .se-copy::-webkit-scrollbar-thumb { background: #31382a; border-radius: 4px; }
  .se-intro .se-copy p { margin: 0 0 14px; }
  .se-intro .se-copy p:last-child { margin-bottom: 0; }
  .se-intro .se-copy.se-page-in { animation: se-page 0.22s ease; }
  .se-intro a {
    color: var(--accent, #b3d80d);
    text-decoration: none;
    border-bottom: 1px solid currentColor;
  }
  .se-intro a:hover { color: #fff; }
  .se-intro .se-green {
    color: var(--accent, #b3d80d);
    font-weight: 600;
  }
  .se-intro .se-note {
    padding-left: 12px;
    color: #e3f07a;
    border-left: 2px solid rgba(179, 216, 13, 0.6);
  }

  .se-intro .se-foot {
    flex: none;
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid #262b22;
  }
  .se-intro .se-dots { display: flex; gap: 9px; }
  .se-intro .se-dot {
    width: 9px;
    height: 9px;
    padding: 0;
    border: 1px solid #3a4234;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
  }
  .se-intro .se-dot:hover { border-color: #b3d80d; }
  .se-intro .se-dot.on {
    border-color: #b3d80d;
    background: #b3d80d;
    box-shadow: 0 0 10px rgba(179, 216, 13, 0.5);
  }
  .se-intro .se-lang, .se-intro .se-mode {
    display: flex;
    gap: 4px;
    padding-left: 14px;
    border-left: 1px solid #262b22;
  }
  .se-intro .se-lang button, .se-intro .se-mode button {
    padding: 4px 7px;
    background: transparent;
    border: 1px solid #2b3226;
    border-radius: 3px;
    color: #7d8776;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.12em;
    line-height: 1;
    cursor: pointer;
  }
  .se-intro .se-lang button:hover, .se-intro .se-mode button:hover { color: #e8e8e8; border-color: #3a4234; }
  .se-intro .se-lang button.on, .se-intro .se-mode button.on {
    background: #b3d80d;
    border-color: #b3d80d;
    color: #0d0f0c;
  }
  .se-intro .se-prompt {
    margin: 10px 0 12px;
    padding: 10px 12px;
    max-height: 200px;
    overflow: auto;
    background: #0d0f0c;
    border: 1px solid #2b3226;
    border-radius: 4px;
    color: #cbd2c2;
    font: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
    white-space: pre-wrap;
  }
  .se-intro .se-copy-prompt {
    padding: 7px 12px;
    background: #b3d80d;
    border: 1px solid #b3d80d;
    border-radius: 3px;
    color: #0d0f0c;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    cursor: pointer;
  }
  .se-intro .se-next {
    margin-left: auto;
    width: auto;
    height: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px 9px;
    background: #b3d80d;
    border: 1px solid #b3d80d;
    border-radius: 3px;
    color: #0d0f0c;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
  }
  .se-intro .se-next:hover { filter: brightness(1.08); }

  .se-intro .se-right {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: 38px 34px 28px;
    overflow: hidden;
    border-left: 1px solid #262b22;
    background: linear-gradient(180deg, #11140f, #0f120d);
  }
  .se-intro .se-right-cap {
    flex: none;
    margin-bottom: 16px;
    color: #b3d80d;
    font-size: 10px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }
  .se-intro .se-groups {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(var(--se-groups-cols, 1), minmax(0, 1fr));
    grid-auto-rows: minmax(0, 1fr);
    gap: 12px;
    overflow: auto;
  }
  .se-intro .se-group {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .se-intro .se-group-label {
    flex: none;
    margin-bottom: 8px;
    padding: 0 2px;
    color: #9aa58d;
    font-size: 9.5px;
    letter-spacing: 0.18em;
    line-height: 1.2;
    text-transform: uppercase;
  }
  .se-intro .se-group-list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 9px;
    overflow-y: auto;
  }
  .se-intro .se-track {
    position: relative;
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 4px;
    min-height: 62px;
    padding: 12px 16px;
    text-align: left;
    background: var(--track-bg, #171b14);
    border: 1px solid var(--track-border, #2b3226);
    border-radius: 3px;
    color: #e8e8e8;
    cursor: pointer;
    transition: border-color 0.12s ease, background 0.12s ease;
  }
  .se-intro .se-track:hover {
    background: var(--track-bg-hover, #1c2316);
    border-color: var(--track-color, #b3d80d);
  }
  .se-intro .se-track-title {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 13px;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: 0.02em;
  }
  .se-intro .se-track-genre {
    max-width: calc(100% - 12px);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: #7d8776;
    font-size: 9.5px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .se-intro .se-track-bpm {
    position: absolute;
    right: 10px;
    bottom: 8px;
    color: #7d8776;
    font-size: 9px;
    line-height: 1;
    letter-spacing: 0.04em;
    pointer-events: none;
  }
  .se-intro .se-groups-note {
    padding: 6px 2px;
    color: #7d8776;
    font-size: 11px;
  }

  .se-intro .se-pager {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid #262b22;
  }
  .se-intro .se-pager[hidden] { display: none; }
  .se-intro .se-pager-side {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .se-intro .se-pager-side.se-pager-next {
    justify-content: flex-end;
    text-align: right;
  }
  .se-intro .se-pager-btn {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 8px;
    background: transparent;
    border: 1px solid #2b3226;
    border-radius: 3px;
    color: #9aa58d;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.12em;
    line-height: 1;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
  }
  .se-intro .se-pager-btn:hover:not(:disabled) { color: #e8e8e8; border-color: #b3d80d; }
  .se-intro .se-pager-btn:disabled { opacity: 0.32; cursor: default; }
  .se-intro .se-pager-labels {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: #7d8776;
    font-size: 9.5px;
    letter-spacing: 0.16em;
    line-height: 1.2;
    text-transform: uppercase;
  }

  .se-intro button:focus-visible {
    outline: 2px solid #b3d80d;
    outline-offset: 2px;
  }

  @keyframes se-fade { from { opacity: 0; } }
  @keyframes se-rise { from { opacity: 0; transform: translateY(8px) scale(0.995); } }
  @keyframes se-page { from { opacity: 0; transform: translateY(4px); } }

  @media (max-width: 880px) {
    .se-intro { padding: 12px; }
    .se-intro .se-modal {
      grid-template-columns: 1fr;
      height: auto;
      max-height: 92vh;
      overflow: auto;
    }
    .se-intro .se-left { padding: 26px 22px 20px; }
    .se-intro .se-copy { overflow: visible; }
    .se-intro .se-right {
      padding: 22px;
      border-left: 0;
      border-top: 1px solid #262b22;
    }
    .se-intro .se-groups {
      grid-template-columns: 1fr;
      grid-auto-rows: auto;
      overflow: visible;
    }
    .se-intro .se-group-list { overflow: visible; }
    .se-intro .se-track { flex: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .se-intro, .se-intro .se-modal, .se-intro .se-copy.se-page-in { animation: none; }
  }
`;

function fallbackTitle(path) {
  const base = path.split("/").pop() ?? path;
  return base.replace(/\.js$/, "").replace(/^\d+-/, "").replace(/-/g, " ");
}

function fallbackGenre(path) {
  const parts = path.replace(/^\/(?:tracks|instruments)\//, "").split("/");
  if (parts.length > 1) return parts[0];
  return parts[0].replace(/^\d+-/, "").split("-")[0] || "track";
}

function parseBpm(token) {
  const m = /(\d+(?:\.\d+)?)/.exec(String(token || ""));
  return m ? m[1] : "";
}

function parseHeader(src) {
  const lines = src
    .split("\n")
    .slice(0, 12)
    .map((line) => line.replace(/^\/\/\s?/, "").trim())
    .filter(
      (line) =>
        line &&
        /[A-Za-z0-9\u0400-\u04FF]/.test(line) &&
        !/^[═=\-*_~#\s]+$/.test(line),
    );

  for (const line of lines) {
    const parts = line
      .split("·")
      .map((v) => v.trim())
      .filter(Boolean);
    if (parts.length < 2) continue;
    // Ambient headers are TITLE · STYLE · Strudel · BPM · KEY; production ones
    // are STYLE · TITLE · BPM · KEY and have no `Strudel` token.
    const hasStrudel = parts.some((v) => /^strudel/i.test(v));
    if (hasStrudel) {
      return {
        title: parts[0],
        genre: parts[1] || "",
        bpm: parseBpm(parts[3]),
      };
    }
    if (parts[1].toLowerCase() === "strudel") continue;
    return {
      title: parts[1],
      genre: parts[0],
      bpm: parseBpm(parts[2]),
    };
  }
  return null;
}

async function trackMeta(path) {
  let title = fallbackTitle(path);
  let genre = fallbackGenre(path);
  let bpm = "";
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (res.ok) {
      const header = parseHeader(await res.text());
      if (header) {
        title = header.title;
        genre = header.genre;
        bpm = header.bpm;
      }
    }
  } catch {}
  return { title, genre, bpm };
}

async function loadTrackGroups() {
  let all = [];
  try {
    const res = await fetch("/api/tracks");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        all = data.filter(
          (p) => typeof p === "string" && !EXCLUDED_TRACKS.has(p),
        );
      }
    }
  } catch {}

  if (!all.length) all = FALLBACK_TRACKS;

  const groups = TRACK_GROUPS.columns.map((col) => ({
    label: col.label,
    rows: (Array.isArray(col.tracks) ? col.tracks : [])
      .filter((row) => row && typeof row.path === "string")
      .map((row) => ({ ...row })),
  }));

  // Explicit `tracks` lists are authoritative: a commented-out row stays out.
  // Only non-curated tracks can be appended automatically to "More".
  const known = new Set(
    groups.flatMap((group) => group.rows.map((row) => row.path)),
  );
  const extras = all
    .filter((path) => !known.has(path) && !path.includes("/_selected/"))
    .slice(0, MAX_AUTO_TRACKS);
  if (extras.length) {
    groups.push({ label: "More", rows: extras.map((path) => ({ path })) });
  }

  // Metadata is decoration, not a render gate: show the list immediately and
  // fill titles/BPM in the background (mount's enrichGroups).
  return groups;
}

// The list is fetched once: the intro's own render uses this.
let groupsPromise = null;
function introGroups() {
  if (!groupsPromise) groupsPromise = loadTrackGroups();
  return groupsPromise;
}

// The PLAYER's playlist is THIS array and nothing else: `TRACK_GROUPS` above,
// flattened column by column (all of Chill out, then all of Dancehall) — the
// order the array declares and the columns are laid out in. No /api/tracks, no
// "More" extras, no metadata fetch, so a file that is not listed here can never
// sneak into the set.
export function introTrackOrder() {
  return TRACK_GROUPS.columns.flatMap((col) =>
    (col.tracks || [])
      .map((row) => row && row.path)
      .filter((path) => typeof path === "string"),
  );
}

function samplePalette(palette, t) {
  const clamped = clamp01(t);
  const pos = clamped * (palette.length - 1);
  const i = Math.min(palette.length - 2, Math.floor(pos));
  const local = pos - i;
  const from = palette[i];
  const to = palette[i + 1];
  return from.map((v, c) => Math.round(v + (to[c] - v) * local));
}

function renderTrackGroups(trackList, groups) {
  trackList.textContent = "";

  // Cell order is row-major: 1-2 / 3-4 / 5-6, not 1-4 / 2-3 / 3-6.
  const rowCount = groups.reduce(
    (max, group) => Math.max(max, group.rows.length),
    0,
  );
  const cellOrder = new Map();
  let total = 0;
  for (let row = 0; row < rowCount; row++) {
    for (let col = 0; col < groups.length; col++) {
      if (row < groups[col].rows.length)
        cellOrder.set(`${col}:${row}`, total++);
    }
  }

  groups.forEach((group, col) => {
    const column = document.createElement("div");
    column.className = "se-group";

    const label = document.createElement("div");
    label.className = "se-group-label";
    label.textContent = group.label;

    const list = document.createElement("div");
    list.className = "se-group-list";

    group.rows.forEach((row, rowIdx) => {
      const order = cellOrder.get(`${col}:${rowIdx}`) ?? 0;
      const t = total > 1 ? order / (total - 1) : 0;
      const [r, g, b] = samplePalette(TRACK_PALETTE, t);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "se-track";
      btn.dataset.path = row.path;
      btn.style.setProperty("--track-color", `rgb(${r}, ${g}, ${b})`);
      btn.style.setProperty("--track-bg", `rgba(${r}, ${g}, ${b}, 0.10)`);
      btn.style.setProperty("--track-bg-hover", `rgba(${r}, ${g}, ${b}, 0.20)`);
      btn.style.setProperty("--track-border", `rgba(${r}, ${g}, ${b}, 0.42)`);

      const title = document.createElement("span");
      title.className = "se-track-title";
      title.textContent = row.title;

      const genre = document.createElement("span");
      genre.className = "se-track-genre";
      genre.textContent = row.genre;

      btn.append(title, genre);
      if (row.bpm) {
        const bpm = document.createElement("span");
        bpm.className = "se-track-bpm";
        bpm.textContent = row.bpm;
        btn.append(bpm);
      }
      list.appendChild(btn);
    });

    column.append(label, list);
    trackList.appendChild(column);
  });
}

function mount() {
  // Deep links go straight to the panel; the welcome overlay would cover the
  // track the user explicitly asked for. Press PLAY to start (no autoplay).
  if (location.hash.startsWith("#/tracks/") || location.hash.startsWith("#/instruments/")) return;
  // `?intro=0` (or `?nointro`) skips the welcome overlay for testing and for
  // agent-driven sessions; `localStorage['strudex:intro'] = '0'` keeps it off.
  const params = new URLSearchParams(location.search);
  let introPref = "";
  try { introPref = localStorage.getItem("strudex:intro") || ""; } catch {}
  if (params.get("intro") === "0" || params.has("nointro") || introPref === "0") return;

  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.className = "se-intro";
  overlay.innerHTML = `
    <div class="se-modal" role="dialog" aria-modal="true" aria-label="Intro">
      <button type="button" class="se-x" aria-label="Close">×</button>
      <section class="se-left">
        <div class="se-brand" role="img" aria-label="STRUDEX — Strudel Expander">
          ${pixelLogo(["STRUDEX"])}
          <span class="se-tagline">Strudel Expander</span>
        </div>
        <div class="se-copy" id="seCopy" aria-live="polite"></div>
        <div class="se-foot">
          <div class="se-dots" id="seDots"></div>
          <div class="se-mode" id="seMode" role="group" aria-label="Audience">
            <button type="button" data-mode="human" class="on" aria-pressed="true">HUMAN</button>
            <button type="button" data-mode="ai" aria-pressed="false">AI</button>
          </div>
          <div class="se-lang" id="seLang" role="group" aria-label="Language">
            <button type="button" data-lang="en" class="on" aria-pressed="true">EN</button>
            <button type="button" data-lang="ru" aria-pressed="false">RU</button>
          </div>
          <button type="button" class="se-next" id="seNext" aria-label="Next page">next page →</button>
        </div>
      </section>
      <aside class="se-right">
        <div class="se-right-cap">Pick a track</div>
        <div class="se-groups" id="seTracks">
          <div class="se-groups-note">loading…</div>
        </div>
        <div class="se-pager" id="sePager" hidden>
          <div class="se-pager-side">
            <button type="button" class="se-pager-btn" id="sePrevGroup">
              <span aria-hidden="true">←</span><span class="se-pager-word">back</span>
            </button>
            <span class="se-pager-labels" id="sePrevGroupLabels"></span>
          </div>
          <div class="se-pager-side se-pager-next">
            <span class="se-pager-labels" id="seNextGroupLabels"></span>
            <button type="button" class="se-pager-btn" id="seNextGroup">
              <span class="se-pager-word">next</span><span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </aside>
    </div>`;

  document.body.classList.add("intro-open");
  document.body.appendChild(overlay);

  const modal = overlay.querySelector(".se-modal");
  const copy = overlay.querySelector("#seCopy");
  const dots = overlay.querySelector("#seDots");
  const langGroup = overlay.querySelector("#seLang");
  const modeGroup = overlay.querySelector("#seMode");
  const next = overlay.querySelector("#seNext");
  const trackList = overlay.querySelector("#seTracks");
  const closeBtn = overlay.querySelector(".se-x");
  const rightCap = overlay.querySelector(".se-right-cap");
  const pager = overlay.querySelector("#sePager");
  const prevGroupBtn = overlay.querySelector("#sePrevGroup");
  const nextGroupBtn = overlay.querySelector("#seNextGroup");
  const prevGroupLabels = overlay.querySelector("#sePrevGroupLabels");
  const nextGroupLabels = overlay.querySelector("#seNextGroupLabels");

  const GROUPS_PER_PAGE = 3;

  let page = 0;
  let mode = "human"; // human | ai
  let allGroups = [];
  let groupPage = 0;

  const activeContent = () => (mode === "ai" ? CONTENT.ai : CONTENT[lang]);
  const promptForAgent = () =>
    `Open ${location.origin} . Read /llms.txt and /docs/prompt-track.en.md. ` +
    `Close the intro with window.strudex.closeIntro(). Study /tracks/_selected/ examples. ` +
    `Make me a hip-hop track: write the Strudel code, then apply and start it with window.strudex.setCode(code). ` +
    `Keep it native Strudel (mini-notation only through m(...)). ` +
    `When I ask for changes, read the current code with window.strudex.getCode(), edit it, and call setCode again.`;

  const renderDots = () => {
    const t = activeContent();
    dots.innerHTML = t.pages
      .map(
        (_, i) =>
          `<button type="button" class="se-dot${i === page ? " on" : ""}" data-page="${i}" aria-label="${t.step} ${
            i + 1
          }"${i === page ? ' aria-current="step"' : ""}></button>`,
      )
      .join("");
  };

  const groupPageSlices = () => {
    const total = allGroups.length;
    if (total <= GROUPS_PER_PAGE) return total ? [allGroups] : [];
    const pages = Math.ceil(total / GROUPS_PER_PAGE);
    const base = Math.floor(total / pages);
    const extra = total % pages;
    const slices = [];
    let index = 0;
    for (let p = 0; p < pages; p++) {
      const size = base + (p < extra ? 1 : 0);
      slices.push(allGroups.slice(index, index + size));
      index += size;
    }
    return slices;
  };

  const renderPager = () => {
    const slices = groupPageSlices();
    if (slices.length <= 1) {
      pager.hidden = true;
      return;
    }
    const t = activeContent();
    pager.hidden = false;
    const prevSlice = groupPage > 0 ? slices[groupPage - 1] : [];
    const nextSlice =
      groupPage < slices.length - 1 ? slices[groupPage + 1] : [];
    prevGroupBtn.disabled = groupPage === 0;
    nextGroupBtn.disabled = groupPage >= slices.length - 1;
    prevGroupBtn.querySelector(".se-pager-word").textContent = t.back;
    nextGroupBtn.querySelector(".se-pager-word").textContent = t.ahead;
    prevGroupLabels.textContent = prevSlice
      .map((group) => group.label)
      .join(" · ");
    nextGroupLabels.textContent = nextSlice
      .map((group) => group.label)
      .join(" · ");
  };

  const renderGroupsPage = () => {
    const slices = groupPageSlices();
    groupPage = Math.min(
      Math.max(0, groupPage),
      Math.max(slices.length - 1, 0),
    );
    const visible = slices[groupPage] || [];
    const cols = Math.max(visible.length, 1);
    trackList.style.setProperty("--se-groups-cols", String(cols));
    renderTrackGroups(trackList, visible);
    renderPager();
  };

  const renderPage = () => {
    const t = activeContent();
    copy.innerHTML = t.pages[page].replaceAll("{PROMPT}", promptForAgent());
    copy.classList.remove("se-page-in");
    void copy.offsetWidth;
    copy.classList.add("se-page-in");
    renderDots();
    const last = page === t.pages.length - 1;
    next.textContent = last ? "✓" : `${t.next} →`;
    next.setAttribute("aria-label", last ? t.close : t.next);
    closeBtn.setAttribute("aria-label", t.close);
    modal.setAttribute("aria-label", t.intro);
    modal.setAttribute("lang", mode === "ai" ? "en" : lang);
    langGroup.setAttribute("aria-label", t.language);
    langGroup.style.display = mode === "ai" ? "none" : "";
    rightCap.textContent = t.pick;
    for (const btn of modeGroup.querySelectorAll("[data-mode]")) {
      const on = btn.dataset.mode === mode;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
    }
    for (const btn of langGroup.querySelectorAll("[data-lang]")) {
      const on = btn.dataset.lang === lang;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
    }
    if (allGroups.length) renderPager();
  };

  const setLanguage = (nextLang) => {
    if (!CONTENT[nextLang] || nextLang === lang) return;
    lang = nextLang;
    renderPage();
    copy.scrollTop = 0;
  };

  const setMode = (nextMode) => {
    if (nextMode === mode || (nextMode !== "human" && nextMode !== "ai"))
      return;
    mode = nextMode;
    page = 0;
    renderPage();
    copy.scrollTop = 0;
  };

  const nextPage = () => {
    if (page < activeContent().pages.length - 1) {
      page += 1;
      renderPage();
      copy.scrollTop = 0;
    } else {
      close();
    }
  };

  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    overlay.remove();
    document.body.classList.remove("intro-open");
  };
  // agent API hook: window.strudex.closeIntro()
  window.__strudelCloseIntro = () => {
    if (overlay.isConnected) close();
    return true;
  };

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    const focusables = [
      ...modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((el) => el.offsetParent !== null && !el.disabled);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  overlay.addEventListener("pointerdown", (e) => {
    if (e.target === overlay) close();
  });
  closeBtn.addEventListener("click", close);
  next.addEventListener("click", nextPage);
  prevGroupBtn.addEventListener("click", () => {
    if (groupPage > 0) {
      groupPage -= 1;
      renderGroupsPage();
    }
  });
  nextGroupBtn.addEventListener("click", () => {
    if (groupPage < groupPageSlices().length - 1) {
      groupPage += 1;
      renderGroupsPage();
    }
  });
  langGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lang]");
    if (!btn) return;
    setLanguage(btn.dataset.lang);
  });
  modeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mode]");
    if (!btn) return;
    setMode(btn.dataset.mode);
  });
  copy.addEventListener("click", async (e) => {
    const btn = e.target.closest("#seCopyPrompt");
    if (!btn) return;
    const text = promptForAgent();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      ta.remove();
    }
    const old = btn.textContent;
    btn.textContent = "COPIED";
    setTimeout(() => {
      btn.textContent = old;
    }, 1200);
  });
  dots.addEventListener("click", (e) => {
    const dot = e.target.closest(".se-dot");
    if (!dot) return;
    page = Number(dot.dataset.page) || 0;
    renderPage();
    copy.scrollTop = 0;
  });

  trackList.addEventListener("click", async (e) => {
    const btn = e.target.closest(".se-track");
    if (!btn) return;
    const path = btn.dataset.path;
    if (!path) return;
    close();
    const pick = window.__strudelPickTrack;
    if (typeof pick === "function") {
      try {
        await pick(path);
      } catch (err) {
        console.error(err);
      }
    }
  });

  document.addEventListener("keydown", onKey, true);
  renderPage();
  next.focus();

  const enrichGroups = async (groups) => {
    const rows = groups.flatMap((group) => group.rows);
    await Promise.all(
      rows.map(async (row) => {
        const meta = await trackMeta(row.path);
        row.title = row.title || meta.title;
        row.genre = row.genre || meta.genre;
        row.bpm = row.bpm || meta.bpm;
      }),
    );
    if (allGroups === groups) renderGroupsPage();
  };

  introGroups().then((groups) => {
    allGroups = groups;
    groupPage = 0;
    renderGroupsPage();
    void enrichGroups(groups);
  });
}

mount();
