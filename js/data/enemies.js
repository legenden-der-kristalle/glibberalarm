// Schadensarten (Bitmaske)
export const SP = 1, KN = 2, FR = 4, MA = 8, GI = 16, WU = 32, ALL = 64;
export const TYPE_NAMES = { [SP]: 'Spitz', [KN]: 'Knall', [FR]: 'Frost', [MA]: 'Magie', [GI]: 'Gift', [WU]: 'Wucht', [ALL]: 'Rein' };
// Eigenschaften (Bitmaske)
export const CAMO = 1, REGEN = 2, CRUST = 4;

// Index = Typ. kids = was herauskommt, wenn die Schicht platzt. speed in px/s
export const ENEMIES = [
  { key: 'w', name: 'Waldmeister-Glibber', r: 14, hp: 1, speed: 56, kids: [], imm: 0, col: '#66df16', dark: '#1c8a0a', desc: 'Der kleinste und langsamste. Ein Treffer genügt.' },
  { key: 'b', name: 'Blaubeer-Glibber', r: 15, hp: 1, speed: 74, kids: [0], imm: 0, col: '#1f97f7', dark: '#0a49bd', desc: 'Etwas flotter. Platzt zu Waldmeister.' },
  { key: 'k', name: 'Kirsch-Glibber', r: 16, hp: 1, speed: 94, kids: [1], imm: 0, col: '#ee2b2d', dark: '#9a0f1a', desc: 'Drei Schichten Kirschgelee.' },
  { key: 'z', name: 'Zitronen-Glibber', r: 16, hp: 1, speed: 150, kids: [2], imm: 0, col: '#fdd21a', dark: '#d57f08', desc: 'Sauer macht schnell! Flitzt an langsamen Türmen vorbei.' },
  { key: 'h', name: 'Himbeer-Glibber', r: 17, hp: 1, speed: 172, kids: [3], imm: 0, col: '#f7509f', dark: '#b51a63', desc: 'Der schnellste kleine Glibber.' },
  { key: 'l', name: 'Lakritz-Glibber', r: 14, hp: 1, speed: 100, kids: [4, 4], imm: KN, col: '#4c3f7b', dark: '#211740', desc: 'Klein und zäh. Explosionen machen ihm nichts aus. Teilt sich in zwei Himbeeren.' },
  { key: 'c', name: 'Kokos-Glibber', r: 14, hp: 1, speed: 110, kids: [4, 4], imm: FR, col: '#eff3fd', dark: '#8aa2e2', desc: 'Liebt Kälte: Frost wirkt nicht. Teilt sich in zwei Himbeeren.' },
  { key: 'a', name: 'Kandis-Glibber', r: 18, hp: 1, speed: 58, kids: [5, 5], imm: SP | GI, col: '#fca61c', dark: '#cc5206', desc: 'Harte Zuckerkruste: Spitzes und Gift prallen ab. Knall, Frost, Magie oder Wucht helfen.' },
  { key: 'm', name: 'Marmor-Glibber', r: 18, hp: 1, speed: 100, kids: [5, 6], imm: KN | FR, col: '#e4b683', dark: '#6d3821', desc: 'Weder Knall noch Frost wirken. Enthält Lakritz und Kokos.' },
  { key: 'r', name: 'Regenbogen-Glibber', r: 20, hp: 1, speed: 122, kids: [8, 8], imm: 0, col: '#f4682f', dark: '#5f3ccd', desc: 'Bunt, schnell und randvoll: zwei Marmor-Glibber stecken darin.' },
  { key: 'o', name: 'Krokant-Glibber', r: 22, hp: 10, speed: 134, kids: [9, 9], imm: 0, col: '#e2720c', dark: '#87300b', desc: 'Dicke Krokantkruste: hält 10 Treffer aus, erst dann platzen zwei Regenbögen heraus.' },
  { key: 'W', name: 'Wackelpeter', r: 42, hp: 100, speed: 50, kids: [5, 6, 5, 6], imm: 0, boss: 1, col: '#4fdc18', dark: '#127a14', desc: 'Der erste Boss. Groß, wabbelig, nicht sehr schlau.' },
  { key: 'P', name: 'Puddingbrocken', r: 50, hp: 280, speed: 46, kids: [10, 10, 10], imm: 0, boss: 1, col: '#9a4f1e', dark: '#4f2009', desc: 'Schokopudding mit Haut. Darunter lauern drei Krokant-Glibber.' },
  { key: 'G', name: 'Sahnegeist', r: 40, hp: 280, speed: 98, kids: [10, 10, 10], imm: KN, boss: 1, col: '#f4f1fb', dark: '#979adf', desc: 'Getarnt, schnell und immun gegen Knall. Braucht Tarnblick!' },
  { key: 'T', name: 'Tortengolem', r: 62, hp: 1600, speed: 26, kids: [12, 12, 12], imm: 0, boss: 2, col: '#fde3cd', dark: '#e0567f', desc: 'Wirft Sahne auf Türme und verklebt sie für kurze Zeit.' },
  { key: 'D', name: 'Glibberdrache', r: 74, hp: 8000, speed: 20, kids: [14, 14, 14], imm: 0, boss: 2, col: '#9a52f2', dark: '#4f1d92', desc: 'Sein Gebrüll verklebt gleich mehrere Türme und treibt alle Glibber an.' },
  { key: 'K', name: 'König Wabbel', r: 88, hp: 45000, speed: 15, kids: [15, 15, 13, 13, 13], imm: 0, boss: 2, col: '#fbc416', dark: '#c56a06', desc: 'Der Herrscher aller Glibber. Ruft Verstärkung und heilt sich, wenn man ihm Zeit lässt.' },
];
export const EI = {}; ENEMIES.forEach((e, i) => { e.i = i; EI[e.key] = i; });

// Gesamtzahl der Schichten – so viel Kuchen frisst ein durchgekommener Glibber
for (const e of ENEMIES) e.total = e.hp + e.kids.reduce((s, k) => s + ENEMIES[k].total, 0);
// Sprudel-Glibber wachsen eine Schicht nach: Vorgänger in der Kette
export const GROW = [1, 2, 3, 4, 5, 8, 8, 8, 9, 10];
