// Pyramide von innen – Bild und Ton der Geheimgänge und der Geschichte des Pharaos (#234 P11), gleich für 2D und 3D –
// rein, ohne DOM und Three.js. Alles sind Körper (`RideBody`, wie die Wesen aus P9): 2D zeichnet sie drinnen von oben, 3D
// in der Szene drinnen über der Schulter und von oben (eine Engine). Eigene, einfache, freundliche Formen; kein Rot, kein
// Gold (Gold nur für Aktionen):
// - Käferwand: eine helle Steinplatte im Mauerwerk mit einem gemalten blaugrünen Käfer, der eine Sonnenkugel hält. Ist
//   sie offen, gleitet sie in gut einer Sekunde zur Seite und gibt eine warme, dunkle Öffnung frei. Auf der anderen Seite
//   hängt dasselbe Käferbild, das sich nie öffnet. Seit #255 K3 steht neben der Käferwand derselbe Wegweiser wie auf
//   der Lichtung, mit dem Bett, als Zeichen für den Weg zurück (neutral: `wayBackSign`, hinter `WEGWEISER_LIVE`).
// - Spiegel: eine runde Scheibe aus hellem Metall in einem Rahmen aus dunklem Holz, an der Wand. Leuchtet er (ein
//   Sonnenstück), ist die Scheibe warm wie die Sonne und hat kurze Strahlen; vor ihm liegen helle Flecken im Gang, so weit
//   der Strahl reicht, und sie glimmen im Dunkel (`beacon`, von oben je eine Lichtinsel). Der Gang bleibt hell.
// - Sonnenscheibe im Deckel des Sarkophags: aus, matt und braun; wieder an, warm mit Strahlen.
// - Lichtschacht: ein heller Fleck am Boden, darin steigen kleine Lichtkörnchen langsam auf.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (die Wand ist offen oder zu, die Körnchen
// stehen), die Töne bleiben.
// Töne (Liste „Alle Töne drinnen“ in docs/games/pyramide-innen.md, geprüft): nur als Antwort auf Hineinlaufen, kurz und
// leise, aus der Pentatonik; nichts im Takt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir, Part } from '../../../../lib/games/front';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { SLIDE, geheimOf, geheimOpen, type Geheim } from './mitwachsen-pyramide-geheim';
import { wayBackSign } from '../../mitwachsen-inside-geheim';
import { wayBackBody } from '../../mitwachsen-wegweiser-look';
import { floorOf } from './mitwachsen-pyramide-glitzi';
import { sonneOf, storyOf, type Spiegel } from './mitwachsen-pyramide-sonne';

/** Farben: Sandstein, dunkles Holz, helles Metall, warmes Licht, der Käfer wie die Skarabäen (kein Rot, kein Gold) */
export const SONNE_COLORS = {
  slab: '#d2b48a',
  slabTop: '#e2c9a2',
  rim: '#8a6a44',
  hole: '#3b2a1a',
  shell: '#3e6f91',
  shellTop: '#5d93b4',
  shellDark: '#2a4658',
  legs: '#33404a',
  ball: '#f29a4a',
  ballTop: '#ffc27c',
  wood: '#6e4a2c',
  woodTop: '#8a6040',
  silver: '#c9d2d4',
  silverTop: '#e8eeee',
  glint: '#ffffff',
  warm: '#ffe29a',
  warmTop: '#fff1c8',
  sun: '#ffbe66',
  sunTop: '#ffe09a',
  ray: '#ffd98a',
  dull: '#7d6a52',
  dullTop: '#8e7b62',
  beamOut: '#a07a4f',
  beamMid: '#ad8656',
  beamCore: '#b9915e',
  shaft: '#e0bb84',
  shaftTop: '#ecc994',
  mote: '#fff6dc',
} as const;

const C = SONNE_COLORS;

/** Ein Quader im Modell: vorn, rechts, unten, Länge, Breite, Höhe (um die Mitte des Körpers) */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top: string | null = null,
): Part => [f, r, z, lf, wr, h, color, top];

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));

