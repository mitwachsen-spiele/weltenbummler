// Aussehen der Orte und des Lava-Lebens der Lava-Welt (#125 Aufgabe 4 „Lava-Leben“, Orte statt Streu und der See als
// Herz), gleich für 2D und 3D – rein, ohne DOM und Three.js. Glutblumen am Rundweg (Kelche in Bernstein und Honig mit
// weichem Schein), Dampflöcher im Dampfgarten (heller Steinring, dunkles Loch; reihum steigt ein
// kleines weißes Wölkchen, `ventBodies`), Basaltsäulen des Säulenwalds (verschieden hoch, dunkel mit runder Kuppe, ohne
// Klangring: anders als die begehbare Orgel), Obsidiansplitter (dunkel, ab und zu glitzert einer kurz, `glintBodies`),
// der Glutstern (dunkle Platte mit Rissen in Honig wie ein Stern, fest), Farn im Farnhain (flach, begehbar, leuchtet
// nie). An der Lava: kleine Fontänen am Ufer des Glutsees (drei Honig-Würfelchen hüpfen nacheinander einen Block hoch,
// je Runde versetzt, `hopBodies`) und weiße Dampffäden über dem See (`threadBodies`). Im Herz des Glutsees steigt alle
// 20 bis 30 s langsam eine große Fontäne aus Blöcken auf, oben zerfällt sie in Würfelchen und sinkt zurück
// (`herzBodies`): ohne Licht auf dem Boden, ohne Spritzer ans Ufer. Alles stumm. Bewegtes ruht bei reduzierter Bewegung,
// bei „Kamera bewegen: aus“ (`calm`), in der Nacht und im Schlaf (dann schläft die Lava-Welt). Teil des Welt-Pakets der
// Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Orte statt Streu“)

import type { Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { lavaPlan } from './mitwachsen-lava';
import { inLava, lavaField } from './mitwachsen-lava-wetter';
import { hopFlame } from './mitwachsen-lava-feuer-look';
import { STAR_TOP } from './mitwachsen-lava-orte';

const K = C.orte;
const STEIN: Fine = {};
const BLATT: Fine = { skin: 'blatt' };
/** Kelche und der Glutstern leuchten weich (kompakt, `halo`, nur am Ding selbst) */
const SCHEIN: Fine = { halo: true };

/** Plätze der Kelche einer Glutblume im Feld [x, y, Höhe des Kelchs] */
const CUPS = [
  [0.32, 0.46, 0.4],
  [0.62, 0.38, 0.5],
  [0.5, 0.66, 0.32],
] as const;

/** Glutblume: ein Blattbüschel, darüber zwei oder drei Kelche (`note`) in Bernstein mit hellem Herz */
export function bloomBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const out: Box[] = [
    [x + 0.2, y + 0.28, h, 0.6, 0.48, 0.12, K.stem[0], K.stem[1], undefined, BLATT],
    [x + 0.3, y + 0.36, h + 0.12, 0.4, 0.32, 0.08, K.stem[0], K.stem[1], undefined, BLATT],
  ];
  for (const [cx, cy, up] of CUPS.slice(0, 2 + ((c.note ?? 0) % 2))) {
    out.push([x + cx - 0.02, y + cy - 0.02, h + 0.12, 0.04, 0.04, up - 0.12, K.stem[0], K.stem[1], undefined, BLATT]);
    out.push([x + cx - 0.1, y + cy - 0.1, h + up, 0.2, 0.2, 0.12, K.cup[0], K.cup[1], undefined, SCHEIN]);
    out.push([x + cx - 0.04, y + cy - 0.04, h + up + 0.12, 0.08, 0.08, 0.02, K.heart, K.heart]);
  }
  return out;
}

