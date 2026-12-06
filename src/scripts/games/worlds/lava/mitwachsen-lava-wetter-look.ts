// Wetter und Licht der Lava-Welt im Bild und Ton (Aufgabe 9 des Plans docs/games/lavawelt.md, #96), gleich für 2D und
// 3D – rein, ohne DOM und Three.js. Dinge (Quader wie in 3D): Geysirsteine mit Ziffer in Vanille, Glutbäume mit Krone
// wie eine Laterne (am Tag gedämpft), Blubberschlamm im Basalttopf. Körper je Bild (`View2D.bodies`): in der Dampfzeit
// pusten die Geysire nacheinander große, runde, weiße Wolken, die steigen und wachsen, und über dem mittleren steht ein
// kleiner Regenbogen in `RAINBOW_SOFT`; ein angestoßener Geysir pustet eine Wolke; hinter der oberen Klippe der
// Kochtopfberg, ein runder Vulkan mit glimmender Mulde und dem Lavafall wie Honig aus dem Glas, der alle 30 bis 40 s einen
// weißen Dampfring pustet (am Abend langsamer, nachts schläft er); Mulde und Lavafall kühlen wie See und Fluss ab
// (Herdplatte, `coolOf`), nachts ohne helles Band; Blasen im Glutsee und im Blubberschlamm; am Abend leuchten die
// Kronen der Glutbäume nacheinander von der Bucht zum Bett. Bei reduzierter Bewegung und `RideAt.calm` keine Teilchen: Die Wolken der Dampfzeit stehen
// still, der Regenbogen steht ganz da, keine Ringe, Blasen oder Bänder im Lavafall. Seit #137 Aufgabe 3 brennen auf den
// Kronen der Glutbäume kleine Flammen (am Tag klein und fest, am Abend groß und langsam wiegend,
// mitwachsen-lava-feuer-look.ts) und die Lava ist rot bis gelbweiß; Dampf bleibt weiß, nichts Begehbares glüht. Die Töne dazu: mitwachsen-lava-wetter-ton.ts. Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Wetter und Licht)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { dress } from '../../../../data/games/mitwachsen-fine';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { weatherLook } from '../../mitwachsen-weather';
import { LAVA_TOP, type World } from '../../mitwachsen-world';
import {
  bubbleStage,
  bumpPuff,
  coolOf,
  fieldsOf,
  geyserPuff,
  inLava,
  lakeBeat,
  lakeBubbles,
  lavaField,
  ringAt,
  treesLit,
} from './mitwachsen-lava-wetter';
import { COOL_STEPS, coolStep } from '../../mitwachsen-glut-block';
import { litFlames, stillFire, sway, treeFlameBoxes } from './mitwachsen-lava-feuer-look';

const STEIN: Fine = {};
const PX = 0.08; // ein Pixel der Ziffer auf dem Geysirstein
/* ---------- Dinge ---------- */

/** Geysirstein: runder heller Stein, oben die Ziffer (`note`, 1 … 3) in Vanille */
export function geyserBoxes(c: Cell, x: number, y: number): Box[] {
  const { side, top, digit } = C.geysir;
  const h = c.h;
  const out: Box[] = [
    [x + 0.14, y + 0.14, h, 0.72, 0.72, 0.16, side, top, undefined, STEIN],
    [x + 0.22, y + 0.22, h + 0.16, 0.56, 0.56, 0.1, side, top, undefined, STEIN],
  ];
  (DIGITS[c.note ?? 1] ?? []).forEach((line, row) =>
    [...line].forEach((ch, col) => {
      if (ch === '#') out.push([x + 0.38 + col * PX, y + 0.3 + row * PX, h + 0.26, PX, PX, 0.012, digit, digit]);
    }),
  );
  return out;
}

/**
 * Glutbaum: dunkler Stamm, runde Krone aus Glut wie eine Laterne, am Tag gedämpft (leuchten: `crownLit`); obenauf seit
 * #137 Aufgabe 3 drei kleine Flammen (fest, `treeFlameBoxes`)
 */
