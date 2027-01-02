// Das Lichternetz von innen – Bild und Ton der Geschichte (#255 X7d), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Alles als Körper (`RideBody`, wie die Geschichten der anderen Orte), nur in der Zone der Figur:
// - Die Knoten: Ein wacher Knoten leuchtet lila über dem matten Knäuel am Boden, in der Mitte ein heller Kern, der über
//   ihm schwebt (glimmt: eine kleine Lichtinsel von oben). Beim Aufwachen wächst das Leuchten in `WACH` Takten von der
//   Mitte nach außen.
// - Die Fäden: Von jedem Knoten läuft ein Faden über den Boden bis zum Loch tiefer hinein, matt, solange der Knoten
//   schläft; wacht er auf, leuchtet der Faden Feld für Feld vom Knoten bis zum Loch (in `FADEN` Takten). Im Herz kommen
//   drei Fäden vom Loch bis an den großen Fadenknoten an, je wachen Knoten leuchtet einer. Von oben in 2D ist jedes Feld
//   ein eigener Körper (dort zählt die Reihe, sonst läge ein Faden über den Wänden), über der Schulter ein Körper je
//   Faden (ein Zeichenaufruf).
// - Der große Fadenknoten im Herz: ein runder Hügel aus Fäden, drei Ringe darum; je wachen Knoten leuchtet ein Ring. Ist
//   das Herz wach, leuchtet er ganz, darüber schwebt ein heller Kern, und acht Fäden vom Knoten über den Boden des
//   Schlussraums leuchten einer nach dem anderen auf („alle Fäden glimmen“, in `HERZ` Takten).
// - Die Sporenkammer: ein paar blasse Sporen schweben langsam auf (still: ein festes Bild).
// - Der Fadenvorhang in der Westwand des Herzens: ein Rahmen aus Wurzeln, darin hängen Fäden wie ein Vorhang. Läuft
//   Jonas hinein, rollt er sich in 1,2 s zu beiden Seiten, dahinter die Fadenröhre, Ring für Ring heller, an ihrem Ende
//   rund das lila Licht der Hutklappe. Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (#255 K3, hinter
//   `WEGWEISER_LIVE`).
// Gold nirgends (keine Aktion), kein Rot. Töne nur als Antwort, leise, kurz, aus der C-Pentatonik (Liste „Alle Töne im
// Lichternetz“ in docs/games/lichternetz.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Fine, Part } from '../../../../lib/games/front';
import { geheimBodies } from '../../mitwachsen-inside-geheim-look';
import { roundOnFloor } from '../../mitwachsen-inside-stuecke';
import { zoneOf } from '../../mitwachsen-inside-zonen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { LICHTERNETZ_PLACE } from './mitwachsen-lichternetz';
import {
  DONE,
  FADEN,
  HERZ,
  WACH,
  geschichteOf,
  key,
  lichternetzStory,
  progressOf,
  vorhangOf,
  vorhangOpen,
  wachCount,
  type KnotenAt,
} from './mitwachsen-lichternetz-geschichte';
import { C, cellsOn } from './mitwachsen-lichternetz-teile';

/** Farben der Geschichte, die das Aussehen nicht schon hat: das Leuchten, die Sporen, Wurzeln und Röhre am Vorhang */
export const GESCHICHTE_COLORS = {
  lit: '#e08cff',
  litTop: '#f0c0ff',
  core: '#f8e4ff',
  glow: '#c690e8',
  spore: '#e8dcfa',
  frame: '#7a5a44',
  frameTop: '#94704e',
  tube: '#3a2c4a',
  tubeMid: '#56406c',
  tubeLight: '#7a5e96',
} as const;
const G = GESCHICHTE_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
/** Leuchtend ohne eigenen Schein (#255 X7e): die Stränge neben dem ersten im Herz */
const LIT: Fine = { noShadow: true };

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Ein Faden am Boden: so breit und hoch (Felder), und wie weit die Stränge im Herz nebeneinander liegen */
export const FADEN_FORM = { w: 0.07, h: 0.025, strands: 0.22 } as const;

