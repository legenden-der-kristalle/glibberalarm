// Geschichte: Vorspann, Fragen fürs Waldbuch und die Regeln der Stufen aus stufen.js.
// Eine Stufe ist ein gewöhnliches Spiel mit S.diff = 'geschichte', S.kap = '3.7' und S.kr = 1 im Meisterlauf. angaben() macht daraus dasselbe, was sonst in DIFFS steht.
import { KAPITEL } from './stufen.js';
import { DIFFS, ROUNDS, parse, roundTotal } from './rounds.js';
export { KAPITEL };

/** Der Vorspann: einmal vor dem ersten Spiel und jederzeit im Waldbuch. b = Bild aus js/ui/szenen.js */
export const VORSPANN = [
  { b: 'frueher', n: 'Es war einmal ein Wald', t: 'Früher konnte sich hier niemand leiden. Der Fuchs jagte den Hasen, die Katze jagte die Maus, und zu Abend aß jeder für sich allein.' },
  { b: 'backen', n: 'Uroma Brumm backt', t: 'Dann backte Brumms Uroma in einer Sommernacht einen Kuchen. Hinein kam ein Löffel Mondhonig. Den machen die Bienen nur in der rundesten Vollmondnacht des Jahres.' },
  { b: 'frieden', n: 'Der Kuchenfrieden', t: 'Der Duft zog durch den ganzen Wald. Alle kamen, und alle bekamen ein Stück. Seitdem weiß man: Wer vom selben Kuchen isst, kann sich nicht mehr böse sein. Das hält genau ein Jahr. Dann braucht es einen neuen Kuchen.' },
  { b: 'blubb', n: 'Blubb', t: 'Nur eine Schüssel Waldmeisterpudding blieb am Mondteich stehen. Ein Tropfen Mondhonig fiel hinein. Es machte „blubb“, und der Pudding schlug die Augen auf: König Wabbel, der erste Glibber.' },
  { b: 'busch', n: 'Hinter dem Busch', t: 'Im Jahr darauf sah Wabbel die Lichter und hörte das Lachen. Alle hatten eine Einladung bekommen. Nur er nicht. Seitdem wabbeln seine Glibber jeden Sommer los und holen sich den Kuchen eben selbst.' },
  { b: 'wache', n: 'Die Kuchenwache', t: 'Ist der Kuchen weg, ist auch der Kuchenfrieden vorbei. Darum halten Fuchs und Hase heute zusammen Wache. Und keine Sorge: Ein geplatzter Glibber kichert nur und sammelt sich über Nacht wieder. Dieses Jahr passt du mit auf!' },
];

/** Fragen fürs Waldbuch. Huberta antwortet. ab = Stufe, die dafür geschafft sein muss */
export const FRAGEN = [
  ['Tut den Glibbern das Platzen weh?', 'Nein. Es kitzelt. Sie fließen zurück zum Mondteich, schlafen sich aus und sind am nächsten Morgen wieder rund.', 'g:0'],
  ['Warum wollen sie genau unseren Kuchen?', 'In jedem Glibber steckt ein winziger Tropfen Mondhonig. Im Kuchen auch. Das zieht sich an, wie Klunker und alles, was glänzt.', 'i:cake'],
  ['Was passiert, wenn der Kuchen weg ist?', 'Dann gilt der Kuchenfrieden nicht mehr. Der Fuchs bekommt wieder Hunger auf Hase, und ich sehe die Maus mit ganz anderen Augen an. Das möchte hier niemand.', 'h:hase'],
  ['Warum gibt es so viele Sorten?', 'Wabbel kocht mit allem, was er findet: Blaubeeren, Kirschen, Lakritz, Kandis. Er probiert gern aus. Die Zitronen haben ihn selbst überrascht.', 'g:3'],
  ['Woher haben die Tiere ihre Kräfte?', 'Aus dem Kuchen, was sonst. Seit dem ersten Mondhonig können wir alle etwas, das vorher nicht ging. Ich zum Beispiel sehe Glibber, die keiner sehen kann. Und ich habe recht.', 'h:eule'],
  ['Und wieso kann man Türme mischen?', 'Im Kessel ist noch ein Rest vom Teig der ersten Nacht. Wer zusammen umrührt, kann danach ein bisschen, was der andere kann.', 'i:fuse'],
  ['Wer ist W.?', 'Das fragen wir uns auf der Reise zum Mondfest. Spiel die Geschichte, dann weißt du es so schnell wie wir.', 'i:brief'],
  ['Warum hat Wabbel keine Einladung bekommen?', 'Er hat eine bekommen. Uroma Brumm hat sie geschrieben, mit Goldrand. Eine Elster hat sie mitgenommen, weil sie so schön geglänzt hat.', 'h:elster', '8.10'],
  ['Und warum kommen sie trotzdem noch jeden Sommer?', 'Weil es so schön kitzelt. Wir haben das abgemacht: Jeden Sommer wird gespielt, und wer gewinnt, darf den Kuchen anschneiden.', 'g:16', '10.10'],
];