/** Dampfloch: heller, runder Steinring, in der Mitte ein dunkles Loch (der Dampf steigt als Körper, `ventBodies`) */
export function ventBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = K.vent;
  return [
    [x + 0.16, y + 0.16, h, 0.68, 0.68, 0.14, side, top, undefined, STEIN],
    [x + 0.24, y + 0.24, h + 0.14, 0.52, 0.52, 0.08, side, top, undefined, STEIN],
    [x + 0.38, y + 0.38, h + 0.22, 0.24, 0.24, 0.01, K.hole, K.hole],
  ];
}

/** Farn: fünf runde Wedel in Oliv (`note` 1 etwas kleiner). Flach, begehbar, leuchtet nie */
export function fernBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = K.fern;
  const s = c.note === 1 ? 0.8 : 1;
  const m = (v: number) => 0.5 + (v - 0.5) * s;
  return [
    [x + m(0.34), y + m(0.34), h, 0.32 * s, 0.32 * s, 0.08, side, top, undefined, BLATT],
    [x + m(0.14), y + m(0.42), h, 0.24 * s, 0.14 * s, 0.05, side, top, undefined, BLATT],
    [x + m(0.62), y + m(0.42), h, 0.24 * s, 0.14 * s, 0.05, side, top, undefined, BLATT],
    [x + m(0.42), y + m(0.14), h, 0.14 * s, 0.24 * s, 0.05, side, top, undefined, BLATT],
    [x + m(0.42), y + m(0.62), h, 0.14 * s, 0.24 * s, 0.05, side, top, undefined, BLATT],
  ];
}

/** So hoch ist eine Säule des Säulenwalds (Blöcke) je `note` 0 … 3 */
export const columnTall = (note: number) => 1 + 0.45 * Math.max(0, Math.min(3, note));

/**
 * Basaltsäule des Säulenwalds: ein dunkler, gerader Stamm aus einem Block (Seiten `C.shade`, oben `C.basalt`), oben eine
 * runde, gestufte Kuppe in Basalt, ohne Klangring; je `note` verschieden hoch. Bewusst anders als die Säulen der
 * Säulenorgel (gekreuzte Blöcke in `C.column` mit hellem Klangring), auf die man steigen kann: Diese hier sind fest
 */
export function columnBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const t = columnTall(c.note ?? 0);
  const [dark, mid] = C.basalt;
  return [
    [x + 0.24, y + 0.24, h, 0.52, 0.52, t, C.shade, dark, undefined, STEIN],
    [x + 0.3, y + 0.3, h + t, 0.4, 0.4, 0.08, dark, mid, undefined, STEIN],
    [x + 0.38, y + 0.38, h + t + 0.08, 0.24, 0.24, 0.06, dark, mid, undefined, STEIN],
  ];
}

/** Obsidiansplitter (`note` 0 … 2: Form): zwei bis drei schräg gestufte dunkle Blöcke, oben ein heller Glanzpunkt */
export function shardBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = C.obsidian;
  const n = c.note ?? 0;
  const out: Box[] = [
    [x + 0.22, y + 0.3, h, 0.36, 0.3, 0.5 + 0.1 * n, side, top, undefined, STEIN],
    [x + 0.46, y + 0.44, h, 0.3, 0.26, 0.32, side, top, undefined, STEIN],
  ];
  if (n !== 1) out.push([x + 0.3, y + 0.6, h, 0.2, 0.18, 0.22, side, top, undefined, STEIN]);
  out.push([x + 0.3, y + 0.36, h + 0.5 + 0.1 * n, 0.08, 0.08, 0.02, C.gloss, C.gloss]);
  return out;
}

/**
 * Glutstern: eine flache dunkle Basaltplatte, darin Risse in Honig wie ein Stern (vier gerade und vier schräge Strahlen
 * aus Blöckchen), in der Mitte ein helles Herz; fest, nur das kleine Herz hat einen weichen Schein (kompakt, `halo`)
 */
