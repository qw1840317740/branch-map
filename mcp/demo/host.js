// Demo host: plays the part of Claude around the real Branch Map view.
import { AppBridge, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-bridge";
import { applyEdit, outline } from "../src/map.js";

const START = {
  mapId: "demo",
  map: {
    title: "一个人、四周内，怎么验证报价工具有没有人要？",
    focus: "B",
    routes: [
      { id: "A", title: "直接做个网页", status: "todo", note: "卡在：客户不想重新填一遍" },
      { id: "B", title: "先人工帮客户整理报价", note: "3 个客户愿意把旧报价发过来" },
      { id: "B1", parent: "B", title: "收旧报价，我来整理", status: "testing" },
      { id: "C", title: "给一份表格模板", status: "todo" },
      { id: "D", title: "先人工收报价，用表格理清字段，再做网页导入", status: "candidate", note: "如果字段每家都不一样，这条就不成立" },
    ],
    links: [
      { from: "B1", to: "D", text: "提供真实报价" },
      { from: "C", to: "D", text: "看哪些字段大家都有" },
      { from: "D", to: "A", text: "字段定了再做" },
    ],
  },
};

const REPLIES = {
  A: "先别动网页。等 D 把字段定下来，再看导入要支持哪几种格式。下一步：数一数 3 份旧报价里有几个字段是共有的。",
  B: "人工整理是现在最快拿到证据的路。下一步：约 3 个客户，各要一份最近的旧报价。",
  B1: "那就先收 3 份旧报价，自己整理一遍，记下每份花了多久。超过 30 分钟一份，说明网页导入很值得做。",
  C: "表格模板可以当内部字段表用。下一步：把 3 份报价的字段并排列出来，看重合多少。",
  D: "这条把 B 和 C 串了起来。关键是字段能不能统一：如果 3 家里有 2 家字段基本一样，就继续；否则先回到 B 多收几份。",
};

let state = structuredClone(START);
const chat = document.getElementById("chat");
const frame = document.getElementById("view");

function bubble(cls, text) {
  const div = document.createElement("div");
  div.className = `msg ${cls}`;
  div.textContent = text;
  chat.append(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

const bridge = new AppBridge(null, { name: "Branch Map demo", version: "1" },
  { serverTools: {}, updateModelContext: { text: {} }, message: { text: {} } },
  { hostContext: { theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light", displayMode: "inline", locale: "zh-CN", platform: "web" } });

bridge.oncalltool = async ({ name, arguments: args }) => {
  if (name !== "edit_branch_map") return { content: [{ type: "text", text: "unknown tool" }], isError: true };
  const { map, summary } = applyEdit(state.map, args);
  state = { mapId: state.mapId, map };
  return { content: [{ type: "text", text: summary }], structuredContent: state, _meta: { summary } };
};
bridge.onupdatemodelcontext = async ({ content }) => {
  const first = content?.[0]?.text?.split("\n")[0] ?? "";
  bubble("ctx", `Claude 已知道：${first.replace(/。当前分叉图：$/, "")}（不打断对话）`);
  return {};
};
bridge.onmessage = async ({ content }) => {
  const text = content?.[0]?.text ?? "";
  bubble("user", text);
  const id = text.match(/^聊 (\w+)/)?.[1];
  const typing = bubble("claude typing", "Claude 正在回复…");
  setTimeout(() => {
    typing.classList.remove("typing");
    typing.textContent = REPLIES[id] ?? `好，接着聊 ${id}。`;
    chat.scrollTop = chat.scrollHeight;
  }, 900);
  return {};
};
bridge.onsizechange = ({ height }) => { if (height) frame.style.height = `${Math.ceil(height)}px`; };

const ready = new Promise((resolve) => (bridge.oninitialized = resolve));
await bridge.connect(new PostMessageTransport(frame.contentWindow, frame.contentWindow));
frame.src = "view.html";
await ready;

async function draw() {
  await bridge.sendToolInput({ arguments: { mapId: state.mapId, ...state.map } });
  await bridge.sendToolResult({ content: [{ type: "text", text: outline(state.map) }], structuredContent: state });
}
await draw();

document.getElementById("reset").addEventListener("click", async () => {
  state = structuredClone(START);
  chat.replaceChildren();
  bubble("claude", "已重置。点图上任意一条路线试试。");
  await draw();
});