export function treeBoxes(c: Cell, x: number, y: number): Box[] {
  const t = C.tree;
  const h = c.h;
  return [
    [x + 0.38, y + 0.38, h, 0.24, 0.24, 1.05, t.bark, t.barkTop, undefined, { skin: 'holz' }],
    [x + 0.1, y + 0.1, h + 1.0, 0.8, 0.8, 0.55, t.crown, t.crownTop],
    [x + 0.22, y + 0.22, h + 1.55, 0.56, 0.56, 0.3, t.crown, t.crownTop],
    ...(treeFlameBoxes(x, y, h) as Box[]),
  ];
}

/**
 * Runde Scheibe aus zwei gekreuzten Quadern (wie die Stufen des Kochtopfbergs): Mitte (cx, cy), Halbmesser r, Höhe z,
 * Dicke h (Feinere Lava, Aufgabe 16: rund statt eckig)
 */
function disc(cx: number, cy: number, r: number, z: number, h: number, side: string, top: string, fine?: Fine): Box[] {
  const k = r * 0.62;
  return [
    [cx - r, cy - k, z, 2 * r, 2 * k, h, side, top, undefined, fine],
    [cx - k, cy - r, z, 2 * k, 2 * r, h, side, top, undefined, fine],
  ];
}

/** Blubberschlamm: niedriger runder Topf aus Basalt, darin warmer brauner Schlamm, rund (Aufgabe 16) */
export function mudBoxes(c: Cell, x: number, y: number): Box[] {
  const m = C.mud;
  return [
    ...disc(x + 0.5, y + 0.5, 0.46, c.h, 0.2, m.rim, m.rimTop, STEIN),
    ...disc(x + 0.5, y + 0.5, 0.36, c.h + 0.2, 0.02, m.mud, m.mud),
  ];
}

/** Dinge von Wetter und Licht je Deko-Art, sonst null */
export function wetterBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.deco === 'geysir') return geyserBoxes(c, x, y);
  if (c.deco === 'glutbaum') return treeBoxes(c, x, y);
  return c.deco === 'lavamud' ? mudBoxes(c, x, y) : null;
}

/** Für die Ansichten (Haken `drawDeco`) */
export const wetterDeco: DrawDeco = (_world, c, x, y) => wetterBoxes(c, x, y);

/* ---------- Farben der Lava-Dinge zur Nacht (Herdplatte; Stufen wie die Block-Lava, mitwachsen-glut-block.ts) ---------- */

export { COOL_STEPS, coolStep };

const mixHex = (a: string, b: string, k: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16);
  const c = (i: number) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k);
  return `#${[0, 1, 2].map((i) => c(i).toString(16).padStart(2, '0')).join('')}`;
};

const PALETTES = Array.from({ length: COOL_STEPS + 1 }, (_, i) => {
  const k = i / COOL_STEPS;
  return {
    orange: mixHex(C.glut.orange, C.cool.orange, k),
    yellow: mixHex(C.glut.yellow, C.cool.yellow, k),
    glint: mixHex(C.glut.glint, C.cool.glint, k),
  };
});

/** Farben der Lava bei diesem Abkühlen (0 … 1, `coolOf`), in `COOL_STEPS` Stufen */
export const glutPalette = (cool: number) => PALETTES[coolStep(cool)]!;

/** Abkühlen der Lava aus Abend und Nacht der Szene (für die 2D-Ansicht und `View3D.cool`) */
export const coolNow = (sc: { evening?: number; night?: number }) => coolOf(sc.evening, sc.night);

/* ---------- Körper ---------- */

/** Blickrichtung der Körper, deren „vorn“ zum Tor zeigt (weg von der Klippe dahinter) */
export function facing(out: Point): Dir {
  if (out[1] < 0) return 's';
  if (out[1] > 0) return 'n';
  return out[0] > 0 ? 'w' : 'e';
}

/** Runde weiße Dampfwolke in Stufe `s` (1 … 4): drei Polster, jede Stufe größer */
const CLOUDS = new Map<number, readonly Part[]>();
export function cloudParts(s: number): readonly Part[] {
  let parts = CLOUDS.get(s);
  if (!parts) {
    const r = 0.28 + 0.16 * s;
    const { white, shade } = C.steam;
    parts = [
      [-r, -r * 0.75, 0, 2 * r, 1.5 * r, 0.55 * r, shade, white],
      [-r * 0.7, -r, r * 0.25, 1.4 * r, 2 * r, 0.55 * r, white, white],
      [-r * 0.5, -r * 0.5, r * 0.75, r, r, 0.45 * r, white, white],
    ];
    CLOUDS.set(s, parts);
  }
  return parts;
}