/** Eine Scheibe aus zwei Kreuz-Quadern (rund genug), flach an der Wand vorn bei `f`, Mitte `z`, Radius `rad` */
function disc(f: number, depth: number, z: number, rad: number, color: string, top: string | null = null): Part[] {
  const k = rad * 0.72;
  return [bx(f, -rad, z - k, depth, rad * 2, k * 2, color, top), bx(f, -k, z - rad, depth, k * 2, rad * 2, color, top)];
}

/** Kurze Strahlen rings um eine Scheibe (acht, flach an der Wand) */
function rays(f: number, depth: number, z: number, from: number, len: number): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const [cr, cz] = [Math.cos(a) * (from + len / 2), Math.sin(a) * (from + len / 2)];
    const w = 0.06;
    const flat = i % 4 === 0; // waagerecht
    const up = i % 4 === 2; // senkrecht
    out.push(
      flat
        ? bx(f, cr - len / 2, z + cz - w / 2, depth, len, w, C.ray)
        : up
          ? bx(f, cr - w / 2, z + cz - len / 2, depth, w, len, C.ray)
          : bx(f, cr - w, z + cz - w, depth, w * 2, w * 2, C.ray),
    );
  }
  return out;
}

/**
 * Der gemalte Käfer mit seiner Sonnenkugel, flach an der Wand (vorn bei `f`), Mitte quer `r0`, unten bei `z0`, Größe `k`
 */
function beetle(f: number, r0: number, z0: number, k: number): Part[] {
  const d = 0.012;
  return [
    ...[-1, 1].flatMap((s) =>
      [0.12, 0.26, 0.4].map((z) =>
        bx(f, r0 + s * 0.2 * k - (s < 0 ? 0.12 * k : 0), z0 + z * k, d, 0.12 * k, 0.04 * k, C.legs),
      ),
    ),
    bx(f, r0 - 0.19 * k, z0 + 0.06 * k, d, 0.38 * k, 0.42 * k, C.shell, C.shellTop),
    bx(f + d, r0 - 0.012 * k, z0 + 0.08 * k, d, 0.024 * k, 0.38 * k, C.shellDark),
    bx(f, r0 - 0.11 * k, z0 + 0.48 * k, d, 0.22 * k, 0.1 * k, C.shellDark),
    ...disc(f, d, z0 + 0.74 * k, 0.15 * k, C.ball, C.ballTop),
  ];
}

/** Die Steinplatte mit Rahmen und Käfer, 2 Felder breit, an der Wand vorn bei `f`, quer um `r0` versetzt */
function slabParts(f: number, r0: number): Part[] {
  return [
    bx(f - 0.05, r0 - 0.95, 0, 0.05, 1.9, 1.94, C.rim),
    bx(f - 0.065, r0 - 0.88, 0.07, 0.02, 1.76, 1.8, C.slab, C.slabTop),
    ...beetle(f - 0.077, r0, 0.55, 1.6),
  ];
}

/**
 * Die Käferwand: zu, beim Gleiten (`p` 0 … 1, so weit zur Seite, vorher ein Stück in die Wand hinein) und offen mit
 * dunkler Öffnung
 */
export function kaeferwandParts(p: number): Part[] {
  const open = p > 0 ? [bx(0.44, -0.86, 0, 0.06, 1.72, 1.7, C.hole)] : []; // vor dem Fries (0,03 vor der Wand)
  // erst ein Stück in die Wand hinein, dann zur Seite: so verschwindet sie im Mauerwerk und deckt nichts daneben zu
  const into = Math.min(1, p * 3) * 0.12;
  return [
    ...open,
    ...slabParts(0.5 + into, p * 1.9),
    ...floorPlate(p > 0.5 ? [...BEETLE_FLAT, ...GAP_FLAT] : BEETLE_FLAT),
  ];
}

/** Das Käferbild auf der anderen Seite: wie die Käferwand, nur zu */
export const kaeferbildParts = (): Part[] => [...slabParts(0.5, 0), ...floorPlate(BEETLE_FLAT)];

/** Der Spiegel an der Wand (vorn bei 0,5): Rahmen, Scheibe; leuchtet er, warm mit Strahlen */
export function spiegelParts(lit: boolean): Part[] {
  const z = 0.95;
  return [
    ...disc(0.43, 0.07, z, 0.46, C.wood, C.woodTop),
    ...disc(0.4, 0.04, z, 0.38, lit ? C.warm : C.silver, lit ? C.warmTop : C.silverTop),
    ...(lit
      ? [...disc(0.39, 0.012, z, 0.2, C.sun, C.sunTop), ...rays(0.42, 0.03, z, 0.5, 0.22)]
      : [bx(0.39, -0.2, z + 0.12, 0.01, 0.14, 0.05, C.glint)]),
    ...floorPlate(mirrorFlat(lit)),
  ];
}

