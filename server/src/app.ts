import express, { type NextFunction, type Request, type Response } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerTools } from "./tools.js";
import type { Profile } from "./profile.js";

export interface AppOptions {
  profile: Profile;
  /** Exact origins allowed to call the server from a browser. */
  allowedOrigins: string[];
}

const isLocal = (origin: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

export function createApp({ profile, allowedOrigins }: AppOptions) {
  const app = express();
  app.disable("x-powered-by");

  const allowed = (origin: string) => allowedOrigins.includes(origin) || isLocal(origin);

  // CORS per the AI Connect rules: 204 preflight, 403 for an unknown origin.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      if (!allowed(origin)) {
        res.status(403).json({ error: "origin not allowed" });
        return;
      }
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Expose-Headers", "mcp-session-id");
    }
    if (req.method === "OPTIONS") {
      res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "content-type, accept, mcp-session-id, mcp-protocol-version, mcp-method, mcp-name, authorization",
      );
      res.setHeader("Access-Control-Max-Age", "600");
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Stateless: a fresh server and transport per request, nothing kept between calls.
  app.post("/mcp", async (req: Request, res: Response) => {
    const server = new McpServer({ name: "aiconnect-demo", version: "0.1.0" });
    registerTools(server, profile);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      console.error("mcp request failed", err);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null,
        });
      }
    }
  });

  // Stateless server has no SSE stream or session to delete.
  const notAllowed = (_req: Request, res: Response) => {
    res.status(405).set("Allow", "POST, OPTIONS").json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed" },
      id: null,
    });
  };
  app.get("/mcp", notAllowed);
  app.delete("/mcp", notAllowed);

  return app;
}
