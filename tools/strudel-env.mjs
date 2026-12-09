// Shared helpers for the headless track checkers.
//
// In a track a `$: ...` lane is a labelled pattern. The checkers rewrite it to
// `P(...)` so the head can read per-lane output. Kept here once instead of
// copied into every tool.

export function wrapLabels(code) {
  return wrap(code).code;
}

export function wrapLabeled(code) {
  return wrap(code);
}

function wrap(code) {
  const lines = code.split('\n');
  const out = [];
  const labels = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('$: ')) {
      const label = line.slice(3).trim().slice(0, 64);
      const block = [line.slice(3)];
      i++;
      while (i < lines.length) {
        const next = lines[i];
        if (next.startsWith('  ')) {
          block.push(next);
          i++;
          continue;
        }
        // A closing delimiter may sit at column 0 (`$: stack(` ... `)`), and
        // the chained methods after it are indented. Without this the lane was
        // cut at the `)` and the wrapper produced invalid P(stack(...)); .sustain(...).
        if (/^[)\]}.,]/.test(next)) {
          block.push(next);
          i++;
          continue;
        }
        if (next.trim() === '' && i + 1 < lines.length && lines[i + 1].startsWith('  ')) {
          block.push(next);
          i++;
          continue;
        }
        break;
      }
      labels.push(label);
      out.push('P(' + block[0], ...block.slice(1), ');');
    } else {
      out.push(line);
      i++;
    }
  }
  return { code: out.join('\n'), labels };
}