/**
 * Der Strahl am Boden: ein langes, warmes Band über beide Felder des Gangs, nach innen heller (drei Lagen in warmem
 * Sand, ohne Schatten gezeichnet: weich wie Licht, nicht grell): je Lage die halbe Breite quer zum Gang, Höhe, Farbe
 */
const STRAHL_LAGEN = [
  [0.92, 0.006, C.beamOut],
  [0.62, 0.009, C.beamMid],
  [0.26, 0.012, C.beamCore],
] as const;
/** Ein Lichtpunkt im Strahl: kaum zu sehen, er glimmt im Dunkel (`beacon`) */
export const GLOW_PARTS: readonly Part[] = [bx(-0.03, -0.03, 0, 0.06, 0.06, 0.013, C.beamCore, C.beamCore)];

/**
 * Eine eingelegte Platte im Boden vor einer Wand (wie bei den Wegweisern aus P8: von oben sieht man eine Wand nur von
 * Süden), vorn bei `f` an der Wand, quer um 0: das Bild `pic` darauf
 */
function floorPlate(pic: readonly Part[]): Part[] {
  return [
    bx(0.04, -0.42, 0, 0.42, 0.84, 0.014, C.rim),
    bx(0.07, -0.36, 0, 0.36, 0.72, 0.02, C.slab, C.slabTop),
    ...pic,
  ];
}
/** Der Käfer flach im Boden (für die Platte vor der Käferwand), Kopf und Kugel zur Wand */
const BEETLE_FLAT: readonly Part[] = [
  bx(0.11, -0.13, 0, 0.18, 0.26, 0.026, C.shell, C.shellTop),
  bx(0.29, -0.06, 0, 0.05, 0.12, 0.026, C.shellDark),
  bx(0.34, -0.07, 0, 0.07, 0.14, 0.028, C.ball, C.ballTop),
];
/** Die offene Käferwand von oben: dunkler Spalt an der Wand */
const GAP_FLAT: readonly Part[] = [bx(0.38, -0.36, 0, 0.05, 0.72, 0.03, C.hole)];
/** Die Spiegelscheibe flach im Boden (von oben zu sehen), warm, wenn er leuchtet */
const mirrorFlat = (lit: boolean): Part[] => [
  bx(0.16, -0.16, 0, 0.26, 0.32, 0.026, lit ? C.warm : C.silver, lit ? C.warmTop : C.silverTop),
  bx(0.22, -0.08, 0, 0.14, 0.16, 0.03, lit ? C.sun : C.silverTop, lit ? C.sunTop : C.glint),
];

/** Eine runde Scheibe flach liegend (zwei Kreuz-Quader), Mitte, Radius, Dicke ab `z` */
function flatDisc(rad: number, z: number, h: number, color: string, top: string): Part[] {
  const k = rad * 0.72;
  return [bx(-k, -rad, z, k * 2, rad * 2, h, color, top), bx(-rad, -k, z, rad * 2, k * 2, h, color, top)];
}

/**
 * Die Sonnenscheibe, eingelegt in den Deckel des Sarkophags (liegt flach: von oben zu sehen), und dieselbe Sonne noch
 * einmal aufrecht oben an seiner Vorderseite, zum Pharao hin (`SONNE_FRONT`): Über der Schulter liegt der Deckel vor
 * dem Pharao über dem Bild, die Vorderseite aber ist über seinem Kopf zu sehen. Aus: matt und braun; an: warm mit
 * kurzen Strahlen rundum
 */
