# Climate shelter finder for Strathcona County

A map and list of public buildings where people in Strathcona County, Alberta can get out of the cold, heat, wildfire smoke or a power outage, and which of them are open right now.

This is a student prototype for a University of Alberta course. It is not an official Strathcona County page.

**Live page:** https://sarthak-sharma2003.github.io/climate-shelters/

**What each feature is for:** [FEATURES.md](FEATURES.md)

**What the County could fix on its own pages:** [INCONSISTENCIES.md](INCONSISTENCIES.md)

## Keep it up to date

| To do this | Edit this file | Then |
|---|---|---|
| Change hours, or add or remove a building | `places.js` | Nothing. GitHub checks it and rebuilds the rest. |
| Change bus times or holiday rules | `calendar.js` | Nothing |
| Switch a feature on or off | `settings.js` | Nothing |
| Move the site to a new address | `site` in `settings.js` | Print new posters, because the QR code changes |

You can do all of this on github.com with the pencil button. If something is mistyped, the check fails, the rebuild is skipped, and GitHub emails you.

On your own computer, run `node build.js` and then `node --test`.

## When the county changes something

Every night GitHub reads the county's own pages and compares the hours with last time (`check-county.js`). If one changed, it opens an issue that names the building and shows the old and new lines, and GitHub emails you. Until you close the issue, the page asks people to call that place first.

1. Open the link in the issue and look at the county's page.
2. If our page is now wrong, edit `places.js`.
3. Close the issue. That tells the check you have dealt with it.

## How it fits together

- `places.js`, `calendar.js` and `settings.js` hold everything a person edits.
- `finder.js` works out what is open and how far it is.
- `index.html` is the page. `features/` holds the extras, one file each.
- `build.js` makes the files that are copied from the data.
- `mcp/` is the version for AI assistants. It reads the places from the live site, so it needs no update when hours change. [How to list it in ChatGPT and Claude](mcp/SUBMIT.md).
