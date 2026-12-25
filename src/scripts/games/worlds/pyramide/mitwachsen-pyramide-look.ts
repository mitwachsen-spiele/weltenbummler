// Pyramide von innen – Aussehen der eigenen Ansicht (#234 P6): Farben, Muster, Licht und Dinge für die neutrale Szene
// drinnen (mitwachsen-inside-3d.ts, `InsideLook3D` aus mitwachsen-inside-look.ts). Sandstein in warmen Tönen, kein Rot,
// Gold nur für Aktionen (der Raus-Knopf). Seit P7 (Spieltest vom 24.12.2026, Punkt 4): Wände aus Sandsteinziegeln, Böden
// aus Platten mit leisen Tönen je Feld, ein Fries mit eigenen Bildzeichen (Sonne, Katzenauge, Vogel, Wellen, Skarabäus,
// Katze; keine echten Hieroglyphen), Mosaike in den Räumen, Sand in den Ecken, ab und zu ein Krug, ein Korb, Scherben
// oder ein Häufchen Sand an der Wand, und eine Note je Ort (`pyramideNotes`): die Halle ocker, im Irrgarten der blaue,
// der grüne und der rosige Flügel (Plan P4), die Grabkammer tiefblau, leicht violett. Mit „Feine Wände drinnen: aus“ bleiben die Farben,
// nur die Muster fallen weg. Dunkel ist es warm-bräunlich, nie schwarz. Seit P8 auch von oben (`PYRAMIDE_TOP`): das
// gemeinsame Dunkel aus der Höhle in warmem Dunkelbraun, Lichtinseln um die Figur, an den Laternen und an der Tür.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Pyramiden-Ansicht (#234 P6)“ und „Feine Muster drinnen (#234 P7)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { CLOCK } from '../../mitwachsen-inside-turn';
import {
  STEP,
  cellHash,
  type InsideDark,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
} from '../../mitwachsen-inside-look';
import type { World } from '../../mitwachsen-world';
import { pyramideSigns, signSpots } from './mitwachsen-pyramide-wegweiser';

/** Farben drinnen: Sandstein, Boden, gemaltes Band, Laterne, Treppe, das warme Dunkel, Bett und Sarkophag */
export const PYRAMIDE_COLORS = {
  wall: '#cfa66c',
  wallTop: '#a98656',
  floor: '#a9824f',
  floorTop: '#b99263',
  band: '#b97f45',
  bandDot: '#ecd08a',
  lamp: '#ffd98a',
  bracket: '#6b4a30',
  stair: '#e2c793',
  dark: '#2e2218',
  bed: '#8a5a36',
  sheet: '#f1e6cf',
  blanket: '#7fa6c9',
  /** P10: das Himmelbett des Pharaos: dunkle Pfosten, helles Leinen, bemalte Kopfwand in Sand und Blau */
  post: '#6b4a30',
  linen: '#efe3c8',
  curtain: '#d9c49a',
  headboard: '#d8b57a',
  headTop: '#e6c993',
  headBlue: '#4f78b8',
  headDisc: '#f3dca8',
  stone: '#a8916c',
  stoneTop: '#bfa882',
  drift: '#c29c68',
  clay: '#b5794a',
  clayDark: '#8e5c37',
  basket: '#a07c48',
  weave: '#7a5a32',
  /** P8: das Dunkel von oben, warmes Dunkelbraun, selbst so hell wie die Untergrenze 0,08 (nie Schwarz) */
  shade: '#64503b',
} as const;

/**
 * Das Dunkel der Pyramide von oben (#234 P8; Spieltest vom 24.12.2026: „dunkler, Licht in warmen Inseln um Laternen,
 * Glitzi und Feuerschalen, dazwischen dämmrig, aber immer gut lesbar und nie schwarz“): Farbe `shade`, Stärke 0,82
 * abseits der Inseln (der Boden liegt dann bei Helligkeit 0,12 wie in der Grotte), mit „Höhle und Pyramide hell“ 0,3 wie
 * dort; Lichtkreis um die Figur 3,2 Felder (dort fliegt mit P10 Glitzi), an jeder Laterne 2,2, an der Tür drinnen 3,4
 * (Tageslicht), darüber ein warmer Schein wie das Licht der Laternen drinnen. Gleiten nach dem Umlegen wie in der Grotte
 * (1 s); die Nacht nimmt es drinnen nicht weg (wie in 3D)
 */
