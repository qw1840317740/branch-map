# 每轮出图与实时预览

When Python 3.8+ and Graphviz `dot` are available, render a PNG after each meaningful change or view switch. Render the same visible nodes as the text view. Resolve the script path relative to the Skill's installed `SKILL.md`.

On the first image, create a unique output directory in the thread's writable visualization or scratch area, outside tracked repository files. For PNG-only clients a temporary directory is sufficient. Keep using that absolute directory for this map throughout the chat. Keep it visible in the image paths so it can be recovered after conversation compaction. Use a separate directory when starting an unrelated map.

Write the current view to `view.json` in that directory. Use this shape:

```json
{
  "focus": "B",
  "nodes": [
    {"id": "ROOT", "title": "一个人、四周内，怎么验证报价工具有没有人要？"},
    {"id": "A", "title": "直接做个网页", "status": "todo", "note": "卡在：客户不想重新填一遍"},
    {"id": "B", "title": "先人工帮客户整理报价", "note": "3 个客户愿意把旧报价发过来"},
    {"id": "C", "title": "给一份表格模板", "status": "parked", "note": "等 B 有结果再说"}
  ],
  "edges": [
    {"from": "ROOT", "to": "A"},
    {"from": "ROOT", "to": "B"},
    {"from": "ROOT", "to": "C"},
    {"from": "B", "to": "A", "label": "整理出的样本以后给网页用"}
  ]
}
```

`ROOT` is reserved for the decision node; write its `title` as the question being decided. For every route:

- `title`: what the route actually does, as a short plain phrase someone outside the chat would understand, such as “先人工帮客户整理报价”. Do not pack the ID, status, or jargon into it.
- `status`: one of `todo` (还没聊), `testing` (在试), `candidate` (新想法), `chosen` (就这么办), `parked` (先放一放), `rejected` (不做了). The renderer shows the ID and the status in plain words and styles the node. The focused route is always shown as 正在聊.
- `note`: optional, one sentence on the most important thing known or blocking, such as “卡在：客户不想重新填一遍”. Leave it out rather than repeating the title.

Use a `label` only on a cross-link, written as a plain sentence about what flows between the routes, such as “整理出的样本以后给网页用”. Omit it on a tree edge. Draw a combined plan as a node fed by labeled links from its source routes, not as another child of `ROOT`. Draw only the two or three links that matter for the current decision. Set `focus` to `null` when there is no focused route. Include both ends of every drawn edge. Keep omitted branches in the conversation's text index. The older `label` field on nodes still renders.

Run `python3 /absolute/path/to/scripts/branch_map.py render /absolute/path/to/view.json /absolute/output/directory`. The printed PNG path and its sibling `.html` preserve the view for that turn.

- On clients that advertise inline Visualize, emit the visualization reference for the generated absolute HTML path on its own line, using the host's `visualize` content reference. Clicking a route opens a follow-up in the same chat for the user to confirm. Handle that follow-up the same way as a request to expand the selected route.
- On other clients embed the PNG in the same reply with `![当前分叉图](/absolute/path/to/map-revision.png)`. If rendering is unavailable, use Mermaid or a compact text index. Use text alone when the user asks for it. Show one format per reply unless the user requests more.

For a user who asks to keep a preview open, run `python3 /absolute/path/to/scripts/branch_map.py serve /absolute/output/directory --port 3000` as a background process while the discussion continues. Link the reachable preview once. The page checks for a new map about every 1.5 seconds. In this standalone browser view, clicking a route copies the short chat command or displays it if the clipboard is unavailable. On Codex Cloud, use the configured owner-only HTTP preview port and bind to `0.0.0.0` for that portal. On a local machine keep the default loopback binding, and choose a free port. If a preview link is unavailable, continue with images in the replies. The saved Markdown remains the way to carry a map into another chat or workspace.