/** Von oben (2D) leuchtet ein Faden nur an jedem so vielten Feld mit Schein (#255 X7e, `fadenBoxes` mit `sparse`) */
export const FADEN_SCHEIN = 3;

/** Quader auf der Karte: x, y, unten, breit (x), tief (y), hoch, Farbe, oben, Feines */
type Box = readonly [number, number, number, number, number, number, string, string, Fine | undefined];

/** Ein Teil auf der Karte (wie `roundOnFloor` sie liefert) als Quader, mit `fine` als Feinem */
const boxOf = (p: Part, fine?: Fine): Box => [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7] ?? p[6], fine];

/**
 * Quader auf der Karte als Teile eines Körpers auf dem Feld `at` in der Höhe `z` mit Blick nach Norden (vorn ist −y,
 * rechts +x; die Mitte des Felds ist die Mitte des Körpers)
 */
export function boxesIn(boxes: readonly Box[], at: Point, z: number): Part[] {
  const [cx, cy] = [at[0] + 0.5, at[1] + 0.5];
  return boxes.map(([x, y, bz, w, d, h, color, top, fine]): Part => [
    cy - (y + d),
    x - cx,
    bz - z,
    d,
    w,
    h,
    color,
    top,
    undefined,
    fine,
  ]);
}

/**
 * Die Stücke eines Fadens über die Felder `way` (Schritt für Schritt), je Feld seine Quader: von der Mitte des Felds zur
 * Mitte des nächsten, auf der Höhe seines Bodens, quer um `off` versetzt; wo es eine Stufe hinauf oder hinab geht, ein
 * Stück senkrecht an der Kante. Leuchtend (`lit`) mit Schein, sonst matt; `glow` aus: leuchtend ohne Schein. `sparse`
 * (von oben in 2D): Schein nur am ersten Stück jedes `FADEN_SCHEIN`-ten Felds, wie Perlen auf dem Faden (#255 X7e: von
 * oben liegt der Schein über allem, auch über der Figur; mit einem Schein je Stück und den drei Strängen im Herz lag
 * auf dem Weg ein greller Streifen, in dem Jonas kaum zu sehen war)
 */
export function fadenBoxes(
  world: Pick<World, 'cell'>,
  way: readonly Point[],
  off: number,
  lit: boolean[],
  glow = true,
  sparse = false,
): Box[][] {
  const { w: W, h: H } = FADEN_FORM;
  return way.map(([x, y], i) => {
    const next = way[i + 1];
    const prev = way[i - 1];
    const h = world.cell(x, y).h;
    const on = lit[i] ?? false;
    const [color, top] = on ? [G.lit, G.litTop] : [C.thread, C.threadTop];
    const out: Box[] = [];
    // Feines des nächsten Stücks: matt keins; leuchtend mit Schein (mit `sparse` nur am ersten Stück jedes
    // `FADEN_SCHEIN`-ten Felds), sonst leuchtend ohne
    const fineOf = (): Fine | undefined => {
      if (!on) return undefined;
      const shine = sparse ? glow && i % FADEN_SCHEIN === 0 && !out.length : glow;
      return shine ? GLOW : LIT;
    };
    // je ein halbes Stück zum vorigen und zum nächsten Feld, so trifft sich der Faden in der Mitte jedes Felds
    for (const q of [prev, next]) {
      if (!q) continue;
      const [dx, dy] = [q[0] - x, q[1] - y];
      if (dx) {
        const x0 = dx > 0 ? x + 0.5 : x;
        out.push([x0 - W / 2, y + 0.5 + off - W / 2, h, 0.5 + W, W, H, color, top, fineOf()]);
      } else {
        const y0 = dy > 0 ? y + 0.5 : y;
        out.push([x + 0.5 + off - W / 2, y0 - W / 2, h, W, 0.5 + W, H, color, top, fineOf()]);
      }
      const hq = world.cell(q[0], q[1]).h;
      if (hq > h && q === next) {
        // die Stufe hinauf an der Kante zum nächsten Feld
        const [ex, ey] = dx ? [dx > 0 ? x + 1 : x, y + 0.5 + off] : [x + 0.5 + off, dy > 0 ? y + 1 : y];
        out.push([ex - W / 2, ey - W / 2, h, W, W, hq - h + H, color, top, fineOf()]);
      }
    }
    if (!prev && !next) out.push([x + 0.5 - W / 2, y + 0.5 - W / 2, h, W, W, H, color, top, fineOf()]);
    return out;
  });
}

