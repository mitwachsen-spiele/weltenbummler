// Karte oben rechts: zeigt mehr als das Bild, genordet wie die Kamera (oben = vom Betrachter weg).
// Erkundete Felder in ihren Farben, Unerkundetes als Nebel, die Figur als Punkt, das Bett als Häuschen.
// Liegt das Bett außerhalb der Karte, zeigt ein Pfeil am Kartenrand den Weg nach Hause; solange der verlaufene Pinguin
// die Figur führt, zeigt er stattdessen zu seinem Tor. In der Lava-Welt zeigt sie die ganze Welt fest (die Figur wandert
// darauf) und den Heimweg zu Fuß als Punkte (mitwachsen-map-frame.ts, #125 Aufgabe 2).

import { THEME_COLORS } from '../../data/games/mitwachsen';
import type { State } from './mitwachsen-state';
import type { Cell, World } from './mitwachsen-world';
import type { Deco } from './mitwachsen-cell';
import { homeAt } from './mitwachsen-home';
import { portalColor } from './mitwachsen-portal';
import { awakeLook, standing } from './mitwachsen-abbau';
import { guideGate } from './mitwachsen-guide';
import { heraldOf } from './mitwachsen-herald';
import { isRing } from './mitwachsen-rim';
import { RIM_COLORS } from './mitwachsen-rim-look';
import { BANK_MAP, BASALT, CRUST, OCHRE, trailOf } from './mitwachsen-ground-2d';
import type { MapFrame } from './mitwachsen-map-frame';
import type { Point } from '../../data/games/mitwachsen';

export const MAP_RADIUS = 28; // Felder vom Mittelpunkt bis zum Rand

/**
 * Wohin der Pfeil der Karte zeigt: zum Tor, solange der Pinguin führt; zu Tok, solange er wach wartet und die Figur auf
 * der Lichtung steht (in einer anderen Gegend bleibt es beim Weg nach Hause); sonst zum Bett der Gegend der Figur
 */
export function arrowTo(state: State, world: World): readonly [number, number] {
  const { x, y } = state.player;
  const gate = [...world.gates.values()].find((g) => g.id === guideGate(state));
  if (gate) return gate.mid;
  const herald = heraldOf(state);
  if (herald && !herald.nap && world.realm(x, y) === 'lichtung') return [herald.x, herald.y];
  return homeAt(world, x, y).bed;
}

const COLORS = {
  fog: '#e4edf3',
  water: '#5aa6e8',
  sand: '#e3cf95',
  path: '#c9a46e',
  stone: '#8f949b',
  grass: ['#6dbd47', '#7fca57', '#93d66a', '#a6e07e'], // je Höhe etwas heller
  tree: '#2f7e2e',
  bush: '#3f9a3c',
  gate: '#7a5432',
  ink: '#1d2838',
  player: '#ffffff',
  home: '#f3ead6',
  roof: '#c0453a',
  socket: '#a8adb3', // schlafende Portal-Plattform
};

/** Böden der Welten hinter den Toren */
const WORLD_GROUND: Partial<Record<Cell['ground'], string>> = {
  snow: '#f4f8fb',
  ice: '#bfe6f5',
  basalt: BASALT.top, // dunkler Basalt (Lava-Welt und Lava-Gegend, seit #137)
  lava: '#fa7a24', // Orangerot wie der mittlere Ring der Block-Lava (#137 Aufgabe 3)
  cave: '#3c3f47',
  cloud: '#ffffff',
  sky: '#c9e6f7',
  rainbow: '#f6d9e6', // Regenbogenbrücke der Wolkenwelt
  moss: '#8a76cc',
  ochre: OCHRE.top, // Dampftal der Lava-Welt
  grotto: '#d6d2e6',
};