// ---------- Stufen ----------
export const MODUS = 'geschichte', ANZAHL = KAPITEL.reduce((a, K) => a + K.stufen.length, 0);
/** alle Stufen in ihrer Reihenfolge: '1.1' bis '10.11' */
export const STUFENL = KAPITEL.flatMap((K, i) => K.stufen.map((_, j) => `${i + 1}.${j + 1}`));
const IDS = new Set(STUFENL);
export const istStufe = id => typeof id === 'string' && IDS.has(id);
export const teil = id => id.split('.').map(Number);
/** der Eintrag aus stufen.js */
export const eintrag = id => { const [k, j] = teil(id); return KAPITEL[k - 1].stufen[j - 1]; };
/** Halbzeit- und Kapitelboss, Zugabe */
export const BOSS1 = 5, BOSS2 = 10, ZUGABE = 11, ZUGABE_AB = 20;
/** Türme, die in der Geschichte dazukommen: { art: Stufe } */
export const FREUNDE = Object.fromEntries(STUFENL.filter(id => eintrag(id).neu).map(id => [eintrag(id).neu, id]));

/** Was jemand mit einem gewöhnlichen Spiel bis vor Runde r ungefähr verdient hätte. So viel Gold steht am Anfang einer Stufe bereit, mal dem Anteil g */
const KASSE = 0.9, kasse = r => { let s = 650; for (let i = 1; i < r; i++) s += roundTotal(i) * (i <= 50 ? 1 : 0.6) + 100 + i; return s; };
/** Meisterlauf: dieselbe Stufe noch einmal, nur knapper. Anteil der Leben, Gold, Preise, Tempo, Bosse */
export const MEISTER = { l: 0.25, g: 0.9, cost: 1.05, tempo: 1.08, hp: 1.2 };
const merk = new Map();
/** nur für die Messung: nach geänderten Angaben neu rechnen */
export const vergiss = () => merk.clear();
/** Angaben für den Spielkern. id = '3.7', kr = 1: Meisterlauf */
export function angaben(id, kr = 0) {
  const key = id + (kr ? 'm' : ''); let D = merk.get(key); if (D) return D; const s = eintrag(id), M = kr ? MEISTER : { l: 1, g: 1, cost: 1, tempo: 1, hp: 1 }, ab = s.r ? s.r[0] : s.ab, gold = kasse(ab) * KASSE * (s.g || 1) * M.g;
  const runden = [...(s.x ? s.x.map(parse) : ROUNDS.slice(ab - 1, ab - 1 + s.r[1])), ...(s.f || []).map(parse)];
  D = { name: 'Geschichte', kap: id, kr: kr ? 1 : 0, lives: Math.max(3, Math.round(s.l * M.l)), gold: Math.round(gold / (gold < 4000 ? 50 : 500)) * (gold < 4000 ? 50 : 500), boss: 0.004, eile: 0.002, cost: M.cost, speed: (s.tempo || 1) * M.tempo, end: runden.length, xp: 1.2, acorns: 0, col: '#ff9ad5', ab: ab - 1, runden, hp: (s.hp || 1) * M.hp, gk: s.gk || 1, nur: s.nur || null, max: s.max || 0, hoch: s.hoch || 0, mix: s.mix === 0 ? 0 : 1, eilig: s.eilig || 0, vor: s.vor || [], dunkel: s.dunkel || 0, s: s.s };
  merk.set(key, D); return D;
}
/** Die Schwierigkeit eines Spiels: Eintrag aus DIFFS oder die Angaben der Stufe */
export const grad = S => (S.kap ? angaben(S.kap, S.kr) : DIFFS[S.diff]);
/** Ist das ein Spiel, das diese Fassung kennt? */
export const kennt = S => (S.diff === MODUS ? istStufe(S.kap) : !S.kap && !!DIFFS[S.diff]);

