# 用 Branch Map MCP App 画图

Use this when the session has the `show_branch_map` tool. It is the preferred way to show the map: the view renders inside the chat, and the user steers the discussion by clicking it.

## Draw and update

Call `show_branch_map` with the whole current map whenever a route, status, link, or the focus changes. Use the same `mapId` for the whole discussion and a new one only for an unrelated decision.

- `title`: the question being decided, in plain words.
- `focus`: the route being discussed, or `null` for the overview.
- `routes`: each with `id`, `title`, and optionally `parent`, `status` (`todo`, `testing`, `candidate`, `chosen`, `parked`, `rejected`), and a one-sentence `note`. Write titles and notes in plain words, as the main skill describes. Give a combined plan the status `candidate`.
- `links`: the two or three cross-route links that matter now, with a short plain `text`.

Do not also paste an image or Mermaid diagram in the same reply. Keep replies short: one to three bullets on what changed.

## What the user's clicks mean

- A message such as `聊 B1「收旧报价，我来整理」` comes from a click on “聊这条”. Treat it as a request to focus on that route: answer about it briefly with one useful next question or test, and redraw with the new focus.
- “先放一放”, “不做了”, and “恢复” change the map without a message. The view tells you through context, as `用户在分叉图上把 C「…」改成先放一放` followed by the current map. Respect the change in your next reply and keep it when you redraw.
- Clicking the question at the top returns to the overview.

If you are unsure whether the user edited the map, call `get_branch_map` before redrawing and build on what it returns.
