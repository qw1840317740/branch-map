import { App } from "@modelcontextprotocol/ext-apps";
import { outline, statusWord } from "./map.js";

const app = new App({ name: "Branch Map", version: "0.1.0" });
const root = document.getElementById("app");
const toast = document.getElementById("toast");
let state = null; // { mapId, map }
let open = null; // route ID whose actions are showing

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

function say(text, sticky) {
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(say.timer);
  if (!sticky) say.timer = setTimeout(() => (toast.hidden = true), 3200);
}

function card(map, route) {
  const status = route.id === map.focus ? "current" : route.status || "todo";
  const box = el("div", `card s-${status}`);
  box.dataset.id = route.id;
  const button = el("button", "face");
  button.append(el("span", "title", route.title), el("span", "meta", `${route.id} · ${statusWord(map, route)}`));
  if (route.note) button.append(el("span", "note", route.note));
  button.addEventListener("click", () => { open = open === route.id ? null : route.id; render(); });
  box.append(button);
  if (open === route.id) box.append(actions(route));
  return box;
}

function actions(route) {
  const bar = el("div", "actions");
  const add = (label, cls, fn) => {
    const b = el("button", cls, label);
    b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
    bar.append(b);
  };
  const aside = ["parked", "rejected"].includes(route.status);
  add("聊这条 →", "primary", () => talkAbout(route));
  if (aside) add("恢复", "", () => edit(route.id, "restore"));
  else {
    add("先放一放", "", () => edit(route.id, "parked"));
    add("不做了", "", () => edit(route.id, "rejected"));
  }
  return bar;
}

async function talkAbout(route) {
  open = null;
  const text = `聊 ${route.id}「${route.title}」`;
  edit(route.id, "focus", { quiet: true });
  try {
    const sent = await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
    if (sent?.isError) throw new Error("declined");
    say(`已发送：${text}`);
  } catch {
    say(`没有发出去。可以在聊天里发：${text}`, true);
  }
}

async function edit(routeId, action, { quiet } = {}) {
  if (!state) return;
  open = null;
  try {
    const res = await app.callServerTool({ name: "edit_branch_map", arguments: { mapId: state.mapId, routeId, action } });
    if (res.isError) throw new Error(res.content?.[0]?.text ?? "edit failed");
    state = res.structuredContent;
    render();
    const summary = res._meta?.summary ?? res.content?.[0]?.text;
    if (!quiet) {
      // Tell Claude without starting a turn; it reads this with the user's next message.
      await app.updateModelContext({
        content: [{ type: "text", text: `用户在分叉图上${summary}。当前分叉图：\n${outline(state.map)}` }],
      }).catch(() => {});
      say(`已${summary}。下次说话时 Claude 会知道。`);
    }
  } catch (error) {
    say(`没改成：${error.message}`);
    render();
  }
}

function render() {
  if (!state) return;
  const { map } = state;
  root.replaceChildren();
  const board = el("div", "board");
  const top = el("button", `root${map.focus ? "" : " overview"}`, map.title);
  top.title = "回到全局";
  top.addEventListener("click", () => map.focus && edit(null, "overview"));
  board.append(top);

  const kind = (r) => r.status || "todo";
  const aside = (r) => ["parked", "rejected"].includes(kind(r));
  const kids = (id) => map.routes.filter((r) => (r.parent ?? null) === id && kind(r) !== "candidate");
  const row = el("div", "row");
  const main = el("div", "main");
  for (const route of kids(null).filter((r) => !aside(r))) {
    const col = el("div", "col");
    const stack = (r, depth) => {
      const c = card(map, r);
      c.style.marginLeft = `${depth * 14}px`;
      col.append(c);
      kids(r.id).forEach((k) => stack(k, depth + 1));
    };
    stack(route, 0);
    main.append(col);
  }
  row.append(main);
  const parked = kids(null).filter(aside);
  if (parked.length) {
    const side = el("div", "aside");
    side.append(el("div", "aside-title", "先放一放"));
    parked.forEach((r) => side.append(card(map, r)));
    row.append(side);
  }
  board.append(row);
  const cands = map.routes.filter((r) => kind(r) === "candidate");
  if (cands.length) {
    const c = el("div", "cands");
    cands.forEach((r) => c.append(card(map, r)));
    board.append(c);
  }
  root.append(board);
  requestAnimationFrame(() => wires(board, map));
}