/** Aus Holz wie ein Zauntor: Tor, Tröge, Fischkiste */
const BOARDS: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>([
  'gate',
  'trough',
  'watertrough',
  'fishcrate',
  'oasentrog', // Futtertrog und Wasserbecken der Oase (#217 Aufgabe 3) wie die Tröge der Lichtung
  'oasenbecken',
  'treibholztrog', // Tröge aus Treibholz am Pfahlhaus der Wasserwelt (#235 W4)
  'treibholzwanne',
  'huttrog', // Futtertrog und Wasserschale aus hohlen Pilzhüten am Pilzbett (#298 PZ3)
  'hutschale',
]);

/**
 * Eigene Farbe eines Felds einer Welt (`color`), sonst undefined: Eiskristall, Eisfall, Eisberg und Scholle der Eis-Welt
 * (Schneewehen zeigt die Karte als Schnee)
 */
const tinted = (c: Cell): string | undefined => (c.biome === 'eis' && c.color) || undefined;

/** Innerste Reihe eines Rands auf der Karte: Hecke der Lichtung, Tiefeis der Eis-Welt, Tiefstein der Grotte */
const rimColor = (c: Cell) =>
  c.biome === 'hoehle' ? RIM_COLORS.map.cave : c.biome ? RIM_COLORS.map.ice : RIM_COLORS.map.hedge;

/**
 * Eigene Farbe eines Felds der Lava-Welt: Krustensaum, Rundweg, Dampfbank am Rand (der Ringweg der Wald-Welt in Laub und
 * Sand, `trailOf`); sonst undefined
 */
const lavaColor = (c: Cell): string | undefined =>
  c.crust ? CRUST.top : c.trail ? trailOf(c).top : c.deco === 'dampfbank' ? BANK_MAP : undefined;

/**
 * Farben der Wald-Welt auf der Karte (#147): das Tannendickicht am Rand dunkelgrün wie seine Dachplatte (`WALD_COLORS.roof`),
 * Stamm und Wurzeln des Riesenbaums und die Rinde des hohlen Baumfußes in Rinde (`WALD_COLORS.bark`, oben). So sieht der
 * Rand nie wie Boden aus (wie bei der Lava-Welt, #125). Die Werte stehen hier, weil der Kern die Daten des Pakets nicht
 * lädt (worlds/wald/mitwachsen-wald.test.ts hält sie gleich)
 */
export const WALD_MAP = { thicket: '#22451f', bark: '#7d5836' } as const;
const WALD_DECO: Partial<Record<Deco, string>> = {
  dickicht: WALD_MAP.thicket,
  riesenstamm: WALD_MAP.bark,
  wurzel: WALD_MAP.bark,
  baumfuss: WALD_MAP.bark,
  rindenstapel: WALD_MAP.bark, // Stapel Rindenschiffchen und Pfosten der Klanghölzer (#147 Aufgabe 5, fest)
  klangpfosten: WALD_MAP.bark,
  gondelmast: WALD_MAP.bark, // Masten des Seils der Eichelgondel (#168 Aufgabe C2, fest)
  baumrutsche: WALD_MAP.bark, // Startbrett und Rinne der Baumrutsche (#168 Aufgabe C4, fest)
};

/**
 * Farben der Wüstenwelt auf der Karte (#217 Aufgabe 2): Sandberge am Rand im dunklen Ton ihres Saums am Fuß
 * (`SAND_COLORS.bergFuss`; der helle Hang wäre klein kaum vom Sand zu unterscheiden), Pyramide und Sandsteinfelsen in Sandstein, die Plätze der Feuerschalen in Stein. So sieht der Rand
 * nie wie Boden aus. Die Werte stehen hier, weil der Kern die Daten des Pakets nicht lädt (worlds/sand/mitwachsen-sand.test.ts
 * hält sie gleich)
 */
