// Missionen: drei für jeden Tag und drei für jede Woche.
// Es gibt drei Härtestufen, je nach Rang (HAERTE). d und w = Ziel für Tag und Woche auf jeder Stufe, 0 = kommt dort nicht vor.
// Maß für die Ziele: Wer wenig Zeit hat, soll sie schaffen. Alle drei für den Tag passen zusammen in ein frisch begonnenes Spiel bis Runde 15, 20 oder 25 (SITZUNG), das sind zehn bis fünfzehn Minuten. Für die Woche reichen vier solche Tage.
// x = braucht dazu einen Turm oder eine Karte, ab = erst ab diesem Rang, s = zählt erst ab dieser Schwierigkeit je Stufe, g = Grenze je Stufe, r = am Tag genügt es, diese Runde zu überstehen, für die Woche muss das Spiel gewonnen werden
import { TOWERS } from './towers.js';
import { MAPS } from './maps.js';
import { DIFFS } from './rounds.js';

const N = n => n.toLocaleString('de-DE'), T = x => TOWERS[x].name, K = x => '„' + MAPS[x].name + '“';
export const GRADE = Object.keys(DIFFS);
const auf = m => (m.s ? ` ${m.s === GRADE.length - 1 ? 'auf' : 'mindestens auf'} ${DIFFS[GRADE[m.s]].name}` : ''), spiele = m => (m.z === 1 ? 'ein Spiel' : `${m.z} Spiele`);
/** ab diesem Rang gilt die nächste Härtestufe */
export const HAERTE = [1, 8, 20];
/** so viele Runden hat eine kurze Sitzung auf jeder Härtestufe */
export const SITZUNG = [15, 20, 25];
/** was mehr kostet, ist für eine Tagesmission zu teuer: So viel Gold gibt es in einer kurzen Sitzung nicht */
export const TAGPREIS = 2000;
/** teure Türme stellt man seltener auf */
const teuer = (z, x) => Math.max(1, Math.min(z, Math.floor(z * 480 / TOWERS[x].cost + 0.3)));
const bis = m => (m.r ? `Überstehe Runde ${m.r}${auf(m)}` : `Gewinne ${spiele(m)}${auf(m)}`), DOPPELT = ' Zu zweit zählt jede doppelt.';
export const MISSIONEN = {
  pop: { n: 'Großputz', i: 'g:0', d: [1000, 1800, 3000], w: [4000, 8000, 12000], t: m => `Bringe ${N(m.z)} Glibber zum Platzen.` },
  run: { n: 'Wachdienst', i: 'i:clock', d: SITZUNG, w: [60, 80, 100], t: m => `Überstehe ${m.z} Runden.${DOPPELT}` },
  san: { n: 'Kein Krümel', i: 'i:cake', d: [12, 16, 20], w: [45, 60, 80], t: m => `Überstehe ${m.z} Runden, ohne ein Kuchenstück zu verlieren.${DOPPELT}` },
  up: { n: 'Baustelle', i: 'i:leaf', d: [3, 5, 6], w: [12, 20, 24], t: m => `Kaufe ${N(m.z)} Ausbauten.` },
  art: { n: 'Bunte Truppe', i: 'h:chamaeleon', d: [4, 5, 6], w: [6, 10, 14], t: m => `Stelle ${m.z} verschiedene Turmarten auf und halte sie bis zum Ende der Runde.` },
  bau: { n: 'Aufstellung', x: 'turm', d: [2, 3, 4], w: [6, 9, 12], f: teuer, t: m => `Stelle ${m.z === 1 ? 'einmal' : m.z + '-mal'} ${T(m.x)} auf. Es zählt, wer am Ende der Runde noch steht.` },
  sch: { n: 'Hauptrolle', x: 'turm', d: [300, 500, 700], w: [1200, 2000, 2800], t: m => `${T(m.x)} macht ${N(m.z)} Schaden.` },
  kar: { n: 'Ausflug', x: 'karte', d: [10, 12, 15], w: 0, t: m => `Überstehe ${m.z} Runden auf der Karte ${K(m.x)}.${DOPPELT}` },
  stu: { n: 'Gut ausgebaut', i: 'i:leaf', d: [1, 1, 1], w: 0, t: m => `Baue ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} bis zur Stufe 3 aus.` },
  mix: { n: 'Kesselzeit', i: 'i:fuse', d: [1, 1, 2], w: [4, 6, 10], t: m => (m.z === 1 ? 'Mische zwei Türme.' : `Mische ${m.z}-mal zwei Türme.`) },
  bos: { n: 'Bossalarm', i: 'g:11', d: [0, 1, 1], w: [2, 3, 4], t: m => (m.z === 1 ? 'Besiege einen Boss. Der erste kommt in Runde 20.' : `Besiege ${N(m.z)} Bosse.`) },
  // Herausforderungen: für den Tag bis zu einer bestimmten Runde, für die Woche ein gewonnenes Spiel
  sie: { n: 'Kuchenretter', i: 'i:star', d: [1, 1, 1], w: [1, 1, 1], s: [0, 1, 2], r: SITZUNG, t: m => `${bis(m)}.` },
  kle: { n: 'Kleine Truppe', i: 'i:duo', d: [1, 1, 1], w: [1, 1, 1], s: [0, 1, 1], r: SITZUNG, g: { d: [4, 4, 4], w: [10, 8, 8] }, t: m => `${bis(m)}, ohne je mehr als ${m.g} eigene Türme stehen zu haben.` },
  eig: { n: 'Eingespielt', i: 'h:igel', d: [1, 1, 1], w: [1, 1, 1], s: [0, 1, 1], r: SITZUNG, g: { d: [3, 3, 3], w: [5, 4, 4] }, ab: 5, t: m => `${bis(m)} mit höchstens ${m.g} Turmarten.` },
  hei: { n: 'Unversehrt', i: 'i:e_herz', d: [1, 1, 1], w: [1, 1, 1], s: [0, 0, 0], r: SITZUNG, t: m => `${bis(m)}, ohne ein einziges Kuchenstück zu verlieren.` },
  // nur für die Woche: Das braucht ein Spiel, das über Runde 30 hinausgeht
  ohn: { n: 'Unvermischt', i: 'i:leaf', d: 0, w: [1, 1, 1], s: [0, 1, 1], t: m => `${bis(m)}, ohne einen Turm zu mischen.` },
  kwi: { n: 'Heimspiel', x: 'karte', d: 0, w: [1, 1, 1], s: [0, 1, 1], t: m => `${bis(m)} auf der Karte ${K(m.x)}.` },
  max: { n: 'Hoch hinaus', i: 'i:cup', d: 0, w: [1, 2, 3], t: m => `Baue ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} bis zur Stufe 4 aus.` },
  abi: { n: 'Großer Auftritt', i: 'i:bolt', d: 0, w: [5, 10, 15], ab: 3, t: m => `Setze ${m.z} Fähigkeiten ein.` },
  rx: { n: 'Chemiestunde', i: 'b:tropfen', d: 0, w: [10, 25, 50], ab: 6, t: m => `Löse ${N(m.z)} Reaktionen aus.` },
  dop: { n: 'Dreierlei', i: 'f:hase.hirsch+ente', d: 0, w: [1, 2, 3], ab: 4, t: m => `Mische ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} ein zweites Mal.` },
  kla: { n: 'Klassenziel', i: 'i:hut', d: 0, w: [2, 3, 3], t: m => `Bring deine Türme in der Turmschule zusammen ${m.z} Klassen weiter.` },
  tag: { n: 'Dranbleiben', i: 'i:mission', d: 0, w: [4, 5, 6], t: m => `Schaffe ${m.z} Tagesmissionen.` },
};
/** Aus jeder Gruppe kommt eine Mission: etwas Allgemeines, etwas mit einem bestimmten Turm oder Ort, etwas Besonderes. Was sich im selben Spiel widerspricht (viele Turmarten, wenige Turmarten), gehört am Tag in dieselbe Gruppe */
export const GRUPPEN = {
  d: [['pop', 'run', 'san', 'up'], ['bau', 'sch', 'kar'], ['sie', 'stu', 'kle', 'mix', 'eig', 'bos', 'hei', 'art']],
  w: [['run', 'pop', 'san', 'art', 'up'], ['kwi', 'sch', 'sie', 'bau', 'tag'], ['kle', 'max', 'dop', 'eig', 'abi', 'ohn', 'kla', 'rx', 'hei', 'mix', 'bos']],
};
/** Türme, die eher helfen als selbst Schaden zu machen: für „Hauptrolle“ ungeeignet */
export const HELFER = ['baer', 'hase', 'dachs', 'bienen', 'pilz', 'faultier', 'spinne', 'chamaeleon', 'elster', 'lama', 'kroete'];
/** Goldeicheln, wenn alle drei geschafft sind */
export const EICHELN = { d: 1, w: 3 };
