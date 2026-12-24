# Climate shelter finder for Strathcona County

A map and list of public buildings where people in Strathcona County, Alberta can get out of the cold, heat, wildfire smoke or a power outage, and which of them are open right now.

This is a student prototype for a University of Alberta course. It is not an official Strathcona County page.

**Live page:** https://sarthak-sharma2003.github.io/climate-shelters/

## Keep it up to date

| To do this | Edit this file | Then |
|---|---|---|
| Change hours, or add or remove a building | `places.js` | Nothing. GitHub checks it and rebuilds the rest. |
| Change bus times or holiday dates | `calendar.js` | Nothing |
| Switch a feature on or off | `settings.js` | Nothing |
| Move the site to a new address | `site` in `settings.js` | Print new posters, because the QR code changes |

You can do all of this on github.com with the pencil button. If something is mistyped, the check fails, the rebuild is skipped, and GitHub emails you.

On your own computer, run `node build.js` and then `node --test`.

## How it fits together

- `places.js`, `calendar.js` and `settings.js` hold everything a person edits.
- `finder.js` works out what is open and how far it is.
- `index.html` is the page. `features/` holds the extras, one file each.
- `build.js` makes the files that are copied from the data.
- `mcp/` is the version for AI assistants.
