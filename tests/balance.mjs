import { fork } from 'node:child_process';
import { play } from './bot.mjs';
import { TOWERS } from '../js/data/towers.js';
import { MAP_ORDER } from '../js/data/maps.js';
if (process.send) {
  process.on('message', j => {
    const t0 = performance.now(), r = play(j);
    process.send({ ...j, phase: r.S.phase, round: r.S.round, lives: r.S.lives, en: r.maxEn, sh: r.maxSh, min: r.S.time / 30 / 60, ms: performance.now() - t0, hist: r.hist,
      tw: r.S.tw.filter(t => !TOWERS[t.t].hidden).map(t => [t.t, t.a, t.b, t.es, t.el, Math.round(t.pops), t.inv]) });
  });
} else {
  const [, , N = 12, diffs = 'leicht,mittel,schwer', maps = MAP_ORDER.join(), players = 1] = process.argv;
  const jobs = [];
  for (const diff of diffs.split(',')) for (const map of maps.split(',')) for (let s = 1; s <= +N; s++) jobs.push({ map, diff, seed: s, players: +players, pk: process.env.PK ? JSON.parse(process.env.PK) : {} });
  const res = []; let k = 0;
  await Promise.all(Array.from({ length: 4 }, () => new Promise(done => {
    const w = fork(process.argv[1]);
    const next = () => { if (k < jobs.length) w.send(jobs[k++]); else { w.kill(); done(); } };
    w.on('message', r => { res.push(r); next(); }); next();
  })));
  const pct = (l, q) => l.sort((a, b) => a - b)[Math.floor((l.length - 1) * q)];
  for (const diff of diffs.split(',')) for (const map of maps.split(',')) {
    const l = res.filter(r => r.diff === diff && r.map === map);
    console.log(diff.padEnd(9), map.padEnd(8), 'Siege', l.filter(r => r.phase === 'won').length + '/' + l.length, 'Runde 25/50/75/max', [.25, .5, .75, 1].map(q => pct(l.map(r => r.round), q)).join('/'), 'Min', pct(l.map(r => r.min), .5).toFixed(0), 'max Glibber', Math.max(...l.map(r => r.en)), 'Geschosse', Math.max(...l.map(r => r.sh)), 'ms', Math.max(...l.map(r => r.ms)).toFixed(0));
  }
  // Wirkung je Turm: Schichten pro investiertem Gold
  const eff = {};
  for (const r of res) for (const [t, a, b, es, el, pops, inv] of r.tw) { if (es || a + b < 3) continue; const key = t + (a > b ? ' A' : ' B'); (eff[key] ||= []).push(pops / inv); }
  console.log(Object.entries(eff).map(([k2, l]) => [k2, pct(l, .5), l.length]).sort((a, b) => b[1] - a[1]).map(x => `${x[0]} ${x[1].toFixed(1)} (${x[2]})`).join(' | '));
  const ef2 = {};
  for (const r of res) for (const [t, a, b, es, el, pops, inv] of r.tw) if (es) (ef2['+' + es] ||= []).push(pops / inv);
  console.log(Object.entries(ef2).map(([k2, l]) => [k2, pct(l, .5), l.length]).sort((a, b) => b[1] - a[1]).map(x => `${x[0]} ${x[1].toFixed(1)} (${x[2]})`).join(' | '));
  const lost = {}; for (const r of res) if (r.phase === 'lost') lost[r.round] = (lost[r.round] || 0) + 1;
  console.log('verloren in Runde', JSON.stringify(lost));
}
