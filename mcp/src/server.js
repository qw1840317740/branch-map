// Branch Map MCP server: draws the brainstorming map as an interactive MCP App view.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import VIEW_HTML from "../dist/view.html";
import { applyEdit, outline, STATUSES, validateMap } from "./map.js";

const VIEW_URI = "ui://branch-map/view.html";
const STORE = process.env.BRANCH_MAP_DIR ?? join(homedir(), ".branch-map");

// Maps live in memory and, when the disk allows, in one JSON file so a restart keeps them.
const maps = new Map();
try {
  for (const [id, map] of Object.entries(JSON.parse(readFileSync(join(STORE, "maps.json"), "utf8")))) maps.set(id, map);
} catch {}
function save(id, map) {
  maps.set(id, map);
  try {
    mkdirSync(STORE, { recursive: true });
    writeFileSync(join(STORE, "maps.json"), JSON.stringify(Object.fromEntries(maps), null, 1));
  } catch {}
}

const route = z.object({
  id: z.string().describe("Stable route ID such as A, B, or B1. Keep it when the route is renamed."),
  title: z.string().describe("What the route actually does, as a short plain phrase the user would say."),
  parent: z.string().optional().describe("Parent route ID for a subroute. Omit for a main route."),
  status: z.enum(STATUSES).optional().describe("todo, testing, candidate (a combined plan), chosen, parked, or rejected."),
  note: z.string().optional().describe("One plain sentence on the most important finding or blocker."),
});
const link = z.object({
  from: z.string(),
  to: z.string(),
  text: z.string().describe("A short plain sentence about what flows between the routes."),
});
const mapShape = {
  mapId: z.string().optional().describe("Name for this decision's map. Reuse it on every update; use a new one only for an unrelated decision."),
  title: z.string().describe("The question being decided, in plain words."),
  focus: z.string().nullable().optional().describe("The route being discussed, or null for the overview."),
  routes: z.array(route),
  links: z.array(link).optional().describe("Only the two or three cross-route links that matter now."),
};

const result = (id, map, text) => ({
  content: [{ type: "text", text }],
  structuredContent: { mapId: id, map },
});

function buildServer() {
  const server = new McpServer({ name: "branch-map", version: "0.1.0" });

  registerAppTool(server, "show_branch_map", {
    title: "Show the branch map",
    description:
      "Draw or update the brainstorming map as an interactive view. Call it whenever a route, status, link, or the focus changes. " +
      "Send the whole current map each time. The user can click a route in the view to continue the chat about it, or park, reject, " +
      "or restore it; those edits reach you as context and through get_branch_map.",
    inputSchema: mapShape,
    _meta: { ui: { resourceUri: VIEW_URI } },
  }, async (args) => {
    const id = args.mapId ?? "default";
    const map = validateMap({ title: args.title, focus: args.focus ?? null, routes: args.routes, links: args.links ?? [] });
    save(id, map);
    return result(id, map, `Map "${id}" drawn.\n${outline(map)}`);
  });

  server.registerTool("get_branch_map", {
    title: "Read the branch map",
    description: "Read the current map, including edits the user made in the view. Call it before redrawing if the user may have edited the map.",
    inputSchema: { mapId: z.string().optional() },
  }, async ({ mapId }) => {
    const id = mapId ?? "default";
    const map = maps.get(id);
    if (!map) return { content: [{ type: "text", text: `No map named "${id}" yet.` }], isError: true };
    return result(id, map, outline(map));
  });

  registerAppTool(server, "edit_branch_map", {
    title: "Edit the branch map from the view",
    description: "Used by the view only: apply a click in the map.",
    inputSchema: {
      mapId: z.string(),
      routeId: z.string().optional(),
      action: z.enum(["focus", "parked", "rejected", "restore", "overview"]),
    },
    _meta: { ui: { resourceUri: VIEW_URI, visibility: ["app"] } },
  }, async ({ mapId, routeId, action }) => {
    const map = maps.get(mapId);
    if (!map) return { content: [{ type: "text", text: `No map named "${mapId}".` }], isError: true };
    const { map: next, summary } = applyEdit(map, { routeId, action });
    save(mapId, next);
    return { ...result(mapId, next, summary), _meta: { summary } };
  });

  registerAppResource(server, "Branch Map view", VIEW_URI, { description: "Interactive branch map." }, async () => ({
    contents: [{ uri: VIEW_URI, mimeType: RESOURCE_MIME_TYPE, text: VIEW_HTML }],
  }));
  return server;
}

const httpPort = process.argv.includes("--http") ? Number(process.env.PORT ?? 3001) : null;
if (httpPort) {
  // Stateless HTTP: a fresh server per request, sharing the stored maps.
  createServer(async (req, res) => {
    if (req.url !== "/mcp") { res.writeHead(404).end(); return; }
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => { transport.close(); server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res);
  }).listen(httpPort, () => console.error(`Branch Map MCP on http://localhost:${httpPort}/mcp`));
} else {
  await buildServer().connect(new StdioServerTransport());
}