/**
 * Ein Faden als Körper: von oben in 2D je Feld einer (flach, in der Reihe seines Felds), über der Schulter einer für den
 * ganzen Faden; `name` und `state` machen den Schlüssel
 */
function fadenBodies(
  world: World,
  way: readonly Point[],
  per: Box[][],
  name: string,
  state: string,
  at: RideAt,
): RideBody[] {
  const body = (id: string, k: string, p: Point, boxes: readonly Box[]): RideBody => {
    const z = world.cell(...p).h;
    return { id, key: k, x: p[0], y: p[1], z, dir: 'n', parts: boxesIn(boxes, p, z), flat: true, fixed: true, foot: 0 };
  };
  if (at.plan) return way.map((p, i) => body(`innen:${name}:${i}`, `innen:${name}:${i}:${state}`, p, per[i] ?? []));
  const first = way[0];
  return first ? [body(`innen:${name}`, `innen:${name}:${state}`, first, per.flat())] : [];
}

/** So viele Felder eines Fadens leuchten schon (Faden läuft nach dem Aufleuchten des Knotens in `FADEN` Takten) */
function litCells(n: number, at: number | undefined, tick: number, quiet: boolean): number {
  if (at === undefined) return 0;
  // ein Takt aus einem früheren Laden (später als jetzt) oder `DONE` heißt fertig
  if (quiet || at === DONE || at > tick) return n;
  // erst leuchtet der Knoten auf (`WACH`), dann läuft der Faden
  return Math.ceil(Math.max(0, Math.min(1, (tick - at - WACH) / FADEN)) * n);
}

/**
 * Das Leuchten eines wachen Knotens (Mitte `cx`, `cy` auf der Karte, Boden `h`, `p` 0 … 1 wie weit aufgewacht): eine
 * leuchtende Scheibe über dem matten Knäuel, nach außen wachsend, darin ein helleres Knäuel, darüber schwebt ein heller
 * Kern
 */
export function knotenWachBoxes(cx: number, cy: number, h: number, p: number): Box[] {
  const r = 0.35 + 0.45 * p;
  const out = roundOnFloor(cx, cy, r, r, h + 0.07, 0.04, 6, G.lit, G.litTop).map((b) => boxOf(b, GLOW));
  out.push([cx - 0.26, cy - 0.26, h + 0.11, 0.52, 0.52, 0.1, G.litTop, G.core, GLOW]);
  if (p >= 0.5) out.push([cx - 0.1, cy - 0.1, h + 0.42, 0.2, 0.2, 0.18, G.core, G.core, GLOW]);
  return out;
}