/** Ein Band des kleinen Regenbogens (0 außen … 5 innen) als Bogen quer zur Kamera, die Quader überlappen */
const band = (b: number): Part[] => {
  const r = 0.95 - b * 0.1;
  const w = (r * Math.PI) / 16 + 0.06;
  const color = RAINBOW_SOFT[b]!;
  return Array.from({ length: 17 }, (_, k): Part => {
    const a = (Math.PI * k) / 16;
    return [-0.04, r * Math.cos(a) - w / 2, r * Math.sin(a) - 0.07, 0.08, w, 0.14, color, color];
  });
};
const ARCS = new Map<number, readonly Part[]>();
export const arcParts = (bands: number): readonly Part[] => {
  let parts = ARCS.get(bands);
  if (!parts) ARCS.set(bands, (parts = Array.from({ length: bands }, (_, b) => band(b)).flat()));
  return parts;
};

/** Höhe der Dampfwolke über dem Stein: sie steigt, während sie wächst */
const puffZ = (p: number) => 0.45 + p * 1.6;

/** Wolken der Geysire und der kleine Regenbogen im Dampf */
function geyserBodies(world: World, s: State, steam: number, at: RideAt): RideBody[] {
  const spots = fieldsOf(world, LAVA.geysers);
  const still = at.reduced || !!at.calm;
  const out: RideBody[] = [];
  spots.forEach(([x, y], k) => {
    const h = world.cell(x, y).h;
    const rhythm = steam > 0.2 ? (still ? 0.6 : geyserPuff(k, at.now)) : null;
    const bumped = bumpPuff(k + 1, s.tick);
    const p = bumped ?? rhythm;
    if (p === null) return;
    const stage = still ? 3 : Math.min(4, 1 + Math.floor(p * 4));
    out.push({
      id: `lava:geysir:${k}`,
      key: `lava:dampf:${stage}`,
      x,
      y,
      z: h + (still ? 0.9 : puffZ(p)),
      dir: 's',
      parts: cloudParts(stage),
      foot: 0,
      aloft: true,
    });
  });
  const mid = spots[1];
  if (steam > 0 && mid) {
    const bands = still ? RAINBOW_SOFT.length : Math.min(RAINBOW_SOFT.length, Math.ceil(steam * RAINBOW_SOFT.length));
    const z = world.cell(...mid).h + 2.4;
    out.push({
      id: 'lava:bogen',
      key: `lava:bogen:${bands}`,
      x: mid[0],
      y: mid[1],
      z,
      dir: 's',
      parts: arcParts(bands),
      foot: 0,
      aloft: true,
    });
  }
  return out;
}

/**
 * Der Kochtopfberg steht [quer, vom Tor weg] an `LAVA.berg`, mitten im Glutsee auf seiner Insel (#125 Aufgabe 2: vorher
 * als Bild hinter der oberen Klippe); gezeichnet ab der Mitte der Insel, auch über dem Nebel (`landmark`): von überall
 * zu sehen
 */
export const BERG_AT = LAVA.berg;
/** So weit hinter `BERG_AT` liegt die Mitte des Bergs (seit dem Krater genau dort) */
const BACK = 0;
/** Stufen des Bergs: Halbmesser, Unterkante, Oberkante (so schmal, dass er auf seiner Insel steht) */
const LAYERS = [
  [4.2, 0, 3],
  [3.4, 3, 5.5],
  [2.6, 5.5, 7.5],
  [1.9, 7.5, 9],
] as const;
/** Bis hierher (Felder ab der Mitte) reicht die Insel; dahinter fällt der Lavafall in den See */
const SHORE = LAVA.lake.island + 0.4;
/** Höhe der Mulde oben */
export const CRATER = 9;

/** Lagen des Lavafalls: wie weit vor der Stufe, halbe Breite, Farben (Seite, oben), wie hoch über der Stufenkante */
const STRANDS = (g: { orange: string; yellow: string; glint: string }) =>
  [
    [0, 0.45, g.orange, g.yellow, 0],
    [0.03, 0.26, g.yellow, g.yellow, 0.015],
    [0.05, 0.07, g.glint, g.glint, 0.03],
  ] as const;