export const SAND_MAP = {
  berg: '#7a4d27',
  pyramid: '#b98a52',
  bowl: '#7a6a5c',
  rock: '#a8714a',
  zelt: '#e39a64', // Zeltstange mit Kissen in der Oase (#217 Aufgabe 3): Apricot wie die Bahnen des Zelts
  palm: '#4f8f3a', // Dattelpalmen und Kaktusfeigen der Oase: Grün wie ihre Wedel
  well: '#b8a68a', // Schöpfrad-Brunnen: heller Sandstein
  ton: '#c99a62', // Orte, die antworten (#217 Aufgabe 5): Klangkrüge und Sandburg in Ton und feuchtem Sand
  bau: '#b98d58', // Erdmännchenbau: dunklerer Sand
  rutsche: '#d2b574', // Dünenrutsche (#217 Aufgabe 6): Startplatz und Rinne im Ton ihrer Sandwälle, etwas tiefer als der Sand
  plate: '#ffd45a', // goldene Pyramidenplatte (#217 Aufgabe 11c): Gold heißt Aktion
} as const;
const SAND_DECO: Partial<Record<Deco, string>> = {
  sandberg: SAND_MAP.berg,
  pyramide: SAND_MAP.pyramid,
  feuerschale: SAND_MAP.bowl,
  sandfels: SAND_MAP.rock,
  zelt: SAND_MAP.zelt,
  dattelpalme: SAND_MAP.palm,
  kaktusfeige: SAND_MAP.palm,
  brunnen: SAND_MAP.well,
  klangkrug: SAND_MAP.ton,
  sandburg: SAND_MAP.ton,
  gartenkaktus: SAND_MAP.palm,
  erdbau: SAND_MAP.bau,
  duenenrutsche: SAND_MAP.rutsche,
  duenenstufe: SAND_MAP.well, // Treppe aus Sandsteinplatten: heller Sandstein wie der Brunnen
  // Pyramidenplatte und Eingang (#217 Aufgabe 11c): Stufen wie der Brunnen, Platte in Gold (Aktion), Sockel wie die Pyramide
  pyramidentreppe: SAND_MAP.well,
  pyramidenplatte: SAND_MAP.plate,
  katzensockel: SAND_MAP.pyramid,
};

/**
 * Farben der Wasserwelt auf der Karte (#235 W1): das Riff am Rand seit W2 im Ton seines nassen Fußes
 * (`WASSER_COLORS.riffNass`, oben; klein wäre der helle Fels vom Sand kaum zu unterscheiden), Stege und Brücke in Planken, der Sockel des Leuchtturms in Weiß; seit W4 das Pfahlhaus mit
 * seinem Boden in Planken und seiner Rückwand in Schilf, die Kokospalmen grün wie ihre Wedel (Seegras zeigt die Karte als
 * Wasser); seit W7 die Muschelrutsche. Die Werte stehen hier, weil der Kern die Daten des Pakets nicht lädt (worlds/wasser/mitwachsen-wasser.test.ts
 * hält sie gleich)
 */
export const WASSER_MAP = {
  riff: '#253033',
  planks: '#c08a55',
  tower: '#f2efe8',
  schilf: '#cdbb8a',
  palm: '#4f9a4a',
  rutsche: '#f4bccb',
  fels: '#c2bcae',
  stufe: '#857c70',
  becken: '#a9e9ea',
} as const;
const WASSER_DECO: Partial<Record<Deco, string>> = {
  riff: WASSER_MAP.riff,
  steg: WASSER_MAP.planks,
  planke: WASSER_MAP.planks,
  leuchtturm: WASSER_MAP.tower,
  pfahlhaus: WASSER_MAP.schilf,
  diele: WASSER_MAP.planks,
  kokospalme: WASSER_MAP.palm,
  // Muschelrutsche (W7): Rinne und Startplatz rosa wie die Muschelplatten, der Fels warmgrau, die Treppe dunkel, das
  // Planschbecken hell türkis (oben gleich `MUSCHEL_COLORS`)
  muschelrutsche: WASSER_MAP.rutsche,
  rutschfels: WASSER_MAP.fels,
  felsstufe: WASSER_MAP.stufe,
  planschbecken: WASSER_MAP.becken,
  moewenfels: WASSER_MAP.fels, // Möwenfelsen im See (W8): warmgrau wie der Rutschfelsen
  flachwasser: WASSER_MAP.becken, // Gezeitenbecken und Lagune (W6): flaches Wasser wie das Planschbecken
};