export const PYRAMIDE_TOP: InsideDark = {
  color: PYRAMIDE_COLORS.shade,
  mask: 0.82,
  bright: 0.3,
  hole: 3.2,
  lantern: 2.2,
  door: 3.4,
  most: 32,
  fade: 1000,
  glow: { color: '#ffcf8a', alpha: 0.16 },
  beacon: 1.3, // P9: Mumien, der Pharao und die Sonnenkugeln der Skarabäen glimmen leise, von weitem zu sehen
  companion: 2.2, // P10: Glitzi ist Licht, eine eigene warme Insel um ihn
  morning: 1.9, // P10: der Sonnenstrahl am Morgen, je Feld von der Tür hinein
};

/**
 * Note je Ort (P7, „jede Etage und jede Kammer bekommt eine eigene Note“): Farbe des Frieses, Töne der Platten und das
 * Mosaik (Rautengitter) mitten in den Räumen. Gedämpft und warm, kein Rot, kein Gold (Gold nur für Aktionen); die
 * Flügel des Irrgartens in den Farben aus Plan P4. Die Bänder sind unter dem warmen Licht drinnen gewählt (Review P7:
 * Himmelslicht und Laternen `#ffdcae` nehmen viel Blau weg, ein graues Blau wurde oliv wie der grüne Flügel): darum
 * kräftigere Blautöne, die Grabkammer leicht violett; der Test rechnet das Licht mit ein und verlangt Abstand
 */
export const PYRAMIDE_NOTES = {
  halle: { band: '#b97f45', floor: ['#b99263', '#b48c5d', '#bf996b'], mosaic: '#cba878' },
  mitte: { band: '#bba070', floor: ['#b38e60', '#ad885a', '#b99568'], mosaic: '#c3a070' },
  blau: { band: '#5c9ac8', floor: ['#ad9170', '#a78a69', '#b39878'], mosaic: '#9c9a90' },
  gruen: { band: '#6ea060', floor: ['#b0946a', '#aa8d63', '#b69b71'], mosaic: '#a3a07a' },
  rosig: { band: '#c88aa8', floor: ['#b8916a', '#b28a64', '#be9872'], mosaic: '#c49d8c' },
  grabkammer: { band: '#5f6fc8', floor: ['#a6835a', '#a07d55', '#ac8961'], mosaic: '#958c84' },
} as const satisfies Record<string, InsideNote>;
export type PyramideOrt = keyof typeof PYRAMIDE_NOTES;

/**
 * Das Himmelbett der Bettkammer (#234 P10, Konzeptseite: „Das Himmelbett des Pharaos mit bemalter Sarkophag-Kopfwand“):
 * Rahmen, Laken, Kissen und Decke wie jedes Bett (das Kopfende im Norden, dort liegt der Kopf des Schläfers, wie beim
 * Bett draußen: `sleeperBoxes`), dahinter eine hohe Kopfwand in Sand mit blauen Streifen und einer hellen Scheibe, vier
 * dunkle Pfosten mit Leisten oben, ein Volant aus Leinen über dem Kopfende und an jedem Pfosten ein gebundener Vorhang.
 * Offen nach oben: Von oben sieht man den Schläfer. Kein Rot, kein Gold
 */