/**
 * Der Kochtopfberg: runde Stufen aus Basalt mit Moospolstern, oben die Mulde (glimmt), vorn der Lavafall; beide in den
 * Farben der Lava bei der Stufe `step` des Abkühlens (0 … `COOL_STEPS`, Herdplatte wie See und Fluss)
 */
const BERGE = new Map<number, readonly Part[]>();
export function bergParts(step: number): readonly Part[] {
  const had = BERGE.get(step);
  if (had) return had;
  const b = C.berg;
  const g = glutPalette(step / COOL_STEPS);
  const c = -BACK;
  const parts: Part[] = LAYERS.flatMap(([r, z0, z1]): Part[] => [
    [c - r, -r * 0.62, z0, 2 * r, 1.24 * r, z1 - z0, b.side, b.top, undefined, STEIN],
    [c - r * 0.62, -r, z0, 1.24 * r, 2 * r, z1 - z0, b.side, b.top, undefined, STEIN],
  ]);
  parts.push(
    // Mulde wie unter einem Topfdeckel, rund (Aufgabe 16): außen Orange, innen Honig mit Glanz
    ...(disc(c, 0, 1.6, CRATER, 0.1, g.orange, g.yellow) as Part[]),
    ...(disc(c, 0, 0.7, CRATER + 0.1, 0.02, g.yellow, g.glint) as Part[]),
    [c - 3.4, 2.2, 3, 1.2, 1.0, 0.12, b.moss, b.moss], // Moospolster an den Stufenkanten
    [c + 1.2, -3.6, 5.5, 1.0, 1.2, 0.12, b.moss, b.moss],
  );
  // Lavafall wie Honig aus dem Glas: vorn an jeder Stufe hinunter und über ihre Kante, ohne Spritzer; fein (Aufgabe 16)
  // in drei Lagen wie ein runder Strang: außen Orange, davor schmaler Honig, ganz vorn ein dünner Glanz. Seit dem Krater
  // (#125 Aufgabe 2) läuft er unten über die Insel weiter und fällt eine Stufe tief in den See: der kurze Lavafall
  const foot = c + LAYERS[0][0] * 0.62;
  for (const [, half, side, top, lift] of STRANDS(g)) {
    parts.push([foot, -half, 0, SHORE - foot, 2 * half, 0.06 + lift, side, top]);
    parts.push([SHORE, -half, -1, 0.14, 2 * half, 1.06 + lift, side, top]);
  }
  LAYERS.forEach(([r, z0, z1], i) => {
    const f = c + r * 0.62;
    for (const [out, half, side, top] of STRANDS(g))
      parts.push([f - 0.02 + out, -half, z0, 0.14, 2 * half, z1 - z0, side, top]);
    const next = LAYERS[i + 1];
    if (next) {
      const n = c + next[0] * 0.62;
      for (const [, half, side, top, lift] of STRANDS(g))
        parts.push([n, -half, z1, f - n, 2 * half, 0.06 + lift, side, top]);
    }
  });
  BERGE.set(step, parts);
  return parts;
}

/** So viele Stufen hat das helle Band im Lavafall, je so viele ms (fein seit Aufgabe 16: doppelt so viele, halb so lang) */
export const FALL_STEPS = 16;
const FALL_MS = 225;
/**
 * Helles Band, das durch den Lavafall hinunterwandert (Stufe `i`, oben 0), im Glanz der Lava bei der Stufe `step`: ein
 * schmaler Glanz vorn, dahinter ein breiterer, weicher Saum in Gelb
 */
const FALLS = new Map<string, readonly Part[]>();
export function fallBand(i: number, step: number): readonly Part[] {
  const k = `${i}:${step}`;
  let parts = FALLS.get(k);
  if (!parts) {
    const c = -BACK;
    const z = CRATER - 0.3 - (i * (CRATER - 0.4)) / (FALL_STEPS - 1);
    const layer = LAYERS.find(([, z0, z1]) => z >= z0 && z <= z1) ?? LAYERS[0];
    const f = c + layer[0] * 0.62 + 0.16; // vor den drei Lagen des Falls
    const { glint, yellow } = glutPalette(step / COOL_STEPS);
    FALLS.set(
      k,
      (parts = [
        [f, -0.2, z, 0.06, 0.4, 0.2, glint, glint],
        [f - 0.03, -0.34, z - 0.06, 0.06, 0.68, 0.32, yellow, yellow],
      ]),
    );
  }
  return parts;
}

