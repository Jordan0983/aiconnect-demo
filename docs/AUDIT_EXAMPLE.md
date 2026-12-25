# Worked example: audit and AI scope for emmykay.netlify.app

This is a proposal for my own portfolio. It is not a delivered client project and it contains no results. I wrote it to show the steps I would follow on a customer site.

## How the audit was done and what it misses

I read the live page text on 25 Dec 2026. I did not run analytics, accessibility tooling or a device test. Anything about visitor behaviour below is a question to answer with data, not a finding.

## What the site does now

A single page with these sections: hero, process, work (four builds), method, a "Try it" toy pipeline, stack, work history, FAQ and contact. Visitors can use the toy pipeline, read the builds, send the contact form or email me. There is no chat or search.

## Gaps a visitor would hit

| Question a visitor is likely to have | What the page gives |
| --- | --- |
| What do you charge and how do we work together? | Only "30 hours a week or more". No rates or contract terms. |
| Can I see proof? | "Ask, and I'll walk you through." No artifact on the page. |
| What does "75% accuracy" or "activation up 25%" mean? | No definition of the baseline or how each was measured. |
| How do the "four builds" relate to "9 in production"? | Both numbers appear and the link between them is not explained. |
| When will you reply? | No expected reply time after the form. |
| Who is Emmanuel Kalu and who is Jordon Bow? | Both names, no explanation. |
| What time zone do you work in? | "Remote" only. |

## Small defects found

- The `og:url` meta tag still holds the placeholder `https://YOUR-LIVE-URL-HERE/`. Link previews may point nowhere.
- The top navigation lists only Work, Method and Contact. Stack, work history and FAQ are reachable only by scrolling.
- The "Try it" run is scripted, so it does not prove the production claims.

These need no AI. They are plain fixes and should be done first.

## AI Connect features I would propose

1. **Proof and terms Q&A (built).** The chat in this repo answers the table above from one verified data file. It needs a data file, an MCP server and a site key. The risk is the model overstating. The mitigation is a "gaps" tool and a system prompt that forbids claims the tools do not return. Effort: small, and already done once.
2. **Metric definitions as a tool.** A `get_results` tool returning, for each number, what was measured, against what baseline and how. This depends on me writing those definitions truthfully, which I have not done yet. Effort: small, but blocked on content.
3. **Contact-form triage (not recommended yet).** An AI step that sorts incoming messages. With the volume a portfolio gets, this adds cost and risk for little gain. I would revisit it if the form receives more messages than I can read.

## What I would need from the owner

- Definitions and baselines for each result claimed on the page.
- A decision on what rates or terms may be stated publicly.
- A site key for the domain and an approved list of origins.

## Risks

- The model may answer from general knowledge instead of the tools. Test with questions about things the profile does not cover.
- Free answers are capped per site, so a busy page needs the AI Wallet path.
- A free-tier server sleeps. Use a keep-warm ping or a paid tier before relying on it.

## How I would measure it

No baseline exists, so no target is set. First step: record for two weeks the number of contact-form messages and the questions people ask in them. After launch, compare those counts and read the chat's "no match" answers to see what visitors want that the page does not cover. A success claim comes only after both periods exist.

## Delivery steps

1. Fix the three defects above.
2. Write the metric definitions and the terms decision.
3. Update the profile data and run the offline tests.
4. Deploy the server, set the allowed origin and test with a no-wallet visitor and with AI Wallet.
5. Review the "no match" log weekly for the first month.
