# Persona 5 Royal — Build Checklist

A single-page, hand-held guide for finishing **14 persona builds** before New Game Plus in *Persona 5 Royal*. Pick a persona and follow one step at a time — which menu to open, what to select, and recipes for any missing ingredients.

## Features

- **14 build cards** — tap a persona to walk through its fusion one step at a time
- **Daily plan** — a day-by-day schedule starting January 17
- **Skill card list** — which skills to source and where
- **Network / Magic Ability fusion** help
- **Confidant guides**: a page for each of the 23 confidants with the days they are free, how to unlock them, deadlines, romance steps, gifts and the best answer at every rank
- **The 99-stat method** for maxing persona stats
- **Progress is saved on your device** (via `localStorage`) — pick up where you left off
- **Light / dark mode** aware, responsive, and keyboard accessible

> 13 builds can be started or finished in a single run; Satanael is New Game+ only.

## Usage

Open `index.html` in any modern browser — that's it. There's no build step, no dependencies, and everything runs client-side.

### Hosted version

If GitHub Pages is enabled for this repo, the page is available at:

**https://ethanpaneraa.github.io/persona-5/**

To enable it: **Settings → Pages → Source: Deploy from a branch → `main` / `root`**. (GitHub Pages requires a public repo on free accounts.)

## Offline PDF

`persona-5-checklist.pdf` is a complete, offline copy of the guide — every build with all of its steps expanded (and every collapsible recipe opened), the daily plan, and the skill-card list. Download it to your phone to read on a flight or anywhere without internet.

A GitHub Action (`.github/workflows/pdf.yml`) regenerates it automatically whenever `index.html` changes: it loads the page in headless Chromium, expands the one-step-at-a-time walkthrough into one long document, prints it to PDF, and commits the result back to the repo.

`persona-5-confidants.pdf` holds all the confidant guides, with a linked contents page. To keep it short it lists only the answers that matter. The same Action rebuilds it when anything in `confidants/` changes.

To regenerate both locally:

```bash
npm install
npx playwright install chromium
npm run render
```

## Confidant guides

The pages in `confidants/` are generated, so edit the data and rebuild instead of editing them by hand:

- `data/confidants.js`: days, locations, unlock steps, deadlines, romance steps and gifts
- `data/confidant-dialogue.json`: every dialogue option, its points and the rank perks

```bash
npm run confidants
```

This needs Node only, with no install step. Commit the rebuilt pages along with the data.

Dialogue data is adapted from the [Megami Tensei Wiki](https://megamitensei.fandom.com/wiki/Confidant) (CC BY-SA) and checked against [RPG Site](https://www.rpgsite.net/feature/5479-persona-5-royal-confidant-guide-conversation-choices-answers-romance-options-gifts-skill-unlocks).

## Files

- `index.html` — the build checklist (HTML, CSS, and JS inlined in one file)
- `confidants/` — the generated confidant pages, plus their shared `style.css` and `app.js`
- `scripts/build-confidants.js` — generates the confidant pages from `data/`
- `scripts/render-pdf.js` — headless-Chromium renderer that builds the offline PDF
- `persona-5-checklist.pdf` — the generated offline copy (auto-updated by CI)
- `scripts/render-confidants-pdf.js` — builds the confidants PDF
- `persona-5-confidants.pdf` — the generated confidant guides
- `.github/workflows/pdf.yml` — workflow that rebuilds both PDFs on every change

## License

Fan-made guide for personal use. *Persona 5 Royal* is © ATLUS / SEGA.