/** Ein Knoten und sein Faden im Bild */
function knotenBodies(world: World, state: State, at: RideAt, k: KnotenAt): RideBody[] {
  const st = geschichteOf(state.packs);
  const woke = st.knoten[k.id];
  const quiet = still(at);
  const tick = state.tick + at.frac;
  const n = k.faden.length;
  const lit = litCells(n, woke, tick, quiet);
  const per = fadenBoxes(
    world,
    k.faden,
    0,
    k.faden.map((_, i) => i < lit),
    true,
    !!at.plan,
  );
  const out = fadenBodies(world, k.faden, per, `faden-${k.id}`, `${lit}`, at);
  if (woke === undefined) return out;
  const p = quiet ? 1 : Math.round(progressOf(woke, tick, WACH) * 4) / 4;
  const anchor: Point = [Math.floor(k.mid[0]), Math.floor(k.mid[1])];
  const z = world.cell(...anchor).h;
  out.push({
    id: `innen:${k.id}`,
    key: `innen:knoten-wach:${p}`,
    x: anchor[0],
    y: anchor[1],
    z,
    dir: 'n',
    parts: boxesIn(knotenWachBoxes(k.mid[0], k.mid[1], z, p), anchor, z),
    fixed: true,
    shine: true,
    beacon: true,
    foot: 0,
  });
  return out;
}

/** Der große Fadenknoten: so weit, so hoch, drei Ringe in diesen Höhen (Felder) */
export const HERZKNOTEN_FORM = { r: 1.75, h: 1.35, rings: [0.3, 0.62, 0.94] } as const;

/**
 * Der große Fadenknoten (Mitte `cx`, `cy`, Boden `h`): ein runder Hügel aus Fäden in fünf Lagen, nach oben schmaler,
 * drei Ringe darum; `rings` so viele leuchten (je wachen Knoten einer), `herz` (0 … 1): das Herz wacht, der ganze Knoten
 * leuchtet, darüber schwebt ein heller Kern
 */
export function herzknotenBoxes(cx: number, cy: number, h: number, rings: number, herz: number): Box[] {
  const { r: R, h: H, rings: RZ } = HERZKNOTEN_FORM;
  const out: Box[] = [];
  const lit = herz >= 0.5;
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const rr = R * Math.sqrt(1 - (i / layers) ** 2) * 0.92;
    const [c, t] = lit ? [G.glow, G.litTop] : i % 2 ? [C.knot, C.knotTop] : [C.thread, C.knotTop];
    for (const b of roundOnFloor(cx, cy, rr, rr, h + (H / layers) * i, H / layers, 7, c, t))
      out.push(boxOf(b, lit ? GLOW : undefined));
  }
  // die drei Ringe: je ein Band aus Faden rings um den Hügel, etwas außen
  RZ.forEach((z, i) => {
    const on = lit || i < rings;
    const rr = R * Math.sqrt(1 - (z / H) ** 2) * 0.92 + 0.05;
    const [c, t, f] = on ? [G.lit, G.litTop, GLOW] : [C.thread, C.threadTop, undefined];
    for (const b of roundOnFloor(cx, cy, rr, rr, h + z, 0.06, 7, c, t)) out.push(boxOf(b, f));
  });
  if (herz > 0) {
    const s = 0.2 + 0.2 * herz;
    out.push([cx - s / 2, cy - s / 2, h + H + 0.25, s, s, s, G.core, G.core, GLOW]);
  }
  return out;
}

/** Die acht Fäden des Herzens: vom großen Fadenknoten in acht Richtungen über den Boden bis an die Wand (je Welt einmal) */
const SPEICHEN = new WeakMap<World, Point[][]>();
function speichen(world: World): Point[][] {
  const memo = SPEICHEN.get(world);
  if (memo) return memo;
  const story = lichternetzStory(world);
  const own = new Set(story.herz.map(key));
  const [mx, my] = story.herzMid;
  const out: Point[][] = [];
  for (const [dx, dy] of [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ] as const) {
    const way: Point[] = [];
    for (let k = 1; k < 40; k++) {
      const p: Point = [
        Math.floor(mx - 0.5 + dx * k) + (dx > 0 ? 1 : 0),
        Math.floor(my - 0.5 + dy * k) + (dy > 0 ? 1 : 0),
      ];
      if (own.has(key(p))) continue;
      if (world.realm(...p) !== 'lichternetz' || world.cell(...p).solid) break;
      const last = way.at(-1);
      // schräg: ein Feld dazwischen, damit der Faden Feld an Feld liegt
      if (last && last[0] !== p[0] && last[1] !== p[1]) {
        const mid: Point = [p[0], last[1]];
        if (world.realm(...mid) !== 'lichternetz' || world.cell(...mid).solid) break;
        way.push(mid);
      }
      way.push(p);
    }
    if (way.length) out.push(way);
  }
  SPEICHEN.set(world, out);
  return out;
}

