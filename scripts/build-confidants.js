// Builds the confidant pages: confidants/index.html plus one page each.
// Input: data/confidants.js (facts) and data/confidant-dialogue.json (dialogue).
// No dependencies. Run with `npm run confidants`.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'confidants');
const LIST = require('../data/confidants.js');
const TALK = require('../data/confidant-dialogue.json');

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WIKI = { twins: 'Caroline_%26_Justine', kasumi: 'Sumire_Yoshizawa' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ul = (a, c = 'dots') => `<ul class="${c}">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const wiki = (c) => `https://megamitensei.fandom.com/wiki/Confidant/${WIKI[c.id] || c.name.replace(/ /g, '_')}`;

// Bar that stays on screen: site links, a jump-to-confidant menu, page sections.
const bar = (cur, sections = []) => `<div class="bar"><nav class="in row" aria-label="Site"><a href="../index.html">Builds</a><a href="index.html"${cur ? '' : ' aria-current="page"'}>All confidants</a>
<select id="go" aria-label="Go to a confidant"><option value="">Go to a confidant</option>${LIST.map((c) => `<option value="${c.id}.html"${c.id === cur ? ' selected' : ''}>${esc(c.name)} (${esc(c.arcana)})</option>`).join('')}</select></nav>
${sections.length ? `<nav class="in row sections" aria-label="On this page">${sections.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>` : ''}</div>`;

const page = (title, desc, body, script = true) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,400..900&display=swap">
<link rel="stylesheet" href="style.css">
</head><body>
${body}
${script ? '<script src="app.js"></script>\n' : ''}</body></html>
`;

const whenText = (c) => {
  if (!c.days) return c.when;
  const on = DAYS.filter((_, i) => c.days[i] === '1');
  const d = on.length === 7 ? 'Every day' : on.length === 6 ? `Every day except ${DAYS[c.days.indexOf('0')]}` : on.join(', ');
  return `${d}, ${c.time === 'Day' ? 'daytime' : 'at night'}`;
};

const week = (c) => !c.days ? '' : `<ol class="week" aria-label="Days available">${DAYS.map((d, i) => {
  const y = c.days[i] === '1';
  return `<li class="${y ? 'y' : ''}"><b>${d}</b><span>${y ? c.time : 'No'}</span></li>`;
}).join('')}<li class="${c.rain ? 'y' : ''}"><b>Rain</b><span>${c.rain ? 'Yes' : 'No'}</span></li></ol>`;

// The best answers earn the most points with a matching persona. Ties all count.
const best = (q) => {
  const s = (a) => (a.p && !a.l ? a.p[0] : 0);
  const top = Math.max(0, ...q.a.map(s));
  return new Set(top ? q.a.filter((a) => s(a) === top) : []);
};

const OUTCOME = { Lovers: ['heart', 'Romance'], Platonic: ['plain', 'Stay friends'] };
const answer = (a, top) => {
  const tags = [];
  if (a.l) {
    const [cls, text] = OUTCOME[a.l] || ['plain', a.l];
    tags.push(`<em class="${cls}">${esc(text)}</em>`);
  }
  if (a.f === 'R') tags.push('<em class="heart">Counts toward romance</em>');
  if (a.f === 'T') tags.push('<em class="heart">Unlocks his final persona</em>');
  if (a.x) tags.push(`<em class="plain">${esc(a.x)}</em>`);
  const n = a.p ? a.p[0] : 0;
  if (n) tags.push(`<span class="notes" title="${a.p[1]} without a matching persona">+${n}</span>`);
  else if (a.p && !a.l) tags.push('<span class="notes none">0</span>');
  const key = top || a.f || (a.l && !/^Repeats/.test(a.l));
  return `<li class="${top ? 'best' : ''}${key ? ' key' : ''}"><span class="t">${esc(a.t)}</span><span class="g">${tags.join('')}</span></li>`;
};

const question = (q) => {
  const top = best(q);
  const outcome = q.a.some((a) => a.l || a.f);
  const any = !top.size && !outcome;
  const pre = [
    q.phone ? '<b class="phone">Phone call</b>' : '',
    q.after && q.after.length ? `<span class="after">Only after ${q.after.map((x) => `“${esc(x)}”`).join(' or ')}</span>` : '',
  ].join('');
  return `<li class="q${any ? ' any' : ''}">${pre ? `<div class="pre">${pre}</div>` : ''}<p class="line">${esc(q.q)}</p>` +
    `<ul class="a">${q.a.map((a) => answer(a, top.has(a))).join('')}</ul>${any ? '<p class="free">Any answer is fine.</p>' : ''}</li>`;
};

const rankTitle = (t) => {
  const m = t.match(/^Rank (\d+)\.5$/);
  return m ? `Between ranks ${m[1]} and ${+m[1] + 1}` : t.replace(' (Friendship)', ', as friends').replace(' (Romance)', ', dating');
};

function ranks(c, talk) {
  const perk = Object.fromEntries(talk.skills.map(([r, n, d]) => [r === 'MAX' ? '10' : r, [n, d]]));
  const seen = new Set();
  return talk.ranks.map((r) => {
    const num = (r.t.match(/^Rank ([\d.]+)/) || [])[1];
    const id = r.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    const first = num && !seen.has(num);
    seen.add(num);
    const p = first && perk[num] && perk[num][0] !== '-' ? perk[num] : null;
    const gate = first && c.gates && c.gates[num];
    const pays = r.q.some((q) => best(q).size || q.a.some((a) => a.l || a.f));
    return `<details class="rank" id="${id}" open><summary><h3>${esc(rankTitle(r.t))}</h3></summary>
${gate ? `<div class="gate"><b>Before you start</b>${ul(gate)}</div>` : ''}${p ? `<p class="perk"><b>${esc(p[0])}.</b> ${esc(p[1])}</p>` : ''}${r.bonus ? `<p class="bonus">Also gives ${esc(r.bonus)}.</p>` : ''}
${!r.q.length ? '<p class="free">Nothing to choose here.</p>' : `${pays ? '' : '<p class="free">No answer here affects the outcome.</p>'}<ol class="qs">${r.q.map(question).join('\n')}</ol>`}
<label class="done"><input type="checkbox" data-done="${c.id}/${id}"><span>Finished</span></label></details>`;
  }).join('\n');
}

function confidant(c, i) {
  const talk = TALK[c.id];
  const facts = [
    ['Where', c.where], ['When', whenText(c)],
    c.noRain && ['Rain blocks', /^\d+$/.test(c.noRain) ? `Rank ${c.noRain}` : `Ranks ${c.noRain}`],
    c.deadline && ['Deadline', c.deadline, 'hot'],
    c.days || c.id === 'kasumi' ? ['Carry', `Any ${c.arcana} persona`] : null,
    ['Unlocks fusion of', c.ultimate],
  ].filter(Boolean);

  const side = [
    `<div id="start"><h2>How to start</h2>${c.start.length > 1 ? `<ol class="steps">${c.start.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p>${esc(c.start[0])}</p>`}</div>`,
    c.romanceSteps && `<div id="romance"><h2>Romance</h2>${ul(c.romanceSteps, 'steps')}</div>`,
    c.tips && `<div id="tips"><h2>Good to know</h2>${ul(c.tips)}</div>`,
    c.gifts && `<div id="gifts"><h2>Best gifts</h2>${ul(c.gifts)}</div>`,
  ].filter(Boolean).join('\n');

  let main = '';
  if (c.timeline) {
    const perk = Object.fromEntries(talk.skills.map(([r, n, d]) => [r === 'MAX' ? 10 : +r, [n, d]]));
    main = `<h2>When each rank happens</h2><div class="scroll"><table><tr><th>Rank</th><th>When</th><th>What you get</th></tr>${c.timeline.map((w, k) => {
      const p = perk[k + 1];
      return `<tr><td>${k + 1}</td><td>${esc(w)}</td><td>${p && p[0] !== '-' ? `<b>${esc(p[0])}.</b> ${esc(p[1])}` : ''}</td></tr>`;
    }).join('')}</table></div>`;
  } else if (c.requests) {
    main = `<h2>What to show them</h2><div class="scroll"><table><tr><th>Rank</th><th>Persona and skill</th><th>Level</th><th>How to make it</th></tr>${c.requests.map(([p, s, l, h], k) =>
      `<tr><td>${k + 1}</td><td><b>${esc(p)}</b> with <b>${esc(s)}</b></td><td>${l}</td><td>${esc(h)}</td></tr>`).join('')}</table></div>
<h2 class="gap" id="outings">Outings and skill cards</h2><div class="scroll"><table><tr><th>From</th><th>Where</th><th>Cards</th></tr>${c.outings.map((o) => `<tr>${o.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  } else {
    main = `<h2>Best answers by rank</h2>
<p>Yellow marks the best answer. The number is the points you earn with a ${esc(c.arcana)} persona in your stock; you earn less without one.</p>
<label class="only"><input type="checkbox" id="only"><span>Show only the answers that matter</span></label>
${c.spoiler ? `<p class="gate"><b>Spoilers</b> ${esc(c.spoiler)}</p>` : ''}
${ranks(c, talk)}
${talk.other.length ? `<h2 class="gap" id="hangouts">Hangouts and invitations</h2><p>Optional events that also earn points.</p>${talk.other.map((o) => `<details class="rank" open><summary><h3>${esc(o.t)}</h3></summary><ol class="qs">${o.q.map(question).join('\n')}</ol></details>`).join('\n')}` : ''}`;
  }

  const sections = [
    ['start', 'Start'], c.romanceSteps && ['romance', 'Romance'], c.tips && ['tips', 'Tips'], c.gifts && ['gifts', 'Gifts'],
    ['main', c.requests ? 'Requests' : c.timeline ? 'Dates' : 'Answers'],
    ...(c.timeline || c.requests ? [] : talk.ranks.filter((r) => !/Romance/.test(r.t) && /^Rank \d+( |$)/.test(r.t))
      .map((r) => [r.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''), `<span class="vh">Rank </span>${r.t.match(/\d+/)[0]}`])),
    c.requests && ['outings', 'Outings'], talk && talk.other.length && ['hangouts', 'Hangouts'],
  ].filter(Boolean);
  const prev = LIST[(i - 1 + LIST.length) % LIST.length], next = LIST[(i + 1) % LIST.length];
  return page(`${c.name} confidant guide, P5R`, `${c.name} (${c.arcana}) in Persona 5 Royal: when to meet, how to unlock and the best answer at every rank.`,
`${bar(c.id, sections)}
<header class="top band"><div class="in">
<p class="arc">${c.num} ${esc(c.arcana)}</p><h1>${esc(c.name)}</h1>
${c.note ? `<p>${esc(c.note)}</p>` : ''}
</div></header>
<section class="band"><div class="in">
<dl class="facts">${facts.map(([k, v, h]) => `<div class="${h || ''}"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${week(c)}
<div class="two">${side}</div>
</div></section>
<main class="band soft" id="main"><div class="in">${main}</div></main>
<footer class="band"><div class="in">
<nav class="pn" aria-label="Other confidants"><a href="${prev.id}.html">Previous: ${esc(prev.name)}</a><a href="${next.id}.html">Next: ${esc(next.name)}</a></nav>
<p class="src">Dialogue, points and perks come from the <a href="${wiki(c)}">Megami Tensei Wiki</a> (CC BY-SA), checked against RPG Site. Persona 5 Royal is © ATLUS / SEGA.</p>
</div></footer>`);
}

const card = (c) => {
  const total = TALK[c.id] ? TALK[c.id].ranks.length : 0;
  return `<li data-days="${c.days || ''}" data-time="${c.time || ''}" data-rain="${c.rain ? 1 : 0}"><a href="${c.id}.html"${total ? ` data-id="${c.id}" data-total="${total}"` : ''}>
<b>${c.num}</b><span><small>${esc(c.arcana)}${c.romance ? ', romance' : ''}</small><strong>${esc(c.name)}</strong><span class="w">${esc(whenText(c))}</span>${c.deadline ? `<span class="hot">${esc(c.deadline)}</span>` : ''}</span><i></i></a></li>`;
};

const hub = page('Confidant guides, P5R', 'Every Persona 5 Royal confidant: when to meet them, how to unlock them and the best answer at every rank.',
`${bar('')}
<header class="top band"><div class="in">
<h1>Confidant guides</h1>
<p>All ${LIST.length} confidants in Persona 5 Royal, with the days they are free, how to unlock them and the best answer at every rank.</p>
<p><a href="../persona-5-confidants.pdf">Download the offline PDF</a></p>
</div></header>
<main class="band"><div class="in">
<h2>Who is free?</h2>
<form id="free">
<label>Day<select id="day"><option value="">Any day</option>${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></label>
<label>Time<select id="time"><option value="">Any time</option><option>Day</option><option>Night</option></select></label>
<label class="only"><input type="checkbox" id="rain"><span>It is raining</span></label>
</form>
<p id="count" role="status"></p>
<ul class="cards">${LIST.map(card).join('\n')}</ul>
<div class="two">
<div><h2>Do not miss these dates</h2><ul class="dots">${['yoshida', 'maruki', 'akechi', 'kasumi'].map((id) => LIST.find((c) => c.id === id)).map((c) => `<li><a href="${c.id}.html">${esc(c.name)}</a>: ${esc(c.deadline)}</li>`).join('')}</ul></div>
<div><h2>Rank up faster</h2>${ul(['Carry a persona of the same arcana. It multiplies the points you earn by 1.5.', 'Score well on exams. Top ten gives some confidants a 1.2 boost, and first place gives 1.5, until the next exams.', 'When someone invites you out, go that day. It adds a 1.2 boost.', 'If a confidant is not ready to rank up, a gift or a hangout fills the gap.'])}</div>
</div></div></main>`);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), hub);
LIST.forEach((c, i) => fs.writeFileSync(path.join(OUT, `${c.id}.html`), confidant(c, i)));
console.log(`Wrote ${LIST.length + 1} pages to confidants/`);
