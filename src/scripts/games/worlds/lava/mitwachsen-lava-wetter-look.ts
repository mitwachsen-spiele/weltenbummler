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
// mitwachsen-lava-feuer-look.ts) und die Lava ist rot bis gelbweiß; Dampf bleibt weiß, nichts Begehbares glüht. Seit
// #137 Aufgabe 4 ist der Kochtopfberg (auf seiner Insel im Glutsee) ein feines Modell wie die Bäume: schlanker Kegel aus
// sieben runden Stufen, Kraterrand, Lavarinnen, glühende Risse, im Krater eine Flamme, darüber Rauch und Funken.
// Die Töne dazu: mitwachsen-lava-wetter-ton.ts. Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Wetter und Licht)

import type { Fine, Part } from '../../../../lib/games/front';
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
  treesLit,
} from './mitwachsen-lava-wetter';
import { COOL_STEPS, coolStep } from '../../mitwachsen-glut-block';
import { litFlames, stillFire, sway, treeFlameBoxes } from './mitwachsen-lava-feuer-look';
import { bergBodies, disc } from './mitwachsen-lava-berg-look';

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
/** Abkühlen der Lava aus Abend und Nacht der Szene (für die 2D-Ansicht und `View3D.cool`) */
export const coolNow = (sc: { evening?: number; night?: number }) => coolOf(sc.evening, sc.night);

/* ---------- Körper ---------- */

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