// Tree edges and cross-route links, drawn over the laid-out cards.
function wires(board, map) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.classList.add("wires");
  const base = board.getBoundingClientRect();
  svg.setAttribute("width", board.scrollWidth);
  svg.setAttribute("height", board.scrollHeight);
  const box = (id) => {
    const node = id === "ROOT" ? board.querySelector(".root") : board.querySelector(`.card[data-id="${id}"] .face`);
    if (!node) return null;
    const r = node.getBoundingClientRect();
    return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
  };
  const line = (a, b, cls, label) => {
    const path = document.createElementNS(svgNS, "path");
    let d;
    if (b.y >= a.y + a.h) {
      // Downward: bottom centre to top centre.
      const [x1, y1, x2, y2] = [a.x + a.w / 2, a.y + a.h, b.x + b.w / 2, b.y];
      d = `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`;
    } else {
      // Back up the map, such as a combined plan feeding a main route:
      // leave from the side facing the target so the line stays clear of other cards.
      const left = b.x + b.w / 2 < a.x + a.w / 2;
      const x1 = left ? a.x : a.x + a.w, y1 = a.y + a.h / 2;
      const x2 = b.x + b.w / 2, y2 = b.y + b.h;
      d = `M${x1},${y1} C${x2},${y1} ${x2},${y1} ${x2},${y2}`;
    }
    path.setAttribute("d", d);
    path.setAttribute("class", cls);
    path.setAttribute("marker-end", `url(#arrow-${cls})`);
    svg.append(path);
    if (label) {
      const mid = path.getPointAtLength(path.getTotalLength() / 2);
      const t = document.createElementNS(svgNS, "text");
      t.setAttribute("x", mid.x);
      t.setAttribute("y", mid.y + 4);
      t.setAttribute("class", "label");
      t.textContent = label;
      labels.append(t);
    }
  };
  const defs = document.createElementNS(svgNS, "defs");
  for (const cls of ["tree", "link"]) {
    const m = document.createElementNS(svgNS, "marker");
    m.setAttribute("id", `arrow-${cls}`);
    m.setAttribute("viewBox", "0 0 10 10"); m.setAttribute("refX", "9"); m.setAttribute("refY", "5");
    m.setAttribute("markerWidth", "7"); m.setAttribute("markerHeight", "7"); m.setAttribute("orient", "auto-start-reverse");
    const p = document.createElementNS(svgNS, "path");
    p.setAttribute("d", "M0,0 L10,5 L0,10 z"); p.setAttribute("class", `head-${cls}`);
    m.append(p); defs.append(m);
  }
  svg.append(defs);
  board.prepend(svg);
  // Labels sit above the cards so a card never hides one.
  const labels = document.createElementNS(svgNS, "svg");
  labels.classList.add("wires", "labels");
  labels.setAttribute("width", board.scrollWidth);
  labels.setAttribute("height", board.scrollHeight);
  board.append(labels);
  const kind = (r) => r.status || "todo";
  for (const r of map.routes) {
    if (kind(r) === "candidate" && !r.parent) continue;
    if (!r.parent && ["parked", "rejected"].includes(kind(r))) continue;
    const a = box(r.parent ?? "ROOT"), b = box(r.id);
    if (a && b) line(a, b, "tree");
  }
  for (const l of map.links ?? []) {
    const a = box(l.from), b = box(l.to);
    if (a && b) line(a, b, "link", l.text);
  }
}

const show = (data) => {
  if (!data?.map) return;
  state = data;
  render();
};
app.ontoolinput = ({ arguments: args }) => {
  // Draw as soon as Claude sends the map; the result replaces it once stored.
  if (args?.routes && !state) show({ mapId: args.mapId ?? "default", map: { title: args.title, focus: args.focus ?? null, routes: args.routes, links: args.links ?? [] } });
};
app.ontoolresult = (res) => show(res.structuredContent);
app.onhostcontextchanged = (ctx) => { if (ctx.theme) document.documentElement.dataset.theme = ctx.theme; };
document.addEventListener("click", (e) => { if (open && !e.target.closest(".card")) { open = null; render(); } });
await app.connect();
document.documentElement.dataset.theme = app.getHostContext()?.theme ?? "light";
