# Getting listed in ChatGPT and Claude

Once it is listed, people can find it inside the app. Until then, anyone can add it by hand with the address below, and both assistants can already read the plain pages (`/cold/`, `/heat/` and the rest) through ordinary web search.

**Address:** https://climate-shelters-mcp.strath-shelter.workers.dev/mcp

## Ready

- Three tools. Each one has a title and is marked read-only.
- No sign-in, and nothing is saved.
- Privacy page: https://sarthak-sharma2003.github.io/climate-shelters/privacy.html
- Tests: `node --test` in the main folder.
- A place to put OpenAI's ownership code.

## Needs a person with an account

1. **Publish this version.** From this folder: `npx wrangler login`, then `npx wrangler deploy`. Do this after the site itself is live, because the server reads `data.json` from it.
2. **Decide who submits.** Both companies list an app under a person or an organization. If the County takes this over, the County should be the one to submit it.
3. **ChatGPT.** Verify your identity in the OpenAI dashboard, then follow [their guide](https://developers.openai.com/apps-sdk/deploy/submission). When it gives you a code, run `npx wrangler secret put OPENAI_CHALLENGE` and paste it.
4. **Claude.** Follow [their guide](https://claude.com/docs/connectors/building/submission).

## Text to paste

- **Name:** Strathcona County climate shelters
- **Short description:** Find a public building in Strathcona County, Alberta to get out of the cold, heat, smoke or a power outage, and see if it is open.
- **Say clearly:** This is a student project and is not run by Strathcona County.
- **Try it with:** "I'm cold in Ardrossan." / "My power is out in Sherwood Park, where can I go?" / "Is there an overnight shelter that takes dogs near Sherwood Park?"
