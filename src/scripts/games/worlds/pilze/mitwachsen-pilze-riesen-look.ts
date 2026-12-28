// Aussehen der Riesenpilze und kleinen Pilze auf der Fläche des Pilzwalds (#298 PZ4 „Pilze und Füllung“; Konzept
// „Pilzwelt öffnen“, Teil G: „Die Pilze sind runde, gestufte Hüte im Stil der Feinen Grafik“, „Hut rot #c8323a, Tupfen
// #f3efe6“, „Stiele #f3efe6 / #e6dccb“; Teil I „Leistung“: „jeder Hut nur drei gestufte Lagen“; Skizze 7: „Die Figur
// bleibt unter großen Hüten sichtbar: Hüte über der Figur werden durchsichtig, wie die Krone des Riesenbaums“), gleich
// für 2D und 3D (Quader `Box`):
// - Riesenpilz: auf seinem Feld (fest) eine Knolle und ein heller Stiel, darauf der Hut über den Feldern ringsum: unten
//   die cremeweißen Lamellen, drei gestufte Lagen mit abgeschnittenen Ecken (rund wirkend, wie der Schirmpilz), oben die
//   hellere Kuppe; auf den roten Hüten cremeweiße Tupfen als flache Plättchen. Drei Größen (`PILZE.riesen.sizes`): Die
//   Figur geht unter jedem Hut durch. Stiel und Hut sind `see`: Steht die Figur, ein Tier oder ein Fahrzeug darunter oder
//   dahinter, scheinen sie durch (2D `View2D.crowns` mit dem Hut als großem Ding über mehrere Reihen, `View2D.wide`; 3D der
//   Durchblick des Shaders, für Tiere zuerst, wo ein Hut vor ihnen liegt: `View3D.canopy`), wie die Krone des Riesenbaums.
//   Nur die Knolle am Boden bleibt fest.
// - Kleine Pilze: ein bis drei winzige Pilze je Feld (flach, begehbar), Hut in der Farbe der Gegend mit hellerer Kuppe.
// Gold nirgends (Gold nur für Aktion); Rot nur auf Hüten (Fliegenpilzrot). Rein (ohne DOM und Three.js), Teil des
// Welt-Pakets des Pilzwalds.
// Muster: die Krone des Riesenbaums der Wald-Welt (worlds/wald/mitwachsen-wald-baum-look.ts, `waldWide`, `waldCanopy`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ4)

import type { Fine } from '../../../../lib/games/front';
import { PILZE, PILZE_COLORS as C } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';
import { sortBoxes } from '../../mitwachsen-row';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { rounded } from './mitwachsen-pilze-home-look';
import { hutOf } from './mitwachsen-pilzwall';

type Tone = readonly [string, string];
const FASER: Fine = { skin: 'haar' };
/** Kleine Pilze: ohne Schattenwurf und helle Oberkante (winzig, nur Füllung; Bildrate) */
const KLEIN: Fine = { plain: true, noShadow: true };
/**
 * Was über der untersten Lage des Huts liegt (Lamellen, obere Lagen, Tupfen), wirft in 3D keinen Schatten: Den Schatten
 * auf dem Moos wirft schon die unterste, breiteste Lage. So bleibt der Schatten, und die Bildrate am Pilzbett hält das
 * Zeltbett der Wüste (gemessen, docs/games/pilzwelt.md)
 */
const OHNE_SCHATTEN: Fine = { noShadow: true };
/** Dicke der Plättchen auf einer Fläche (Tupfen) */
const PLATE = 0.03;

/**
 * Lagen des Huts eines Riesenpilzes von unten nach oben, als Anteil seiner halben Breite: so weit rücken sie ein, so weit
 * sind ihre Ecken abgeschnitten (rund wirkend); dazu ihre Höhe in Blöcken. Die oberste ist die Kuppe
 */
export const HUT_LAGEN = [
  { inset: 0, cut: 0.42, h: 0.32 },
  { inset: 0.24, cut: 0.34, h: 0.3 },
  { inset: 0.52, cut: 0.26, h: 0.26 },
] as const;

/**
 * Tupfen auf den roten Hüten: Lage der Mitte (Anteil der halben Breite um die Mitte, quer und nach vorn) und auf welcher
 * Lage (0 … 2); jeder liegt im Streifen, den die nächste Lage nicht deckt, und nicht in einer abgeschnittenen Ecke (Test)
 */
