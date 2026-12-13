// Seil und Masten der Eichelgondel (#168 Aufgabe C2, Rückmeldung des Vaters vom 13.12.2026: „ist das eine Seilbahn, die
// um den Baum geht? da fehlt das Seil rundherum. das fliegt jetzt einfach“), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Ein durchgehendes Seil läuft die ganze Runde entlang, genau dort, wo die Gondel fährt: über jedem Punkt der
// Runde in der Höhe der Gondel plus `ROPE.z` (dort greift ihr Bügel, mitwachsen-gondel-model.ts). So hängt sie in jedem
// Bild am Seil, an der Station so gut wie über den Wipfeln; das Seil senkt sich mit ihr zur Station und steigt mit ihr
// wieder. Es ist aus dünnen, achsgleichen Quadern im Raster von einem Achtel Feld (`GRID`, ein Texel der Blöcke 8 × 8):
// je Schritt längs, quer oder in der Höhe ein Stück, Ecke an Ecke, ohne Lücke. Gebaut je Welt einmal; 2D zeichnet es in
// Stücken je Reihe als große Dinge (`View2D.wide`, aus dem Bild-Cache), 3D hängt jedes Stück an den nächsten Mast oder
// die Station (im Stück dieses Felds gebaut, nie je Bild). Die Masten (`gondelmast`, fest, `WALD.gondel.masts`) stehen
// neben der Runde: ein Pfosten aus Holz auf einem Stein, oben ein Arm über das Seil, darunter eine kleine Rolle, durch
// die es läuft. Farben wie die Gondel (Holz, Rinde, dunkles Seil); kein Rot, kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Eichelgondel)

import { arcAt } from '../../../../lib/games/curve';
import { GONDEL_COLORS, ROPE } from '../../../../data/games/worlds/wald/mitwachsen-gondel-model';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import { sortBoxes } from '../../mitwachsen-row';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { kroneBend, kroneRoute } from './mitwachsen-gondel';
import { gondelDeco, heightAt } from './mitwachsen-gondel-look';
import { waldAnchors } from './mitwachsen-wald-baum-look';
import { decoCells } from './mitwachsen-wald-orte';

/** Raster des Seils (Felder und Blöcke): ein Achtel, ein Texel der Blöcke 8 × 8 */
export const GRID = 1 / 8;
/** Dicke des Seils */
export const THICK = 0.06;
/** So viele Felder breit ist ein Stück des Seils in 2D (je Reihe und je so viele Spalten ein Bild im Cache) */
export const SPAN = 8;
/** Maße eines Masts: Pfosten, Stein darunter, Arm (Dicke, über dem Seil), Rolle (Breite, Höhe über dem Seil) */
export const MAST = { post: 0.16, stone: 0.34, stoneH: 0.12, arm: 0.1, over: 0.2, wheel: 0.2 } as const;

const ROPE_COLOR = GONDEL_COLORS.rope;

/** Ein Punkt des Seils: Mitte (Feld-Koordinaten, Mitte eines Felds bei x + 0,5) und Höhe (Blöcke) */
export type RopePoint = { x: number; y: number; z: number };

/**
 * Der Punkt des Seils bei Fortschritt `p` der Runde: über der Mitte der Gondel (Bogen der Runde wie im Bild,
 * `kroneBend`), `ROPE.z` über ihrer Unterkante (`heightAt`). Undefined ohne Gondel
 */
export function ropeAt(world: World, p: number): RopePoint | undefined {
  const r = kroneRoute(world);
  const b = r && kroneBend(r);
  if (!r || !b) return undefined;
  const q = Math.max(0, Math.min(r.path.length - 1, p));
  const { x, y } = b.curve.at(arcAt(b.arcs, q));
  return { x: x + 0.5, y: y + 0.5, z: heightAt(r, world, q) + ROPE.z };
}

/** Ein Stück des Seils: sein Quader und der Fortschritt der Runde, an dem es liegt (dort hängt es an einem Mast) */
type Piece = { box: Box; p: number };
type Voxel = readonly [number, number, number];