/** Das Herz im Bild: der große Fadenknoten, die Fäden vom Loch bis zu ihm, die acht Fäden über den Boden */
function herzBodies(world: World, state: State, at: RideAt): RideBody[] {
  const story = lichternetzStory(world);
  const first = story.herz[0];
  if (!first) return [];
  const st = geschichteOf(state.packs);
  const quiet = still(at);
  const tick = state.tick + at.frac;
  const woke = wachCount(st);
  const herz = st.herz === undefined ? 0 : quiet ? 1 : Math.round(progressOf(st.herz, tick, HERZ) * 8) / 8;
  const out: RideBody[] = [];
  // die Fäden vom Loch bis an den Knoten: drei Stränge nebeneinander, je wachen Knoten leuchtet einer; von oben (2D)
  // Schein nur am ersten (#255 X7e: dort liegt der Schein über allem, dreifach lag er hell über Jonas, die Figur war auf
  // dem Weg kaum zu sehen); über der Schulter steht die Figur vor den Fäden, dort behalten alle drei ihren Schein
  const { strands } = FADEN_FORM;
  [-strands, 0, strands].forEach((off, i) => {
    const on = herz > 0 || i < woke;
    const per = fadenBoxes(
      world,
      story.ankunft,
      off,
      story.ankunft.map(() => on),
      i === 0 || !at.plan,
      !!at.plan,
    );
    out.push(...fadenBodies(world, story.ankunft, per, `ankunft-${i}`, `${on}`, at));
  });
  // die acht Fäden über den Boden: matt, bis das Herz wacht; dann leuchten sie einer nach dem anderen
  speichen(world).forEach((way, i) => {
    const on = herz * 8 > i;
    const per = fadenBoxes(
      world,
      way,
      0,
      way.map(() => on),
      true,
      !!at.plan,
    );
    out.push(...fadenBodies(world, way, per, `speiche-${i}`, `${on}`, at));
  });
  const anchor: Point = [Math.floor(story.herzMid[0]), Math.floor(story.herzMid[1])];
  const z = world.cell(...first).h;
  out.push({
    id: 'innen:herzknoten',
    key: `innen:herzknoten:${woke}:${herz}`,
    x: anchor[0],
    y: anchor[1],
    z,
    dir: 'n',
    parts: boxesIn(herzknotenBoxes(story.herzMid[0], story.herzMid[1], z, woke, herz), anchor, z),
    fixed: true,
    landmark: true,
    foot: 0,
    ...(herz > 0 && { shine: true as const, beacon: true as const }),
  });
  return out;
}

/** Die Sporen der Sporenkammer: so viele, in `SPOREN_MS` einmal hinauf */
export const SPOREN = 9;
export const SPOREN_MS = 7000;

/**
 * Die Sporen in der Sporenkammer um das Feld `e` (Boden `h`): blasse, kleine Würfel, die langsam aufsteigen und dabei
 * sacht zur Seite schaukeln, jede zu ihrer Zeit, in Sechzehnteln gestuft; still ein festes Bild
 */