/** Dampfring in Stufe `s` (1 … 4): zehn runde weiße Polster im Kreis, jede Stufe größer und höher (immer weiß) */
const RINGS = new Map<number, readonly Part[]>();
export function ringParts(s: number): readonly Part[] {
  let parts = RINGS.get(s);
  if (!parts) {
    const R = 0.7 + 0.35 * s;
    const z = CRATER + 0.6 + s * 0.8;
    const color = C.steam.white;
    const t = 0.32 - 0.03 * s;
    parts = Array.from({ length: 10 }, (_, i): Part => {
      const a = (Math.PI * 2 * i) / 10;
      return [-BACK + R * Math.cos(a) - t, R * Math.sin(a) - t, z, 2 * t, 2 * t, t * 1.2, color, color];
    });
    RINGS.set(s, parts);
  }
  return parts;
}

/**
 * Berg, Lavafall und Dampfring. Mulde und Fall kühlen wie See und Fluss (`coolOf` aus `RideAt.evening` und `night`);
 * ganz abgekühlt läuft kein helles Band mehr hinunter
 */
function bergBodies(world: World, s: State, at: RideAt): RideBody[] {
  const g = world.gates.get('lava');
  const field = lavaField(world);
  if (!g || !field) return [];
  const [x, y] = field(...BERG_AT);
  const dir = facing(g.out);
  const still = at.reduced || !!at.calm;
  const asleep = s.sleeping;
  const step = coolStep(coolOf(at.evening, at.night));
  // liegt der Berg zur Kamera hin (die Welt vor dem Tor nach unten), wird er durchscheinend, wenn die Figur nah ist
  const near = dir === 'n' && Math.max(Math.abs(s.player.x - x), Math.abs(s.player.y - y)) <= 16;
  const z = world.cell(x, y).h; // auf der Insel
  const spot = { x, y, z, dir, foot: 0, landmark: true as const, ...(near ? { sheer: true as const } : {}) };
  const out: RideBody[] = [{ id: 'lava:berg', key: `lava:berg:${step}`, ...spot, parts: bergParts(step) }];
  if (still) return out;
  const i = Math.floor(at.now / FALL_MS) % FALL_STEPS;
  if (step < COOL_STEPS)
    out.push({ id: 'lava:fall', key: `lava:fall:${i}:${step}`, ...spot, parts: fallBand(i, step) });
  if (asleep) return out; // nachts schläft der Berg
  const p = ringAt(at.now, at.warm ? T.evening : 1);
  if (p !== null) {
    const rise = Math.min(4, 1 + Math.floor(p * 4));
    out.push({
      id: 'lava:ring',
      key: `lava:ring:${rise}`,
      ...spot,
      ...(rise >= 3 ? { sheer: true as const } : {}),
      parts: ringParts(rise),
    });
  }
  return out;
}

/** Blase im See (Stufe 1 … 3 wächst als Kuppel in Vanille und Gelb, 4: platzt als kleiner weißer Hauch) */
const BUBBLE_PARTS = new Map<string, readonly Part[]>();
export function bubbleParts(stage: number, mud: boolean): readonly Part[] {
  const k = `${stage}:${mud}`;
  let parts = BUBBLE_PARTS.get(k);
  if (!parts) {
    const [side, top] = mud ? [C.mud.bubble, C.mud.bubble] : [C.glut.yellow, C.glut.glint];
    if (stage < 4) {
      const r = (mud ? 0.06 : 0.1) * (stage + 1);
      parts = [[-r, -r, 0, 2 * r, 2 * r, r * 0.8, side, top]];
    } else {
      parts = [0, 1, 2, 3].map((i): Part => {
        const a = (Math.PI * i) / 2;
        return [
          0.22 * Math.cos(a) - 0.04,
          0.22 * Math.sin(a) - 0.04,
          0.1,
          0.08,
          0.08,
          0.08,
          C.steam.white,
          C.steam.white,
        ];
      });
    }
    BUBBLE_PARTS.set(k, parts);
  }
  return parts;
}

/** Lage des Blubberschlamms als Liste (fest, so merkt `fieldsOf` sie je Welt einmal) */
export const MUD = [LAVA.mud] as const;