/**
 * Farben des Pilzwalds auf der Karte (#298 PZ1): der Pilzwall am Rand seit PZ2 im dunklen Lila seiner Moosbank (klein
 * wären die bunten Hüte vom Moos kaum als Rand zu lesen; 3 : 1 gegen das Moos), bis PZ5 der Stiel des Weltenpilzes hell,
 * seit PZ5 sein Hut in hellem Lila wie oben (gleich `PILZE_COLORS.bank`, `.stem` und `.weltenpilz.hut`); seit PZ3 der Stiel des Schirmpilzes am Pilzbett cremeweiß wie sein Hut
 * (`PILZE_COLORS.schirm.hut`) und die Erdbeerbüsche waldgrün wie ihre Blätter (`ERDBEER_FRUIT.blatt`); seit PZ4 die Stiele
 * der Riesenpilze hell wie der Stiel des Weltenpilzes (die kleinen Pilze bleiben Moos); seit PZ8 die Hutrutsche orange und ihr Moospolster hell (`PILZE_COLORS.rutsche`), seit PZ9 das Karussell orange wie sein Hut, seit #352 F6 der große Pustepilz des Schirmchenflugs cremeweiß. Die Werte stehen
 * hier, weil der Kern die Daten des Pakets nicht lädt (worlds/pilze/mitwachsen-pilze.test.ts hält sie gleich)
 */
export const PILZE_MAP = {
  wall: '#241a38',
  stem: '#f3efe6',
  hut: '#c4b3ee',
  schirm: '#f6f0e4',
  busch: '#4f9a48',
  huepfhut: '#d4434a',
  puste: '#f7f4ee',
  glocke: '#ec8a4c',
  stein: '#a3a0ad',
  rutsche: '#ec8a4c',
  polster: '#b9a4e6',
  karussell: '#ec8a4c',
  schirmchen: '#f7f4ee',
} as const;
const PILZE_DECO: Partial<Record<Deco, string>> = {
  pilzwall: PILZE_MAP.wall,
  weltenpilz: PILZE_MAP.hut,
  schirmpilz: PILZE_MAP.schirm,
  erdbeerbusch: PILZE_MAP.busch,
  riesenpilz: PILZE_MAP.stem,
  // Orte, die antworten (PZ7): Hüpfhüte rot wie ihr Hut, Pustepilze cremeweiß, Glockenpilze orange, der Krötenstein grau
  huepfhut: PILZE_MAP.huepfhut,
  pustepilz: PILZE_MAP.puste,
  glockenpilz: PILZE_MAP.glocke,
  kroetenstein: PILZE_MAP.stein,
  // Hutrutsche (PZ8): die Rinne orange wie ihre Platten, das Moospolster hell (oben gleich `PILZE_COLORS.rutsche`)
  hutrutsche: PILZE_MAP.rutsche,
  moospolster: PILZE_MAP.polster,
  // Pilzkarussell (PZ9): orange wie sein Hut (oben gleich `PILZE_COLORS.karussell.hut`)
  karussell: PILZE_MAP.karussell,
  // Schirmchenflug (#352 F6): der große Pustepilz cremeweiß wie die kleinen (oben gleich `PILZE_COLORS.orte.puste`)
  schirmchenpilz: PILZE_MAP.schirmchen,
};

/** Eigene Farbe eines Felds der Lava-, Wald-, Wüsten-, Wasserwelt oder des Pilzwalds (Saum, Weg und Rand; Riesenbaum, Baumfuß, Pyramide, Stege, Weltenpilz); sonst undefined */
const worldColor = (c: Cell): string | undefined =>
  lavaColor(c) ??
  (c.deco ? (WALD_DECO[c.deco] ?? SAND_DECO[c.deco] ?? WASSER_DECO[c.deco] ?? PILZE_DECO[c.deco]) : undefined);

