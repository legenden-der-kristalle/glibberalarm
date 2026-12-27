// Missionen: drei für jeden Tag und drei für jede Woche.
// z = [Ziel für den Tag, Ziel für die Woche], x = braucht dazu einen Turm oder eine Karte, ab = erst ab diesem Rang
import { TOWERS } from './towers.js';
import { MAPS } from './maps.js';

const N = n => n.toLocaleString('de-DE'), T = x => TOWERS[x].name, K = x => '„' + MAPS[x].name + '“';
export const MISSIONEN = {
  pop: { n: 'Großputz', i: 'g:0', z: [800, 9000], t: z => `Bringe ${N(z)} Glibber zum Platzen.` },
  run: { n: 'Wachdienst', i: 'i:clock', z: [18, 140], t: z => `Überstehe ${z} Runden. Zu zweit zählt jede doppelt.` },
  san: { n: 'Kein Krümel', i: 'i:cake', z: [12, 90], t: z => `Überstehe ${z} Runden, ohne ein Kuchenstück zu verlieren.` },
  up: { n: 'Baustelle', i: 'i:leaf', z: [25, 240], t: z => `Kaufe ${z} Ausbauten.` },
  art: { n: 'Bunte Truppe', i: 'h:chamaeleon', z: [6, 14], t: z => `Stelle ${z} verschiedene Turmarten auf.` },
  bau: { n: 'Aufstellung', x: 'turm', z: [5, 30], t: (z, x) => `Stelle ${z}-mal ${T(x)} auf.` },
  sch: { n: 'Hauptrolle', x: 'turm', z: [600, 8000], t: (z, x) => `${T(x)} macht ${N(z)} Schaden.` },
  kar: { n: 'Ausflug', x: 'karte', z: [15, 0], t: (z, x) => `Überstehe ${z} Runden auf der Karte ${K(x)}.` },
  max: { n: 'Hoch hinaus', i: 'i:cup', z: [2, 16], t: z => `Baue ${z} Türme bis zur Stufe 4 aus.` },
  mix: { n: 'Kesselzeit', i: 'i:fuse', z: [2, 15], t: z => `Mische ${z} Türme.` },
  abi: { n: 'Großer Auftritt', i: 'i:bolt', z: [6, 60], ab: 3, t: z => `Setze ${z} Fähigkeiten ein.` },
  rx: { n: 'Chemiestunde', i: 'b:tropfen', z: [30, 300], ab: 6, t: z => `Löse ${z} Reaktionen aus.` },
  bos: { n: 'Bossalarm', i: 'g:11', z: [1, 10], t: z => (z === 1 ? 'Besiege einen Boss.' : `Besiege ${z} Bosse.`) },
  // nur für die Woche
  sie: { n: 'Kuchenretter', i: 'i:star', z: [0, 2], t: z => `Gewinne ${z} Spiele.` },
  kwi: { n: 'Heimspiel', x: 'karte', z: [0, 1], t: (z, x) => `Gewinne ein Spiel auf der Karte ${K(x)}.` },
  dop: { n: 'Dreierlei', i: 'f:hase.hirsch+ente', z: [0, 4], ab: 4, t: z => `Mische ${z} Türme ein zweites Mal.` },
  kla: { n: 'Klassenziel', i: 'i:hut', z: [0, 3], t: z => `Bring deine Türme in der Turmschule zusammen ${z} Klassen weiter.` },
  tag: { n: 'Dranbleiben', i: 'i:mission', z: [0, 8], t: z => `Schaffe ${z} Tagesmissionen.` },
};
/** Aus jeder Gruppe kommt eine Mission: etwas Allgemeines, etwas mit einem bestimmten Turm oder Ort, etwas Besonderes */
export const GRUPPEN = {
  d: [['pop', 'run', 'san', 'up', 'art'], ['bau', 'sch', 'kar'], ['max', 'mix', 'abi', 'rx', 'bos']],
  w: [['run', 'pop', 'san', 'art', 'up'], ['kwi', 'sch', 'sie', 'bau', 'tag'], ['max', 'dop', 'abi', 'kla', 'rx', 'mix', 'bos']],
};
/** Türme, die eher helfen als selbst Schaden zu machen: für „Hauptrolle“ ungeeignet */
export const HELFER = ['baer', 'hase', 'dachs', 'bienen', 'pilz', 'faultier', 'spinne', 'chamaeleon', 'elster', 'lama', 'kroete'];
/** Goldeicheln, wenn alle drei geschafft sind */
export const EICHELN = { d: 1, w: 3 };
