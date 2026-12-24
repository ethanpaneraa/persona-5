# Persona 5 Royal — Build Checklist

A single-page, hand-held guide for finishing **14 persona builds** before New Game Plus in *Persona 5 Royal*. Pick a persona and follow one step at a time — which menu to open, what to select, and recipes for any missing ingredients.

## Features

- **14 build cards** — tap a persona to walk through its fusion one step at a time
- **Daily plan** — a day-by-day schedule starting January 17
- **Skill card list** — which skills to source and where
- **Network / Magic Ability fusion** help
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

To regenerate it locally:

```bash
npm install
npx playwright install chromium
npm run render
```

## Files

- `index.html` — the entire app (HTML, CSS, and JS inlined in one file)
- `scripts/render-pdf.js` — headless-Chromium renderer that builds the offline PDF
- `persona-5-checklist.pdf` — the generated offline copy (auto-updated by CI)
- `.github/workflows/pdf.yml` — workflow that rebuilds the PDF on every change

## License

Fan-made guide for personal use. *Persona 5 Royal* is © ATLUS / SEGA.