/** Farbe eines Felds auf der Karte (auch für Dinge, deren Zeichnung noch lädt: mitwachsen-view.ts) */
export function mapColor(c: Cell): string {
  if (c.gate) return THEME_COLORS[c.gate].side;
  if (c.deco === 'gatetower') return THEME_COLORS[c.part!.id].side;
  if (BOARDS.has(c.deco)) return COLORS.gate;
  const own = tinted(c);
  if (own) return own;
  if (c.rim) return rimColor(c);
  const world = worldColor(c);
  if (world) return world;
  if (WORLD_GROUND[c.ground]) return WORLD_GROUND[c.ground]!;
  if (c.ground === 'water') return COLORS.water;
  if (c.deco === 'tree') return COLORS.tree;
  if (c.deco === 'bush' || c.deco === 'hedge') return COLORS.bush;
  if (isRing(c)) return RIM_COLORS.map.rock;
  if (c.ground === 'stone' || c.deco === 'rock' || c.deco === 'boulder') return COLORS.stone;
  if (c.ground === 'sand') return COLORS.sand;
  if (c.ground === 'path') return COLORS.path;
  return COLORS.grass[Math.max(0, Math.min(COLORS.grass.length - 1, c.h - 1))] ?? COLORS.water;
}

/** Ein Feld auf der Karte ab `at` (Pixel), `cell` breit */
function mapCell(
  ctx: CanvasRenderingContext2D,
  world: World,
  x: number,
  y: number,
  at: readonly [number, number],
  cell: number,
) {
  const s = Math.ceil(cell);
  ctx.fillStyle = mapColor(world.cell(x, y));
  ctx.fillRect(at[0], at[1], s, s);
}

/** Heimweg zu Fuß (Lava-Welt) ab `o` (Pixel des Felds 0, 0): jedes zweite Feld ein kleiner heller Punkt mit dunklem Rand */
function drawWay(
  ctx: CanvasRenderingContext2D,
  way: readonly Point[],
  [ox, oy]: readonly [number, number],
  cell: number,
) {
  const dot = Math.max(1.5, cell * 0.6);
  way.forEach(([wx, wy], i) => {
    if (i % 2) return;
    const [px, py] = [ox + (wx + 0.5) * cell, oy + (wy + 0.5) * cell];
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(px - dot / 2 - 0.5, py - dot / 2 - 0.5, dot + 1, dot + 1);
    ctx.fillStyle = COLORS.home;
    ctx.fillRect(px - dot / 2, py - dot / 2, dot, dot);
  });
}

