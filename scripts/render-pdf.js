// Renders index.html to a complete, offline-friendly PDF.
//
// The page is an interactive app: it only shows one build at a time and one
// step at a time. Printing it as-is would capture almost nothing. The app
// exposes its data on `window.__B` (builds) and `window.__M` (every step of
// every build, fully computed), so here we rebuild the walkthrough section to
// contain ALL builds with ALL steps expanded, open every collapsible recipe,
// then print to PDF.

const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const INPUT = path.join(ROOT, 'index.html');
const OUTPUT = path.join(ROOT, 'persona-5-checklist.pdf');

// Stamp the PDF with the date it was generated (runs in Node on the CI runner,
// where Date is available).
const GENERATED = new Date().toISOString().slice(0, 10);

(async () => {
  const browser = await chromium.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();

  await page.goto(pathToFileURL(INPUT).href, { waitUntil: 'networkidle' });

  // Wait for the app to finish booting and exposing its data.
  await page.waitForFunction(() => Array.isArray(window.__B) && !!window.__M);

  // Rebuild the one-step-at-a-time walkthrough into a full, static listing.
  await page.evaluate(() => {
    // Light theme so the light-dark() variables resolve to the paper-friendly set.
    document.documentElement.setAttribute('data-theme', 'light');

    const B = window.__B;
    const M = window.__M;
    const lab = {
      own: 'Built in', learn: 'Level up', inherit: 'Inherit',
      card: 'Card', gallows: 'Gallows', network: 'Online',
    };

    const view = document.getElementById('view');
    view.innerHTML =
      '<h2 style="font-size:clamp(32px,7vw,48px)">All 14 builds</h2>' +
      '<p class="meta">Every build, every step, expanded for offline reading.</p>' +
      B.map((b) => {
        const steps = M[b.id];
        const n = steps.length;
        const stepHtml = steps.map((k, i) =>
          `<div class="play" style="break-inside:avoid">` +
            `<b>Step ${i + 1} of ${n}</b>` +
            `<h3>${k.h}</h3>` +
            `<ol>${k.m.map((x) => `<li>${x}</li>`).join('')}</ol>` +
            `${k.x || ''}` +
            `${k.w ? `<p class="w">${k.w}</p>` : ''}` +
          `</div>`
        ).join('');

        const skills = `<ul class="sk">${b.s.map((s) =>
          `<li><strong>${s[0]}</strong><em class="${s[1]}">${lab[s[1]]}</em></li>`
        ).join('')}</ul>`;

        const trait = `<div class="trait" style="margin-top:12px">Trait` +
          `<b>${b.t}</b>${b.te} ${b.tf}</div>`;

        return `<section class="pdf-build">` +
          `<h2>${b.n}</h2>` +
          `<p class="meta">${b.a}. ${b.role}.</p>` +
          `<p class="need">${b.need}</p>` +
          `${trait}${skills}` +
          `<h3>Step by step</h3>${stepHtml}` +
        `</section>`;
      }).join('');

    // Open every collapsible recipe-help block so nothing is hidden on paper.
    document.querySelectorAll('details').forEach((d) => { d.open = true; });
  });

  // Print-only styling: hide interactive chrome, keep steps from splitting
  // across pages, and force background colours to render.
  await page.addStyleTag({
    content: `
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .nav, .pn, .go, #q, label[for="q"], button, input { display: none !important; }
      #deck small, #deck i { display: none !important; }
      .pdf-build { margin-top: 44px; padding-top: 20px; border-top: 3px solid var(--red); }
      .pdf-build:first-of-type { margin-top: 24px; }
      h2, h3 { break-after: avoid; }
      .play, .trait, .need, li { break-inside: avoid; }
      a { text-decoration: none; }
    `,
  });

  await page.evaluate(() => document.fonts && document.fonts.ready);

  await page.pdf({
    path: OUTPUT,
    format: 'A4',
    printBackground: true,
    margin: { top: '12mm', bottom: '16mm', left: '12mm', right: '12mm' },
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate:
      `<div style="font-size:8px;width:100%;text-align:center;color:#888;font-family:sans-serif;">` +
      `P5R Build Checklist · generated ${GENERATED} · ` +
      `page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`,
  });

  await browser.close();
  console.log(`Wrote ${OUTPUT}`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