export const TUPFEN = [
  [0.88, 0.1, 0],
  [-0.88, -0.25, 0],
  [0.2, 0.88, 0],
  [-0.3, 0.88, 0],
  [-0.35, -0.88, 0],
  [0.62, -0.2, 1],
  [-0.62, 0.15, 1],
  [0.1, 0.62, 1],
  [-0.18, 0.12, 2],
  [0.22, -0.15, 2],
] as const;
/** Größe eines Tupfens als Anteil der halben Breite des Huts */
export const TUPF = 0.16;

/** Maße eines Riesenpilzes der Größe `size` (0 … 2, aus `Cell.note`) */
export const riesenMass = (size: number) => PILZE.riesen.sizes[Math.max(0, Math.min(2, size))]!;

/** Höhe der Oberkante des Huts eines Riesenpilzes der Größe `size` über seinem Boden */
export const hutTop = (size: number) => riesenMass(size).base + HUT_LAGEN.reduce((a, l) => a + l.h, 0);

/** Stiel eines Riesenpilzes auf seinem Feld (x, y): eine feste Knolle am Boden, darüber der helle Stiel bis unter den Hut */
export function stielBoxes(c: Cell, x: number, y: number): Box[] {
  const { base, stalk } = riesenMass(c.note ?? 0);
  const k = stalk + 0.16;
  return [
    [x + (1 - k) / 2, y + (1 - k) / 2, c.h, k, k, 0.2, ...C.riese.knolle, undefined, FASER],
    [x + (1 - stalk) / 2, y + (1 - stalk) / 2, c.h + 0.2, stalk, stalk, base - 0.25, ...C.stalk, 'see', FASER],
  ];
}

/**
 * Hut eines Riesenpilzes, dessen Stiel auf (x, y) steht, um die Mitte des Felds: unten die Lamellen, drei gestufte Lagen
 * mit abgeschnittenen Ecken in der Hutfarbe (`Cell.color`), die oberste in der helleren Kuppe; auf roten Hüten die
 * Tupfen. Alles `see`
 */
export function hutBoxes(c: Cell, x: number, y: number): Box[] {
  const { base, half } = riesenMass(c.note ?? 0);
  const farbe = hutOf(c);
  const hut = C.hut[farbe];
  const [mx, my] = [x + 0.5, y + 0.5];
  const out: Box[] = [];
  // die Lamellen gleich unter der untersten Lage, etwas kleiner und ebenso rund (keine Ecke schaut heraus)
  const lam = half * 0.86;
  const cut0 = HUT_LAGEN[0].cut;
  out.push(
    ...rounded(
      mx - lam,
      my - lam,
      c.h + base - 0.05,
      2 * lam,
      2 * lam,
      0.05,
      [cut0 * lam, cut0 * lam],
      C.riese.lamellen,
      OHNE_SCHATTEN,
    ),
  );
  let z = c.h + base;
  const tops: number[] = [];
  HUT_LAGEN.forEach(({ inset, cut, h }, i) => {
    const r = half * (1 - inset);
    // die Kuppe heller; beim roten Hut bleibt sie rot, die Tupfen tragen das Weiß (wie beim Fliegenpilz)
    const tone: Tone = i < HUT_LAGEN.length - 1 || farbe === 'rot' ? hut.cap : hut.kuppe;
    out.push(...rounded(mx - r, my - r, z, 2 * r, 2 * r, h, [cut * r, cut * r], tone, i ? OHNE_SCHATTEN : undefined));
    z += h;
    tops.push(z);
  });
  if (farbe === 'rot')
    for (const [u, v, layer] of TUPFEN) {
      const t = TUPF * half;
      out.push([
        mx + u * half - t / 2,
        my + v * half - t / 2,
        tops[layer]!,
        t,
        t,
        PLATE,
        ...C.riese.tupfen,
        'see',
        OHNE_SCHATTEN,
      ]);
    }
  return out;
}

/** Ein Riesenpilz in 3D: Stiel und Hut zusammen (2D zeichnet den Hut als großes Ding, `riesenWide`) */
export const riesenBoxes = (c: Cell, x: number, y: number): Box[] => [...stielBoxes(c, x, y), ...hutBoxes(c, x, y)];

/** Lage der kleinen Pilze in ihrem Feld: quer, nach vorn (Anteile), Größe; die ersten `note` davon */
const KLEINE = [
  [0.42, 0.5, 1],
  [0.7, 0.3, 0.75],
  [0.2, 0.24, 0.6],
] as const;

