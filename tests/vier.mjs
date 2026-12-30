// Räume für zwei bis vier: mehrere Geräte spielen in einer nachgebauten Datenbank mit denselben Zugriffsregeln und schwankender Verzögerung ein und dasselbe Spiel.
// Geprüft wird: Alle sehen einander, alle rechnen dasselbe, niemand passt zu viel hinein, wer geht, abreißt oder neu lädt, hält die anderen nicht auf, und am Ende bleibt nichts liegen. node tests/vier.mjs [saat]
globalThis.localStorage = { m: new Map(), getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
globalThis.location = { search: '', origin: '', pathname: '/' }; globalThis.sessionStorage = globalThis.localStorage; globalThis.document = { visibilityState: 'visible', addEventListener() {} }; globalThis.addEventListener = () => {};
const { store, STUFE3 } = await import('../js/app/store.js'), { MAP_ORDER } = await import('../js/data/maps.js'), { Room, platz } = await import('../js/net/room.js'), { VERSION } = await import('../js/version.js'), { Sim, newGame, TPS } = await import('../js/sim/sim.js'), { duoStart, plaetze } = await import('../js/app/abgleich.js'), { TOWERS } = await import('../js/data/towers.js');
const { Bank, Netz, R, w, START, ECHT, warn } = await import('./bank.mjs'); let n = 0, bad = 0; const ok = (v, ...a) => { n++; if (!v && ++bad < 25) console.log('FEHLER', ...a); }, bis = async (f, ms) => { const t = Date.now() + ms; while (!f() && Date.now() < t) await w(40); return !!f(); }, raeume = b => Object.values(b.at('rooms') || {});
const selbst = Room.prototype.self; Room.prototype.self = function () { return { ...selbst.call(this), n: this.app.n }; };

/** Prüfsummen aller Geräte: gleicher Takt, gleiches Spiel */
let soll = new Map(), gleich = 0; const merk = (e, i, h, wer) => { const k = e + '.' + i, a = soll.get(k); if (a === undefined) soll.set(k, h); else { gleich++; ok(a === h, 'verschieden gerechnet', wer, 'Schritt', i); } };
/** Ein Spiel ohne Bild: rechnet mit und tippt ab und zu etwas an */
class Spiel {
  constructor(o, g) { Object.assign(this, { sim: new Sim(o.S), me: o.me, drv: o.drv, link: o.link, g, over: 0, dead: false, z: 0, ab: 0, allein: 0, faul: 0 }); }
  get S() { return this.sim.S; }
  step(c) { this.sim.step(c); for (const e of this.sim.ev) { if (e[0] === 'won' || e[0] === 'lost') this.over = 1; if (e[0] === 'roundEnd' && this.link && !this.link.me) store.saveCoop({ code: this.link.code, S: JSON.parse(this.sim.serialize()), sitze: this.link.sitze }); } this.sim.ev.length = 0; if (this.link && ++this.z % 25 === 0) merk(this.drv.e, (this.drv.n ?? 0) + 1, this.sim.hash(), this.g.n); }
  away(on) { this.ab = on ? this.link.fehlen.map(s => this.link.nameVon(s)).join() : 0; }
  mateLeft() { this.allein = 1; this.link = null; }
  swap(sim, drv) { this.sim = sim; this.drv = drv; this.z = drv.n % 25; this.getauscht = (this.getauscht || 0) + 1; const p = sim.S.phase; if (p === 'build' || p === 'run') this.over = 0; }
  roomBack() {}
  tippe() {
    const S = this.S, P = S.pl[this.me]; if (!P || P.gone || this.faul || !this.link || S.paused) return; const c = c => this.drv.send({ ...c, p: this.me }), x = R(), mein = S.tw.filter(t => t.p === this.me);
    if (S.phase === 'build' && x < 0.5) return c({ k: 'ready', v: 1 }); if (x < 0.65) { const k = ['igel', 'biber', 'stinktier', 'schaf'][Math.floor(R() * 4)]; return c({ k: 'place', t: k, x: Math.round(40 + R() * 1200), y: Math.round(40 + R() * 640) }); }
    if (x < 0.85 && mein.length) return c({ k: 'up', id: mein[Math.floor(R() * mein.length)].id, path: R() < 0.5 ? 0 : 1 }); if (x < 0.9) return c({ k: 'gift', g: 20, z: Math.floor(R() * S.pl.length) }); if (x < 0.94) return c({ k: 'emo', i: 1 }); if (x < 0.97) return c({ k: 'turbo', v: 1 }); c({ k: 'speed', v: 1 + Math.floor(R() * 3) });
  }
}
let nr = 0; class Geraet {
  constructor(b, name, lat = 60) { Object.assign(this, { b, n: name, lat, id: 'u' + ++nr, zu: 0 }); this.neu(); }
  /** App frisch gestartet, Kennung bleibt */
  neu() { this.kabel = new Netz(this.b, this.id, this.lat); this.r = null; clearInterval(this.uhr); const app = this.app = { n: this.n, ses: null, net: null, begin: o => { app.ses = new Spiel(o, this); } }; this.uhr = setInterval(() => { const s = app.ses, r = this.r; if (!this.kabel.an && !this.offen) return; if (s && !s.dead) { if (s.link || !s.allein) s.drv.advance(0.05, s); if (r) r.frame(); if (R() < 0.05) s.tippe(); } }, 50); }
  get s() { return this.app.ses; }
  nimm(r) { this.r = r; this.zu = 0; r.onGone = () => { this.zu = 1; }; return this; }
  async eroeffne() { return this.nimm(await Room.create(this.app, this.kabel)); }
  async tritt(code) { store.p.name = this.n; return this.nimm(await Room.join(this.app, this.kabel, code)); }
  lobby() { if (this.app.ses) { this.app.ses.dead = true; this.app.ses = null; } this.r.lobby(); }
  /** Netz weg: Die App läuft weiter, hört aber nichts mehr */
  ab() { this.offen = 1; for (const f of this.kabel.ls) f(false); this.kabel.ab(); }
  /** App abgestürzt oder Seite geschlossen */
  aus() { this.offen = 0; this.kabel.ab(); clearInterval(this.uhr); }
}
const NAMEN = ['Ada', 'Bo', 'Cleo', 'Dino', 'Emil'], sag = r => r.p.map(p => (p ? p.n + (p.rdy ? '!' : '') : '-')).join(' ');
/** Rückstand unter vier Sekunden Spielzeit beim gewählten Tempo */
const nah = (g, h) => Math.abs(g.s.S.tick - h.s.S.tick) < 4 * TPS * h.s.S.speed;
/** Raum mit k Personen */
const runde = async (k, lat = 60, b = new Bank()) => { soll = new Map(); const G = NAMEN.slice(0, k).map((x, i) => new Geraet(b, x, lat * (1 + i * 0.4))); await G[0].eroeffne(); for (const g of G.slice(1)) await g.tritt(G[0].r.code); await w(1500 + lat * 8); return { b, G }; };
const los = async G => { for (const g of G) g.r.ready(1); return bis(() => G.every(g => g.s && !g.s.over), 15000); };
const ende = async (b, G) => { ok(!b.kaputt, 'gegen die Regeln geschrieben', b.kaputt); for (const g of [...G].reverse()) if (g.r) { g.r.leave(); await w(R() * 300); } await w(3000); ok(!raeume(b).length, 'Räume bleiben liegen', raeume(b).map(o => JSON.stringify([o.host, o.guest, o.st]))); for (const g of G) clearInterval(g.uhr); };
for (const m of MAP_ORDER.slice(0, 6)) for (const d of STUFE3) store.p.medals[m + '.' + d] = 1;

// 1. Zwei, drei, vier: Alle sehen dieselben Leute, das Spiel beginnt für alle gleich und bleibt gleich
for (const k of [2, 3, 4]) for (const lat of [30, 220]) {
  const { b, G } = await runde(k, lat), code = G[0].r.code; for (const g of G) ok(sag(g.r) === NAMEN.slice(0, k).concat(Array(4 - k).fill('-')).join(' '), 'Leute im Raum', k, g.n, sag(g.r)); ok(raeume(b).length === Math.min(3, k), 'ein freier Platz steht bereit', k, raeume(b).length);
  if (k === 4) { const e = new Geraet(b, 'Emil'); let f = ''; try { await e.tritt(code); } catch (x) { f = x.code; } ok(f === 'voll', 'der Fünfte passt nicht hinein', f); e.aus(); }
  G[1].r.ready(1); ok(await bis(() => G.every(g => /Bo!/.test(sag(g.r))), 6000) && G.every(g => !g.s), 'erst wenn alle bereit sind', k); ok(await los(G), 'Spiel beginnt', k, lat); ok(G.every((g, i) => g.s.me === i && g.s.S.pl.length === k && g.s.S.pl[i].name === g.n), 'jeder sitzt auf seinem Platz', G.map(g => g.s && g.s.me)); ok(raeume(b).length === Math.max(1, k - 1), 'Der freie Platz ist weg', k, raeume(b).length);
  { const e = new Geraet(b, 'Emil'); let f = ''; try { await e.tritt(code); } catch (x) { f = x.code; } ok(f === 'voll', 'im laufenden Spiel kommt niemand dazu', k, f); e.aus(); }
  await w(70000); ok(G.every(g => g.s.S.tick > 30 * TPS && !g.s.ab), 'das Spiel läuft', G.map(g => [g.s.S.tick, g.s.ab])); ok(G.every(g => g.s.S.tw.some(t => t.p === g.s.me)), 'alle haben gebaut'); ok(G.every(g => !g.s.getauscht), 'kein Nachladen nötig', G.map(g => g.s.getauscht)); await ende(b, G);
}
// 2. Eine Person geht ausdrücklich: Die anderen spielen weiter, Türme und Gold sind aufgeteilt. Zuletzt bleibt eine allein übrig
for (const wer of [1, 2, 3]) {
  const { b, G } = await runde(4); await los(G); await w(25000); const x = G[wer], me = x.s.me, rest = G.filter(g => g !== x); x.r.leave(); x.s.dead = true; ok(await bis(() => rest.every(g => g.s.S.pl[me].gone), 6000), 'alle merken, wer geht', wer); await w(12000); ok(rest.every(g => g.s.link && !g.s.ab && !g.s.S.tw.some(t => t.p === me)), 'es geht weiter', rest.map(g => [!!g.s.link, g.s.ab])); ok(raeume(b).length === 2 + (wer === 1), 'sein Raum ist weg', wer, raeume(b).length);
  const y = rest[1]; y.r.leave(); y.s.dead = true; await w(9000); const z = rest[2]; ok(!z.s.ab && z.s.link && G[0].s.link, 'zu zweit weiter'); z.r.leave(); z.s.dead = true; await w(4000); ok(G[0].s.allein && !raeume(b).length, 'zuletzt allein', G[0].s.allein, raeume(b).length); await ende(b, []); for (const g of G) clearInterval(g.uhr);
}
// 3. Verbindung weg: Alle warten und wissen auf wen. Kommt sie zurück, geht es weiter, auch nach einem Neustart der App
for (const wer of [1, 2, 3]) for (const wie of ['netz', 'neu']) {
  const { b, G } = await runde(4); const code = G[0].r.code; await los(G); await w(15000); const x = G[wer], rest = G.filter(g => g !== x); if (wie === 'netz') x.ab(); else x.aus(); ok(await bis(() => rest.every(g => g.s.ab === x.n), 20000), 'warten auf', x.n, rest.map(g => g.s.ab)); ok(await bis(() => rest.every(g => g.s.S.paused === 1), 2500), 'Pause', rest.map(g => g.s.S.paused)); await w(3000); const t = G[0].s.S.tick;
  x.neu(); await x.tritt(code); ok(x.r.me === wer, 'derselbe Platz', x.r.me, wer); ok(await bis(() => x.s && rest.every(g => g.s.ab === 0) && !G[0].s.S.paused, 20000), 'wieder da', wie, wer, !!x.s, rest.map(g => g.s.ab)); await w(15000); ok(x.s.me === wer && G[0].s.S.tick > t + 5 * TPS && G.every(g => nah(g, G[0])), 'läuft weiter', G.map(g => g.s.S.tick)); await ende(b, G);
}
// 4. Kommt sie nicht zurück, macht der Gastgeber ohne sie weiter. Wer dann doch wieder auftaucht, erfährt es
for (const wer of [1, 3]) {
  const { b, G } = await runde(4); await los(G); await w(15000); const x = G[wer], rest = G.filter(g => g !== x); x.kabel.an = false; x.offen = 1; ok(await bis(() => rest.every(g => g.s.ab === x.n), 20000), 'verstummt', rest.map(g => g.s.ab)); G[0].r.ohne(wer); ok(await bis(() => rest.every(g => g.s.S.pl[wer].gone && !g.s.ab && !g.s.S.paused), 8000), 'ohne sie weiter', rest.map(g => [g.s.S.pl[wer].gone, g.s.ab, g.s.S.paused])); await w(9000); ok(rest.every(g => !g.s.ab));
  x.neu(); let f = ''; try { await x.tritt(G[0].r.code); } catch (e) { f = e.code; } ok(f === 'voll', 'zu spät', f); x.aus(); await ende(b, rest);
}
{ const { b, G } = await runde(3); await los(G); await w(9000); const x = G[1]; x.r.p[1].on = true; G[0].r.ohne(1); ok(await bis(() => x.s.allein, 6000), 'wer hinausgesetzt wurde und noch da ist, spielt allein weiter'); x.r = null; await w(3000); ok(G[2].s.link && !G[2].s.ab); await ende(b, [G[0], G[2]]); clearInterval(x.uhr); }
// 5. Der Gastgeber lädt neu: Alle bekommen seinen letzten Stand. Er geht: Alle spielen allein weiter
for (const k of [2, 4]) {
  const { b, G } = await runde(k); const code = G[0].r.code; await los(G); await w(30000); const h = G[0]; store.saveCoop({ code, S: JSON.parse(h.s.sim.serialize()), sitze: h.r.sitze }); h.aus(); await w(9000); ok(G.slice(1).every(g => String(g.s.ab).startsWith('Ada')), 'alle warten auf den Gastgeber', G.slice(1).map(g => g.s.ab));
  h.neu(); await h.tritt(code); ok(h.r.me === 0 && await bis(() => h.s && G.slice(1).every(g => g.s.ab === 0), 20000), 'Gastgeber wieder da', k, G.slice(1).map(g => g.s.ab)); await w(20000); ok(G.every((g, i) => g.s.me === i && g.s.S.pl.length === k && !g.s.S.pl.some(p => p.gone) && nah(g, h)), 'gleicher Stand', G.map(g => [g.s.me, g.s.S.tick]));
  h.r.leave(); ok(await bis(() => G.slice(1).every(g => g.s.allein), 6000), 'alle merken, dass der Raum zu ist'); await w(2000); ok(!raeume(b).length, 'aufgeräumt', raeume(b).length); for (const g of G) clearInterval(g.uhr);
}
// 6. Plätze im Raum: Wer geht, macht Platz. Wer fehlt, kann hinausgesetzt werden. Lücken stören den Start nicht
{ const { b, G } = await runde(4); const code = G[0].r.code; G[1].r.leave(); await w(1500); ok(G.filter((_, i) => i !== 1).every(g => sag(g.r) === 'Ada - Cleo Dino'), 'Platz 1 leer', G.map(g => sag(g.r))); const rest = [G[0], G[2], G[3]]; ok(await los(rest), 'Start mit Lücke'); ok(rest.every((g, i) => g.s.me === i && g.s.S.pl[i].name === g.n) && G[0].r.sitze.join() === '0,2,3', 'Nummern', rest.map(g => g.s.me)); await w(20000); ok(rest.every(g => !g.s.ab && !g.s.getauscht));
  // nach dem Spiel zurück in den Raum, jemand Neues kommt dazu, noch ein Spiel
  for (const g of rest) { g.s.over = 1; } for (const g of rest) { g.lobby(); await w(300); } await w(1500); ok(rest.every(g => sag(g.r) === 'Ada - Cleo Dino'), 'wieder im Raum', rest.map(g => sag(g.r))); const e = new Geraet(b, 'Emil'); await e.tritt(code); await w(1500); const alle = [G[0], e, G[2], G[3]]; ok(e.r.me === 1 && alle.every(g => sag(g.r) === 'Ada Emil Cleo Dino'), 'Emil ist da', alle.map(g => sag(g.r)));
  G[2].aus(); await w(2500); ok(alle.filter(g => g !== G[2]).every(g => g.r.p[2] && g.r.p[2].on === false), 'Cleo fehlt'); for (const g of [G[0], e, G[3]]) g.r.ready(1); await w(2000); ok(!G[0].s, 'ohne Cleo beginnt nichts'); G[0].r.wirf(2); ok(await bis(() => [G[0], e, G[3]].every(g => g.s), 6000), 'Platz frei gemacht, dann geht es los'); await w(8000); await ende(b, [G[0], e, G[3]]); clearInterval(G[1].uhr); }
{ const { b, G } = await runde(3); G[1].aus(); await w(2000); const b2 = new Geraet(b, 'Bo'); await b2.tritt(G[0].r.code); await w(1200); ok(b2.r.me === 1 && sag(G[0].r) === 'Ada Bo Cleo -', 'dieselbe Person mit einem anderen Gerät bekommt ihren Platz', b2.r.me, sag(G[0].r)); const f = new Geraet(b, 'Dino'); await f.tritt(G[0].r.code); ok(f.r.me === 3, 'freie Plätze zuerst', f.r.me); await ende(b, [G[0], b2, G[2], f]); }
{ const { b, G } = await runde(2); let f = ''; const e = new Geraet(b, 'Emil'); try { await e.tritt(platz(G[0].r.code, 2)); } catch (x) { f = x.code; } ok(f === 'weg', 'Code eines Nebenraums zählt als vertippt', f); e.aus(); G[0].r.choose('wiese', 'schwer'); await w(800); const c = new Geraet(b, 'Cleo'); await c.tritt(G[0].r.code); await w(1200); ok(c.r.set.d === 'schwer' && c.r.set.m === 'wiese', 'der Neue sieht die gewählte Karte', JSON.stringify(c.r.set)); await ende(b, [...G, c]); }
// 7. Zwei wollen im selben Augenblick auf denselben Platz
for (let i = 0; i < 12; i++) { const { b, G } = await runde(1, 80), code = G[0].r.code, D = ['Bo', 'Cleo', 'Dino'].map(x => new Geraet(b, x, 40 + R() * 160)), e = await Promise.allSettled(D.map(async g => { await w(R() * 900); return g.tritt(code); })); await w(2500); const da = D.filter((_, i) => e[i].status === 'fulfilled'); ok(da.length === 3 && new Set(da.map(g => g.r.me)).size === 3, 'alle drei finden einen Platz', da.length, e.map(x => x.reason && x.reason.code)); ok([G[0], ...da].every(g => sag(g.r) === sag(G[0].r)), 'alle sehen dasselbe', [G[0], ...da].map(g => sag(g.r))); await ende(b, [G[0], ...da]); for (const g of D) clearInterval(g.uhr); }
// 8. Gespeichertes Spiel: gleiche Namen bekommen ihre Türme wieder, fehlende Plätze werden aufgeteilt, zu viele Leute halten es an
{ const S = newGame({ map: 'wiese', diff: 'mittel', seed: 5, players: ['Cleo', 'Ada', 'Bo'].map(name => ({ name })) }), z = new Sim(S); let i = 0; for (let p = 0; p < 3; p++) { S.pl[p].gold = 5000 + p; for (let k = 0; k <= p; k++) for (let v = 0; v < 400; v++) { const x = 40 + (i * 67) % 1200, y = 40 + (i++ * 131) % 640; if (z.canPlace('igel', x, y)) { z.step([{ k: 'place', p, t: 'igel', x, y }]); break; } } } const o = { S: JSON.parse(z.serialize()), me: 1 }, zahl = (S, p) => S.tw.filter(t => t.p === p).length; ok([0, 1, 2].map(p => zahl(o.S, p)).join() === '1,2,3', 'Vorlage');
  const d = duoStart(o, 'Ada', 'Bo', 'Cleo'); ok(d.pl.map(p => p.name).join() === 'Ada,Bo,Cleo' && [0, 1, 2].map(p => zahl(d, p)).join() === '2,3,1' && plaetze(d) === 3, 'nach Namen', d.pl.map(p => p.name), [0, 1, 2].map(p => zahl(d, p))); const f = duoStart(o, 'Ada', 'Neu'); ok(f.pl.length === 3 && f.pl[0].name === 'Ada' && zahl(f, 0) === 2 && f.pl[1].name === 'Neu', 'Fremde der Reihe nach');
  const { b, G } = await runde(2); G[0].r.pick({ S: o.S, me: 1 }); await w(800); ok(await los(G), 'gespeichertes Spiel beginnt'); ok(await bis(() => G.every(g => g.s.S.pl[2].gone), 5000) && G.every(g => zahl(g.s.S, 0) + zahl(g.s.S, 1) >= 6 && !zahl(g.s.S, 2)), 'der dritte Platz ist aufgeteilt', G.map(g => [0, 1, 2].map(p => zahl(g.s.S, p)))); await w(6000); await ende(b, G);
  const q = await runde(4); q.G[0].r.pick({ S: o.S, me: 1 }); await w(500); ok(q.G[0].r.zuviele === 3, 'zu viele'); for (const g of q.G) g.r.ready(1); await w(3000); ok(!q.G[0].s, 'zu viele: beginnt nicht'); q.G[0].r.choose('wiese', 'leicht'); await w(500); ok(await los(q.G), 'andere Karte, dann geht es'); await ende(q.b, q.G); }
// 9. Unordnung: abreißen, wiederkommen, gehen, Hauptsache niemand rechnet etwas anderes und niemand hängt
for (let i = 0; i < 6; i++) {
  const { b, G } = await runde(4, 40 + R() * 120); const code = G[0].r.code; await los(G); let da = [...G]; for (let j = 0; j < 7; j++) { await w(3000 + R() * 9000); const x = da[1 + Math.floor(R() * (da.length - 1))]; if (!x) break; const y = R(); if (y < 0.55) { if (R() < 0.5) x.ab(); else x.aus(); await w(R() * 12000); x.neu(); await x.tritt(code).catch(e => { ok(e.code === 'voll', 'Rückkehr', e.code || e.message); }); await w(4000); } else if (y < 0.7 && da.length > 2) { x.r.leave(); x.s.dead = true; clearInterval(x.uhr); da = da.filter(g => g !== x); } }
  ok(await bis(() => da.every(g => g.s && !g.s.ab && g.s.link) && !G[0].s.S.paused, 25000), 'alle spielen wieder', i, da.map(g => [g.n, !!g.s, g.s && g.s.ab, g.s && !!g.s.link]), G[0].s.S.paused); const t = G[0].s.S.tick; await w(8000); ok(G[0].s.over || G[0].s.S.tick > t + 3 * TPS, 'es geht voran', i); ok(G[0].s.over || da.every(g => nah(g, G[0])), 'alle gleichauf', da.map(g => g.s.S.tick)); await ende(b, da);
}
void VERSION; void TOWERS; console.warn = warn; console.log(`Räume für bis zu vier: ${n} Prüfungen, davon ${gleich} Prüfsummen, ${bad} Fehler, ${((ECHT() - START) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
