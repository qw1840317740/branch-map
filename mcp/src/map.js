// Branch map model shared by the server and the view.

export const STATUS_WORDS = {
  current: "正在聊",
  todo: "还没聊",
  testing: "在试",
  candidate: "新想法",
  chosen: "就这么办",
  parked: "先放一放",
  rejected: "不做了",
};

export const STATUSES = ["todo", "testing", "candidate", "chosen", "parked", "rejected"];

export function validateMap(map) {
  const ids = new Set();
  for (const route of map.routes) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(route.id)) throw new Error(`Route ID "${route.id}" must be ASCII letters and digits.`);
    if (route.id === "ROOT") throw new Error("ROOT is reserved for the decision.");
    if (ids.has(route.id)) throw new Error(`Route ID "${route.id}" is used twice.`);
    ids.add(route.id);
  }
  for (const route of map.routes) {
    if (route.parent && !ids.has(route.parent)) throw new Error(`Route ${route.id} names a missing parent ${route.parent}.`);
  }
  if (map.focus && !ids.has(map.focus)) throw new Error(`The focus ${map.focus} is not a route on the map.`);
  for (const link of map.links ?? []) {
    if (!ids.has(link.from) || !ids.has(link.to)) throw new Error(`Link ${link.from} → ${link.to} names a missing route.`);
  }
  return map;
}

export function statusWord(map, route) {
  return route.id === map.focus ? STATUS_WORDS.current : STATUS_WORDS[route.status || "todo"] ?? route.status;
}

// A plain-text outline, for clients without the interactive view and for the model.
export function outline(map) {
  const lines = [map.title];
  const children = (parent) => map.routes.filter((r) => (r.parent ?? null) === parent);
  const walk = (parent, depth) => {
    for (const route of children(parent)) {
      const note = route.note ? ` — ${route.note}` : "";
      lines.push(`${"  ".repeat(depth)}- ${route.id} · ${route.title}（${statusWord(map, route)}）${note}`);
      walk(route.id, depth + 1);
    }
  };
  walk(null, 0);
  for (const link of map.links ?? []) lines.push(`  ${link.from} → ${link.to}：${link.text ?? ""}`);
  return lines.join("\n");
}

// Edits the view can make on its own, without a model turn.
export function applyEdit(map, { routeId, action }) {
  const next = structuredClone(map);
  if (action === "overview") {
    next.focus = null;
    return { map: next, summary: "回到全局" };
  }
  const route = next.routes.find((r) => r.id === routeId);
  if (!route) throw new Error(`No route ${routeId} on this map.`);
  if (action === "focus") {
    next.focus = route.id;
    return { map: next, summary: `把焦点移到 ${route.id}「${route.title}」` };
  }
  if (action === "parked" || action === "rejected") {
    route.previousStatus = route.status && !["parked", "rejected"].includes(route.status) ? route.status : route.previousStatus;
    route.status = action;
    if (next.focus === route.id) next.focus = null;
    return { map: next, summary: `把 ${route.id}「${route.title}」改成${STATUS_WORDS[action]}` };
  }
  if (action === "restore") {
    route.status = route.previousStatus ?? "todo";
    delete route.previousStatus;
    return { map: next, summary: `把 ${route.id}「${route.title}」恢复成${STATUS_WORDS[route.status]}` };
  }
  throw new Error(`Unknown action ${action}.`);
}
