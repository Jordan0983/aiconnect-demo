# aiconnect-demo

A chat that answers questions about me, built on [TensorPass AI Connect](https://github.com/tensorpass/aiconnect). The chat calls a small MCP server I wrote. The server holds only facts I can back up, and it has a tool that lists what I have not done.

I built it to learn the AI Connect integration path end to end: web component, site key, MCP tools over Streamable HTTP, CORS rules, and deployment. It is my first MCP server. It is not production work and I have no customers on it.

## What is verified and what is not

| Part | Status |
| --- | --- |
| MCP server: initialize, tools/list, tools/call | Tested offline (15 tests, run in CI) |
| CORS: 204 preflight, 403 for unknown origins, exposed and allowed headers | Tested offline |
| Argument validation and honest "no match" answers | Tested offline |
| Page loads without a key and shows a clear message | Checked in a headless browser |
| Live chat as a visitor with no wallet (free answers) | Tried by hand on the deployed site on 24 Dec 2026 with three questions. The model called `search_skills`, `list_gaps` and `list_projects` and answered from their results. Three questions is a spot check, not a test suite. |
| Live chat through AI Wallet with a connected AI account | **Not tested.** TensorPass caps free answers (3 per 24 hours per site, per their README), so heavier use needs a wallet. I have not tried that path yet. |

## What it looks like

Screenshots from the deployed site on 24 and 25 Dec 2026, taken on a phone. The tool names in the chat ("search_skills", "list_gaps", "list_projects") show the model calling my MCP server before it answers.

![Salesforce and gaps](docs/screenshots/01-salesforce-and-gaps.png)
![Open-source projects](docs/screenshots/02-open-source-projects.png)
![Training projects are labelled as training projects](docs/screenshots/03-training-projects-labelled.png)

The first Salesforce answer was a bare "No." I changed the system prompt afterwards to ask for full sentences, and I have not yet re-captured that answer because my free answers ran out.

### Free-answer limit

TensorPass limits free answers. After mine ran out for the week the chat showed a plan prompt instead of an answer, so a visitor can hit the same wall:

![Free answers used up](docs/screenshots/04-free-answer-limit.png)

I did not choose a plan. The screenshots above show what the chat does when it answers.

## Layout

```
server/   MCP server (TypeScript, Express, official MCP SDK, stateless)
site/     Static page that loads the AI Connect web component
data/     profile.json, the only source of facts the tools can return
docs/     Case study and a scoping template
```

## Tools

| Tool | What it returns |
| --- | --- |
| `get_profile` | Bio, location, availability, education, work history |
| `list_projects` | Projects, optionally filtered by kind; training projects listed separately |
| `get_project` | Results, stack and proof link for one project |
| `search_skills` | Whether a skill appears in the profile. A miss says so and tells the model not to assume. |
| `list_gaps` | What I have not done or cannot show proof of |
| `get_contact` | Portfolio, GitHub, email |

## Run it locally

```
npm install
npm test
npm start            # http://localhost:8787/mcp
```

Serve `site/` with any static server (for example `python3 -m http.server 4173` inside `site/`). Localhost origins are always allowed by the server.

## Deploy

1. Create a site key for your domain: `npx @tensorpass/aiconnect site-key <your-domain>` or use plan.tensorpass.app/sites.
2. Deploy the server on Render with `render.yaml`. Set `ALLOWED_ORIGINS` to your site's origin, for example `https://your-site.netlify.app`.
3. Edit `site/config.js`: set `siteKey` and `mcpUrl` (the Render URL plus `/mcp`).
4. Deploy `site/` on Netlify (`netlify.toml` already points at it).

A site key (`tpk_`) is public by design and only works on the domain it was created for.

## Decisions

- **Stateless server.** A new server and transport per request. Nothing to clean up and no session store, which suits a read-only profile.
- **One data file.** Every fact lives in `data/profile.json`. Tools cannot return anything that is not in it.
- **Gaps are a tool.** The model can be asked what I have not done, and `search_skills` tells it a miss is not evidence.
- **Origins are an allow list.** Anything else gets 403, as the AI Connect docs require.
- **Pinned script version.** The page loads `@tensorpass/aiconnect-elements@0.1.27`, so an upstream change cannot silently alter the page.

## Case study

See [docs/CASE_STUDY.md](docs/CASE_STUDY.md). A worked audit and scope example for my own portfolio is in [docs/AUDIT_EXAMPLE.md](docs/AUDIT_EXAMPLE.md), and a blank version is in [docs/SCOPING_TEMPLATE.md](docs/SCOPING_TEMPLATE.md).

## Licence

MIT