/** Takt der zwei Blasen im Blubberschlamm */
export const mudBeat = (i: number) => ({ period: T.mud, shift: i * 1100 });

/** Blasen im Glutsee und im Blubberschlamm (keine bei reduzierter Bewegung und `calm`) */
function bubbleBodies(world: World, at: RideAt): RideBody[] {
  if (at.reduced || at.calm) return [];
  const out: RideBody[] = [];
  lakeBubbles(world).forEach(([x, y], i) => {
    const { period, shift } = lakeBeat(i);
    const { stage } = bubbleStage(at.now, period, shift);
    if (stage)
      out.push({
        id: `lava:blase:${i}`,
        key: `lava:blase:${stage}:false`,
        x,
        y,
        z: LAVA_TOP,
        dir: 's',
        parts: bubbleParts(stage, false),
        foot: 0,
      });
  });
  const mud = fieldsOf(world, MUD)[0];
  if (mud && world.cell(...mud).deco === 'lavamud')
    [0, 1].forEach((i) => {
      const { period, shift } = mudBeat(i);
      const { stage } = bubbleStage(at.now, period, shift);
      const z = world.cell(...mud).h + 0.22;
      const dx = i ? 0.15 : -0.12;
      if (stage)
        out.push({
          id: `lava:schlamm:${i}`,
          key: `lava:blase:${stage}:true`,
          x: mud[0] + dx,
          y: mud[1] + dx / 2,
          z,
          dir: 's',
          parts: bubbleParts(stage, true),
          foot: 0,
        });
    });
  return out;
}

/**
 * Leuchtende Krone eines Glutbaums: etwas größer als die gedämpfte, wie eine Laterne von innen (Halo); die Flammen darüber
 * kommen seit #137 Aufgabe 3 dazu (`crownParts`)
 */
export const CROWN_LIT: readonly Part[] = dress(
  [
    [-0.42, -0.42, 0.98, 0.84, 0.84, 0.59, C.tree.lit, C.tree.litTop],
    [-0.3, -0.3, 1.55, 0.6, 0.6, 0.32, C.tree.litTop, C.tree.litTop],
  ],
  { [C.tree.lit]: { halo: true } },
);

/** Leuchtende Krone mit ihren Flammen im Wiegen `f` (0 … 2), je Stufe einmal gebaut */
const CROWNS = new Map<number, readonly Part[]>();
export function crownParts(f: number): readonly Part[] {
  let parts = CROWNS.get(f);
  if (!parts) CROWNS.set(f, (parts = [...CROWN_LIT, ...litFlames(f)]));
  return parts;
}

/** Der große Glutbaum auf dem Terrassenberg (eigene Liste für `fieldsOf`) */
const NEST = [LAVA.nest];

/**
 * Kronen der Glutbäume, die gerade leuchten (am Abend nacheinander von der Bucht zum Bett, nachts alle); der große
 * Glutbaum auf dem Terrassenberg geht mit dem letzten an
 */
function crownBodies(world: World, at: RideAt): RideBody[] {
  const lit = treesLit(!!at.warm, at.now, at.reduced);
  const nest = lit >= LAVA.trees.length ? fieldsOf(world, NEST) : [];
  return [...fieldsOf(world, LAVA.trees).slice(0, lit), ...nest]
    .filter(([x, y]) => world.cell(x, y).deco === 'glutbaum')
    .map(([x, y], k): RideBody => {
      const f = sway(at.now, stillFire(at), k * 211); // jede Krone wiegt sich zu ihrer eigenen Zeit
      return {
        id: `lava:krone:${k}`,
        key: `lava:krone:${f}`,
        x,
        y,
        z: world.cell(x, y).h,
        dir: 's',
        parts: crownParts(f),
        foot: 0,
        glow: true,
      };
    });
}

/** Körper je Bild in der Lava-Welt: Geysirwolken und Regenbogen, Berg, Lavafall und Ring, Blasen, leuchtende Kronen */
export function wetterBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!inLava(world, state)) return [];
  const steam = weatherLook(world.seed, state.day, state.tick - state.dayStart, 'lava').steam ?? 0;
  return [
    ...geyserBodies(world, state, steam, at),
    ...bergBodies(world, state, at),
    ...bubbleBodies(world, at),
    ...crownBodies(world, at),
  ];
}