/**
 * Das Seil als Kette von Rasterpunkten (`GRID`) längs der Runde, je zwei aufeinander folgende genau einen Schritt in
 * einer Achse auseinander (so liegen ihre Stücke Ecke an Ecke), je Punkt der Fortschritt der Runde
 */
function chain(world: World): { v: Voxel; p: number }[] {
  const r = kroneRoute(world);
  if (!r) return [];
  const len = r.path.length - 1;
  const n = Math.ceil((len * 4) / GRID); // fein genug: unter einem Viertel Raster je Probe
  const out: { v: Voxel; p: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const p = (i / n) * len;
    const at = ropeAt(world, p)!;
    const want: Voxel = [Math.round(at.x / GRID), Math.round(at.y / GRID), Math.round(at.z / GRID)];
    let last = out[out.length - 1]?.v;
    if (!last) {
      out.push({ v: want, p });
      continue;
    }
    for (let axis = 0; axis < 3; axis++)
      while (last[axis] !== want[axis]) {
        const next = [...last] as [number, number, number];
        next[axis] = next[axis]! + Math.sign(want[axis]! - last[axis]!);
        out.push({ v: next, p });
        last = next;
      }
  }
  return out;
}

/**
 * Gerade Läufe der Kette zu Quadern: Je Lauf in einer Achse ein Stück von der Mitte seines ersten bis zur Mitte seines
 * letzten Rasterpunkts, dazu die halbe Dicke an beiden Enden; zwei Läufe teilen sich ihren Eckpunkt
 */
function pieces(world: World): Piece[] {
  const c = chain(world);
  const out: Piece[] = [];
  const h = THICK / 2;
  let start = 0;
  const axisOf = (a: Voxel, b: Voxel) => (a[0] !== b[0] ? 0 : a[1] !== b[1] ? 1 : 2);
  for (let i = 1; i < c.length; i++) {
    const end = i === c.length - 1 || axisOf(c[i]!.v, c[i + 1]!.v) !== axisOf(c[i - 1]!.v, c[i]!.v);
    if (!end) continue;
    const [a, b] = [c[start]!.v, c[i]!.v];
    const lo = [0, 1, 2].map((k) => Math.min(a[k]!, b[k]!) * GRID - h);
    const hi = [0, 1, 2].map((k) => Math.max(a[k]!, b[k]!) * GRID + h);
    out.push({
      box: [lo[0]!, lo[1]!, lo[2]!, hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!, ROPE_COLOR, ROPE_COLOR],
      p: (c[start]!.p + c[i]!.p) / 2,
    });
    start = i;
  }
  return out;
}

const ropes = new WeakMap<World, readonly Piece[]>();
/** Alle Stücke des Seils dieser Welt (je Welt einmal); leer ohne Gondel */
function ropeOf(world: World): readonly Piece[] {
  let r = ropes.get(world);
  if (!r) ropes.set(world, (r = pieces(world)));
  return r;
}

/** Alle Quader des Seils dieser Welt (für Tests und Messung); leer ohne Gondel */
export const ropeBoxes = (world: World): readonly Box[] => ropeOf(world).map((q) => q.box);

/** Ein Mast: sein Feld, der Punkt des Seils, über den sein Arm reicht, und dessen Fortschritt auf der Runde */
export type Mast = { at: readonly [number, number]; rope: RopePoint; p: number };

const masts = new WeakMap<World, readonly Mast[]>();
/**
 * Die Masten dieser Welt (je Welt einmal): je Feld `gondelmast` der Punkt des Seils, der seiner Mitte am nächsten liegt
 * (waagerecht gemessen). Leer ohne Gondel
 */