export function bedParts(x: number, y: number, h: number): Part[] {
  const c = PYRAMIDE_COLORS;
  const top = h + 1.42; // Oberkante der Pfosten
  const posts: [number, number][] = [
    [x + 0.03, y + 0.03],
    [x + 0.9, y + 0.03],
    [x + 0.03, y + 0.9],
    [x + 0.9, y + 0.9],
  ];
  return [
    [x + 0.06, y + 0.06, h, 0.88, 0.9, 0.3, c.bed],
    [x + 0.09, y + 0.1, h + 0.3, 0.82, 0.84, 0.08, c.sheet],
    [x + 0.22, y + 0.13, h + 0.38, 0.56, 0.2, 0.06, c.sheet],
    [x + 0.1, y + 0.44, h + 0.36, 0.8, 0.5, 0.06, c.blanket],
    // die bemalte Kopfwand: Sand, drei blaue Streifen und eine helle Scheibe nach vorn
    [x + 0.05, y + 0.02, h, 0.9, 0.08, 1.06, c.headboard, c.headTop],
    ...[0.52, 0.72, 0.92].map((z): Part => [x + 0.07, y + 0.095, h + z, 0.86, 0.02, 0.07, c.headBlue]),
    [x + 0.41, y + 0.1, h + 0.58, 0.18, 0.02, 0.18, c.headDisc],
    // Pfosten, Leisten oben, Volant über dem Kopfende, gebundene Vorhänge
    ...posts.map(([px, py]): Part => [px, py, h, 0.07, 0.07, 1.42, c.post]),
    [x + 0.03, y + 0.03, top - 0.06, 0.94, 0.07, 0.06, c.post],
    [x + 0.03, y + 0.9, top - 0.06, 0.94, 0.07, 0.06, c.post],
    [x + 0.03, y + 0.03, top - 0.06, 0.07, 0.94, 0.06, c.post],
    [x + 0.9, y + 0.03, top - 0.06, 0.07, 0.94, 0.06, c.post],
    [x + 0.06, y + 0.02, top - 0.3, 0.88, 0.05, 0.24, c.linen],
    ...posts.map(([px, py]): Part => [px - 0.01, py - 0.01, h + 0.62, 0.09, 0.09, 0.7, c.curtain]),
  ];
}

/** Dinge auf Feldern der Gegend: das Bett, der Sarkophag als Steinblock mit hellem Deckel (Form mit P11) */
export function pyramideThings(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...bedParts(x, y, c.h));
    else if (c.solid && c.ground === 'stone')
      out.push([x - 0.01, y - 0.01, c.h - 1, 1.02, 1.02, 1.03, PYRAMIDE_COLORS.stone, PYRAMIDE_COLORS.stoneTop]);
  }
  return out;
}

/** Die Etagen als Felder, die zu Fuß zusammenhängen (zwischen ihnen führen nur Treppen) */
function partsOf(grid: LookGrid): Map<string, number> {
  const part = new Map<string, number>();
  let n = 0;
  for (const [x, y] of grid.floors) {
    if (part.has(`${x},${y}`)) continue;
    const queue: [number, number][] = [[x, y]];
    part.set(`${x},${y}`, n);
    for (let i = 0; i < queue.length; i++) {
      const [qx, qy] = queue[i]!;
      for (const d of CLOCK) {
        const [nx, ny] = [qx + STEP[d][0], qy + STEP[d][1]];
        const k = `${nx},${ny}`;
        if (part.has(k) || grid.cell(nx, ny).wall) continue;
        part.set(k, n);
        queue.push([nx, ny]);
      }
    }
    n++;
  }
  return part;
}

/**
 * Welcher Ort ist jedes Boden-Feld (P7)? Die Etage, in der die Ankunft hinter der Tür liegt, ist die Halle; die Etage,
 * in die eine Treppe der Halle führt, der Irrgarten; die übrige die Grabkammer. Im Irrgarten zählt die Lage vom Absatz
 * der Treppe aus, in Blickrichtung hinein (so in jeder Lage der Wüste): weit vorn der rosige Raum mit der Treppe zur
 * Grabkammer, seitlich die beiden Flügel (der höhere ist der grüne, Plan P4), dazwischen Ankunftsraum und Mittelgang
 */
