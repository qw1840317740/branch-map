# 每轮出图与实时预览

When Python 3.8+ and Graphviz `dot` are available, render a PNG after each meaningful change or view switch. Render the same visible nodes as the text view. Resolve the script path relative to the Skill's installed `SKILL.md`.

On the first image, create a unique output directory in the thread's writable visualization or scratch area, outside tracked repository files. For PNG-only clients a temporary directory is sufficient. Keep using that absolute directory for this map throughout the chat. Keep it visible in the image paths so it can be recovered after conversation compaction. Use a separate directory when starting an unrelated map.

Write the current view to `view.json` in that directory. Use this shape:

```json
{
  "focus": "B",
  "nodes": [
    {"id": "ROOT", "label": "四周内验证报价管理需求"},
    {"id": "A", "label": "网页导入 · 待探索"},
    {"id": "B", "label": "人工整理 · 在检验"}
  ],
  "edges": [
    {"from": "ROOT", "to": "A"},
    {"from": "ROOT", "to": "B"},
    {"from": "B", "to": "A", "label": "提供旧报价样本"}
  ]
}
```

`ROOT` is reserved for the decision node. Route labels already get their IDs from the renderer. Use a label on a cross-link and omit it on a tree edge. Set `focus` to `null` when there is no focused route. Include both ends of every drawn edge. Keep omitted branches in the conversation's text index.

Run `python3 /absolute/path/to/scripts/branch_map.py render /absolute/path/to/view.json /absolute/output/directory`. The printed PNG path and its sibling `.html` preserve the view for that turn.

- On clients that advertise inline Visualize, emit the visualization reference for the generated absolute HTML path on its own line, using the host's `visualize` content reference. Clicking a route opens a follow-up in the same chat for the user to confirm. Handle that follow-up the same way as a request to expand the selected route.
- On other clients embed the PNG in the same reply with `![当前分叉图](/absolute/path/to/map-revision.png)`. If rendering is unavailable, use Mermaid or a compact text index. Use text alone when the user asks for it. Show one format per reply unless the user requests more.

For a user who asks to keep a preview open, run `python3 /absolute/path/to/scripts/branch_map.py serve /absolute/output/directory --port 3000` as a background process while the discussion continues. Link the reachable preview once. The page checks for a new map about every 1.5 seconds. In this standalone browser view, clicking a route copies the short chat command or displays it if the clipboard is unavailable. On Codex Cloud, use the configured owner-only HTTP preview port and bind to `0.0.0.0` for that portal. On a local machine keep the default loopback binding, and choose a free port. If a preview link is unavailable, continue with images in the replies. The saved Markdown remains the way to carry a map into another chat or workspace.
