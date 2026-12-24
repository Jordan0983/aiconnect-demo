import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp } from "../src/app.js";
import { loadProfile } from "../src/profile.js";
import { makeHandlers } from "../src/tools.js";

const profile = loadProfile();
const ORIGIN = "https://demo.example.com";
let server: Server;
let base: string;

before(async () => {
  const app = createApp({ profile, allowedOrigins: [ORIGIN] });
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };

async function rpc(body: unknown, extra: Record<string, string> = {}) {
  const res = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { ...headers, ...extra },
    body: JSON.stringify(body),
  });
  return { res, json: (await res.json()) as any };
}

const initBody = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } },
};

test("health endpoint answers", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("preflight from an allowed origin returns 204 with the headers AI Connect needs", async () => {
  const res = await fetch(`${base}/mcp`, {
    method: "OPTIONS",
    headers: { origin: ORIGIN, "access-control-request-method": "POST" },
  });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), ORIGIN);
  assert.match(res.headers.get("access-control-allow-methods") ?? "", /POST/);
  assert.match(res.headers.get("access-control-allow-headers") ?? "", /mcp-method/);
  assert.match(res.headers.get("access-control-allow-headers") ?? "", /mcp-name/);
  assert.match(res.headers.get("access-control-expose-headers") ?? "", /mcp-session-id/);
});

test("a disallowed origin gets 403", async () => {
  const res = await fetch(`${base}/mcp`, {
    method: "OPTIONS",
    headers: { origin: "https://evil.example.net" },
  });
  assert.equal(res.status, 403);
  const post = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { ...headers, origin: "https://evil.example.net" },
    body: JSON.stringify(initBody),
  });
  assert.equal(post.status, 403);
});

test("localhost origins are allowed for development", async () => {
  const res = await fetch(`${base}/mcp`, {
    method: "OPTIONS",
    headers: { origin: "http://localhost:4173" },
  });
  assert.equal(res.status, 204);
});

test("initialize succeeds over Streamable HTTP", async () => {
  const { res, json } = await rpc(initBody, { origin: ORIGIN });
  assert.equal(res.status, 200);
  assert.equal(json.result.serverInfo.name, "aiconnect-demo");
});

test("tools/list returns every tool with a JSON Schema", async () => {
  const { json } = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  const names = json.result.tools.map((t: any) => t.name).sort();
  assert.deepEqual(names, [
    "get_contact",
    "get_profile",
    "get_project",
    "list_gaps",
    "list_projects",
    "search_skills",
  ]);
  for (const t of json.result.tools) {
    assert.equal(t.inputSchema.type, "object");
    assert.ok(t.description.length > 10);
  }
});

test("tools/call get_project returns the project", async () => {
  const { json } = await rpc({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "get_project", arguments: { id: "tollgate" } },
  });
  assert.equal(json.result.isError, undefined);
  assert.match(json.result.content[0].text, /Tollgate/);
});

test("invalid arguments are rejected, not passed through", async () => {
  const { json } = await rpc({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "get_project", arguments: { id: 123 } },
  });
  const failed = json.error !== undefined || json.result?.isError === true;
  assert.ok(failed, "expected a validation failure");
});

test("an unknown project id is a tool error that lists valid ids", async () => {
  const { json } = await rpc({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "get_project", arguments: { id: "nope" } },
  });
  assert.equal(json.result.isError, true);
  assert.match(json.result.content[0].text, /tollgate/);
});

test("GET /mcp is not allowed on a stateless server", async () => {
  const res = await fetch(`${base}/mcp`);
  assert.equal(res.status, 405);
});

// Handler-level checks: the honesty rules matter more than the plumbing.

test("search_skills never invents a match", () => {
  const h = makeHandlers(profile);
  const r = JSON.parse(h.searchSkills({ query: "Salesforce" }).content[0].text);
  assert.equal(r.match, false);
  assert.match(r.note, /Do not assume/);
});

test("search_skills finds real skills and the projects that used them", () => {
  const h = makeHandlers(profile);
  const r = JSON.parse(h.searchSkills({ query: "playwright" }).content[0].text);
  assert.equal(r.match, true);
  assert.ok(r.used_in_projects.some((p: any) => p.id === "portfolio-tests"));
});

test("search_skills rejects an empty query", () => {
  const h = makeHandlers(profile);
  assert.equal(h.searchSkills({ query: "   " }).isError, true);
});

test("list_projects filters by kind and always lists training projects separately", () => {
  const h = makeHandlers(profile);
  const r = JSON.parse(h.listProjects({ kind: "open-source" }).content[0].text);
  assert.ok(r.projects.every((p: any) => p.kind === "open-source"));
  assert.ok(r.training_projects.length > 0);
  assert.ok(!r.projects.some((p: any) => /voice|rag|oauth/i.test(p.name)));
});

test("the profile states that this is a first MCP server", () => {
  assert.ok(profile.gaps.some((g) => /first MCP server/i.test(g)));
  assert.ok(profile.projects.some((p) => /first MCP server/i.test(p.summary)));
});