/** Die Aufgabe für den dritten Stern: [erfüllt?(S, P), Text]. name = wie ein Turm heißt */
const Z = n => n.toLocaleString('de-DE'), voll = S => S.tw.filter(t => t.a >= 4 || t.b >= 4).length;
const AUFGABE = {
  heil: [S => !S.leaked, () => 'Kein einziges Kuchenstück verloren'],
  l: [(S, P, n) => S.leaked <= n, n => `Höchstens ${n} Stücke verloren`],
  t: [(S, P, n) => P.mt <= n, n => `Nie mehr als ${n} Türme gleichzeitig`],
  a: [(S, P, n) => P.ar.length <= n, n => `Höchstens ${n} verschiedene Türme benutzen`],
  v: [(S, P, n) => P.ar.length >= n, n => `Mindestens ${n} verschiedene Türme aufstellen`],
  g: [(S, P, n) => P.gold >= n, n => `Am Ende sind noch ${Z(n)} Gold übrig`],
  m: [(S, P, n) => P.fus >= n, n => (n > 1 ? `Mindestens ${n} Mischungen brauen` : 'Mindestens eine Mischung brauen')],
  u: [(S, P, n) => voll(S) >= n, n => (n > 1 ? `${n} Türme stehen am Ende auf der höchsten Stufe` : 'Ein Turm steht am Ende auf der höchsten Stufe')],
  f: [(S, P) => !P.abil, () => 'Keine Fähigkeit einsetzen'],
  '+': [(S, P, k) => P.ar.includes(k), (k, name) => `${name(k)} ist mit dabei`],
  '-': [(S, P, k) => !P.ar.includes(k), (k, name) => `Ganz ohne ${name(k)}`],
};
const zerleg = s => { if (s === 'heil') return ['heil', 0]; const k = s[0], r = s.slice(1); return [k, k === '+' || k === '-' ? r : +r]; };
export const aufgabe = (s, name) => { const [k, v] = zerleg(s); return AUFGABE[k][1](v, name); };
export const geschafft = (s, S) => { const [k, v] = zerleg(s); return !!AUFGABE[k][0](S, S.pl[0], v); };
/** Sterne eines gewonnenen Spiels als Bits: 1 geschafft, 2 mindestens der halbe Kuchen heil, 4 Aufgabe, 8 Krone (Meisterlauf) */
export const sterne = S => 1 | (S.leaked * 2 <= S.maxLives ? 2 : 0) | (geschafft(grad(S).s, S) ? 4 : 0) | (S.kr ? 8 : 0);
export const zahl = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1);

// ---------- Fortschritt: p.ge = { s: { '1.1': Bits }, v: { gesehene Szenen } } ----------
const bits = (ge, id) => (ge && ge.s && ge.s[id]) | 0;
export const kapSterne = (ge, k) => KAPITEL[k - 1].stufen.reduce((a, _, j) => a + zahl(bits(ge, `${k}.${j + 1}`)), 0);
export const alleSterne = ge => KAPITEL.reduce((a, _, i) => a + kapSterne(ge, i + 1), 0);
export const kronen = ge => STUFENL.filter(id => bits(ge, id) & 8).length, stufenZahl = ge => STUFENL.filter(id => bits(ge, id) & 1).length;
export const kapFertig = (ge, k) => !!(bits(ge, `${k}.${BOSS2}`) & 1), kapitelZahl = ge => KAPITEL.filter((_, i) => kapFertig(ge, i + 1)).length;
/** in wie vielen Kapiteln ist die Stufe Nummer j (Boss oder Zugabe) geschafft? */
export const artZahl = (ge, j) => KAPITEL.filter((_, i) => bits(ge, `${i + 1}.${j}`) & 1).length;
/** darf diese Stufe gespielt werden? */
export const offen = (ge, id) => { const [k, j] = teil(id); return j === ZUGABE ? kapFertig(ge, k) && kapSterne(ge, k) >= ZUGABE_AB : j > 1 ? !!(bits(ge, `${k}.${j - 1}`) & 1) : k === 1 || kapFertig(ge, k - 1); };
/** nächste Stufe, die noch nicht geschafft ist; Zugaben zählen nicht. Am Ende die letzte */
export const naechste = ge => STUFENL.find(id => teil(id)[1] !== ZUGABE && !(bits(ge, id) & 1)) || null;
/** Hilft dieser Turm in der Geschichte schon mit? */
export const freund = (ge, k) => !!FREUNDE[k] && offen(ge, FREUNDE[k]);
/** Karten, die mit einem Kapitel dazukommen: { karte: Kapitel } */
export const KARTEN = Object.fromEntries(KAPITEL.map((K, i) => [K.m, i + 1]));

/** Goldeicheln: volle drei Sterne 1, Krone 1, Halbzeitboss 1, Kapitelboss 2 dazu. Truhen je Kapitel: [Sterne, Goldeicheln] */
export const TRUHEN = [[11, 2], [22, 3], [33, 5]];
export const eichelnStufe = (id, b) => { const j = teil(id)[1]; return (b & 1 ? (j === BOSS1 ? 1 : j === BOSS2 ? 2 : 0) : 0) + ((b & 7) === 7 ? 1 : 0) + (b & 8 ? 1 : 0); };
export const truhen = n => TRUHEN.reduce((a, [z, e]) => a + (n >= z ? e : 0), 0);
/** Alle Goldeicheln, die ein Fortschritt wert ist. Hängt nur vom Fortschritt ab, deshalb lässt sich beim Abgleich zweier Geräte genau sagen, was doppelt ausgezahlt wurde */
export const wert = ge => STUFENL.reduce((a, id) => a + eichelnStufe(id, bits(ge, id)), 0) + KAPITEL.reduce((a, _, i) => a + truhen(kapSterne(ge, i + 1)), 0);
/** zwei Fortschritte zusammen: Was eines der Geräte geschafft hat, gilt */
export const vereine = (a, b) => { const r = { s: {}, v: {} }; for (const id of STUFENL) { const x = (bits(a, id) | bits(b, id)) & 15; if (x & 1) r.s[id] = x; } for (const q of [a, b]) for (const k in (q && q.v) || {}) if (/^(0|\d{1,2}[vn])$/.test(k) && q.v[k]) r.v[k] = 1; return r; };