export function starBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = C.basalt;
  const [deep, honey] = K.crack;
  const z = h + STAR_TOP;
  const out: Box[] = [
    [x + 0.06, y + 0.06, h, 0.88, 0.88, 0.14, C.shade, side, undefined, STEIN],
    [x + 0.1, y + 0.1, h + 0.14, 0.8, 0.8, 0.06, side, top, undefined, STEIN],
    [x + 0.46, y + 0.14, z, 0.08, 0.72, 0.01, deep, honey],
    [x + 0.14, y + 0.46, z, 0.72, 0.08, 0.01, deep, honey],
  ];
  for (const [dx, dy] of [
    [0.22, 0.22],
    [0.7, 0.22],
    [0.22, 0.7],
    [0.7, 0.7],
  ] as const)
    out.push([x + dx, y + dy, z, 0.08, 0.08, 0.01, deep, honey]);
  out.push([x + 0.42, y + 0.42, z, 0.16, 0.16, 0.02, K.heart, K.heart, undefined, SCHEIN]);
  return out;
}

/** Die Dinge der Orte je Deko-Art, sonst null */
export function orteBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  switch (c.deco) {
    case 'glutblume':
      return bloomBoxes(c, x, y);
    case 'dampfloch':
      return ventBoxes(c, x, y);
    case 'lavafarn':
      return fernBoxes(c, x, y);
    case 'saeule':
      return columnBoxes(c, x, y);
    case 'splitter':
      return shardBoxes(c, x, y);
    case 'glutstern':
      return starBoxes(c, x, y);
    default:
      return null;
  }
}

/** Für die Ansichten (Haken `drawDeco`) */
export const orteDeco: DrawDeco = (_world, c, x, y) => orteBoxes(c, x, y);

/* ---------- Lava-Leben: bewegt, stumm ---------- */

/** Ruht das Lava-Leben gerade (reduzierte Bewegung, `calm`, Nacht, Schlaf, Figur nicht in der Lava-Welt)? */
const resting = (state: State, world: World, at: RideAt) =>
  at.reduced || at.calm || (at.night ?? 0) > 0.5 || !!state.sleeping || !inLava(world, state);

/**
 * Wie weit das Wölkchen am Dampfloch mit der Stelle `note` (0 … 5) im Kreis des Dampfgartens gerade ist (0 … 1), null:
 * gerade keins. Reihum: je Runde von `vent[0]` ms pustet eins nach dem anderen, je `vent[1]` ms später
 */
export function ventPuff(note: number, now: number): number | null {
  const [period, step, puff] = T.vent;
  const phase = (((now - note * step) % period) + period) % period;
  return phase < puff ? phase / puff : null;
}

/** Kleines rundes weißes Wölkchen in Stufe `s` (1 … 3): zwei Polster, jede Stufe größer */
const PUFFS = new Map<number, readonly Part[]>();
export function puffParts(s: number): readonly Part[] {
  let parts = PUFFS.get(s);
  if (!parts) {
    const r = 0.1 + 0.05 * s;
    const { white, shade } = C.steam;
    parts = [
      [-r, -r * 0.8, 0, 2 * r, 1.6 * r, 0.6 * r, shade, white],
      [-r * 0.6, -r * 0.6, r * 0.6, 1.2 * r, 1.2 * r, 0.5 * r, white, white],
    ];
    PUFFS.set(s, parts);
  }
  return parts;
}

/** Felder einer Art von Ding der Orte in dieser Welt (je Welt und Art einmal gesucht) */
const found = new WeakMap<World, Map<string, readonly Point[]>>();
export function orteOf(world: World, deco: 'dampfloch' | 'splitter'): readonly Point[] {
  let known = found.get(world);
  if (!known) found.set(world, (known = new Map<string, readonly Point[]>()));
  let out = known.get(deco);
  if (!out) {
    const at = lavaField(world);
    out = at ? [...lavaPlan().values()].map((c) => at(c.u, c.o)).filter((p) => world.cell(...p).deco === deco) : [];
    known.set(deco, out);
  }
  return out;
}

