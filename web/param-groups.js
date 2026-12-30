// Collapsible TONE sections driven by parameter metadata.
//
// A helper param entry may carry `group` (visible section title), optional
// `parent` (wrapper section title) and optional `order` (number). The track
// call stays flat (`key: slider(...)`): only the panel layout changes. Two
// group levels are the maximum; a deeper `parent` chain is flattened into the
// wrapper instead of nesting indefinitely.

export function normalizeParamMeta(meta) {
  const src = meta && typeof meta === 'object' ? meta : null;
  const clean = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const group = clean(src?.group);
  let parent = clean(src?.parent);
  if (parent && (!group || parent === group)) parent = null;
  const rawOrder = Number(src?.order);
  const order = Number.isFinite(rawOrder) ? rawOrder : null;
  return { group, parent, order };
}

// entries: [{ key, meta, item, index? }] -> nodes:
//   { kind: 'row', item }
//   { kind: 'group', name, children: [row | group] }
// Group depth never exceeds two levels.
export function buildParamLayout(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const roots = [];
  const rootSeq = new Map();
  const topGroups = new Map();
  const subGroups = new Map();
  let seq = 0;

  const orderOf = (entry) => {
    const n = Number(entry?.meta?.order);
    return Number.isFinite(n) ? n : (Number.isFinite(Number(entry?.index)) ? Number(entry.index) : seq);
  };

  for (const entry of list) {
    const meta = entry?.meta && typeof entry.meta === 'object' ? entry.meta : normalizeParamMeta(entry?.meta);
    const order = orderOf(entry);
    const row = { kind: 'row', item: entry.item, order, seq: seq++ };
    if (!meta.group) {
      roots.push(row);
      continue;
    }
    const topName = meta.parent || meta.group;
    const subName = meta.parent ? meta.group : null;
    let top = topGroups.get(topName);
    if (!top) {
      top = { kind: 'group', name: topName, order, seq: rootSeq.get(topName) ?? seq++, children: [] };
      topGroups.set(topName, top);
      roots.push(top);
    } else if (order < top.order) {
      top.order = order;
    }
    if (!subName) {
      top.children.push(row);
      continue;
    }
    const subKey = `${topName}\u0000${subName}`;
    let sub = subGroups.get(subKey);
    if (!sub) {
      sub = { kind: 'group', name: subName, order, seq: seq++, children: [] };
      subGroups.set(subKey, sub);
      top.children.push(sub);
    } else if (order < sub.order) {
      sub.order = order;
    }
    sub.children.push(row);
  }

  const sortNodes = (nodes) => {
    nodes.sort((a, b) => (a.order - b.order) || (a.seq - b.seq));
    for (const node of nodes) {
      if (node.kind === 'group') sortNodes(node.children);
    }
    return nodes;
  };
  return sortNodes(roots);
}
