# 在 tldraw 画布上画分叉图

Use this when the session has the tldraw connector, whose tools are `search` and `exec`. The canvas replaces the image and live preview: the user sees it in the chat and can edit it.

## Draw with the layout script

Do not place shapes by hand. Read [scripts/tldraw-map.js](../scripts/tldraw-map.js), replace only its `MAP` object with the current map, and send the whole file as the `code` argument of `exec`. The script lays out the map, keeps it tidy as it grows, and redraws only the shapes it owns.

`MAP` holds:

- `title`: the question being decided, in plain words.
- `focus`: the route being discussed, or `null`.
- `routes`: every route to show, each with `id`, `title`, and optionally `parent` (for a subroute), `status`, and `note`. Write titles and notes in plain words, as described in the main skill. Status is one of `todo`, `testing`, `candidate`, `chosen`, `parked`, `rejected`. Give a combined plan the status `candidate`; it is drawn below the main routes.
- `links`: the two or three cross-route links that matter now, each with `from`, `to`, and a short plain `text`.

Main routes are drawn in one row with their subroutes stacked under them, combined plans in a row below, and parked or rejected routes in a column on the right under “先放一放”. Show every route the user may want to touch; the canvas has room for ten or more.

## Keep one canvas per decision

The first `exec` returns a `canvasId`. Pass that `canvasId` on every later `exec` for the same map, and keep it in the conversation's text index so it survives compaction. Start a new canvas only for an unrelated decision.

Redraw after each change to the decision, a route, a link, a status, or the focus. A view switch with no other change needs only a new `focus`.

## Read the user's edits as steering

The current canvas state arrives in the conversation as a list of shapes. Every box the script draws has a `note` of the form `branch-map:route:<ID>:<status>`, so compare each box's text and position with what you last drew:

- Edited box text means a rename or a corrected premise. Keep the route ID.
- A box moved into the “先放一放” column, or a status word changed in its text, means the route's status changes.
- A shape without a `branch-map:` note is the user's own. A new box is a new route: give it the next free ID and fold it into `MAP` on the next redraw. Leave sticky notes and drawings alone unless the user asks.
- A new arrow between routes is a new link. Ask what it means if it has no label.
- A missing route box means the user deleted it. Mark it 不做了 rather than losing it, unless they say to remove it.

Say back in one line what you understood before redrawing. If an edit is ambiguous, ask one short question first. Keep the text route index and the saved Markdown as the source of truth, as in the rest of this skill.

## Known limits

- The `exec` editor cannot report a shape's rendered size, so the script estimates box heights from the text. Very long titles or notes may overflow their box; keep them short.
- In the `exec` sandbox, creating a shape outside the visible area fails with `window.setTimeout is not a function`. The script zooms out before drawing to avoid this. If you add shapes with your own code, do the same.
- Arrows have no dashed style here, so cross-route links are blue and tree edges grey.
- If `exec` reports an error, fix the `MAP` and send the script again with the same `canvasId`.
