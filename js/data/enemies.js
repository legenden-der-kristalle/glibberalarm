// Schadensarten (Bitmaske)
export const SP = 1, KN = 2, FR = 4, MA = 8, GI = 16, WU = 32, ALL = 64;
export const TYPE_NAMES = { [SP]: 'Spitz', [KN]: 'Knall', [FR]: 'Frost', [MA]: 'Magie', [GI]: 'Gift', [WU]: 'Wucht', [ALL]: 'Rein' };
// Eigenschaften (Bitmaske)
export const CAMO = 1, REGEN = 2, CRUST = 4;

// Index = Typ. kids = was herauskommt, wenn die Schicht platzt. speed in px/s
export const ENEMIES = [
  { key: 'w', name: 'Waldmeister-Glibber', r: 14, hp: 1, speed: 60, kids: [], imm: 0, col: '#66df16', dark: '#1c8a0a', desc: 'Der kleinste und langsamste. Ein Treffer genügt.' },
  { key: 'b', name: 'Blaubeer-Glibber', r: 15, hp: 1, speed: 80, kids: [0], imm: 0, col: '#1f97f7', dark: '#0a49bd', desc: 'Etwas flotter. Platzt zu Waldmeister.' },
  { key: 'k', name: 'Kirsch-Glibber', r: 16, hp: 1, speed: 102, kids: [1], imm: 0, col: '#ee2b2d', dark: '#9a0f1a', desc: 'Drei Schichten Kirschgelee.' },
  { key: 'z', name: 'Zitronen-Glibber', r: 16, hp: 1, speed: 162, kids: [2], imm: 0, col: '#fdd21a', dark: '#d57f08', desc: 'Sauer macht schnell! Flitzt an langsamen Türmen vorbei.' },
  { key: 'h', name: 'Himbeer-Glibber', r: 17, hp: 1, speed: 186, kids: [3], imm: 0, col: '#f7509f', dark: '#b51a63', desc: 'Der schnellste kleine Glibber.' },
  { key: 'l', name: 'Lakritz-Glibber', r: 14, hp: 2, speed: 108, kids: [4, 4], imm: KN, col: '#4c3f7b', dark: '#211740', desc: 'Klein und zäh. Explosionen machen ihm nichts aus. Teilt sich in zwei Himbeeren.' },
  { key: 'c', name: 'Kokos-Glibber', r: 14, hp: 2, speed: 119, kids: [4, 4], imm: FR, col: '#eff3fd', dark: '#8aa2e2', desc: 'Liebt Kälte: Frost wirkt nicht. Teilt sich in zwei Himbeeren.' },
  { key: 'a', name: 'Kandis-Glibber', r: 18, hp: 2, speed: 63, kids: [5, 5], imm: SP | GI, col: '#fca61c', dark: '#cc5206', desc: 'Harte Zuckerkruste: Spitzes und Gift prallen ab. Knall, Frost, Magie oder Wucht helfen.' },
  { key: 'm', name: 'Marmor-Glibber', r: 18, hp: 2, speed: 108, kids: [5, 6], imm: KN | FR, col: '#e4b683', dark: '#6d3821', desc: 'Weder Knall noch Frost wirken. Enthält Lakritz und Kokos.' },
  { key: 'r', name: 'Regenbogen-Glibber', r: 20, hp: 3, speed: 132, kids: [8, 8], imm: 0, col: '#f4682f', dark: '#5f3ccd', desc: 'Bunt, schnell und randvoll: Er steckt drei Treffer weg, und in ihm warten zwei Marmor-Glibber.' },
  { key: 'o', name: 'Krokant-Glibber', r: 22, hp: 15, speed: 145, kids: [9, 9], imm: 0, col: '#e2720c', dark: '#87300b', desc: 'Dicke Krokantkruste: hält 15 Treffer aus, erst dann platzen zwei Regenbögen heraus.' },
  { key: 'W', name: 'Wackelpeter', r: 42, hp: 120, speed: 53, kids: [5, 6, 5, 6], imm: 0, boss: 1, col: '#4fdc18', dark: '#127a14', desc: 'Der erste Boss. Groß, wabbelig, nicht sehr schlau.' },
  { key: 'P', name: 'Puddingbrocken', r: 50, hp: 370, speed: 49, kids: [10, 10, 10], imm: 0, boss: 1, col: '#9a4f1e', dark: '#4f2009', desc: 'Schokopudding mit Haut. Darunter lauern drei Krokant-Glibber.' },
  { key: 'G', name: 'Sahnegeist', r: 40, hp: 370, speed: 104, kids: [10, 10, 10], imm: KN, boss: 1, col: '#f4f1fb', dark: '#979adf', desc: 'Getarnt, schnell und immun gegen Knall. Braucht Tarnblick!' },
  { key: 'T', name: 'Tortengolem', r: 62, hp: 2400, speed: 28, kids: [12, 12, 12], imm: 0, boss: 2, col: '#fde3cd', dark: '#e0567f', desc: 'Wirft Sahne auf Türme und verklebt sie für kurze Zeit. Elefanten waschen sie sauber.' },
  { key: 'D', name: 'Glibberdrache', r: 74, hp: 12500, speed: 21, kids: [14, 14, 14], imm: 0, boss: 2, col: '#9a52f2', dark: '#4f1d92', desc: 'Sein Gebrüll verklebt gleich mehrere Türme und treibt alle Glibber an.' },
  { key: 'K', name: 'König Wabbel', r: 88, hp: 70000, speed: 16, kids: [15, 15, 13, 13, 13], imm: 0, boss: 2, col: '#fbc416', dark: '#c56a06', desc: 'Der Herrscher aller Glibber. Ruft Verstärkung und heilt sich, wenn man ihm Zeit lässt.' },
];
export const EI = {}; ENEMIES.forEach((e, i) => { e.i = i; EI[e.key] = i; });

// Gesamtzahl der Schichten – so viel Kuchen frisst ein durchgekommener Glibber
for (const e of ENEMIES) e.total = e.hp + e.kids.reduce((s, k) => s + ENEMIES[k].total, 0);
/** So viel muss in ein Maul passen, damit die Art ganz hineingeht, auch verkrustet. Danach richten sich alle Türme, die Glibber verschlucken */
export const PASST = {}; for (const e of ENEMIES) if (!e.boss) PASST[e.key] = e.total + (e.hp > 1 ? e.hp : 0);
// Sprudel-Glibber wachsen eine Schicht nach: Vorgänger in der Kette
export const GROW = [1, 2, 3, 4, 5, 8, 8, 8, 9, 10];
