// Missionen: acht für jeden Tag und acht für jede Woche.
// Es gibt drei Härtestufen, je nach Rang (HAERTE). d und w = Ziel für Tag und Woche auf jeder Stufe, 0 = kommt dort nicht vor.
// Maß für die Ziele: Eine Tagesmission entspricht auf ihrer Stufe etwa einer ganzen gewonnenen Partie (leicht, mittel, schwer), eine Wochenmission sechs bis acht.
// x = braucht dazu einen Turm, eine Karte oder eine Glibbersorte, ab = erst ab diesem Rang, s = zählt erst ab dieser Schwierigkeit je Stufe, g = Grenze je Stufe
// u = braucht dazu eine Liste von Türmen: wie viele je Stufe. ws und wu = andere Schwierigkeit und andere Anzahl für die Woche
// Eine Zeit lang waren die Ziele kleiner. Damals Geschafftes bleibt in den Listen stehen, deshalb können die Texte auch 1 und eine Rundengrenze (r).
import { TOWERS } from './towers.js';
import { MAPS } from './maps.js';
import { DIFFS } from './rounds.js';
import { ENEMIES } from './enemies.js';

const N = n => n.toLocaleString('de-DE'), T = x => TOWERS[x].name, K = x => '„' + MAPS[x].name + '“', L = u => u.map(k => TOWERS[k].short).join(', ').replace(/, ([^,]*)$/, ' und $1');
/** so viele Missionen gibt es je Tag und je Woche. Ab der Hälfte gibt es die ersten Goldeicheln */
export const ANZAHL = 8, HALB = 4;
export const GRADE = Object.keys(DIFFS);
const auf = m => (m.s ? ` ${m.s === GRADE.length - 1 ? 'auf' : 'mindestens auf'} ${DIFFS[GRADE[m.s]].name}` : ''), spiele = m => (m.z === 1 ? 'ein Spiel' : `${m.z} Spiele`);
/** ab diesem Rang gilt die nächste Härtestufe */
export const HAERTE = [1, 8, 20];
/** teure Türme stellt man seltener auf */
const teuer = (z, x, h, min = 3) => { const c = TOWERS[x].cost; return Math.max(min, Math.round(z * (c > 3000 ? 0.25 : c > 1100 ? 0.6 : c > 700 ? 0.8 : 1))); };
/** Glibbersorten für „Sortenrein“ und wie viele davon in einem gewonnenen Spiel auf jeder Stufe etwa platzen. Gemessen in Spielen von Blechbert */
export const SORTEN = { z: [4000, 18000, 65000], h: [4000, 18000, 65000], l: [900, 4000, 16000], c: [800, 4000, 16000], a: [100, 100, 100], m: [500, 4000, 16000], r: [150, 1800, 8000], o: [25, 600, 3500] };
export const sorte = x => ENEMIES.findIndex(e => e.key === x);
/** „Rundreise“: So weit muss man auf jeder Karte kommen */
export const REISE = 20;
const bis = m => (m.r ? `Überstehe Runde ${m.r}${auf(m)}` : `Gewinne ${spiele(m)}${auf(m)}`);
export const MISSIONEN = {
  pop: { n: 'Großputz', i: 'g:0', d: [25000, 100000, 400000], w: [150000, 700000, 3000000], t: m => `Bringe ${N(m.z)} Glibber zum Platzen.` },
  run: { n: 'Wachdienst', i: 'i:clock', d: [60, 90, 140], w: [350, 550, 800], t: m => `Überstehe ${m.z} Runden. Zusammen mit anderen zählt jede doppelt.` },
  san: { n: 'Kein Krümel', i: 'i:cake', d: [45, 70, 110], w: [250, 400, 650], t: m => `Überstehe ${m.z} Runden, ohne ein Kuchenstück zu verlieren.` },
  up: { n: 'Baustelle', i: 'i:leaf', d: [60, 100, 170], w: [350, 600, 1000], t: m => `Kaufe ${N(m.z)} Ausbauten.` },
  art: { n: 'Bunte Truppe', i: 'h:chamaeleon', d: [9, 13, 18], w: [14, 22, 30], t: m => `Stelle ${m.z} verschiedene Turmarten auf und halte sie bis zum Ende der Runde.` },
  bau: { n: 'Aufstellung', x: 'turm', d: [10, 14, 20], w: [50, 80, 120], f: teuer, t: m => `Stelle ${m.z === 1 ? 'einmal' : m.z + '-mal'} ${T(m.x)} auf. Es zählt, wer am Ende der Runde noch steht.` },
  sch: { n: 'Hauptrolle', x: 'turm', d: [15000, 60000, 200000], w: [100000, 400000, 1200000], t: m => `${T(m.x)} macht ${N(m.z)} Schaden.` },
  aus: { n: 'Meisterklasse', x: 'turm', d: [2, 3, 5], w: [8, 14, 24], f: (z, x) => teuer(z, x, 0, 1), t: m => `Baue ${T(m.x)} ${m.z === 1 ? 'einmal' : m.z + '-mal'} bis zur Stufe 4 aus.` },
  kar: { n: 'Ausflug', x: 'karte', d: [50, 70, 90], w: 0, t: m => `Überstehe ${m.z} Runden auf der Karte ${K(m.x)}.` },
  max: { n: 'Hoch hinaus', i: 'i:cup', d: [3, 6, 10], w: [20, 35, 60], t: m => `Baue ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} bis zur Stufe 4 aus.` },
  mix: { n: 'Kesselzeit', i: 'i:fuse', d: [6, 12, 20], w: [35, 70, 120], t: m => (m.z === 1 ? 'Mische zwei Türme.' : `Mische ${m.z}-mal zwei Türme.`) },
  abi: { n: 'Großer Auftritt', i: 'i:bolt', d: [25, 60, 110], w: [150, 350, 650], ab: 3, t: m => `Setze ${m.z} Fähigkeiten ein.` },
  rx: { n: 'Chemiestunde', i: 'b:tropfen', d: [80, 300, 1200], w: [500, 2000, 8000], ab: 6, t: m => `Löse ${N(m.z)} Reaktionen aus.` },
  bos: { n: 'Bossalarm', i: 'g:11', d: [12, 100, 600], w: [60, 600, 4000], t: m => `Besiege ${m.z === 1 ? 'einen Boss' : N(m.z) + ' Bosse'}.` },
  jag: { n: 'Sortenrein', x: 'sorte', d: [1, 1, 1], w: [6, 7, 7], f: (z, x, h) => z * SORTEN[x][h], t: m => `Bringe ${N(m.z)} ${ENEMIES[sorte(m.x)].name} zum Platzen.` },
  bor: { n: 'Türsteher', i: 'g:12', d: [4, 12, 25], w: 0, t: m => `Überstehe ${m.z} Runden, in denen ein Boss kommt, ohne ein Kuchenstück zu verlieren.` },
  duo: { n: 'Teamarbeit', i: 'i:duo', d: [30, 45, 70], w: [150, 250, 350], t: m => `Überstehe ${m.z} Runden zusammen mit anderen. Auch mit dem Computer zählt es.` },
  rei: { n: 'Rundreise', i: 'i:weg', d: [2, 2, 3], w: [3, 5, 7], t: m => `Überstehe auf ${m.z} verschiedenen Karten jeweils Runde ${REISE}.` },
  // Herausforderungen: Es zählt nur ein gewonnenes Spiel
  nur: { n: 'Auserwählt', x: 'karte', d: [1, 1, 1], w: [1, 1, 1], s: [0, 1, 1], ws: [1, 1, 2], u: [4, 4, 4], wu: [5, 4, 6], ab: 6, fest: 1, t: m => `Gewinne auf der Karte ${K(m.x)} (${m.s ? 'mindestens ' + DIFFS[GRADE[m.s]].name : DIFFS[GRADE[0]].name + ' genügt'}). Aufstellen darfst du nur ${L(m.u)}.` },
  url: { n: 'Wohlverdiente Pause', i: 'h:faultier', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], u: [2, 3, 5], ab: 5, t: m => `${bis(m)} ohne ${L(m.u)}. Deine Fleißigsten haben frei.` },
  gas: { n: 'Ehrengäste', i: 'i:korb', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], u: [2, 3, 4], ab: 3, t: m => `${bis(m)}. Am Ende müssen ${L(m.u)} dabei sein, auch eingemischt.` },
  gro: { n: 'Großfamilie', i: 'i:house', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], g: [15, 20, 25], t: m => `${bis(m)} und habe dabei einmal ${m.g} eigene Türme zugleich stehen.` },
  spa: { n: 'Sparschwein', i: 'i:coin', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], g: [5000, 10000, 25000], t: m => `${bis(m)} und habe am Ende noch ${N(m.g)} Gold übrig.` },
  han: { n: 'Handarbeit', i: 'i:target', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], ab: 3, t: m => `${bis(m)}, ohne eine Fähigkeit einzusetzen.` },
  sie: { n: 'Kuchenretter', i: 'i:star', d: [1, 1, 1], w: [4, 5, 6], s: [0, 1, 2], t: m => `${bis(m)}.` },
  kle: { n: 'Kleine Truppe', i: 'i:duo', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], g: [10, 8, 6], t: m => `${bis(m)}, ohne je mehr als ${m.g} eigene Türme stehen zu haben.` },
  eig: { n: 'Eingespielt', i: 'h:igel', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], g: [5, 4, 3], ab: 5, t: m => `${bis(m)} mit ${m.z === 1 ? '' : 'jeweils '}höchstens ${m.g} Turmarten.` },
  ohn: { n: 'Unvermischt', i: 'i:leaf', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], t: m => `Gewinne ${spiele(m)}${auf(m)}, ohne einen Turm zu mischen.` },
  hei: { n: 'Unversehrt', i: 'i:e_herz', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], t: m => `${bis(m)}, ohne ein einziges Kuchenstück zu verlieren.` },
  // nur für die Woche
  kwi: { n: 'Heimspiel', x: 'karte', d: 0, w: [1, 1, 1], s: [1, 2, 2], t: m => `Gewinne ${spiele(m)}${auf(m)} auf der Karte ${K(m.x)}.` },
  dop: { n: 'Dreierlei', i: 'f:hase.hirsch+ente', d: 0, w: [10, 22, 45], ab: 4, t: m => `Mische ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} ein zweites Mal.` },
  kla: { n: 'Klassenziel', i: 'i:hut', d: 0, w: [5, 8, 12], t: m => `Bring deine Türme in der Turmschule zusammen ${m.z} Klassen weiter.` },
  tag: { n: 'Dranbleiben', i: 'i:mission', d: 0, w: [18, 24, 30], t: m => `Schaffe ${m.z} Tagesmissionen.` },
  // kommt nicht mehr dran, bleibt aber stehen, wo sie schon geschafft ist
  stu: { n: 'Gut ausgebaut', i: 'i:leaf', d: 0, w: 0, t: m => `Baue ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} bis zur Stufe 3 aus.` },
};
/** Aus jeder Gruppe kommt eine Mission, so ist jeden Tag von allem etwas dabei: kämpfen, bauen, ein bestimmter Turm, ein Ort, eine vorgegebene Mannschaft, zwei besondere Siege und etwas für zwischendurch.
    fest = steht jedes Mal da, der Rest der Gruppe springt nur ein */
