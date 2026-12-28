// Das Wolkenschloss von innen – Aussehen (#255 X5, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen der Glutküche. Hub-Seite „Das Wolkenschloss“, Licht und Stimmung: „Hell, luftig, Pastell, Weiß. Morgens
// rosa, abends lila. Weite Sicht, über den Wegen Himmel, unten Dunst statt Abgrund.“ Darum kein Dunkel von oben (`top`
// fehlt), überall ganz hell (`lift` 1, darüber der offene Himmel `open`), keine Laternen (`lanternGap` 0), kein Band an
// den Wänden (`noBand`: Der Wulst am Rand ist niedrig, man sieht über ihn hinweg).
// Zone 1, die Wolkenwege: Boden aus Wolke (Muster `schnee`, Töne je Feld in Weiß mit einem Hauch Rosa und Blau), der
// weiche Wulst am Rand ebenso, nur eine Stufe höher. Unten der Dunst (der Himmel unter den Wegen) in hellem Blau, zum Rand
// hin blasser. Eine eigene Note je Stück: die breite Wolke an der Tür (1) weiß, die Wege zwischen den Lücken (2, 3) mit
// einem Hauch Rosa, der Kissengarten rosig, die Regenbogenbrücke (4) in Streifen aus Pastell (Hub-Seite: „Dann die
// Regenbogenbrücke zum Tor“). Dinge: die goldenen Hüpfkanten (eine schmale goldene Platte am Rand, Gold ist Aktion: hier
// springt Jonas), die Halte der Pendel-Wölkchen (ein blasser lila Ring, kein Gold), die Kissen im Kissengarten (Muster
// `quilt`), das Tor am Ende der Brücke (bis Schritt c zu: zwei Flügel aus Wolkenstein mit einem Rundbogen), dahinter
// das Schloss mit seinen Türmen, weit hinter dem Tor, in Weiß und Pastell. Die Aufzug-Wölkchen sind Wesen
// (mitwachsen-wolkenschloss-wesen-look.ts), die Pendel-Wölkchen gehören zum Sprung (-sprung-look.ts).
// Seit Schritt c (#255 X5c) die Zonen 2 und 3, das Schloss: Boden aus Platten von Wolkenstein (Muster `platte3` je Note),
// Mauern aus Wolkenstein (`walls`: Muster `sandstein`, je Raum getönt: Hof und Torhalle weiß, rosa Turm rosa, lila Turm
// lila), ohne Decke, mit Zinnen. Eine Note je Raum: der weite Hof mit einem Mosaik in Pastell, die Torhalle, das
// Gästezimmer rosig, die Kissenkammer, der rosa Turm mit dem Sternenzimmer, der Wandelgang, der lila Turm, die
// Sternbild-Kammer in Himmelblau. Die Dinge im Schloss liegen in mitwachsen-wolkenschloss-schloss.ts. Seit dem Review
// die Kulissen (das Schloss jenseits der Brücke, die Türme über dem Hof) nur in 3D (`backdrop`), und die Zinnen zählen für
// die Kamera zur Mauer (`crowned`), auch die zweite Reihe der Mauer fällt zwischen Auge und Figur weg (`cutBehind`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“ und „Wolkenschloss:
// Zonen 2 und 3 (#255 X5c)“)