export function pyramideOrte(world: World, grid: LookGrid): Map<string, PyramideOrt> {
  const out = new Map<string, PyramideOrt>();
  const way = world.insides?.get('pyramide');
  const landing = way?.landing[0];
  if (!way || !landing) return out;
  const part = partsOf(grid);
  const halle = part.get(`${landing[0]},${landing[1]}`);
  const up = [...way.stairs.entries()].find(([k]) => part.get(k) === halle)?.[1];
  const irr = up && part.get(`${up.to[0]},${up.to[1]}`);
  const [fx, fy] = up ? STEP[up.dir] : [0, 0];
  const [rx, ry] = [-fy, fx]; // rechts von „vorn“
  const side = new Map<string, number>();
  for (const [x, y] of grid.floors) {
    const k = `${x},${y}`;
    const p = part.get(k);
    if (p === halle) out.set(k, 'halle');
    else if (p !== irr || !up) out.set(k, 'grabkammer');
    else {
      const f = (x - up.to[0]) * fx + (y - up.to[1]) * fy;
      const s = (x - up.to[0]) * rx + (y - up.to[1]) * ry;
      if (f >= 20 && Math.abs(s) <= 9) out.set(k, 'rosig');
      else if (Math.abs(s) >= 7) side.set(k, s);
      else out.set(k, 'mitte');
    }
  }
  // der höhere Flügel ist der grüne
  const mean = (sign: number) => {
    const hs = [...side].filter(([, s]) => Math.sign(s) === sign).map(([k]) => grid.cell(...xy(k)).h);
    return hs.reduce((a, b) => a + b, 0) / Math.max(1, hs.length);
  };
  const greenSign = mean(1) >= mean(-1) ? 1 : -1;
  for (const [k, s] of side) out.set(k, Math.sign(s) === greenSign ? 'gruen' : 'blau');
  return out;
}

const xy = (k: string) => k.split(',').map(Number) as [number, number];

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function pyramideNotes(world: World, grid: LookGrid): NoteAt {
  const orte = pyramideOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && PYRAMIDE_NOTES[o];
  };
}

/** Kleine Dinge an der Wand (P7, Spieltest: „Krüge, Körbe, Scherben und Sand-Häufchen“) */
export const CLUTTER = ['krug', 'korb', 'scherben', 'haeufchen'] as const;
export type Clutter = (typeof CLUTTER)[number];
/** Wie oft (Anteil der Felder an einer geraden Wand), wie weit von Ankunft, Tür und Treppen, wie weit voneinander */
export const CLUTTER_RULE = { share: 0.08, keep: 2, gap: 4 } as const;

/**
 * Wo kleine Dinge stehen: Feld, Wand dahinter, Art; nur an geraden Wänden, nie an Ankunft, Tür, Treppen und Bett, seit P8
 * nie auf der Platte eines Wegweisers
 */
export function clutterSpots(world: World, grid: LookGrid): { x: number; y: number; to: Dir; kind: Clutter }[] {
  const way = world.insides?.get('pyramide');
  const keep = (
    way
      ? [...way.landing, ...way.inner, ...[...way.stairs.keys()].map(xy), ...[...way.stairs.values()].map((s) => s.to)]
      : []
  ).map(([x, y]) => ({ x, y }));
  const out: { x: number; y: number; to: Dir; kind: Clutter }[] = [];
  // seit P8: nicht auf der Platte eines Wegweisers
  const signed = new Set(signSpots(world).map((s) => `${s.x},${s.y}`));
  /** liegt (x, y) weniger als `r` Felder (auch schräg) von einem Punkt der Liste? */
  const near = (x: number, y: number, list: readonly { x: number; y: number }[], r: number) =>
    list.some((p) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < r);
  for (const [x, y] of grid.floors) {
    const c = grid.cell(x, y);
    const w = world.cell(x, y);
    if (c.ramp || w.solid || w.ground === 'path' || cellHash(x, y, 3) >= CLUTTER_RULE.share) continue;
    if (signed.has(`${x},${y}`)) continue;
    const walls = CLOCK.filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
    if (walls.length !== 1) continue;
    if (near(x, y, keep, CLUTTER_RULE.keep + 1) || near(x, y, out, CLUTTER_RULE.gap)) continue;
    const kind = CLUTTER[Math.floor(cellHash(x, y, 5) * CLUTTER.length)] ?? 'krug';
    out.push({ x, y, to: walls[0]!, kind });
  }
  return out;
}

/**
 * Wo ein kleines Ding im Feld steht (Review P7): Mitte `off` vor der Mitte des Felds, Richtung Wand, höchstens `depth` tief
 * nach jeder Seite (quer zur Wand) und `along` breit (längs). So bleibt es zwischen 0,33 und 0,47 vor der Mitte: außerhalb
 * der Figur (die Figur steht in der Mitte, halb so breit wie ihr breitester Teil: 0,305 mit den Armen) und vor dem Fries
 * (0,97 … 1 im Feld). Sonst liefe Jonas' Figur durch Krüge und Körbe hindurch
 */