/** Wölkchen über den Dampflöchern des Dampfgartens: reihum, steigen und wachsen; ruhen wie alles Lava-Leben */
export function ventBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (resting(state, world, at)) return [];
  const out: RideBody[] = [];
  for (const [x, y] of orteOf(world, 'dampfloch')) {
    const c = world.cell(x, y);
    const p = ventPuff(c.note ?? 0, at.now);
    if (p === null) continue;
    const stage = Math.min(3, 1 + Math.floor(p * 3));
    out.push({
      id: `lava:dampf:${x},${y}`,
      key: `lava:dampf:${stage}`,
      x,
      y,
      z: c.h + 0.3 + 0.9 * p,
      dir: 's',
      parts: puffParts(stage),
      foot: 0,
    });
  }
  return out;
}

/** Glitzert der Splitter auf (x, y) gerade? Je Splitter eigener Takt (`glint`), nie alle zugleich */
export function glints(x: number, y: number, now: number): boolean {
  const [every, spread, show] = T.glint;
  const period = every + (hash(125, x, y, 41) % spread);
  const phase = (now + hash(125, x, y, 42)) % period;
  return phase < show;
}

/** Glitzern: ein kleines Kreuz aus hellen Würfelchen (Vanille), kein Licht, kein Funke */
const GLINT: readonly Part[] = [
  [-0.04, -0.04, 0, 0.08, 0.08, 0.08, C.gloss, C.gloss],
  [-0.14, -0.02, 0.03, 0.28, 0.04, 0.02, C.gloss, C.gloss],
  [-0.02, -0.14, 0.03, 0.04, 0.28, 0.02, C.gloss, C.gloss],
];

/** Glitzern über den Obsidiansplittern: kurz, je Splitter versetzt; ruht wie alles Lava-Leben */
export function glintBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (resting(state, world, at)) return [];
  return orteOf(world, 'splitter').flatMap(([x, y]): RideBody[] => {
    if (!glints(x, y, at.now)) return [];
    const c = world.cell(x, y);
    const z = c.h + 0.52 + 0.1 * (c.note ?? 0); // gleich über dem Glanzpunkt des Splitters
    return [
      {
        id: `lava:glitzer:${x},${y}`,
        key: 'lava:glitzer',
        x: x - 0.16,
        y: y - 0.1,
        z,
        dir: 's',
        parts: GLINT,
        foot: 0,
      },
    ];
  });
}

/* ---------- An der Lava: kleine Fontänen am Ufer und Dampffäden über dem See ---------- */

/** Wo die drei Würfelchen einer kleinen Fontäne aufsteigen (eng beieinander, im Feld) */
const HOP_AT = [
  [-0.14, -0.06],
  [0.12, -0.1],
  [0, 0.14],
] as const;

/**
 * Höhen der drei Würfelchen der kleinen Fontäne `k` zur Zeit `now` (je 0 … 1, ein Bogen hinauf und zurück, null: das
 * Würfelchen ruht gerade). Runde r der Fontäne beginnt bei r · `hop[0]` ms plus einem festen Versatz je Fontäne, dazu
 * je Runde bis ± `hop[1]` ms: So hüpfen sie nie zugleich und nie im Takt
 */
export function hopLifts(k: number, now: number): readonly (number | null)[] {
  const [every, jitter, hop, step] = T.hop;
  const shift = k * Math.round(every / 2.7);
  const r0 = Math.floor((now - shift) / every);
  const out: (number | null)[] = [null, null, null];
  for (const r of [r0 + 1, r0, r0 - 1]) {
    const start = shift + r * every + ((hash(125, k, r, 9) % (2 * jitter + 1)) - jitter);
    HOP_AT.forEach((_, i) => {
      const p = (now - start - i * step) / hop;
      if (p >= 0 && p < 1) out[i] = 4 * p * (1 - p);
    });
  }
  return out;
}

