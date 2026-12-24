import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { Profile } from "./profile.js";

type Result = { content: { type: "text"; text: string }[]; isError?: boolean };

const text = (value: unknown): Result => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});

export const fail = (message: string): Result => ({
  content: [{ type: "text", text: message }],
  isError: true,
});

/** Pure handlers, exported so tests can call them without a transport. */
export function makeHandlers(profile: Profile) {
  return {
    getProfile: () =>
      text({
        name: profile.name,
        brand: profile.brand,
        headline: profile.headline,
        location: profile.location,
        availability: profile.availability,
        education: profile.education,
        freelance_since: profile.freelance_since,
        experience: profile.experience,
      }),

    listProjects: ({ kind }: { kind?: "client-or-freelance" | "open-source" }) => {
      const rows = profile.projects
        .filter((p) => !kind || p.kind === kind)
        .map((p) => ({ id: p.id, name: p.name, kind: p.kind, summary: p.summary }));
      return text({ count: rows.length, projects: rows, training_projects: profile.training_projects });
    },

    getProject: ({ id }: { id: string }) => {
      const project = profile.projects.find((p) => p.id === id);
      if (!project) {
        const ids = profile.projects.map((p) => p.id).join(", ");
        return fail(`No project with id "${id}". Valid ids: ${ids}`);
      }
      return text(project);
    },

    searchSkills: ({ query }: { query: string }) => {
      const q = query.trim().toLowerCase();
      if (!q) return fail("query must not be empty");
      const skillHits = Object.entries(profile.skills).flatMap(([group, items]) =>
        items.filter((s) => s.toLowerCase().includes(q)).map((s) => ({ group, skill: s })),
      );
      const projectHits = profile.projects
        .filter((p) => p.stack.some((s) => s.toLowerCase().includes(q)))
        .map((p) => ({ id: p.id, name: p.name }));
      if (skillHits.length === 0 && projectHits.length === 0) {
        return text({
          match: false,
          note: `Nothing in the verified profile mentions "${query}". Do not assume experience with it. Check list_gaps.`,
        });
      }
      return text({ match: true, skills: skillHits, used_in_projects: projectHits });
    },

    listGaps: () => text({ gaps: profile.gaps, training_projects: profile.training_projects }),

    getContact: () => text(profile.links),
  };
}

export function registerTools(server: McpServer, profile: Profile): void {
  const h = makeHandlers(profile);

  server.registerTool(
    "get_profile",
    { description: "Short bio, location, availability, education and work history for Emmanuel Kalu." },
    async () => h.getProfile(),
  );

  server.registerTool(
    "list_projects",
    {
      description:
        "List projects with a one-line summary. Optionally filter by kind. Training projects are listed separately and are not client work.",
      inputSchema: { kind: z.enum(["client-or-freelance", "open-source"]).optional() },
    },
    async (args) => h.listProjects(args),
  );

  server.registerTool(
    "get_project",
    {
      description: "Full detail for one project: results, stack and where the proof lives.",
      inputSchema: { id: z.string().min(1).max(64) },
    },
    async (args) => h.getProject(args),
  );

  server.registerTool(
    "search_skills",
    {
      description:
        "Check whether a skill or tool appears in the verified profile. A miss means there is no evidence, not that the answer is probably yes.",
      inputSchema: { query: z.string().min(1).max(64) },
    },
    async (args) => h.searchSkills(args),
  );

  server.registerTool(
    "list_gaps",
    { description: "What Emmanuel has not done or cannot show proof of. Read this before claiming experience." },
    async () => h.listGaps(),
  );

  server.registerTool(
    "get_contact",
    { description: "Portfolio, GitHub and email." },
    async () => h.getContact(),
  );
}
