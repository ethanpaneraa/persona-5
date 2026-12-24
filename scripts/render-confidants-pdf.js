// Joins every page in confidants/ into one offline PDF with a linked contents
// page. Only the answers that matter are printed, to keep the length down.

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'confidants');
const OUTPUT = path.join(ROOT, 'persona-5-confidants.pdf');
const LIST = require('../data/confidants.js');

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage({ colorScheme: 'light' });
  await page.goto(pathToFileURL(path.join(DIR, 'index.html')).href, { waitUntil: 'networkidle' });

  const pages = LIST.map((c) => ({ id: c.id, html: fs.readFileSync(path.join(DIR, `${c.id}.html`), 'utf8') }));
  await page.evaluate((all) => {
    document.body.classList.add('only-key');
    document.querySelectorAll('.bar, #free, #count, main .in > h2, .top a').forEach((e) => e.remove());
    // Contents page and date list link inside the PDF.
    document.querySelectorAll('main a').forEach((a) => a.setAttribute('href', '#c-' + a.getAttribute('href').replace('.html', '')));
    let credit;
    for (const { id, html } of all) {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('.bar, .done, .only, .pn, script').forEach((e) => e.remove());
      credit = doc.querySelector('footer');
      credit.remove();
      doc.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      const box = document.createElement('article');
      box.id = 'c-' + id;
      box.append(...doc.body.children);
      document.body.append(box);
    }
    credit.querySelector('a').href = 'https://megamitensei.fandom.com/wiki/Confidant';
    document.body.append(credit); // one credit at the end instead of 23
  }, pages);

  await page.addStyleTag({ content: `
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-size: 13px; }
    article { break-before: page; }
    .band { padding: 18px 24px; } main.band { padding-bottom: 0; } .top { padding-bottom: 44px; }
    .two { margin-top: 20px; gap: 18px 32px; }
    .cards { grid-template-columns: repeat(3, 1fr); } .cards li, .q, tr, .gate { break-inside: avoid; }
    .rank { padding: 0; } .rank summary { min-height: 40px; } .rank summary::after { display: none; }
    .soft { background: none; padding-top: 0; } td, th { padding-block: 6px; } h2 { font-size: 22px; } .rank { margin-top: 4px; } .rank[open] { padding-bottom: 6px; } .qs { margin-top: 6px; } .q { padding: 8px 0; } .a li { padding: 4px 10px; }
    h2, h3, summary { break-after: avoid; }
  ` });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  await page.pdf({
    path: OUTPUT, format: 'A4', printBackground: true,
    margin: { top: '12mm', bottom: '16mm', left: '10mm', right: '10mm' },
    displayHeaderFooter: true, headerTemplate: '<div></div>',
    footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;color:#888;font-family:sans-serif;">P5R Confidant Guides · generated ${new Date().toISOString().slice(0, 10)} · page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`,
  });
  await browser.close();
  console.log(`Wrote ${OUTPUT}`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