import type { Part } from '../../../../lib/games/front';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import {
  STEP,
  cellHash,
  faceBox,
  type Backdrop,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
  type WallAt,
  type WallNote,
} from '../../mitwachsen-inside-look';
import { placeMap, placeRooms, placeUp, zoneOf } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { HIMMEL, KANTE, KISSEN, PENDEL_HALT, WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';
import { BALKON_AB, OFFEN, WOLKENSCHLOSS_BUILT } from './mitwachsen-wolkenschloss-bau';
import {
  bett,
  simse,
  sternbildKammer,
  sternMitte,
  tuermeKulisse,
  uebergaenge,
  zinnen,
} from './mitwachsen-wolkenschloss-schloss';
import { CLOUD, QUILT, SOFT, WOLKENSCHLOSS_COLORS, cellsOn } from './mitwachsen-wolkenschloss-teile';
import { WOLKENSCHLOSS_FOG, wolkenschlossHimmel } from './mitwachsen-wolkenschloss-licht';
import { GLOCKENSAAL, SCHLOSSHOF, WOLKENWEGE } from './mitwachsen-wolkenschloss-zonen';

export { WOLKENSCHLOSS_COLORS };
const C = WOLKENSCHLOSS_COLORS;

/**
 * Note je Stück der Wolkenwege: die breite Wolke an der Tür weiß, die Wege zwischen den Lücken mit einem Hauch Rosa, der
 * Kissengarten rosig, die Brücke in den Farben des Regenbogens (Streifen quer zum Weg, je Spalte, `bruecke-<n>`), der
 * Dunst unten hellblau (zum Rand hin blasser), ohne feines Muster
 */
const STUECKE = {
  wolke: { floor: ['#fbfcff', '#f7f9ff', '#fdfbff'], side: '#e3eaf8' },
  weg: { floor: ['#fdf6fb', '#f9f2fa', '#fff8fc'], side: '#ebe2f2' },
  garten: { floor: ['#fde9f2', '#fbe3ef', '#fff0f6'], side: '#f0d6e4' },
  // der Dunst ohne feines Muster (`plain`): weite Fläche, von weitem; das Muster kostete in 3D die meiste Zeit je Bild
  dunst: { floor: [C.haze, '#d0e7fb', '#dbeefd'], side: C.hazeSide, plain: true },
  fern: { floor: ['#e3f1fd', '#e6f2fd'], side: C.hazeSide, plain: true },
  // seit Schritt c das Schloss: Platten aus Wolkenstein; der Hof mit einem Mosaik in Pastell, die Torhalle hell, das
  // Gästezimmer rosig, die Kissenkammer gesteppt, der rosa Turm mit dem Sternenzimmer, der Wandelgang, der lila Turm,
  // die Sternbild-Kammer himmelblau
  hof: { floor: ['#f6f3fb', '#f2eff9', '#f9f6fc'], side: C.stoneShade, mosaic: '#f3dcea', skin: 'platte3' },
  torhalle: { floor: ['#f7f5fc', '#f3f1fa'], side: C.stoneShade, skin: 'platte3' },
  gaeste: { floor: ['#fbe9f1', '#f8e4ee', '#fcedf4'], side: C.stoneShade, skin: 'platte3' },
  kissenkammer: { floor: ['#fbe3ef', '#f3e9fb'], side: C.stoneShade, skin: 'quilt' },
  rosa: { floor: ['#f8e3ec', '#f5dee9', '#faeaf1'], side: '#e8cfdc', mosaic: '#f0d4e2', skin: 'platte3' },
  wandelgang: { floor: ['#f3eefa', '#efe9f8'], side: C.stoneShade, skin: 'platte3' },
  lila: { floor: ['#ece5f8', '#e8e0f6', '#f0eafa'], side: '#d6cbec', mosaic: '#dcd0f2', skin: 'platte3' },
  sternkammer: { floor: ['#dfe6fa', '#dae2f8'], side: '#c8d2ee', skin: 'platte3' },
  // seit Schritt d der Glockensaal: himmelblau mit einem Mosaik in Pastell, der Balkon heller
  saal: { floor: ['#e6f0fc', '#e1ecfb', '#ebf3fd'], side: '#cfdcf0', mosaic: '#efe2f6', skin: 'platte3' },
  balkon: { floor: ['#f1f7fe', '#edf4fd'], side: '#d6e3f3', skin: 'platte3' },
} as const satisfies Record<string, InsideNote>;
/** Ein Stück der Wolkenwege: eins der festen oder ein Streifen der Brücke (0 bis 5, von links) */
export type WolkenschlossOrt = keyof typeof STUECKE | `bruecke-${number}`;
export const WOLKENSCHLOSS_NOTES: Readonly<Record<WolkenschlossOrt, InsideNote>> = {
  ...STUECKE,
  ...Object.fromEntries(C.rainbow.map((c, i) => [`bruecke-${i}`, { floor: [c], side: c }])),
};

/** Höchste Zeile (wie im Text) der breiten Wolke an der Tür; darüber die Wege */
const WOLKE_AB = 21;
/** Zeilen der Regenbogenbrücke (Höhe 1 im Plan) */
const BRUECKE = { from: 1, to: 4 } as const;

/**
 * Welcher Raum ist ein Feld im Plan des Schlosshofs (#255 X5c)? Unten (ab Zeile 29) links das Gästezimmer (bis Spalte
 * 18), rechts die Torhalle; ganz links die Kissenkammer (Zeilen 24 und 25, bis Spalte 4); sonst der weite Hof
 */
function hofOrt(c: number, r: number): WolkenschlossOrt {
  if (r >= 29) return c <= 18 ? 'gaeste' : 'torhalle';
  if (r >= 24 && r <= 25 && c <= 4) return 'kissenkammer';
  return 'hof';
}

/**
 * Welcher Raum ist ein Feld im Plan der Türme (#255 X5c)? Unten die Sternbild-Kammer (ab Zeile 19), links der rosa Turm
 * (bis Spalte 14), dann der Wandelgang (bis Spalte 20), rechts der lila Turm
 */
function turmOrt(c: number, r: number): WolkenschlossOrt {
  if (r >= 19) return 'sternkammer';
  if (c <= 14) return 'rosa';
  return c <= 20 ? 'wandelgang' : 'lila';
}

/** Welcher Raum ist ein Feld im Plan des Glockensaals (#255 X5d)? Ab `BALKON_AB` der Balkon, sonst der Saal */
const saalOrt = (c: number): WolkenschlossOrt => (c >= BALKON_AB ? 'balkon' : 'saal');

/**
 * Welches Stück ist ein Feld im Plan (Spalte, Zeile wie im Text, Zone)? In den Wolkenwegen: Himmel ist der Dunst (nah an
 * den Wegen) oder blasser weiter draußen; die Brücke oben (Zeilen 1 bis 4) in Streifen je Spalte; der Kissengarten
 * rechts (ab Spalte 20 in den Zeilen 11 bis 16); unten die breite Wolke; dazwischen die Wege. Seit Schritt c die Räume
 * von Schlosshof und Türmen
 */
export function ortOf(c: number, r: number, floor: string = OFFEN): WolkenschlossOrt {
  if (floor === 'schlosshof') return hofOrt(c, r);
  if (floor === 'tuerme') return turmOrt(c, r);
  if (floor === GLOCKENSAAL.id) return saalOrt(c);
  const ch = WOLKENWEGE.rows[r]?.[c];
  if (ch === HIMMEL || ch === undefined) return c < 6 || c > 21 || r > 29 ? 'fern' : 'dunst';
  if (r >= BRUECKE.from && r <= BRUECKE.to) return `bruecke-${Math.max(0, Math.min(5, c - 11))}`;
  if (r >= 11 && r <= 16 && c >= 20) return 'garten';
  return r >= WOLKE_AB ? 'wolke' : 'weg';
}

/** Stück je Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const wolkenschlossOrte = (world: World, grid: LookGrid): ReadonlyMap<string, WolkenschlossOrt> =>
  placeRooms(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function wolkenschlossNotes(world: World, grid: LookGrid): NoteAt {
  const orte = wolkenschlossOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && WOLKENSCHLOSS_NOTES[o];
  };
}

/** Die goldenen Hüpfkanten: eine schmale goldene Platte am Rand zur Lücke hin, dazu ein goldener Saum am Feld */
function kanten(world: World, grid: LookGrid): Part[] {
  const up = placeUp(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  const down = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[up];
  return cellsOn(world, KANTE).flatMap(([x, y]): Part[] => {
    const h = grid.cell(x, y).h;
    // zur Lücke hin: oben im Plan (Richtung `up`) oder unten, je nachdem, wo der Himmel liegt
    const sky = (d: typeof up) => {
      const [dx, dy] = STEP[d];
      return grid.cell(x + dx, y + dy).h < h - 0.5;
    };
    const to = sky(up) ? up : down;
    const [bx, by, bw, bd] = faceBox(x, y, to, 0.22, 0.96);
    return [
      [x + 0.08, y + 0.08, h, 0.84, 0.84, 0.03, GOLD.side, GOLD.top, undefined, SOFT],
      [bx, by, h, bw, bd, 0.08, GOLD.side, GOLD.top],
    ];
  });
}

/** Die Halte der Pendel-Wölkchen: ein blasser lila Ring auf dem Feld (kein Gold: das Gold trägt das Wölkchen selbst) */
function halte(world: World, grid: LookGrid): Part[] {
  return cellsOn(world, PENDEL_HALT).flatMap(([x, y]): Part[] => {
    const h = grid.cell(x, y).h;
    return [
      [x + 0.14, y + 0.14, h, 0.72, 0.1, 0.03, C.ring, C.ringTop, undefined, SOFT],
      [x + 0.14, y + 0.76, h, 0.72, 0.1, 0.03, C.ring, C.ringTop, undefined, SOFT],
      [x + 0.14, y + 0.24, h, 0.1, 0.52, 0.03, C.ring, C.ringTop, undefined, SOFT],
      [x + 0.76, y + 0.24, h, 0.1, 0.52, 0.03, C.ring, C.ringTop, undefined, SOFT],
    ];
  });
}

/**
 * Die Kissen im Kissengarten und (seit Schritt c) in der Kissenkammer: weiche Kissen in Pastell rings um das Feld `G`
 * oder `C` (Muster `quilt`), eins zum Draufsetzen
 */
function kissen(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [gx, gy] of [...cellsOn(world, 'G'), ...cellsOn(world, 'C')]) {
    const h = grid.cell(gx, gy).h;
    let i = 0;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        const [x, y] = [gx + dx, gy + dy];
        const c = grid.cell(x, y);
        if (c.wall || Math.abs(c.h - h) > 0.5 || (dx === 0 && dy === 0)) continue;
        const k = cellHash(x, y, 71);
        if (k < 0.35) continue;
        const color = C.quilt[i++ % C.quilt.length]!;
        const s = 0.5 + k * 0.25;
        out.push([x + 0.5 - s / 2, y + 0.5 - s / 2, h, s, s, 0.16 + k * 0.08, color, color, undefined, QUILT]);
      }
    // auf dem Feld selbst ein großes, rundes Kissen (zwei Lagen), auf das Jonas sich stellen kann
    out.push([gx + 0.08, gy + 0.08, h, 0.84, 0.84, 0.1, C.pink, C.pink, undefined, QUILT]);
  }
  return out;
}