export function mastsOf(world: World): readonly Mast[] {
  let out = masts.get(world);
  if (out) return out;
  const r = kroneRoute(world);
  const list: Mast[] = [];
  if (r) {
    const len = r.path.length - 1;
    const steps = len * 8;
    for (const [x, y] of decoCells(world, 'gondelmast')) {
      let best: Mast | undefined;
      let bd = Infinity;
      for (let i = 0; i <= steps; i++) {
        const p = (i / steps) * len;
        const at = ropeAt(world, p)!;
        const d = Math.hypot(at.x - (x + 0.5), at.y - (y + 0.5));
        if (d < bd) [bd, best] = [d, { at: [x, y], rope: at, p }];
      }
      if (best) list.push(best);
    }
  }
  masts.set(world, (out = list));
  return out;
}

/** Oberkante des Arms eines Masts (auf das Raster gerundet: nie genau auf der Höhe der Ebene der Krone) */
const armTop = (m: Mast) => Math.round((m.rope.z + MAST.over + MAST.arm) / GRID) * GRID;

/**
 * Ein Mast (Feld x, y): unten ein Stein, darauf der Pfosten aus Rinde bis über das Seil, oben ein Arm aus Holz zum
 * Punkt des Seils (erst längs x, dann längs y), darunter die kleine Rolle, durch die das Seil läuft
 */
export function mastBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const m = mastsOf(world).find((q) => q.at[0] === x && q.at[1] === y);
  if (!m) return [];
  const [stone, stoneTop] = C.stone;
  const [bark, barkTop] = GONDEL_COLORS.stem;
  const [wood, woodTop] = GONDEL_COLORS.frame;
  const [px, py] = [x + 0.5, y + 0.5];
  const top = armTop(m);
  const a = MAST.arm / 2;
  const s = MAST.stone / 2;
  const w = MAST.wheel / 2;
  const base = c.h + MAST.stoneH;
  const { x: rx, y: ry, z: rz } = m.rope;
  const out: Box[] = [
    [px - s, py - s, c.h, MAST.stone, MAST.stone, MAST.stoneH, stone, stoneTop],
    [px - MAST.post / 2, py - MAST.post / 2, base, MAST.post, MAST.post, top - base, bark, barkTop],
    // Arm: längs x vom Pfosten bis über das Seil, dann längs y
    [Math.min(px, rx) - a, py - a, top - MAST.arm, Math.abs(rx - px) + MAST.arm, MAST.arm, MAST.arm, wood, woodTop],
    [rx - a, Math.min(py, ry) - a, top - MAST.arm, MAST.arm, Math.abs(ry - py) + MAST.arm, MAST.arm, wood, woodTop],
    // die Rolle am Ende des Arms, das Seil läuft unten durch
    [rx - w, ry - w, rz - THICK, MAST.wheel, MAST.wheel, top - MAST.arm - (rz - THICK), bark, barkTop],
  ];
  return out;
}

/**
 * Für 3D: die Stücke des Seils, die an diesem Feld hängen (am Mast oder an der Station, deren Fortschritt am nächsten
 * liegt; so baut jedes Stück der 3D-Ansicht nur seinen Teil, nah an der Figur). Leer an anderen Feldern
 */
export function ropeAtAnchor(world: World, x: number, y: number): readonly Box[] {
  return anchorsOf(world).get(`${x},${y}`) ?? [];
}

const anchored = new WeakMap<World, Map<string, Box[]>>();
function anchorsOf(world: World): Map<string, Box[]> {
  let out = anchored.get(world);
  if (out) return out;
  out = new Map();
  const r = kroneRoute(world);
  const halt = decoCells(world, 'gondelhalt')[0];
  if (r && halt) {
    const len = r.path.length - 1;
    const holds = [
      { k: `${halt[0]},${halt[1]}`, p: 0 },
      ...mastsOf(world).map((m) => ({ k: `${m.at[0]},${m.at[1]}`, p: m.p })),
    ];
    const gap = (a: number, b: number) => Math.min(Math.abs(a - b), len - Math.abs(a - b)); // eine Runde: geschlossen
    for (const piece of ropeOf(world)) {
      let best = holds[0]!;
      for (const h of holds) if (gap(h.p, piece.p) < gap(best.p, piece.p)) best = h;
      out.set(best.k, [...(out.get(best.k) ?? []), piece.box]);
    }
  }
  anchored.set(world, out);
  return out;
}