export function sporenBoxes(e: Point, h: number, t: number, quiet: boolean): Box[] {
  const out: Box[] = [];
  for (let i = 0; i < SPOREN; i++) {
    const raw = quiet ? (i + 0.5) / SPOREN : (t / SPOREN_MS + i / SPOREN) % 1;
    const ph = Math.round(raw * 16) / 16;
    const x = e[0] + 0.5 - 1.2 + ((i * 0.37) % 1) * 1.6 + 0.12 * Math.sin(ph * 6 + i);
    const y = e[1] + 0.5 - 0.6 + ((i * 0.61) % 1) * 1.2;
    const s = 0.05 + (i % 3) * 0.015;
    out.push([x - s / 2, y - s / 2, h + 0.15 + ph * 1.6, s, s, s, G.spore, G.spore, GLOW]);
  }
  return out;
}

function sporenBodies(world: World, at: RideAt): RideBody[] {
  return cellsOn(world, 'E', 'herz').map((e) => {
    const z = world.cell(...e).h;
    const boxes = sporenBoxes(e, z, at.now, still(at));
    return {
      id: 'innen:sporen',
      key: `innen:sporen:${boxes.map((b) => b[2].toFixed(2)).join(',')}`,
      x: e[0],
      y: e[1],
      z,
      dir: 'n' as const,
      parts: boxesIn(boxes, e, z),
      shine: true as const,
      foot: 0,
    };
  });
}

/** Ein Quader im Körper (Blick in die Wand): vorn, rechts, unten, tief, breit, hoch (nicht um die Mitte) */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
) => [f, r, z, d, w, h, color, top ?? color, undefined, fine] as Part;

/** Eine runde Scheibe in der Wand (Blick in die Wand, bei vorn `f`): `rows` Reihen um die Höhe `mz`, Halbmesser `r` */
function disc(f: number, mz: number, r: number, rows: number, color: string, fine?: Fine): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < rows; i++) {
    const dz = -r + ((2 * r) / rows) * (i + 0.5);
    const half = Math.sqrt(Math.max(0, r * r - dz * dz)) + r / rows / 2;
    out.push(q(f, -half, mz + dz - r / rows, 0.01, 2 * half, (2 * r) / rows, color, color, fine));
  }
  return out;
}

/** Der Vorhang: so viele Fäden hängen nebeneinander, so breit ist die Öffnung (quer), so hoch */
export const VORHANG_FORM = { strands: 11, half: 0.82, top: 1.7 } as const;

/**
 * Der Fadenvorhang (`p` 0 … 1: so weit zur Seite gerollt; Blick in die Wand, die Wand bei vorn 0,5, über 2 Felder): ein
 * Rahmen aus Wurzeln, darin hängen lila Fäden dicht nebeneinander vom Rahmen bis fast zum Boden; sie rollen sich zu
 * beiden Seiten. Offen dahinter die Fadenröhre, Ring für Ring heller, an ihrem Ende rund das lila Licht der Hutklappe
 */
export function vorhangParts(p: number): Part[] {
  const { strands, half, top } = VORHANG_FORM;
  const out: Part[] = [];
  // der Rahmen aus Wurzeln: zwei Pfosten und oben ein Bogen aus drei Stücken
  out.push(q(0.4, -half - 0.16, 0, 0.1, 0.16, top + 0.1, C.root, C.root));
  out.push(q(0.4, half, 0, 0.1, 0.16, top + 0.1, C.root, C.root));
  out.push(q(0.4, -half - 0.1, top, 0.1, 2 * half + 0.2, 0.14, C.rootDark, C.root));
  out.push(q(0.4, -half * 0.5, top + 0.12, 0.1, half, 0.1, C.root, C.root));
  if (p > 0) {
    // die Röhre: dunkel lila, Ring für Ring heller, am Ende rund das Licht der Klappe (einladend, kein dunkles Loch)
    const mz = top * 0.5;
    for (const [rr, tone, f] of [
      [half, G.tube, 0.49],
      [half * 0.78, G.tubeMid, 0.48],
      [half * 0.58, G.tubeLight, 0.47],
    ] as const)
      out.push(...disc(f, mz, rr, 6, tone));
    out.push(...disc(0.46, mz, half * 0.42, 5, C.daylight, GLOW));
    out.push(q(0.455, -0.14, mz - 0.14, 0.01, 0.28, 0.28, C.daylightCore, C.daylightCore, GLOW));
  }
  // die Fäden: gleich verteilt, rollen sich zur näheren Seite (gesammelt an den Pfosten)
  for (let i = 0; i < strands; i++) {
    const r0 = -half + ((2 * half) / (strands - 1)) * i;
    const side = r0 < 0 ? -half : half;
    const r = r0 + (side - r0) * p * 0.92;
    const tone = i % 2 ? C.thread : C.threadTop;
    const lift = p * 0.5; // gerollt hängen sie kürzer
    out.push(q(0.36, r - 0.025, 0.1 + lift, 0.03, 0.05, top - 0.1 - lift, tone, C.threadTop));
  }
  return out;
}