/** Ein Würfelchen der kleinen Fontäne: in den Farben der Block-Lava (seit #137 Orangerot) mit gelbweißem Glanz obenauf, ohne Licht */
const HOP: readonly Part[] = [[-0.08, -0.08, 0, 0.16, 0.16, 0.16, C.glut.yellow, C.glut.glint]];

/** Felder einer Liste von Lagen auf der Lava (je Welt und Liste einmal gesucht) */
type Spots = readonly (readonly [number, number])[];
const onLava = new WeakMap<World, Map<Spots, readonly Point[]>>();
function lavaSpots(world: World, list: Spots): readonly Point[] {
  let known = onLava.get(world);
  if (!known) onLava.set(world, (known = new Map<Spots, readonly Point[]>()));
  let out = known.get(list);
  if (!out) {
    const at = lavaField(world);
    out = at ? list.map(([u, o]) => at(u, o)).filter((p) => world.cell(...p).ground === 'lava') : [];
    known.set(list, out);
  }
  return out;
}

/** Die Felder der kleinen Fontänen am Ufer (`LAVA.orte.fontaenen`) in dieser Welt */
export const hopSpots = (world: World) => lavaSpots(world, LAVA.orte.fontaenen);
/** Die Felder der Dampffäden über dem See (`LAVA.orte.faeden`) in dieser Welt */
export const threadSpots = (world: World) => lavaSpots(world, LAVA.orte.faeden);

/**
 * Kleine Fontänen am Ufer des Glutsees: drei Würfelchen in Orangerot mit gelbweißer Oberseite hüpfen nacheinander
 * höchstens einen Block, darunter steht so lange eine kleine Flamme (#137 Aufgabe 3, `hopFlame`); stumm, ohne Licht
 */
export function hopBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (resting(state, world, at)) return [];
  return hopSpots(world).flatMap(([x, y], k) => {
    const z = world.cell(x, y).h;
    const lifts = hopLifts(k, at.now);
    return [
      ...hopFlame(k, x, y, lifts, at),
      ...lifts.flatMap((lift, i): RideBody[] => {
        const [dx, dy] = HOP_AT[i] ?? [0, 0];
        if (lift === null) return [];
        return [
          {
            id: `lava:huepfer:${k}:${i}`,
            key: 'lava:huepfer',
            x: x + dx,
            y: y + dy,
            z: z + 0.84 * lift,
            dir: 's',
            parts: HOP,
            foot: 0,
          },
        ];
      }),
    ];
  });
}

/**
 * Wie weit der Dampffaden `k` gerade ist (0 … 1), null: gerade keiner. Je Runde von `thread[0]` ms steigt einer nach
 * dem anderen, je `thread[1]` ms später
 */
export function threadAt(k: number, now: number): number | null {
  const [period, step, show] = T.thread;
  const phase = (((now - k * step) % period) + period) % period;
  return phase < show ? phase / show : null;
}

/** Dampffaden: drei dünne weiße Stücke übereinander, jedes etwas schmaler und leicht versetzt (kein Rauch, nie grau) */
const THREAD: readonly Part[] = [
  [-0.05, -0.05, 0, 0.1, 0.1, 0.34, C.steam.shade, C.steam.white],
  [-0.02, -0.06, 0.4, 0.08, 0.08, 0.3, C.steam.white, C.steam.white],
  [-0.06, -0.02, 0.76, 0.06, 0.06, 0.24, C.steam.white, C.steam.white],
];

/** Dampffäden über dem Glutsee: steigen langsam einer nach dem anderen; stumm, ruhen wie alles Lava-Leben */
export function threadBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (resting(state, world, at)) return [];
  return threadSpots(world).flatMap(([x, y], k): RideBody[] => {
    const p = threadAt(k, at.now);
    if (p === null) return [];
    const z = world.cell(x, y).h + 0.3 + 1.2 * p;
    return [{ id: `lava:faden:${k}`, key: 'lava:faden', x, y, z, dir: 's', parts: THREAD, foot: 0 }];
  });
}