export const CLUTTER_AT = { off: 0.4, depth: 0.07, along: 0.2 } as const;

/** Teile eines kleinen Dings an der Wand `to` des Felds (x, y) auf Höhe h: dicht an der Wand, in der Mitte des Felds */
export function clutterParts(x: number, y: number, h: number, to: Dir, kind: Clutter): Part[] {
  const c = PYRAMIDE_COLORS;
  const [dx, dy] = STEP[to];
  const mx = x + 0.5 + dx * CLUTTER_AT.off,
    my = y + 0.5 + dy * CLUTTER_AT.off;
  /** Quader um die Mitte des Dings: `q` quer zur Wand, `l` längs, je halb; `s` längs verschoben */
  const box = (q: number, l: number, z: number, hh: number, col: string, top?: string, s = 0): Part => {
    const hx = dx ? q : l,
      hy = dx ? l : q;
    const cx = mx + (dx ? 0 : s),
      cy = my + (dx ? s : 0);
    return [cx - hx, cy - hy, z, 2 * hx, 2 * hy, hh, col, top ?? null];
  };
  const d = CLUTTER_AT.depth;
  switch (kind) {
    case 'krug': // schlanker Tonkrug mit Bauch, Hals und Rand
      return [
        box(d * 0.75, d * 0.75, h, 0.05, c.clay),
        box(d, d, h + 0.05, 0.14, c.clay),
        box(d * 0.75, d * 0.75, h + 0.19, 0.05, c.clay),
        box(d * 0.5, d * 0.5, h + 0.24, 0.07, c.clay),
        box(d * 0.65, d * 0.65, h + 0.31, 0.03, c.clayDark),
      ];
    case 'korb': // flacher, geflochtener Korb längs der Wand mit dunklem Rand
      return [box(d * 0.9, 0.15, h, 0.1, c.basket), box(d, 0.16, h + 0.1, 0.03, c.weave, c.weave)];
    case 'scherben': // drei flache Scherben längs der Wand
      return [
        box(d * 0.6, 0.06, h, 0.02, c.clay, undefined, -0.12),
        box(d * 0.5, 0.05, h, 0.02, c.clayDark, undefined, 0.02),
        box(d * 0.7, 0.05, h, 0.02, c.clay, undefined, 0.13),
      ];
    case 'haeufchen': // ein Häufchen Sand, an die Wand geweht
      return [
        box(d, CLUTTER_AT.along, h, 0.04, c.drift),
        box(d * 0.7, 0.13, h + 0.04, 0.04, c.drift),
        box(d * 0.4, 0.06, h + 0.08, 0.03, c.drift),
      ];
  }
}

/** Alle kleinen Dinge der gebauten Gegend */
export const pyramideClutter = (world: World, grid: LookGrid): Part[] =>
  clutterSpots(world, grid).flatMap((s) => clutterParts(s.x, s.y, grid.cell(s.x, s.y).h, s.to, s.kind));

/** Aussehen der Pyramide drinnen für die neutrale Szene */
export const PYRAMIDE_LOOK: InsideLook3D = {
  realm: 'pyramide',
  colors: PYRAMIDE_COLORS,
  skins: { wall: 'sandstein', floor: 'platte', floorMore: ['platte2', 'platte3'], band: 'band' },
  floorTones: PYRAMIDE_NOTES.halle.floor,
  drift: PYRAMIDE_COLORS.drift,
  bottom: 0.6,
  dark: PYRAMIDE_COLORS.dark,
  stair: PYRAMIDE_COLORS.stair,
  light: { sky: '#ffdcae', ground: '#3a2a1d', hemi: 0.5, bright: 1.2, near: 2.4, lantern: 1.5 },
  lanternGap: 6,
  wallReach: 2,
  // seit P8 die Wegweiser vor jeder Kammer (mitwachsen-pyramide-wegweiser.ts)
  things: (world, grid) => [
    ...pyramideThings(world, grid),
    ...pyramideClutter(world, grid),
    ...pyramideSigns(world, grid),
  ],
  notes: pyramideNotes,
  top: PYRAMIDE_TOP,
};