/**
 * Die Kissen unter den Glocken im Saal (seit Schritt d): je Kissen (2 × 2 Felder `g`) ein dickes rundes Kissen in
 * Pastell, ringsum ein schmaler goldener Saum (Gold ist Aktion: Draufstellen läutet), flach genug zum Draufstehen
 */
function glockenKissen(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, KISSEN);
  const seen = new Set<string>();
  const out: Part[] = [];
  let i = 0;
  for (const [x, y] of [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    if (seen.has(`${x},${y}`)) continue;
    // das erste Feld (oben links auf der Karte) und die drei daneben und darunter sind ein Kissen
    const [x0, x1, y0, y1] = [x, x + 2, y, y + 2];
    for (let gx = x0; gx < x1; gx++) for (let gy = y0; gy < y1; gy++) seen.add(`${gx},${gy}`);
    const h = grid.cell(x, y).h;
    const color = C.quilt[i++ % C.quilt.length]!;
    out.push(
      [x0 + 0.06, y0 + 0.06, h, x1 - x0 - 0.12, y1 - y0 - 0.12, 0.05, GOLD.side, GOLD.top, undefined, SOFT],
      [x0 + 0.16, y0 + 0.16, h + 0.05, x1 - x0 - 0.32, y1 - y0 - 0.32, 0.08, color, color, undefined, QUILT],
    );
  }
  return out;
}