/* ---------- Der See als Herz: die große stumme Fontäne ---------- */

/** So viele Stufen hat das Bild der Fontäne (je Stufe ein Modell) */
export const HERZ_STEPS = 12;
/** So hoch steigt die Fontäne (Blöcke über der Lava) */
export const HERZ_TALL = 2.4;

/**
 * Wie weit die große Fontäne zur Zeit `now` ist (0 … 1 über `show` ms), null: gerade keine. Runde k beginnt bei
 * k · `herz[0]` ms, versetzt um bis zu ± `herz[1]` ms (fest je Runde): So steigt sie alle 20 bis 30 s, nie im Takt
 */
export function herzAt(now: number): number | null {
  const [every, jitter] = T.herz;
  const k = Math.floor(now / every);
  for (const r of [k + 1, k, k - 1]) {
    const start = r * every + ((hash(125, r, 7) % (2 * jitter + 1)) - jitter);
    const t = now - start;
    if (t >= 0 && t < T.show) return t / T.show;
  }
  return null;
}

/**
 * Bild der Fontäne in Stufe `s` (0 … `HERZ_STEPS`; bis zur Hälfte steigt sie, danach sinkt sie): seit #137 Aufgabe 3 eine
 * Feuer-Fontäne, außen eine rote Säule mit orangerotem Kopf, innen ein Kern aus Honig mit gelbweißer Spitze, oben eine
 * Kappe in Gelbweiß; im Sinken zerfällt die Kappe in vier Funken, die eng bei der Säule bleiben (keine Spritzer ans
 * Ufer). Ohne `halo`: kein Licht auf dem Boden
 */
const HERZ = new Map<number, readonly Part[]>();
export function herzParts(s: number): readonly Part[] {
  let parts = HERZ.get(s);
  if (parts) return parts;
  const p = s / HERZ_STEPS;
  const lift = Math.sin(Math.PI * p); // sanft hinauf und wieder hinab
  const tall = Math.max(0.1, HERZ_TALL * lift);
  const { red, ember, honey, tip } = K.flame;
  const out: Part[] = [
    [-0.25, -0.25, 0, 0.5, 0.5, tall * 0.7, red, ember],
    [-0.15, -0.15, 0, 0.3, 0.3, tall, honey, tip],
  ];
  if (p <= 0.5) out.push([-0.2, -0.2, tall, 0.4, 0.4, 0.18, honey, tip]);
  else {
    const spread = 0.12 + 0.3 * (p - 0.5); // höchstens gut ein halbes Feld breit
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      out.push([dx * spread - 0.05, dy * spread - 0.05, tall + 0.05, 0.1, 0.1, 0.1, honey, tip]);
  }
  HERZ.set(s, (parts = out));
  return parts;
}

/** Körper der Fontäne bei Fortschritt `p` (0 … 1) mitten auf dem Feld (x, y) der Karte */
export function herzBody(x: number, y: number, z: number, p: number): RideBody {
  const s = Math.round(p * HERZ_STEPS);
  return { id: 'lava:herz', key: `lava:herz:${s}`, x, y, z, dir: 's', parts: herzParts(s), foot: 0 };
}

/**
 * Die große Fontäne im Herz des Glutsees (`LAVA.topf.bubble`, hinten im See, vom Bett und vom Rundweg aus zu sehen):
 * stumm, ohne Licht; ruht wie alles Lava-Leben. Während das Topfboot fährt, steigt sie nur an seinem zweiten Höhepunkt
 * (das zeichnet das Boot, mitwachsen-topf-look.ts)
 */
export function herzBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (resting(state, world, at) || state.ride?.id === 'topf') return [];
  const p = herzAt(at.now);
  const field = lavaField(world);
  if (p === null || !field) return [];
  const [x, y] = field(...LAVA.topf.bubble);
  return [herzBody(x, y, world.cell(x, y).h, p)];
}