/** Der Fadenvorhang und der Wegweiser daneben (neutral wie jede Geheimwand, `geheimBodies`) */
function vorhangBodies(world: World, state: State, at: RideAt): RideBody[] {
  const open = vorhangOpen(state.packs);
  return vorhangOf(world).flatMap((g) => geheimBodies(world, g, open[g.id], state.tick, at, 'vorhang', vorhangParts));
}

/** Alles der Geschichte im Bild, nur in der Zone der Figur (die anderen Zonen sind eigene Karten, nicht zu sehen) */
export function geschichteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('lichternetz') || world.realm(state.player.x, state.player.y) !== 'lichternetz') return [];
  const zone = zoneOf(world, 'lichternetz', LICHTERNETZ_PLACE, [state.player.x, state.player.y]);
  const story = lichternetzStory(world);
  if (zone === 'herz')
    return [...herzBodies(world, state, at), ...sporenBodies(world, at), ...vorhangBodies(world, state, at)];
  return story.knoten.filter((k) => k.floor === zone).flatMap((k) => knotenBodies(world, state, at, k));
}

/* ---------- Töne ---------- */

/**
 * Die Töne der Geschichte, nur als Antwort, leise (höchstens 0,016), kurz (unter 1,5 s), C-Pentatonik, kein „Pling,
 * fertig“:
 * - 'knoten': ein Knoten wacht auf, ein weiches E5, dann A5, darunter leise die Oktave tiefer
 * - 'herz': das Herz wacht auf, ein weiches Rauschen, dann C5 E5 G5 A5 nacheinander, leiser werdend
 * - 'vorhang': der Vorhang rollt sich zur Seite, ein leises Rauschen, dann G4
 */
export const GESCHICHTE_TOENE = {
  knoten: [
    [659.25, 0.18, 'sine', 0.012, 1, 0],
    [329.63, 0.3, 'sine', 0.006, 1, 0],
    [880.0, 0.3, 'sine', 0.01, 1, 0.14],
  ],
  herz: [
    [420, 0.9, RAUSCHEN, 0.006, 1, 0],
    [523.25, 0.3, 'sine', 0.016, 1, 0.3],
    [659.25, 0.3, 'sine', 0.014, 1, 0.5],
    [783.99, 0.35, 'sine', 0.012, 1, 0.7],
    [880.0, 0.45, 'sine', 0.01, 1, 0.9],
  ],
  vorhang: [
    [900, 0.5, RAUSCHEN, 0.005, 1, 0],
    [392.0, 0.25, 'sine', 0.01, 1, 0.2],
  ],
} satisfies Readonly<Record<string, readonly Scored[]>>;

/** Was der Geschichte gehört (Art im Ereignis `innenwesen`) */
export type GeschichteArt = keyof typeof GESCHICHTE_TOENE;

/** Ton zu einem Ereignis der Geschichte; ein anderes: undefined */
export function geschichteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GESCHICHTE_TOENE)) return undefined;
  return GESCHICHTE_TOENE[e.who as GeschichteArt].map((t): Scored => [...t]);
}