/** Kleine Raute mit dunklem Rand: das Zeichen einer gefundenen Sehenswürdigkeit */
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, color: string) {
  const r = Math.max(2.5, cell * 0.9);
  for (const [grow, fill] of [
    [1.5, COLORS.ink],
    [0, color],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y - r - grow);
    ctx.lineTo(x + r + grow, y);
    ctx.lineTo(x, y + r + grow);
    ctx.lineTo(x - r - grow, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

/**
 * Karte zeichnen. `explored(x, y)` sagt, ob ein Feld schon erkundet ist (ohne Nebel: immer true).
 * `cx, cy` ist die gleitende Figur in Feldern, sonst auch die Mitte der Karte; mit `frame` (eine ganze Welt,
 * `mapFrame`) ist die Karte fest und die Figur wandert darauf. `size` die Kantenlänge in CSS-Pixeln. `way`: der Heimweg zu
 * Fuß (`homeWay`), als Punkte gezeichnet.
 */
export function drawMap(
  ctx: CanvasRenderingContext2D,
  world: World,
  state: State,
  cx: number,
  cy: number,
  size: number,
  explored: (x: number, y: number) => boolean,
  now: number,
  marks: readonly { at: readonly [number, number]; color: string }[] = [],
  frame: MapFrame | null = null,
  way: readonly Point[] = [],
) {
  const radius = frame?.r ?? MAP_RADIUS;
  const [mx, my] = frame ? [frame.cx, frame.cy] : [cx, cy];
  const cell = size / (radius * 2 + 1);
  const ox = size / 2 - (mx + 0.5) * cell,
    oy = size / 2 - (my + 0.5) * cell;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = COLORS.fog;
  ctx.fillRect(0, 0, size, size);
  const x0 = Math.floor(mx) - radius - 1,
    y0 = Math.floor(my) - radius - 1;
  for (let y = y0; y <= y0 + radius * 2 + 2; y++)
    for (let x = x0; x <= x0 + radius * 2 + 2; x++) {
      if (!explored(x, y)) continue;
      mapCell(ctx, world, x, y, [Math.floor(ox + x * cell), Math.floor(oy + y * cell)], cell);
    }

  // Portal-Plattformen, sobald erkundet: wach farbig, schlafend (oder nur noch eine Seite) grau (verrät nicht, wohin sie führt); abgebaut keine
  for (const [id, p] of world.portals) {
    const color = awakeLook(state.portals, state.razed, id) ? portalColor(id) : COLORS.socket;
    for (const spot of standing(p, id, state.razed)) {
      if (!explored(spot[0], spot[1])) continue;
      const px = ox + (spot[0] + 0.5) * cell,
        py = oy + (spot[1] + 0.5) * cell;
      const r = Math.max(3, cell * 1.1);
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(px - r - 1, py - r - 1, 2 * r + 2, 2 * r + 2);
      ctx.fillStyle = color;
      ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
  }

  drawWay(ctx, way, [ox, oy], cell); // Heimweg zu Fuß (Lava-Welt)

  // gefundene Sehenswürdigkeiten (mitwachsen-sight.ts), sobald erkundet: kleine Raute in ihrer Farbe
  for (const m of marks)
    if (explored(...m.at)) diamond(ctx, ox + (m.at[0] + 0.5) * cell, oy + (m.at[1] + 0.5) * cell, cell, m.color);

  // Bett der Gegend, in der die Figur steht, als Häuschen, sonst ein Pfeil am Rand dorthin (führt der Pinguin: zum Tor;
  // wartet Tok wach, der Bote der Höhlenwelt: zu ihm)
  const [bx, by] = homeAt(world, state.player.x, state.player.y).bed;
  const hx = ox + (bx + 0.5) * cell,
    hy = oy + (by + 0.5) * cell;
  const s = Math.max(5, cell * 1.6);
  const shown = (px: number, py: number) => px > s && px < size - s && py > s && py < size - s;
  const [gx, gy] = arrowTo(state, world);
  const [tx, ty] = [ox + (gx + 0.5) * cell, oy + (gy + 0.5) * cell]; // wohin der Pfeil zeigt
  if (shown(hx, hy)) {
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(hx - s / 2 - 1, hy - s / 2 - 1, s + 2, s + 2);
    ctx.fillStyle = COLORS.home;
    ctx.fillRect(hx - s / 2, hy - s / 4, s, (s * 3) / 4);
    ctx.fillStyle = COLORS.roof;
    ctx.fillRect(hx - s / 2, hy - s / 2, s, s / 3);
  }
  if (!shown(tx, ty)) {
    const ang = Math.atan2(ty - size / 2, tx - size / 2);
    const r = size / 2 - 9;
    ctx.save();
    ctx.translate(size / 2 + Math.cos(ang) * r, size / 2 + Math.sin(ang) * r);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fillStyle = COLORS.player;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Figur in der Mitte (bei einer ganzen Welt dort, wo sie steht), sanft pulsierend
  if (!state.sleeping) {
    const pulse = 1 + 0.15 * Math.sin(now / 300);
    const r = Math.max(3, cell * 0.9) * pulse;
    const [fx, fy] = [ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell];
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(fx, fy, r + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