export const GRUPPEN = {
  d: [['pop', 'run', 'san', 'bos'], ['up', 'max', 'mix', 'art'], ['bau', 'sch', 'aus'], ['kar', 'duo', 'rei'], ['nur', 'sie'], ['kle', 'eig', 'ohn', 'hei', 'han'], ['url', 'gas', 'gro', 'spa'], ['jag', 'abi', 'rx', 'bor']],
  w: [['run', 'pop', 'san'], ['up', 'max', 'mix', 'art'], ['sch', 'bau', 'aus'], ['kwi', 'rei', 'duo'], ['nur', 'sie'], ['kle', 'eig', 'ohn', 'hei', 'han'], ['url', 'gas', 'gro', 'spa'], ['tag', 'dop', 'kla', 'jag', 'abi', 'rx', 'bos']],
};
/** Türme, die eher helfen als selbst Schaden zu machen: für „Hauptrolle“ ungeeignet */
export const HELFER = ['baer', 'hase', 'dachs', 'bienen', 'pilz', 'faultier', 'spinne', 'chamaeleon', 'elster', 'lama', 'kroete'];
/** Für „Auserwählt“: Einer davon ist dabei, damit der Anfang gelingt, und zwei davon für die Bosse. Der Rest ist Glück, nur zu teuer darf er nicht sein. So gewinnt auch der Automat mit vier Türmen auf Mittel meistens */
export const ANFANG = ['igel', 'stinktier', 'eule', 'biber', 'kaenguru', 'waschbaer', 'fuchs'], ZUGPFERDE = ['eule', 'fuchs', 'krake', 'frosch', 'ameise', 'katze', 'ziege', 'schnappi', 'garde'], ZUTEUER = 2000;
/** Goldeicheln, wenn die Hälfte geschafft ist, und noch einmal, wenn alle geschafft sind */
export const EICHELN = { d: [1, 1], w: [3, 3] };