/** Ein Turm aus Quadern: Schaft in Weiß, oben ein Kranz, darauf ein spitzes Dach aus drei Lagen in Pastell */
function turm(x: number, y: number, z: number, w: number, tall: number, roof: string): Part[] {
  const out: Part[] = [
    [x - w / 2, y - w / 2, z, w, w, tall, C.stoneShade, C.stone, undefined, SOFT],
    [x - w / 2 - 0.15, y - w / 2 - 0.15, z + tall, w + 0.3, w + 0.3, 0.3, C.stone, C.stone, undefined, SOFT],
  ];
  for (let i = 0; i < 3; i++) {
    const s = (w + 0.2) * (1 - i * 0.3);
    out.push([x - s / 2, y - s / 2, z + tall + 0.3 + i * 0.55, s, s, 0.55, roof, roof, undefined, SOFT]);
  }
  return out;
}

/**
 * Das Schloss hinter dem Tor, als Kulisse weit oben im Plan (jenseits der Brücke): eine breite Mauer mit Zinnen und vier
 * Türme in Pastell, auf Wolken. Es steht über dem Himmel hinter dem Tor (dort ist erst ab Schritt c ein Weg), so sieht
 * Jonas von unten, wohin die Wege führen
 */
function schloss(world: World, grid: LookGrid): Part[] {
  const at = placeMap(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  if (!at) return [];
  const [ux, uy] = at('wolkenwege', 13, 1);
  const [ax, ay] = at('wolkenwege', 13, -5);
  const [dx, dy] = [Math.sign(ax - ux), Math.sign(ay - uy)];
  const [qx, qy] = [dy, -dx]; // quer
  const base = grid.cell(ux, uy).h;
  const mid = (k: number, q: number): [number, number] => [ux + 1 + dx * k + qx * q, uy + 0.5 + dy * k + qy * q];
  const out: Part[] = [];
  // die Mauer quer, mit Zinnen
  for (let q = -6; q <= 6; q += 1) {
    const [x, y] = mid(10, q);
    out.push([x - 0.5, y - 0.5, base - 1, 1, 1, 4.4, C.stoneShade, C.stone, undefined, SOFT]);
    if (q % 2 === 0) out.push([x - 0.35, y - 0.35, base + 3.4, 0.7, 0.7, 0.5, C.stone, C.stone, undefined, SOFT]);
  }
  // Türme: zwei hohe innen, zwei niedrigere außen
  const spots: [number, number, number, number][] = [
    [12, -3, 2.2, 6.5],
    [12, 3, 2.2, 6.5],
    [11, -7, 1.8, 5],
    [11, 7, 1.8, 5],
  ];
  spots.forEach(([k, q, w, tall], i) => {
    const [x, y] = mid(k, q);
    out.push(...turm(x, y, base - 1, w, tall, C.roof[i % C.roof.length]!));
  });
  // Wolken am Fuß der Mauer
  for (let q = -8; q <= 8; q += 2) {
    const [x, y] = mid(9, q + 0.5);
    const s = 1.6 + cellHash(q, 5, 17) * 0.8;
    out.push([x - s / 2, y - s / 2, base - 1.4, s, s, 0.9, C.wall, C.wallTop, undefined, CLOUD]);
  }
  return out;
}

/** Alle Dinge der gebauten Wolkenwege */
export const wolkenschlossThings = (world: World, grid: LookGrid): Part[] => [
  ...kanten(world, grid),
  ...halte(world, grid),
  ...kissen(world, grid),
  ...uebergaenge(world, grid),
  // seit Schritt c: das Schloss
  ...zinnen(world, grid),
  ...bett(world, grid),
  ...simse(world, grid),
  ...sternMitte(world, grid),
  ...sternbildKammer(world, grid),
  // seit Schritt d: der Glockensaal
  ...glockenKissen(world, grid),
];

/**
 * Tief unter dem Balkon die eigene Kuschelwolke, winzig (Hub-Seite: „Balkon (E): Von dort sieht man tief unten winzig die
 * eigene Kuschelwolke mit Bett“): ein rundes Wölkchen mit einem Bettchen und einem Regenbogendach, ein paar Felder vor
 * dem Balkon und `TIEF` unter seinem Boden, über dem Dunst (kein Feld, nur Bild); eine Kulisse nur in 3D und nur aus dem
 * Saal (Review X5d, im Bild geprüft: Von oben zeichnet 2D Dinge als Säulen bis zum Grund, das Wölkchen wurde ein Haufen
 * Klötze, und hinunterschauen kann man von oben nicht)
 */
export function kuschelwolkeTief(world: World, grid: LookGrid): Part[] {
  const at = placeMap(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  if (!at || !WOLKENSCHLOSS_BUILT.some((f) => f.id === GLOCKENSAAL.id)) return [];
  const [ex, ey] = at(GLOCKENSAAL.id, BALKON_AB + 3, 27);
  const [fx, fy] = at(GLOCKENSAAL.id, BALKON_AB + TIEF_WEIT, 27);
  // vom Balkon zur Wolke (`u`, eine Achse der Karte) und quer dazu (`v`): Das Regenbogendach steht quer, damit man es
  // vom Balkon von vorn sieht (Review X5d: längs stand es auf der Kante, man sah nur einen Pfosten)
  const [ux, uy] = [Math.sign(fx - ex), Math.sign(fy - ey)];
  const along = ux !== 0;
  const sgn = ux || uy;
  const [x, y] = [fx + 0.5, fy + 0.5];
  const z = grid.cell(ex, ey).h - TIEF;
  const box = (u: number, v: number, du: number, dv: number, z0: number, h: number, side: string, top: string): Part =>
    along
      ? [x + u, y + v, z0, du, dv, h, side, top, undefined, SOFT]
      : [x + v, y + u, z0, dv, du, h, side, top, undefined, SOFT];
  const out: Part[] = [];
  for (const [du, dv, s] of [
    [0, 0, 2.2],
    [-0.9, 0.5, 1.3],
    [0.9, -0.4, 1.4],
    [0.3, 0.9, 1.2],
  ] as const) {
    const [cx, cy] = along ? [du, dv] : [dv, du];
    out.push([x + cx - s / 2, y + cy - s / 2, z, s, s, 0.45, C.wall, C.wallTop, undefined, CLOUD]);
  }
  // das Bettchen mit himmelblauer Decke und dahinter (vom Balkon aus) das kleine Regenbogendach
  out.push(box(-0.3, -0.2, 0.6, 0.4, z + 0.45, 0.12, C.bedFrame, C.blanket));
  const u0 = sgn * 0.45 - 0.05;
  C.rainbow.forEach((c, i) => {
    const r = 0.75 - i * 0.08;
    const h = 0.06 + r * 0.3;
    out.push(box(u0, -r, 0.1, 0.08, z + 0.45 + 0.5, h, c, c));
    out.push(box(u0, r - 0.08, 0.1, 0.08, z + 0.45 + 0.5, h, c, c));
    out.push(box(u0, -r, 0.1, 2 * r, z + 0.45 + 0.56 + r * 0.3, 0.06, c, c));
  });
  return out;
}
/** So tief unter dem Balkon liegt die winzige Kuschelwolke */
export const TIEF = 1.5;
/**
 * So viele Felder hinter dem Beginn des Balkons (`BALKON_AB`) liegt sie (Review X5d, gemessen im Bild über der Schulter
 * am Ende des Balkons: näher verdeckt sie die Brüstung)
 */
export const TIEF_WEIT = 10;

/**
 * Die Kulissen (Review X5c), nur in 3D: das Schloss jenseits der Brücke nur von den Wolkenwegen aus (es steht dort, wo
 * seit Schritt c die echten Türme sind, und deckte sie sonst), die zwei Türme über dem Hof aus Hof und Wolkenwegen. In
 * den Türmen keine: Dort stünde sonst ein Abbild des Turms, in dem Jonas steht; von oben (2D) deckten sie Boden und Wände
 */
export function wolkenschlossBackdrop(world: World, grid: LookGrid): Backdrop[] {
  const zone = (x: number, y: number) => zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, [x, y]);
  return [
    { parts: schloss(world, grid), seen: (x, y) => zone(x, y) === OFFEN },
    {
      parts: tuermeKulisse(world, grid),
      seen: (x, y) => {
        const z = zone(x, y);
        return z === OFFEN || z === SCHLOSSHOF.id;
      },
    },
    // seit Schritt d: tief unter dem Balkon die eigene Kuschelwolke, nur aus dem Glockensaal
    { parts: kuschelwolkeTief(world, grid), seen: (x, y) => zone(x, y) === GLOCKENSAAL.id },
  ];
}

/**
 * Mauern aus Wolkenstein je Raum (seit Schritt c): Hof und Torhalle weiß, rosa Turm rosa, lila Turm lila; seit Schritt d
 * der Glockensaal himmelblau (jede Zone eine eigene Wandfarbe als Merkpunkt)
 */
const MAUERN: Readonly<Record<'hof' | 'rosa' | 'lila' | 'saal', WallNote>> = {
  hof: { color: C.mauer, top: C.mauerTop, skin: 'sandstein' },
  rosa: { color: C.rosa, top: C.rosaTop, skin: 'sandstein' },
  lila: { color: C.lila, top: C.lilaTop, skin: 'sandstein' },
  saal: { color: C.saal, top: C.saalTop, skin: 'sandstein' },
};

/**
 * Note je Wand-Feld (`InsideLook3D.walls`): in den Wolkenwegen der weiche Wulst (die Farben des Aussehens), im Schloss
 * Wolkenstein in der Tönung des Raums daneben (der Turm, an dessen Boden sie steht), sonst weiß
 */
export function wolkenschlossWalls(world: World, grid: LookGrid): WallAt {
  const orte = wolkenschlossOrte(world, grid);
  return (x, y) => {
    const zone = zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, [x, y]);
    if (!zone || zone === OFFEN) return undefined;
    if (zone === GLOCKENSAAL.id) return MAUERN.saal;
    for (const [dx, dy] of [...Object.values(STEP), [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const o = orte.get(`${x + dx},${y + dy}`);
      if (o === 'rosa' || o === 'sternkammer') return MAUERN.rosa;
      if (o === 'lila') return MAUERN.lila;
    }
    return MAUERN.hof;
  };
}

/** Aussehen des Wolkenschlosses drinnen für die neutrale Szene */
export const WOLKENSCHLOSS_LOOK: InsideLook3D = {
  realm: 'wolkenschloss',
  colors: C,
  skins: { wall: 'schnee', floor: 'schnee' },
  floorTones: STUECKE.wolke.floor,
  bottom: -1,
  noBand: true,
  dark: C.dark,
  stair: C.stair,
  // hell und luftig wie ein Morgen über den Wolken: von oben fast weiß, von unten hellblau zurückgeworfen; das Licht um
  // die Figur weiß, keine Laternen, kein Dunkel
  light: { sky: '#ffffff', ground: '#d8eafc', hemi: 2.2, bright: 2.6, near: 0.6, lantern: 0, nearColor: '#ffffff' },
  lanternGap: 0,
  wallReach: 2,
  things: wolkenschlossThings,
  notes: wolkenschlossNotes,
  walls: wolkenschlossWalls,
  backdrop: wolkenschlossBackdrop,
  crowned: true, // die Zinnen zählen für die Kamera zur Mauer (Review X5c)
  cutBehind: true, // hinter der Mauer liegt tiefer Himmel: auch ihre zweite Reihe fällt weg (Review X5c)
  lift: () => 1,
  open: C.sky,
  openAt: wolkenschlossHimmel, // #255 X5e: je Zone ihr Himmel, mit der Höhe klarer
  fog: WOLKENSCHLOSS_FOG,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const wolkenschlossCells = cellsOn;
/** Für Tests: das Stück je Feld */
export const wolkenschlossOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  wolkenschlossOrte(world, grid).get(`${p[0]},${p[1]}`);
