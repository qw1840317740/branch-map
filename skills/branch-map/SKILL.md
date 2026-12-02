---
name: branch-map
description: Build and update a branching plan while brainstorming in conversation. Use when the user wants to untangle ideas, explore several routes, park and revisit a branch, or combine insights across branches. Trigger phrases include 头脑风暴分叉图、边聊边画、探索几条路线、回到之前那条、把两条路线合起来.
---

# 头脑风暴分叉图

Maintain one evolving map per topic. Use the user's language. Briefly respond to their latest thought, then update the map in the same reply whenever the topic, a branch, a link, or a decision changes. For a small follow-up that changes none of those, answer directly and keep the current map.

## Keep the map across turns

- Start with the decision or question at the root. Extract routes from what the user has said. Give every route a stable ID such as A or B, and use A1 for a subroute when useful. Label any new route you suggest as a candidate.
- Use the latest map in the chat as the starting point. Keep all live routes and material constraints. Track the route in focus separately from its status. Use short status labels where useful, such as 待探索、在检验、搁置、已否决、已选. A parked route can be reopened. Record the reason for an explicit rejection or decision.
- Keep user-provided facts, working assumptions, and unanswered questions distinct. When the user corrects a premise, replace it and update every affected route. If prior context is unavailable, reconstruct only what is visible and ask for the last map if the missing branches matter.
- When the user switches focus, move the focus marker and keep the earlier route and what was learned there. When the user wants to stay on one route, follow their lead and keep the others compact. If the scope changes to a new decision, start a new map or make it a subroute when the original decision still governs it.

## Compare and synthesize

1. For each new fact, constraint, or experiment result, check whether it changes a different route's feasibility, priority, dependencies, or next test. Update the affected routes and briefly say what changed.
2. Show meaningful cross-links. Label the direction and relationship in a few words, for example “提供样本”, “共用验证”, “争用同一资源”, or “先验证再扩展”. Connect the actual routes concerned. Put a constraint that applies to all routes near the root.
3. When combining routes, keep their IDs and show what each contributes, in what order, and what could invalidate the combination. Represent the combination as a candidate with its own ID if it is a distinct plan. Keep the component routes visible. Mention a trade-off if the routes compete for time, money, or attention.
4. Offer one useful next question or low-cost test when it would help distinguish the routes. Say what outcome would change the choice when you have enough information. Keep conclusions provisional until the user selects a route or the evidence supports a narrower choice.

## Show the map

Use a single fenced `mermaid` flowchart on each material update. Solid arrows show the tree. Labeled dotted arrows show relationships between branches. Use stable ASCII IDs, short quoted labels, and plain text inside nodes. Let the current route stand out with “当前”. Group subroutes if the graph gets crowded, retaining a short index of parked routes and any reasons the user may need later. For clients that show the Mermaid source, give a compact text view with route IDs and the important cross-links, or use text alone if the user prefers.

```mermaid
flowchart TD
    Q["决策问题"] --> A["A · 路线一 · 当前"]
    Q --> B["B · 路线二 · 搁置"]
    A -. 共用验证 .-> B
```

Above or below the map, use one to three short bullets for important changes, cross-branch implications, or a likely next step. Match the level of detail to the conversation. By default the map lives in the chat. When asked to save it, write Markdown with the map, route statuses, shared constraints, and open questions to the requested location.