export function sonneParts(lit: boolean): Part[] {
  const spokes: Part[] = [];
  if (lit)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const [cf, cr] = [Math.cos(a) * 1.08, Math.sin(a) * 1.08];
      spokes.push(bx(cf - 0.08, cr - 0.08, 0, 0.16, 0.16, 0.03, C.ray, C.ray));
    }
  return [
    ...flatDisc(0.9, 0, 0.02, C.wood, C.woodTop),
    ...flatDisc(0.78, 0.02, 0.02, lit ? C.sun : C.dull, lit ? C.sunTop : C.dullTop),
    ...(lit ? flatDisc(0.4, 0.04, 0.02, C.warm, C.warmTop) : []),
    ...spokes,
    ...disc(SONNE_FRONT.f, 0.04, SONNE_FRONT.z, SONNE_FRONT.r, lit ? C.sun : C.dull, lit ? C.sunTop : C.dullTop),
    ...(lit
      ? [
          ...disc(SONNE_FRONT.f + 0.04, 0.012, SONNE_FRONT.z, SONNE_FRONT.r * 0.5, C.warm, C.warmTop),
          ...rays(SONNE_FRONT.f, 0.03, SONNE_FRONT.z, SONNE_FRONT.r + 0.08, 0.16),
        ]
      : []),
  ];
}

/**
 * Die aufrechte Sonne an der Vorderseite des Sarkophags: vorn so weit von der Mitte des Deckels (er ist 3 Felder tief,
 * die Vorderseite liegt 1,5 vor der Mitte), Mitte so tief unter dem Deckel, Halbmesser
 */
export const SONNE_FRONT = { f: 1.5, z: -0.38, r: 0.36 } as const;

/** Der Lichtschacht: ein heller Fleck am Boden über 2 × 2 Felder (je Lage die halbe Breite, Höhe, Farbe, oben) */
const SCHACHT_LAGEN = [
  [0.9, 0.012, C.beamMid, C.beamMid],
  [0.6, 0.016, C.shaft, C.shaftTop],
] as const;
/** Ein Lichtkörnchen */
const MOTE: readonly Part[] = [bx(-0.03, -0.03, 0, 0.06, 0.06, 0.06, C.mote, C.mote)];

/** Ein Körper der Geschichte (Kennung `innen:<id>`), drinnen immer zu sehen (kein Nebel) */
const body = (
  id: string,
  key: string,
  [x, y]: Point,
  z: number,
  dir: Dir,
  parts: readonly Part[],
  beacon = false,
  shine = beacon,
  flat = false,
): RideBody => ({
  id: `innen:${id}`,
  key: `innen:${key}`,
  x,
  y,
  z,
  dir,
  parts,
  landmark: true,
  foot: 0,
  ...(beacon ? { beacon: true as const } : {}),
  ...(shine ? { shine: true as const } : {}),
  ...(flat ? { flat: true as const } : {}),
});

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Ein Rechteck flach am Boden, auf der Karte in Kanten der Felder (ein Feld (x, y) reicht von x bis x + 1) */
type Flach = {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly h: number;
  readonly color: string;
  readonly top: string;
};

/**
 * Was flach am Boden liegt (Lichtband, Lichtschacht), als ein Körper je Reihe (`flat`), Blick nach Osten (vorn ist
 * Osten, rechts Süden), auf dem westlichsten Feld der Reihe: 2D zeichnet jede Reihe erst ihren Boden, dann was in ihr
 * steht, dann die Figur. Ein Körper über mehrere Reihen läge sonst unter dem Boden der späteren Reihen oder über einer
 * Figur weiter nördlich. Die Teile bleiben dieselben wie in einem Stück, nur auf die Reihen verteilt
 */
export function flatRows(id: string, key: string, rects: readonly Flach[], z: number, beacon = false): RideBody[] {
  const y0 = Math.floor(Math.min(...rects.map((q) => q.y0)));
  const y1 = Math.ceil(Math.max(...rects.map((q) => q.y1)));
  const x0 = Math.floor(Math.min(...rects.map((q) => q.x0)));
  const out: RideBody[] = [];
  for (let y = y0; y < y1; y++) {
    const parts = rects.flatMap((q): Part[] => {
      const [a, b] = [Math.max(q.y0, y), Math.min(q.y1, y + 1)];
      if (b <= a) return [];
      return [bx(q.x0 - (x0 + 0.5), a - (y + 0.5), 0, q.x1 - q.x0, b - a, q.h, q.color, q.top)];
    });
    if (!parts.length) continue;
    const first = y === y0;
    out.push(
      body(
        first ? id : `${id}:reihe${y - y0}`,
        `${key}:${JSON.stringify(parts)}`,
        [x0, y],
        z,
        'e',
        parts,
        beacon && first,
        true,
        true,
      ),
    );
  }
  return out;
}

