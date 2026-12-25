// Spielfeld: 1280 × 720. paths = Wege (Start außerhalb oder am Glibberloch, Ende am Picknick).
// block = Hindernisse: ['water'|'rock'|'tree'|'lava'|'log', x, y, rx, ry?]
export const W = 1280, H = 720, PATH_R = 27;

export const MAPS = {
  wiese: {
    name: 'Waldwiese', level: 'Anfänger', rank: 1, theme: 'wiese',
    desc: 'Lange, gemütliche Kurven. Ideal zum Kennenlernen.',
    paths: [[[-50, 190], [150, 185], [320, 110], [500, 150], [560, 290], [430, 390], [250, 400], [150, 510], [260, 625], [480, 625], [650, 540], [740, 390], [700, 220], [800, 95], [980, 105], [1080, 220], [1010, 360], [900, 450], [930, 590], [1080, 620], [1170, 540]]],
    block: [['tree', 330, 250, 34], ['tree', 80, 330, 38], ['rock', 580, 60, 30], ['water', 860, 240, 62, 44], ['tree', 1200, 120, 40], ['rock', 1190, 330, 26], ['tree', 400, 510, 32], ['tree', 60, 660, 36], ['log', 1235, 650, 26]],
  },
  teich: {
    name: 'Seerosenteich', level: 'Anfänger', rank: 1, theme: 'teich',
    desc: 'Der Weg umrundet den großen Teich. Biber und Enten dürfen ins Wasser.',
    paths: [[[-50, 110], [140, 105], [380, 80], [640, 75], [900, 85], [1100, 170], [1185, 340], [1110, 520], [900, 630], [640, 650], [370, 630], [170, 520], [110, 370], [200, 250], [360, 215], [500, 290], [520, 400]]],
    block: [['water', 790, 360, 225, 165], ['tree', 60, 230, 32], ['tree', 40, 640, 40], ['rock', 1230, 90, 34], ['tree', 1230, 640, 40], ['rock', 300, 420, 30]],
  },
  herbst: {
    name: 'Herbstschnecke', level: 'Anfänger', rank: 3, theme: 'herbst',
    desc: 'Ein Weg wie ein Schneckenhaus: In der Mitte trefft ihr alles gleich mehrmals.',
    paths: [[[1330, 640], [1130, 640], [800, 655], [420, 650], [150, 590], [90, 380], [150, 170], [380, 80], [700, 70], [1000, 90], [1150, 220], [1140, 420], [990, 530], [700, 540], [420, 520], [270, 400], [330, 240], [520, 185], [760, 190], [900, 280], [860, 390], [680, 410], [600, 340]]],
    block: [['tree', 40, 60, 42], ['tree', 1235, 90, 38], ['rock', 440, 340, 28], ['tree', 1010, 320, 34], ['tree', 30, 690, 36], ['log', 1240, 540, 26]],
  },
  kuerbis: {
    name: 'Kürbisacker', level: 'Fortgeschritten', rank: 5, theme: 'kuerbis',
    desc: 'Im Zickzack durch die Felder. Eine große Kreuzung lädt zum Aufstellen ein.',
    paths: [[[-50, 610], [170, 600], [330, 480], [400, 290], [490, 130], [650, 110], [740, 240], [700, 420], [760, 590], [930, 630], [1070, 530], [1050, 390], [900, 330], [640, 320], [420, 380], [200, 350], [120, 220], [180, 95], [320, 70]]],
    block: [['rock', 560, 230, 30], ['tree', 60, 430, 36], ['water', 560, 520, 74, 50], ['tree', 910, 180, 40], ['tree', 1190, 140, 44], ['rock', 1200, 420, 34], ['tree', 1190, 660, 38], ['log', 890, 470, 28]],
  },
  strand: {
    name: 'Muschelstrand', level: 'Fortgeschritten', rank: 7, theme: 'strand',
    desc: 'Schmaler Strand, viel Meer. Gute Plätze sind rar.',
    paths: [[[420, -50], [410, 90], [250, 170], [110, 280], [170, 420], [360, 430], [520, 330], [640, 190], [830, 130], [990, 210], [960, 370], [790, 440], [720, 560], [840, 640], [1060, 600], [1180, 470]]],
    block: [['water', 300, 640, 330, 100], ['water', 1190, 60, 170, 130], ['rock', 560, 510, 30], ['tree', 90, 90, 44], ['tree', 660, 60, 34], ['rock', 820, 280, 34], ['tree', 1230, 300, 34], ['rock', 340, 300, 26]],
  },
  schnee: {
    name: 'Schneegipfel', level: 'Schwierig', rank: 9, theme: 'schnee',
    desc: 'Zwei Pfade vereinen sich erst spät. Verteilt eure Türme gut!',
    paths: [
      [[-50, 90], [130, 95], [300, 130], [320, 260], [170, 340], [110, 450], [230, 540], [420, 500], [540, 390], [690, 350], [850, 380], [960, 480], [900, 600], [740, 640], [560, 610]],
      [[1330, 90], [1130, 80], [930, 85], [780, 150], [850, 250], [1040, 240], [1170, 330], [1150, 480], [1060, 560], [960, 480], [850, 380], [690, 350], [540, 390], [450, 480], [440, 600], [560, 610]],
    ],
    block: [['tree', 60, 230, 40], ['water', 240, 440, 66, 38], ['tree', 460, 80, 40], ['water', 560, 220, 96, 60], ['tree', 1235, 210, 40], ['rock', 1010, 370, 34], ['tree', 1200, 640, 42], ['tree', 60, 650, 44], ['rock', 260, 650, 34], ['rock', 760, 490, 34]],
  },
  grotte: {
    name: 'Pilzgrotte', level: 'Schwierig', rank: 11, theme: 'grotte',
    desc: 'Zwei getrennte Wege im Schein der Leuchtpilze. Perfekt, um sich zu zweit aufzuteilen.',
    paths: [
      [[-50, 90], [120, 85], [230, 170], [170, 280], [280, 340], [420, 270], [410, 130], [540, 65], [690, 110], [700, 240], [820, 320], [960, 250], [930, 110], [1060, 60], [1190, 140], [1200, 280], [1130, 365]],
      [[-50, 630], [120, 635], [240, 560], [180, 450], [310, 400], [450, 470], [420, 600], [550, 660], [700, 610], [690, 480], [810, 410], [950, 490], [930, 620], [1060, 665], [1190, 590], [1200, 450], [1130, 365]],
    ],
    block: [['water', 570, 365, 86, 58], ['rock', 320, 60, 34], ['rock', 320, 665, 32], ['tree', 1075, 160, 32], ['tree', 1075, 565, 32], ['rock', 60, 365, 40], ['tree', 60, 240, 32], ['tree', 60, 500, 32], ['rock', 810, 200, 28], ['rock', 815, 530, 28], ['tree', 570, 190, 30], ['tree', 565, 545, 30]],
  },
  vulkan: {
    name: 'Zuckervulkan', level: 'Experte', rank: 13, theme: 'vulkan',
    desc: 'Kurzer Weg, wenig Platz, überall Lava. Nur für eingespielte Teams.',
    paths: [[[640, -50], [630, 90], [470, 190], [300, 240], [210, 380], [330, 510], [540, 500], [660, 380], [830, 300], [1010, 360], [1060, 510], [950, 620]]],
    block: [['lava', 640, 230, 78, 44], ['lava', 860, 480, 110, 70], ['rock', 130, 170, 50], ['lava', 110, 600, 130, 80], ['rock', 440, 340, 40], ['lava', 1130, 150, 150, 90], ['rock', 700, 600, 38], ['rock', 1210, 420, 40], ['rock', 360, 90, 32]],
  },
};
export const MAP_ORDER = Object.keys(MAPS);
