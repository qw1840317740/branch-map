---
name: branch-map
description: Build and update a branching plan while brainstorming in conversation. Use to explore routes, click a route to continue the discussion, see the changing map, carry evidence across branches, or save and resume. Trigger phrases include 头脑风暴分叉图、边聊边画、实时看图、点击分叉、展开路线、回到全局、把两条路线合起来、从分叉图继续.
---

# 头脑风暴分叉图

Maintain one evolving map per decision. Use the user's language and respond to their latest thought before showing changes. Update the displayed map when the decision, branch, link, status, or requested view changes. For a follow-up that changes none of these, answer directly.

## Keep each route addressable

- Write every node, link, and reply in plain words the user would say themselves. Phrase the root as the question being decided and each route as what would actually be done, such as “先人工帮客户整理报价” rather than “B · 人工服务 · 当前”. Keep IDs and statuses out of the wording; the map shows them separately.
- Put the decision and genuinely shared constraints at the root. Give routes stable IDs such as A and B, and subroutes IDs such as A1. Keep each ID when renaming or moving a route. Retain parked, rejected, and superseded routes in the index with a short reason. Label new suggestions and combined plans as candidates.
- Use the latest map and its route index in the chat as the starting point. Track focus separately from status. Switching to another route preserves what was learned in the previous one. Reopening a parked route restores its earlier findings and unresolved questions.
- Keep each route's premises, evidence, and open questions separate. Record a short source or scope when it matters, such as “B 的 3 次访谈：已用旧报价的客户” or “A 的待验证假设”. When prior context is missing, use the visible information and ask for the last map if missing routes affect the decision.

## Carry discoveries between routes

1. For each material fact, correction, or experiment, check which other routes depend on it. Update their feasibility, priority, links, or next tests where the evidence applies. Carry the evidence with its source and scope. Treat a local finding that might transfer as a hypothesis until the scope is confirmed.
2. Label meaningful cross-links with their direction and effect, such as “提供样本”, “共用验证”, “冲突”, or “争用预算”. If evidence conflicts, keep both claims with their scope, state what is uncertain, and propose a test that would resolve the difference. If the user corrects a premise, replace it and revisit dependent links, candidates, and decisions.
3. When routes can be combined, keep their IDs and add a separate candidate for a distinct plan. State what each route contributes, what happens first, and what would invalidate or reverse the plan. Show resource trade-offs where they affect the decision. Preserve the source routes so the user can compare the combination with each one.

## Show only the detail the user needs

- Default to an overview with the root, main routes, the current focus, and decision-relevant cross-links. Shorten or omit child nodes as the map grows and keep their IDs in a compact text index, with statuses or reasons that matter. Keep both ends of every drawn edge visible. Mention important off-screen links in text.
- For requests such as “只看 B” or “展开 B”, including a click-generated follow-up, move the conversation focus to that route. Show its subroutes, relevant shared constraints, and links that affect it. If the user only switches focus, keep the reply short and give one useful next question or test. For “回到全局”, restore the overview with the same IDs, facts, and statuses. Changing view alone leaves decisions intact.
- When the `show_branch_map` tool is available, draw the map with it and follow [the MCP App workflow](references/mcp-app.md). Otherwise, when the tldraw canvas tools are available, draw the map there and follow [the tldraw canvas workflow](references/tldraw-canvas.md). Otherwise, for each visual update or a request to open the live preview, follow [the image and live preview workflow](references/live-preview.md). Use one visual per reply. On clients with inline Visualize support, use the clickable map. Keep using the same output directory throughout the discussion so an open preview can follow it.
- As a fallback, use one fenced `mermaid` flowchart with solid arrows for the tree and labeled dotted arrows for cross-links. Use stable ASCII node IDs and short quoted plain-text labels. Offer the same view as a compact text outline when diagrams are unavailable or the user prefers text.

```mermaid
flowchart TD
    Q["一个人、四周内，怎么验证报价工具有没有人要？"] --> A["直接做个网页（A，正在聊）"]
    Q --> B["先人工帮客户整理报价（B，先放一放）"]
    B -. 整理出的样本以后给网页用 .-> A
```

Use one to three short bullets for what changed, the cross-route implication, or a test. When proposing a test, state what result would change the decision if the evidence supports a meaningful threshold.

## Save and resume

The map lives in the chat by default. When asked to save, resume, or move it between chats, follow [the resumable Markdown format](references/resume-format.md). Save the complete route index and links even when the current view shows only one route. On resume, restore the recorded focus and statuses, identify the next unresolved decision, and take the user's new steering into account before redrawing.