/** Das Lichtband eines hellen Spiegels: über beide Felder des Gangs, die ganze Länge des Strahls, je Reihe ein Körper */
export function strahlBodies(m: Spiegel, h: number): RideBody[] {
  const cells = m.beam.flat();
  const [xs, ys] = [cells.map((p) => p[0]), cells.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  const ns = m.into === 'n' || m.into === 's'; // der Gang läuft nach Norden oder Süden: quer dazu ist Osten-Westen
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const rects = STRAHL_LAGEN.map(([w, hh, color]): Flach =>
    ns
      ? { x0: cx - w, x1: cx + w, y0, y1, h: hh, color, top: color }
      : { x0, x1, y0: cy - w, y1: cy + w, h: hh, color, top: color },
  );
  return flatRows(`band:${m.floor}`, 'band', rects, h);
}

/**
 * Wie weit die Käferwand zur Seite geglitten ist (0 … 1), aus dem Takt des Öffnens; ein Takt aus einem früheren Laden
 * (später als jetzt) heißt ganz offen, bei stillem Bild auch
 */
function slid(at: number | undefined, state: State, ride: RideAt): number {
  if (at === undefined) return 0;
  if (at > state.tick || still(ride)) return 1;
  const q = clamp01((state.tick - at + ride.frac) / SLIDE);
  return q * q * (3 - 2 * q);
}

/** Die Körper der Geheimgänge auf der Etage `floor` */
function geheimBodies(world: World, state: State, at: RideAt, floor: string): RideBody[] {
  const open = geheimOpen(state.packs);
  return geheimOf(world).flatMap((g) => {
    if (floorOf(world, g.from[0]!) !== floor) return [];
    const p = slid(open[g.id], state, at);
    const key = `kaeferwand:${Math.round(p * 20)}`;
    const h = (q: Point) => world.cell(q[0], q[1]).h;
    return [
      body(
        `${g.id}:wand`,
        key,
        mid(g.from[0]!, g.from[1]!),
        h(g.from[0]!),
        g.into,
        kaeferwandParts(Math.round(p * 20) / 20),
      ),
      body(`${g.id}:bild`, 'kaeferbild', mid(g.to[0]!, g.to[1]!), h(g.to[0]!), g.backTo, kaeferbildParts()),
      ...wayBack(world, g),
    ];
  });
}

/** Der Wegweiser am Geheimgang (#255 K3, hinter `WEGWEISER_LIVE`): derselbe wie auf der Lichtung, mit dem Bett */
function wayBack(world: World, g: Geheim): RideBody[] {
  const sign = wayBackSign(world, g);
  if (!sign) return [];
  const h = world.cell(Math.floor(sign.at[0]), Math.floor(sign.at[1])).h;
  return [wayBackBody(g.id, sign.at, h, sign.to, sign.facing)];
}

/** Die Körper der Geschichte auf der Etage `floor`: Spiegel, Flecken des Strahls, Sonnenscheibe, Lichtschacht */
function storyBodies(world: World, state: State, at: RideAt, floor: string): RideBody[] {
  const st = sonneOf(state.packs);
  const story = storyOf(world);
  const out: RideBody[] = [];
  for (const m of story.spiegel) {
    if (m.floor !== floor) continue;
    const lit = st.hell.includes(m.floor);
    const h = world.cell(m.from[0]![0], m.from[0]![1]).h;
    out.push(
      body(
        `spiegel:${m.floor}`,
        `spiegel:${lit ? 1 : 0}`,
        mid(m.from[0]!, m.from[1]!),
        h,
        m.into,
        spiegelParts(lit),
        lit,
      ),
    );
    if (!lit) continue;
    out.push(...strahlBodies(m, h));
    // Lichtinseln den Strahl entlang (von oben je eine, über der Schulter ein warmer Schein), jedes dritte Paar
    m.beam.forEach(([a, b], k) => {
      if (k % 3 === 1) out.push(body(`strahl:${m.floor}:${k}`, 'glimmen', mid(a, b), h, m.into, GLOW_PARTS, true));
    });
  }
  const sun = story.sonne;
  if (sun && floor === 'grabkammer') {
    const lit = st.sonne !== undefined;
    const top = world.cell(Math.floor(sun.disc[0]), Math.floor(sun.disc[1])).h;
    const z = Math.max(top, world.cell(Math.ceil(sun.disc[0]), Math.ceil(sun.disc[1])).h);
    out.push(body('sonne', `sonne:${lit ? 1 : 0}`, sun.disc, z, sun.faces, sonneParts(lit), lit));
    if (lit) {
      const c = sun.shaft.reduce<Point>((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
      const fz = world.cell(sun.shaft[0]![0], sun.shaft[0]![1]).h;
      const [sx, sy] = [c[0] + 0.5, c[1] + 0.5]; // Mitte des Schachts in Kanten der Felder
      const rects = SCHACHT_LAGEN.map(([w, hh, color, top]): Flach => ({
        x0: sx - w,
        x1: sx + w,
        y0: sy - w,
        y1: sy + w,
        h: hh,
        color,
        top,
      }));
      out.push(...flatRows('schacht', 'schacht', rects, fz, true));
      for (let i = 0; i < 6; i++) {
        const t = still(at) ? (i + 0.5) / 6 : (at.now / 4200 + i / 6) % 1;
        const p: Point = [c[0] + Math.cos(i * 2.1) * 0.55, c[1] + Math.sin(i * 2.1) * 0.55];
        out.push(body(`schacht:${i}`, 'korn', p, fz + 0.1 + t * 2.6, sun.faces, MOTE, false, true));
      }
    }
  }
  return out;
}

/**
 * Körper der Geheimgänge und der Geschichte im Bild (`View2D.bodies`, mit den Wesen), nur solange die Figur in der
 * Pyramide ist und nur auf ihrer Etage (die anderen sind nicht zu sehen)
 */
export function sonneBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('pyramide') || world.realm(state.player.x, state.player.y) !== 'pyramide') return [];
  const floor = floorOf(world, [state.player.x, state.player.y]);
  if (!floor) return [];
  return [...geheimBodies(world, state, at, floor), ...storyBodies(world, state, at, floor)];
}

/**
 * Die Töne der Geschichte (Liste „Alle Töne drinnen“): die Käferwand gleitet (weiches Rauschen um 0,9 kHz), der
 * Skarabäus gibt eine Kugel (G5 C6), ein Spiegel glänzt (E6), ein Sonnenstück (C5 E5 G5 A5), die Sonne leuchtet wieder
 * (C5 E5 G5 C6 E6). Kurz, leise, aus der Pentatonik
 */
export const SONNE_TOENE = {
  kaeferwand: [[900, 0.8, RAUSCHEN, 0.02, 1, 0]],
  kugel: [
    [783.99, 0.12, 'sine', 0.03, 1, 0],
    [1046.5, 0.18, 'sine', 0.028, 1, 0.1],
  ],
  spiegel: [[1318.51, 0.15, 'sine', 0.02, 1, 0]],
  sonnenstueck: [
    [523.25, 0.14, 'triangle', 0.03, 1, 0.08],
    [659.25, 0.14, 'triangle', 0.03, 1, 0.2],
    [783.99, 0.14, 'triangle', 0.03, 1, 0.32],
    [880, 0.3, 'triangle', 0.028, 1, 0.44],
  ],
  sonne: [
    [523.25, 0.16, 'triangle', 0.035, 1, 0.4],
    [659.25, 0.16, 'triangle', 0.035, 1, 0.52],
    [783.99, 0.16, 'triangle', 0.035, 1, 0.64],
    [1046.5, 0.16, 'triangle', 0.032, 1, 0.76],
    [1318.51, 0.1, 'sine', 0.025, 1, 0.88],
  ],
} satisfies Readonly<Record<string, readonly Scored[]>>;

/** Was der Geschichte gehört (Art im Ereignis `innenwesen`) */
export type SonneArt = keyof typeof SONNE_TOENE;

export function sonneScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || e.act !== 'antwort' || !(e.who in SONNE_TOENE)) return undefined;
  return SONNE_TOENE[e.who as SonneArt].map((t): Scored => [...t]);
}
