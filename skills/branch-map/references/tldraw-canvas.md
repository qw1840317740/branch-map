# 在 tldraw 画布上画分叉图

Use this when the session has the tldraw connector tools (`create_shapes`, `update_shapes`, `delete_shapes`, `read_checkpoint`, `save_checkpoint`, `diagram_drawing_read_me`). The canvas replaces the image and live preview: the user sees it in the chat and can edit it.

Before the first drawing in a chat, call `diagram_drawing_read_me` and follow its shape format. Its rules win over this file where they conflict.

## Keep one canvas per decision

- Draw the map once, then change it in place. Reuse each route's shapes with `update_shapes` when its title, status, or note changes. Do not clear and redraw the canvas for a view switch or a small change.
- Remember which shapes belong to which route ID. Put the route ID in every route box's text so the mapping survives edits and compaction.
- Call `save_checkpoint` after each change you make, so the next turn starts from the same state.

## Layout

Keep the layout fixed so the map stays tidy as it grows:

- The decision question sits in one dark box at the top.
- Main routes sit in one row below it, left to right in ID order, with even spacing. New main routes go at the right end of the row.
- Subroutes sit in a column under their parent route.
- Combined plans sit in a row below the main routes, with arrows from each source route.
- Parked and rejected routes move to a grey area labelled “先放一放” at the bottom right. Keep their boxes and IDs.

## Box text and style

Write each route box in plain words, on up to three lines:

1. What the route actually does, such as “先人工帮客户整理报价”.
2. The ID and status, such as “B · 正在聊”. Status words: 正在聊、还没聊、在试、新想法、就这么办、先放一放、不做了.
3. Optionally one sentence on the most important finding or blocker.

Show status with colour too: green for the route being discussed, white for the others, yellow for a new combined idea, grey for parked or rejected. Use solid arrows for the tree. Use dashed arrows with a short plain sentence for cross-route links, and draw only the two or three that matter now.

## Read the user's edits as steering

At the start of each turn after the canvas exists, call `read_checkpoint` and compare it with what you last saved. Treat the user's edits as instructions and say back in one line what you understood:

- A route box moved into the “先放一放” area, or its status text changed, means the route's status changes.
- Edited box text means a rename or a corrected premise. Keep the route ID.
- A new box means a new route. Give it the next free ID.
- A new arrow between routes means a link. Ask for its meaning if it has no label.
- A deleted box means the user wants the route gone. Mark it 不做了 rather than losing it, unless they say to remove it.

If an edit is ambiguous, ask one short question before redrawing. Keep the text route index and the saved Markdown as the source of truth, as in the rest of this skill.