/** Kleine Pilze auf einem Feld (x, y): `note` Stück (1 … 3), Stiel und Hut in der Farbe der Gegend mit hellerer Kuppe */
export function kleinBoxes(c: Cell, x: number, y: number): Box[] {
  const hut = C.hut[hutOf(c)];
  return KLEINE.slice(0, Math.max(1, Math.min(3, c.note ?? 1))).flatMap(([u, v, k]): Box[] => {
    const [sw, sh, hw, hh] = [0.07 * k, 0.12 * k, 0.24 * k, 0.07 * k];
    return [
      [x + u - sw / 2, y + v - sw / 2, c.h, sw, sw, sh, ...C.stalk, undefined, KLEIN],
      // nur Stiel und Hut, ohne Kuppe: Die kleinen Pilze liegen zu Hunderten im Wald, jeder Quader weniger hält die
      // Bildrate am Pilzbett (gemessen, docs/games/pilzwelt.md)
      [x + u - hw / 2, y + v - hw / 2, c.h + sh, hw, hw, hh, ...hut.cap, undefined, KLEIN],
    ];
  });
}

/* ---------- große Dinge über mehrere Reihen (2D) und Hülle der Hüte (3D) ---------- */

const anchors = new WeakMap<World, readonly (readonly [number, number])[]>();

/**
 * Die Stiele aller Riesenpilze der Welt (je Welt einmal gesucht, um das Pilzbett im Umkreis des ganzen Pilzwalds):
 * die Felder, an denen 2D ihre Hüte als große Dinge zeichnet. Ohne Pilzwald keine
 */
export function riesenAnchors(world: World): readonly (readonly [number, number])[] {
  const known = anchors.get(world);
  if (known) return known;
  const out: (readonly [number, number])[] = [];
  const home = world.homes.pilze;
  if (home) {
    const reach = 2 * (PILZE.shape.ry + PILZE.rim.north);
    const [bx, by] = home.bed;
    for (let y = by - reach; y <= by + reach; y++)
      for (let x = bx - reach; x <= bx + reach; x++)
        if (world.cell(x, y).deco === 'riesenpilz' && world.realm(x, y) === 'pilze') out.push([x, y]);
  }
  anchors.set(world, out);
  return out;
}

const hats = new WeakMap<World, Map<string, readonly Box[] | null>>();

/** Hut des Riesenpilzes auf (x, y) für 2D, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt; sonst null */
export function riesenWide(world: World, x: number, y: number): readonly Box[] | null {
  let seen = hats.get(world);
  if (!seen) hats.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y}`;
  if (seen.has(k)) return seen.get(k)!;
  const c = world.cell(x, y);
  const out = c.deco === 'riesenpilz' ? sortBoxes(hutBoxes(c, x, y)) : null;
  seen.set(k, out);
  return out;
}

/** Große Dinge des Pilzwalds für 2D (`View2D.wide`): die Hüte der Riesenpilze */
export const RIESEN_WIDE = { at: riesenAnchors, draw: riesenWide };

const hulls = new WeakMap<World, Map<string, readonly (readonly [number, number, number, number, number])[]>>();

/** Hüllen der Hüte je Feld darunter: Mitte, halbe Breite, Unter- und Oberkante (je Welt einmal) */
function hullsOf(world: World) {
  let out = hulls.get(world);
  if (out) return out;
  out = new Map();
  for (const [x, y] of riesenAnchors(world)) {
    const c = world.cell(x, y);
    const { base, half } = riesenMass(c.note ?? 0);
    const hull = [x + 0.5, y + 0.5, half, c.h + base - 0.05, c.h + hutTop(c.note ?? 0) + PLATE] as const; // samt Tupfen obenauf
    const n = Math.ceil(half);
    for (let dy = -n; dy <= n; dy++)
      for (let dx = -n; dx <= n; dx++) {
        const k = `${x + dx},${y + dy}`;
        out.set(k, [...(out.get(k) ?? []), hull]);
      }
    // der Stiel (`see`) zählt mit: über der Knolle bis unter den Hut
    const k = `${x},${y}`;
    out.set(k, [...(out.get(k) ?? []), [x + 0.5, y + 0.5, 0.5, c.h + 0.2, c.h + base] as const]);
  }
  hulls.set(world, out);
  return out;
}

/**
 * Hüte der Riesenpilze für den Durchblick in 3D (`View3D.canopy`): Liegt der Punkt (Feld-Koordinaten x, y, Höhe h) im
 * Hut eines Riesenpilzes oder in seinem Stiel? Dann zählt ein Tier dahinter für den Durchblick zuerst
 */
export function riesenCanopy(world: World, x: number, y: number, h: number): boolean {
  const list = hullsOf(world).get(`${Math.floor(x)},${Math.floor(y)}`);
  return !!list?.some(([cx, cy, r, z0, z1]) => Math.abs(x - cx) <= r && Math.abs(y - cy) <= r && h >= z0 && h <= z1);
}
