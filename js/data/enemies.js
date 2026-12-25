// Schadensarten (Bitmaske)
export const SP = 1, KN = 2, FR = 4, MA = 8, GI = 16, WU = 32, ALL = 64;
export const TYPE_NAMES = { [SP]: 'Spitz', [KN]: 'Knall', [FR]: 'Frost', [MA]: 'Magie', [GI]: 'Gift', [WU]: 'Wucht', [ALL]: 'Rein' };
// Eigenschaften (Bitmaske)
export const CAMO = 1, REGEN = 2, CRUST = 4;

// Index = Typ. kids = was herauskommt, wenn die Schicht platzt. speed in px/s
export const ENEMIES = [
  { key: 'w', name: 'Waldmeister-Glibber', r: 14, hp: 1, speed: 56, kids: [], imm: 0, col: '#5fd34a', dark: '#2f8f2a', desc: 'Der kleinste und langsamste. Ein Treffer genügt.' },
  { key: 'b', name: 'Blaubeer-Glibber', r: 15, hp: 1, speed: 74, kids: [0], imm: 0, col: '#4aa3ff', dark: '#1f62c9', desc: 'Etwas flotter. Platzt zu Waldmeister.' },
  { key: 'k', name: 'Kirsch-Glibber', r: 16, hp: 1, speed: 94, kids: [1], imm: 0, col: '#ff5050', dark: '#b81f2e', desc: 'Drei Schichten Kirschgelee.' },
  { key: 'z', name: 'Zitronen-Glibber', r: 16, hp: 1, speed: 150, kids: [2], imm: 0, col: '#ffdf3a', dark: '#c98f0c', desc: 'Sauer macht schnell! Flitzt an langsamen Türmen vorbei.' },
  { key: 'h', name: 'Himbeer-Glibber', r: 17, hp: 1, speed: 172, kids: [3], imm: 0, col: '#ff7fc8', dark: '#c93a8c', desc: 'Der schnellste kleine Glibber.' },
  { key: 'l', name: 'Lakritz-Glibber', r: 14, hp: 1, speed: 100, kids: [4, 4], imm: KN, col: '#4a4458', dark: '#1d1928', desc: 'Klein und zäh. Explosionen machen ihm nichts aus. Teilt sich in zwei Himbeeren.' },
  { key: 'c', name: 'Kokos-Glibber', r: 14, hp: 1, speed: 110, kids: [4, 4], imm: FR, col: '#fbfbff', dark: '#a9b4d0', desc: 'Liebt Kälte: Frost wirkt nicht. Teilt sich in zwei Himbeeren.' },
  { key: 'a', name: 'Kandis-Glibber', r: 18, hp: 1, speed: 58, kids: [5, 5], imm: SP | GI, col: '#e8a44a', dark: '#9a5a16', desc: 'Harte Zuckerkruste: Spitzes und Gift prallen ab. Knall, Frost, Magie oder Wucht helfen.' },
  { key: 'm', name: 'Marmor-Glibber', r: 18, hp: 1, speed: 100, kids: [5, 6], imm: KN | FR, col: '#cbb7a6', dark: '#5a4238', desc: 'Weder Knall noch Frost wirken. Enthält Lakritz und Kokos.' },
  { key: 'r', name: 'Regenbogen-Glibber', r: 20, hp: 1, speed: 122, kids: [8, 8], imm: 0, col: '#ff8a5a', dark: '#8b46b8', desc: 'Bunt, schnell und randvoll: zwei Marmor-Glibber stecken darin.' },
  { key: 'o', name: 'Krokant-Glibber', r: 22, hp: 10, speed: 134, kids: [9, 9], imm: 0, col: '#c9803a', dark: '#6b3a12', desc: 'Dicke Krokantkruste: hält 10 Treffer aus, erst dann platzen zwei Regenbögen heraus.' },
  { key: 'W', name: 'Wackelpeter', r: 42, hp: 100, speed: 50, kids: [5, 6, 5, 6], imm: 0, boss: 1, col: '#59d86a', dark: '#1f7f3a', desc: 'Der erste Boss. Groß, wabbelig, nicht sehr schlau.' },
  { key: 'P', name: 'Puddingbrocken', r: 50, hp: 280, speed: 46, kids: [10, 10, 10], imm: 0, boss: 1, col: '#a8683c', dark: '#5b2f16', desc: 'Schokopudding mit Haut. Darunter lauern drei Krokant-Glibber.' },
  { key: 'G', name: 'Sahnegeist', r: 40, hp: 280, speed: 98, kids: [10, 10, 10], imm: KN, boss: 1, col: '#f3f0ff', dark: '#8f86c9', desc: 'Getarnt, schnell und immun gegen Knall. Braucht Tarnblick!' },
  { key: 'T', name: 'Tortengolem', r: 62, hp: 1600, speed: 26, kids: [12, 12, 12], imm: 0, boss: 2, col: '#ffb3c7', dark: '#b4476e', desc: 'Wirft Sahne auf Türme und verklebt sie für kurze Zeit.' },
  { key: 'D', name: 'Glibberdrache', r: 74, hp: 8000, speed: 20, kids: [14, 14, 14], imm: 0, boss: 2, col: '#9b6bff', dark: '#4b25a8', desc: 'Sein Gebrüll verklebt gleich mehrere Türme und treibt alle Glibber an.' },
  { key: 'K', name: 'König Wabbel', r: 88, hp: 45000, speed: 15, kids: [15, 15, 13, 13, 13], imm: 0, boss: 2, col: '#ffcf3f', dark: '#a86a00', desc: 'Der Herrscher aller Glibber. Ruft Verstärkung und heilt sich, wenn man ihm Zeit lässt.' },
];
export const EI = {}; ENEMIES.forEach((e, i) => { e.i = i; EI[e.key] = i; });

// Gesamtzahl der Schichten – so viel Kuchen frisst ein durchgekommener Glibber
for (const e of ENEMIES) e.total = e.hp + e.kids.reduce((s, k) => s + ENEMIES[k].total, 0);
// Sprudel-Glibber wachsen eine Schicht nach: Vorgänger in der Kette
export const GROW = [1, 2, 3, 4, 5, 8, 8, 8, 9, 10];
