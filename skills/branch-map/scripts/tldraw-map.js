// Branch Map layout for the tldraw `exec` tool.
// Send this whole file as the `code` argument, with MAP replaced by the current view.
// Shapes the script owns carry a note that starts with "branch-map:", so a redraw
// replaces only them and leaves anything the user drew by hand. Route boxes are
// noted "branch-map:route:<ID>:<status>", which lets the next turn match edits to routes.
const MAP = {
  title: "一个人、四周内，怎么验证报价工具有没有人要？",
  focus: "B",
  routes: [
    { id: "A", title: "直接做个网页", status: "todo", note: "卡在：客户不想重新填一遍" },
    { id: "B", title: "先人工帮客户整理报价", note: "3 个客户愿意把旧报价发过来" },
    { id: "B1", parent: "B", title: "收旧报价，我来整理", status: "testing" },
    { id: "C", title: "给一份表格模板", status: "parked", note: "等 B 有结果再说" },
  ],
  links: [{ from: "B1", to: "A", text: "整理出的样本以后给网页用" }],
};

const STATUS = {
  current: ["正在聊", "green", "solid"],
  todo: ["还没聊", "black", "none"],
  testing: ["在试", "blue", "none"],
  candidate: ["新想法", "orange", "tint"],
  chosen: ["就这么办", "green", "tint"],
  parked: ["先放一放", "grey", "none"],
  rejected: ["不做了", "grey", "pattern"],
};
const W = 300, GAP_X = 60, GAP_Y = 90, SUB_GAP = 40;

// The exec editor cannot report a shape's rendered size, so estimate it from the text:
// tldraw grows a box to fit its label, and these numbers leave room for that.
const textWidth = (line) => [...line].reduce((n, ch) => n + (/[\u2e80-\uffff]/.test(ch) ? 1 : 0.55), 0);
const heightFor = (text, w) => {
  const perLine = Math.max(4, Math.floor((w - 40) / 24));
  const lines = text.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(textWidth(line) / perLine)), 0);
  return Math.max(90, lines * 34 + 40);
};

// tldraw's exec sandbox fails when a shape is created outside the visible area,
// so show a large area first and fit the finished map at the end.
editor.zoomToBounds({ x: -200, y: -100, w: 5000, h: 3000 });

const owned = (shape) => String(shape.note ?? "").startsWith("branch-map:");
editor.deleteShapes(editor.getCurrentPageShapes().filter(owned).map((shape) => shape.shapeId));

const sid = (id) => "bm-" + id;
// Focus changes how a box looks; the route's own status decides where it goes.
const statusOf = (r) => (r.id === MAP.focus ? "current" : r.status || "todo");
const kindOf = (r) => r.status || "todo";
const label = (r) => {
  const [word] = STATUS[statusOf(r)] || STATUS.todo;
  return [r.title, `${r.id} · ${word}`, r.note].filter(Boolean).join("\n");
};
// Returns the y just below the placed box.
const place = (r, x, y) => {
  const [, color, fill] = STATUS[statusOf(r)] || STATUS.todo;
  const text = label(r), h = heightFor(text, W);
  editor.createShape({ _type: "rectangle", shapeId: sid(r.id), x, y, w: W, h, text, color, fill,
    note: `branch-map:route:${r.id}:${statusOf(r)}` });
  return y + h;
};

const aside = (r) => ["parked", "rejected"].includes(kindOf(r));
const byParent = (p) => MAP.routes.filter((r) => (r.parent || "ROOT") === p && kindOf(r) !== "candidate");
const main = byParent("ROOT").filter((r) => !aside(r));
const candidates = MAP.routes.filter((r) => kindOf(r) === "candidate");
const parked = MAP.routes.filter((r) => !r.parent && aside(r));

// Row 1: main routes, each with its subroutes stacked below it.
const top = 220;
let bottom = top;
main.forEach((route, i) => {
  const x = i * (W + GAP_X);
  let y = place(route, x, top) + SUB_GAP;
  const stack = (parent) => byParent(parent.id).forEach((child) => {
    y = place(child, x, y) + SUB_GAP;
    stack(child);
  });
  stack(route);
  bottom = Math.max(bottom, y);
});

// Row 2: combined ideas, centred under the main routes.
const rowWidth = Math.max(main.length, 1) * (W + GAP_X) - GAP_X;
const candWidth = candidates.length * (W + GAP_X) - GAP_X;
candidates.forEach((route, i) => place(route, (rowWidth - candWidth) / 2 + i * (W + GAP_X), bottom + GAP_Y));

// Right column: routes put aside, under a heading.
if (parked.length) {
  const x = rowWidth + GAP_X * 2;
  editor.createShape({ _type: "text", shapeId: sid("aside"), x, y: top - 40, text: "先放一放", color: "grey",
    anchor: "top-left", maxWidth: null, note: "branch-map:aside" });
  let y = top;
  parked.forEach((route) => { y = place(route, x, y) + SUB_GAP; });
}

// The question, centred over the main routes.
const rootW = Math.max(rowWidth, W + 120);
editor.createShape({ _type: "rectangle", shapeId: sid("ROOT"), x: (rowWidth - rootW) / 2, y: 40, w: rootW, h: 100,
  text: MAP.title, color: "black", fill: "solid", note: "branch-map:root" });

const drawn = new Set(["ROOT", ...MAP.routes.map((r) => r.id)]);
for (const route of MAP.routes) {
  const parent = route.parent || (kindOf(route) === "candidate" ? null : "ROOT");
  if (parent && drawn.has(parent) && !(parent === "ROOT" && aside(route))) {
    editor.createShape({ _type: "arrow", shapeId: sid(`t-${route.id}`), fromId: sid(parent), toId: sid(route.id),
      x1: 0, y1: 0, x2: 0, y2: 0, color: "grey", note: "branch-map:tree" });
  }
}
MAP.links.forEach((link, i) => {
  if (drawn.has(link.from) && drawn.has(link.to)) {
    editor.createShape({ _type: "arrow", shapeId: sid(`l-${i}`), fromId: sid(link.from), toId: sid(link.to),
      x1: 0, y1: 0, x2: 0, y2: 0, bend: 40, text: link.text, color: "blue", note: `branch-map:link:${link.from}:${link.to}` });
  }
});

editor.zoomToFit();

