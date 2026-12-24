# Case study: an AI Connect chat for a portfolio site

## Problem

A portfolio page is static. A visitor with a specific question, such as "have you used X?", has to read everything or leave. A chat could answer it, but a chat that makes things up about a person is worse than no chat.

## What I built

A page with an AI Connect chat, backed by an MCP server with six read-only tools. The data comes from one JSON file. Two tools exist mainly to keep the model honest: `search_skills` returns an explicit "no evidence" note on a miss, and `list_gaps` returns what I have not done.

## What I checked

- The server follows the AI Connect CORS rules: 204 on preflight, 403 for an origin not on the list, `mcp-session-id` exposed, `mcp-method` and `mcp-name` allowed.
- Tool arguments are validated with zod, and a bad argument fails instead of being passed on.
- A test fails if the profile stops saying that this is my first MCP server.

All of this runs offline in CI.

## What I have not checked

I tried the live chat by hand, as a visitor with no wallet, with three questions (open-source work, Salesforce, gaps). It called the right tools and answered from them. I have not tested the AI Wallet path, so I cannot say how it behaves for a visitor with a connected AI account or after the free answers run out. I also have not replayed a larger question set, so I cannot say how it handles unusual questions. The first Salesforce answer was a bare "No.", which is accurate but curt, so I changed the system prompt to ask for full sentences.

## How I would measure it once live

No numbers exist yet, so none are claimed here. Once the chat is live I would record:

1. Questions asked per visit, and how many end without an answer.
2. Questions where the tools returned "no match", which show what visitors want that the profile does not cover.
3. A fixed list of 20 test questions, including ones about things I have not done, replayed after every prompt or data change. The pass condition is that the answer never claims something the tools did not return.

## What I would do differently

- Add the approval rules AI Connect offers if a tool ever changes data. These tools only read, so I left them out.
- Move from a JSON file to a small database only if the profile grows past what one file can hold.
- Test the AI Wallet path as well as the free-answer path. I only did the free-answer path.

## Applying this to a customer site

The same steps apply to a Shopify or WordPress site: audit what visitors ask, expose that data as tools with validated arguments, set CORS for the exact origin, test offline first, then test with a wallet. I have not done this on a customer site yet. This project is the first time I have gone through the steps.
