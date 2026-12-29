// Missionen: drei für jeden Tag und drei für jede Woche.
// Es gibt drei Härtestufen, je nach Rang (HAERTE). d und w = Ziel für Tag und Woche auf jeder Stufe, 0 = kommt dort nicht vor.
// Maß für die Ziele: Eine Tagesmission entspricht auf ihrer Stufe etwa einer ganzen gewonnenen Partie (leicht, mittel, schwer), eine Wochenmission sechs bis acht.
// x = braucht dazu einen Turm oder eine Karte, ab = erst ab diesem Rang, s = zählt erst ab dieser Schwierigkeit je Stufe, g = Grenze je Stufe
// Eine Zeit lang waren die Ziele kleiner. Damals Geschafftes bleibt in den Listen stehen, deshalb können die Texte auch 1 und eine Rundengrenze (r).
import { TOWERS } from './towers.js';
import { MAPS } from './maps.js';
import { DIFFS } from './rounds.js';

const N = n => n.toLocaleString('de-DE'), T = x => TOWERS[x].name, K = x => '„' + MAPS[x].name + '“';
export const GRADE = Object.keys(DIFFS);
const auf = m => (m.s ? ` ${m.s === GRADE.length - 1 ? 'auf' : 'mindestens auf'} ${DIFFS[GRADE[m.s]].name}` : ''), spiele = m => (m.z === 1 ? 'ein Spiel' : `${m.z} Spiele`);
/** ab diesem Rang gilt die nächste Härtestufe */
export const HAERTE = [1, 8, 20];
/** teure Türme stellt man seltener auf */
const teuer = (z, x) => { const c = TOWERS[x].cost; return Math.max(3, Math.round(z * (c > 3000 ? 0.25 : c > 1100 ? 0.6 : c > 700 ? 0.8 : 1))); };
const bis = m => (m.r ? `Überstehe Runde ${m.r}${auf(m)}` : `Gewinne ${spiele(m)}${auf(m)}`);
export const MISSIONEN = {
  pop: { n: 'Großputz', i: 'g:0', d: [25000, 100000, 400000], w: [150000, 700000, 3000000], t: m => `Bringe ${N(m.z)} Glibber zum Platzen.` },
  run: { n: 'Wachdienst', i: 'i:clock', d: [60, 90, 140], w: [350, 550, 800], t: m => `Überstehe ${m.z} Runden. Zu zweit zählt jede doppelt.` },
  san: { n: 'Kein Krümel', i: 'i:cake', d: [45, 70, 110], w: [250, 400, 650], t: m => `Überstehe ${m.z} Runden, ohne ein Kuchenstück zu verlieren.` },
  up: { n: 'Baustelle', i: 'i:leaf', d: [60, 100, 170], w: [350, 600, 1000], t: m => `Kaufe ${N(m.z)} Ausbauten.` },
  art: { n: 'Bunte Truppe', i: 'h:chamaeleon', d: [9, 13, 18], w: [14, 22, 30], t: m => `Stelle ${m.z} verschiedene Turmarten auf und halte sie bis zum Ende der Runde.` },
  bau: { n: 'Aufstellung', x: 'turm', d: [10, 14, 20], w: [50, 80, 120], f: teuer, t: m => `Stelle ${m.z === 1 ? 'einmal' : m.z + '-mal'} ${T(m.x)} auf. Es zählt, wer am Ende der Runde noch steht.` },
  sch: { n: 'Hauptrolle', x: 'turm', d: [15000, 60000, 200000], w: [100000, 400000, 1200000], t: m => `${T(m.x)} macht ${N(m.z)} Schaden.` },
  kar: { n: 'Ausflug', x: 'karte', d: [50, 70, 90], w: 0, t: m => `Überstehe ${m.z} Runden auf der Karte ${K(m.x)}.` },
  max: { n: 'Hoch hinaus', i: 'i:cup', d: [3, 6, 10], w: [20, 35, 60], t: m => `Baue ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} bis zur Stufe 4 aus.` },
  mix: { n: 'Kesselzeit', i: 'i:fuse', d: [6, 12, 20], w: [35, 70, 120], t: m => (m.z === 1 ? 'Mische zwei Türme.' : `Mische ${m.z}-mal zwei Türme.`) },
  abi: { n: 'Großer Auftritt', i: 'i:bolt', d: [25, 60, 110], w: [150, 350, 650], ab: 3, t: m => `Setze ${m.z} Fähigkeiten ein.` },
  rx: { n: 'Chemiestunde', i: 'b:tropfen', d: [80, 300, 1200], w: [500, 2000, 8000], ab: 6, t: m => `Löse ${N(m.z)} Reaktionen aus.` },
  bos: { n: 'Bossalarm', i: 'g:11', d: [12, 100, 600], w: [60, 600, 4000], t: m => `Besiege ${m.z === 1 ? 'einen Boss' : N(m.z) + ' Bosse'}.` },
  // Herausforderungen: Es zählt nur ein gewonnenes Spiel
  sie: { n: 'Kuchenretter', i: 'i:star', d: [1, 1, 1], w: [4, 5, 6], s: [0, 1, 2], t: m => `${bis(m)}.` },
  kle: { n: 'Kleine Truppe', i: 'i:duo', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], g: [10, 8, 6], t: m => `${bis(m)}, ohne je mehr als ${m.g} eigene Türme stehen zu haben.` },
  eig: { n: 'Eingespielt', i: 'h:igel', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], g: [5, 4, 3], ab: 5, t: m => `${bis(m)} mit ${m.z === 1 ? '' : 'jeweils '}höchstens ${m.g} Turmarten.` },
  ohn: { n: 'Unvermischt', i: 'i:leaf', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], t: m => `Gewinne ${spiele(m)}${auf(m)}, ohne einen Turm zu mischen.` },
  hei: { n: 'Unversehrt', i: 'i:e_herz', d: [1, 1, 1], w: [2, 3, 3], s: [0, 1, 2], t: m => `${bis(m)}, ohne ein einziges Kuchenstück zu verlieren.` },
  // nur für die Woche
  kwi: { n: 'Heimspiel', x: 'karte', d: 0, w: [1, 1, 1], s: [1, 2, 2], t: m => `Gewinne ${spiele(m)}${auf(m)} auf der Karte ${K(m.x)}.` },
  dop: { n: 'Dreierlei', i: 'f:hase.hirsch+ente', d: 0, w: [10, 22, 45], ab: 4, t: m => `Mische ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} ein zweites Mal.` },
  kla: { n: 'Klassenziel', i: 'i:hut', d: 0, w: [5, 8, 12], t: m => `Bring deine Türme in der Turmschule zusammen ${m.z} Klassen weiter.` },
  tag: { n: 'Dranbleiben', i: 'i:mission', d: 0, w: [9, 11, 13], t: m => `Schaffe ${m.z} Tagesmissionen.` },
  // kommt nicht mehr dran, bleibt aber stehen, wo sie schon geschafft ist
  stu: { n: 'Gut ausgebaut', i: 'i:leaf', d: 0, w: 0, t: m => `Baue ${m.z === 1 ? 'einen Turm' : m.z + ' Türme'} bis zur Stufe 3 aus.` },
};
/** Aus jeder Gruppe kommt eine Mission: etwas Allgemeines, etwas mit einem bestimmten Turm oder Ort, etwas Besonderes */
export const GRUPPEN = {
  d: [['pop', 'run', 'san', 'up', 'art'], ['bau', 'sch', 'kar'], ['sie', 'max', 'kle', 'abi', 'ohn', 'rx', 'eig', 'mix', 'hei', 'bos']],
  w: [['run', 'pop', 'san', 'art', 'up'], ['kwi', 'sch', 'sie', 'bau', 'tag'], ['kle', 'max', 'dop', 'eig', 'abi', 'ohn', 'kla', 'rx', 'hei', 'mix', 'bos']],
};
/** Türme, die eher helfen als selbst Schaden zu machen: für „Hauptrolle“ ungeeignet */
export const HELFER = ['baer', 'hase', 'dachs', 'bienen', 'pilz', 'faultier', 'spinne', 'chamaeleon', 'elster', 'lama', 'kroete'];
/** Goldeicheln, wenn alle drei geschafft sind */
export const EICHELN = { d: 1, w: 3 };