/** Reihe, in der 2D einen Quader zeichnet: die seiner Vorderkante */
const rowOf = (b: Box) => Math.ceil(b[1] + b[4] - 1e-6) - 1;

type Groups = { boxes: Map<string, Box[]>; anchors: readonly (readonly [number, number])[] };
const groups = new WeakMap<World, Groups>();
/**
 * Für 2D: das Seil in Stücken je Reihe (Vorderkante) und je `SPAN` Spalten, jedes ein großes Ding mit eigenem Feld
 * (`View2D.wide`): So zeichnet 2D jedes Stück in seiner Reihe (vor dem, was weiter hinten steht, hinter dem, was weiter
 * vorn steht), und aus dem Nebel kommt es Stück für Stück mit den Feldern darunter. Das Feld eines Stücks ist das linke
 * seiner Reihe; liegt dort schon ein großes Ding des Walds (Krone, Baumhaus, `waldAnchors`) oder ein anderes Stück,
 * rückt es in derselben Reihe nach rechts auf das nächste freie Feld (sonst zeichnete 2D dort nur das eine, und dem Seil
 * fehlte ein Stück; die Lage des Walds hängt vom Seed ab)
 */
function groupsOf(world: World): Groups {
  let out = groups.get(world);
  if (out) return out;
  const byGroup = new Map<string, { x: number; row: number; boxes: Box[] }>();
  for (const b of ropeBoxes(world)) {
    const row = rowOf(b);
    const g = `${Math.floor(b[0] / SPAN)},${row}`;
    const x = Math.floor(b[0] + 1e-6);
    const known = byGroup.get(g);
    if (!known) byGroup.set(g, { x, row, boxes: [b] });
    else {
      known.boxes.push(b);
      known.x = Math.min(known.x, x);
    }
  }
  const taken = new Set(waldAnchors(world).map(([x, y]) => `${x},${y}`));
  const boxes = new Map<string, Box[]>();
  const anchors: (readonly [number, number])[] = [];
  for (const { x, row, boxes: list } of byGroup.values()) {
    let ax = x;
    while (taken.has(`${ax},${row}`)) ax++;
    const k = `${ax},${row}`;
    taken.add(k);
    boxes.set(k, sortBoxes(list));
    anchors.push([ax, row]);
  }
  groups.set(world, (out = { boxes, anchors }));
  return out;
}

/** Felder der Stücke des Seils in 2D (`View2D.wide`), je Welt fest (dieselbe Liste je Welt) */
export function ropeAnchors(world: World): readonly (readonly [number, number])[] {
  return groupsOf(world).anchors;
}

/** Quader des Stücks des Seils an diesem Feld (2D), sonst null */
export const ropeWide = (world: World, x: number, y: number): readonly Box[] | null =>
  groupsOf(world).boxes.get(`${x},${y}`) ?? null;

/** Masten in 2D (`View2D.decos`): nur der Mast; das Seil zeichnet 2D in Stücken je Reihe (`SEIL_WIDE`) */
export const mastDeco: DrawDeco = (world, c, x, y) => (c.deco === 'gondelmast' ? mastBoxes(world, c, x, y) : null);

/**
 * Station, Baumscheiben und Masten in 3D (`View3D.decos`): wie in 2D, dazu an Station und Masten die Stücke des Seils,
 * die an ihnen hängen (`ropeAtAnchor`); in 3D gibt es keine Reihen
 */
export const seilDeco3d: DrawDeco = (world, c, x, y, at) => {
  const own = c.deco === 'gondelmast' ? mastBoxes(world, c, x, y) : gondelDeco(world, c, x, y, at);
  const rope = c.deco === 'gondelmast' || c.deco === 'gondelhalt' ? ropeAtAnchor(world, x, y) : [];
  return rope.length ? [...(own ?? []), ...rope] : own;
};

/** Das Seil in 2D als große Dinge (`View2D.wide`): Stücke je Reihe */
export const SEIL_WIDE = { at: ropeAnchors, draw: ropeWide };
