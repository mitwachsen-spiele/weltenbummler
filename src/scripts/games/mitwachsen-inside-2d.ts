// Ansicht von oben drinnen (#234 P8), neutral für Welt-Pakete (Pyramide, später der Unterwasser-Teil der Wasserwelt
// #235; Architektur-Regel `inside-is-for-packs`): Ohne 3D (und in 3D als Rückfall nur über die Szene drinnen) zeichnet die
// 2D-Ansicht einen Innenraum über ihren kleinen Haken `View2D.inside` (mitwachsen-view.ts) wie die Höhle: Karte, Wände,
// Lichtkreis um die Figur (Konzeptseite „Die Pyramide von innen“, „Von oben: immer da als Netz“). Die Felder kommen aus
// denselben Teilen wie über der Schulter (mitwachsen-inside-look.ts): Platten in ihren Spielarten und Tönen, Wände aus
// Sandstein, der Fries mit Bildzeichen (aufrecht, `SKIN_UPRIGHT`), Mosaik, Sand in den Ecken, kleine Dinge, Bett,
// Treppen und Laternen, gezeichnet als Quader mit den feinen Mustern der 2D-Ansicht (eine Engine, kein eigener Zeichner).
// Elternschalter „Feine Wände drinnen: aus“ nimmt die Muster weg wie in 3D. Darüber das Dunkel aus dem gemeinsamen Modul
// der Höhle (mitwachsen-dark.ts, „ohne Kopie“) mit den Werten des Pakets (`InsideDark`): warm, nie Schwarz, Lichtinseln
// um die Figur, an jeder Laterne und an der Tür; „Dunkle Orte hell: an“ macht es heller (Gleiten, nie ein
// Sprung). Gelände draußen bleibt aus Blöcken: Hier werden nur Felder des Innenraums gezeichnet.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Ansicht von oben drinnen (#234 P8)“)

import type { Part, Projection } from '../../lib/games/front';
import type { RegionId } from '../../data/games/mitwachsen';
import {
  brightOf,
  browserCanvas,
  drawDark,
  hostOf,
  levelOf,
  maskNow,
  rgbOf,
  runsOf,
  storedDark,
  windowOf,
  type DarkFx,
  type Hole,
} from './mitwachsen-dark';
import {
  bandParts,
  cornersOf,
  driftParts,
  floorParts,
  insideGrid,
  lanternParts,
  lanternSpots,
  poolOf,
  stairParts,
  wallParts,
  type InsideDark,
  type InsideLook3D,
  type Lantern,
  type LookGrid,
} from './mitwachsen-inside-look';
import { beamCells, companionIn, morningOf } from './mitwachsen-inside-begleiter';
import type { InsideWay } from './mitwachsen-pack-types';
import { WALLS_STORE, switchOf } from './mitwachsen-switch';
import type { State } from './mitwachsen-state';
import type { Box, InsideScene2D, InsideView2D } from './mitwachsen-view';
import type { World } from './mitwachsen-world';

/** Ein Teil als Quader der 2D-Ansicht (Seiten in seiner Farbe, oben in der Farbe der Oberseite) */
export const boxOf = (p: Part): Box => [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7] ?? p[6], undefined, p[9], p[10]];

/** Feld, zu dem ein Teil gehört: das seiner Mitte */
const keyOf = (p: Part) => `${Math.floor(p[0] + p[3] / 2)},${Math.floor(p[1] + p[4] / 2)}`;

/** Teile nach ihrem Feld, in der Reihenfolge, in der sie kamen (Boden, Wand, Fries, Sand, Treppe, Dinge, Laterne) */
function byCell(parts: readonly Part[]): Map<string, Box[]> {
  const out = new Map<string, Box[]>();
  for (const p of parts) {
    const k = keyOf(p);
    const list = out.get(k);
    if (list) list.push(boxOf(p));
    else out.set(k, [boxOf(p)]);
  }
  return out;
}

/** Was je Welt gebaut ist: Gitter, Weg, Laternen und die Quader je Feld, fein und einfach */
type Built = {
  world: World;
  way: InsideWay;
  grid: LookGrid;
  lanterns: Lantern[];
  cells: { fine: Map<string, Box[]>; plain: Map<string, Box[]> };
  /** Mauerwerk weiter weg, schlicht, je Feld einmal */
  behind: Map<string, Box[]>;
};

const NONE: readonly Box[] = [];

/**
 * Alle Teile eines Innenraums, fein oder einfach: Boden, Wände am Gang (bis `wallReach`, das übrige Mauerwerk schlicht in
 * `cell`), Fries, Sand in den Ecken, Treppen, Dinge des Pakets, Laternen
 */
export function topParts(world: World, way: InsideWay, grid: LookGrid, look: InsideLook3D, fine: boolean): Part[] {
  const note = look.notes?.(world, grid);
  const first = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
  const drift = look.drift;
  return [
    ...floorParts(grid, look, fine, note),
    ...wallParts(grid, look, fine, look.wallReach, look.walls?.(world, grid)),
    ...bandParts(grid, look, fine, note),
    ...(drift ? cornersOf(grid).flatMap((c) => driftParts(grid, c, drift)) : []),
    ...stairParts(grid, way, look, look.stair),
    ...(look.things?.(world, grid) ?? []),
    ...lanternSpots(grid, look.lanternGap, first).flatMap((l) => {
      const p = lanternParts(grid, look, l);
      return [...p.bracket, ...p.lamp];
    }),
  ];
}

/**
 * Löcher im Dunkel: um die Figur (`hole`, gleitend mit ihrem Körper), an jeder Laterne (ihr Lichtfleck, `lantern`), an
 * der Tür drinnen (Tageslicht, `door`), seit P9 um jedes glimmende Wesen (`glows`, `beacon`) und seit P10 was dazukommt
 * (`more`: der Begleiter als Licht, der Sonnenstrahl am Morgen, `lightsOf`); die nächsten zuerst, höchstens `most`, der
 * Kreis um die Figur immer dabei
 */
export function topHoles(
  grid: LookGrid,
  way: Pick<InsideWay, 'inner'>,
  lanterns: readonly Lantern[],
  dark: InsideDark,
  me: { x: number; y: number; z: number },
  glows: readonly { x: number; y: number; z: number }[] = [],
  more: readonly Hole[] = [],
): Hole[] {
  const first: Hole = { x: me.x + 0.5, y: me.y + 0.5, z: me.z, r: dark.hole, open: 1 };
  const rest: Hole[] = [
    ...lanterns.map((l): Hole => {
      const p = poolOf(grid, l);
      return { x: p.x, y: p.y, z: p.z, r: dark.lantern, open: 1 };
    }),
    ...way.inner.map(([x, y]): Hole => ({ x: x + 0.5, y: y + 0.5, z: grid.cell(x, y).h, r: dark.door, open: 1 })),
    ...(dark.beacon ? glows.map((g): Hole => ({ x: g.x + 0.5, y: g.y + 0.5, z: g.z, r: dark.beacon!, open: 1 })) : []),
    ...more,
  ];
  const far = (h: Hole) => Math.hypot(h.x - first.x, h.y - first.y) - h.r;
  return [first, ...rest.sort((a, b) => far(a) - far(b))].slice(0, dark.most);
}

/**
 * Was seit P10 drinnen leuchtet: der Begleiter (Glitzi als Licht, `companion`; wo sein Körper gerade ist, sonst sein
 * Feld) und nach dem Aufwachen der Sonnenstrahl durch die Tür (`morning`, je Feld so stark wie der Morgen dort)
 */
export function lightsOf(
  grid: LookGrid,
  way: Pick<InsideWay, 'inner' | 'inward'>,
  dark: InsideDark,
  state: Pick<State, 'animals' | 'sleeping' | 'tick' | 'wokeAt'>,
  world: Pick<World, 'realm'>,
  realm: RegionId,
  bodies?: InsideScene2D['bodies'],
): Hole[] {
  const out: Hole[] = [];
  const pal = dark.companion ? companionIn(state, world, realm) : null;
  if (pal) {
    const b = bodies?.get(pal.id) ?? { ...pal, z: grid.cell(pal.x, pal.y).h };
    out.push({ x: b.x + 0.5, y: b.y + 0.5, z: b.z, r: dark.companion!, open: 1 });
  }
  const k = dark.morning ? morningOf(state) : 0;
  if (k > 0)
    for (const c of beamCells(grid, way))
      out.push({ x: c.x + 0.5, y: c.y + 0.5, z: grid.cell(c.x, c.y).h, r: dark.morning!, open: k * c.k });
  return out;
}

/**
 * Warmer Schein über den Lichtinseln (in Pixeln, wie `drawDark` sie liefert): ein weicher Kreis in `glow.color`, in der
 * Mitte `glow.alpha`, so stark wie das Dunkel gerade ist (`k`: mit „hell“ weniger, nachts nichts), nach außen weg
 */
export function warmSpots(
  ctx: CanvasRenderingContext2D,
  spots: readonly { cx: number; cy: number; r: number }[],
  glow: { color: string; alpha: number },
  k: number,
) {
  const a = glow.alpha * Math.max(0, Math.min(1, k));
  if (a <= 0) return;
  const [r, g, b] = rgbOf(glow.color);
  ctx.save();
  for (const { cx, cy, r: rad } of spots) {
    if (!(rad > 1)) continue;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
  }
  ctx.restore();
}

/**
 * #255 X1c: Stärke des Dunkels von oben bei der Helligkeit `lift` (0 … 1) und dem Elternschalter (`bright`): das
 * Dunkel des Aussehens, je heller, desto dünner, mit „Dunkle Orte hell“ höchstens dessen Stärke
 */
export const liftedMask = (d: Pick<InsideDark, 'mask' | 'bright'>, lift: number, bright: boolean): number =>
  Math.min(bright ? d.bright : d.mask, d.mask * (1 - Math.max(0, Math.min(1, lift))));

/** Die Ansicht von oben eines Innenraums (`View2D.inside`) */
export class InsideTop implements InsideView2D {
  readonly realm: RegionId;
  readonly heaven: readonly string[];
  /** Was das Dunkel sich fürs Bild merkt (Tests und Messung lesen `drawn`) */
  readonly fx: DarkFx = { fade: {} };
  private built: Built | null = null;
  private plain = false;
  private memo: Record<string, boolean> = {};

  constructor(private readonly look: InsideLook3D) {
    this.realm = look.realm;
    const ground = look.top?.color ?? look.dark;
    this.heaven = [ground, ground, ground];
  }

  /** Alles für diese Welt bauen (einmal; eine neue Welt baut neu); ohne Innenraum null */
  private build(world: World): Built | null {
    if (this.built?.world === world) return this.built;
    const way = world.insides?.get(this.realm);
    if (!way) return null;
    const grid = insideGrid(world, way);
    const first = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
    const cells = {
      fine: byCell(topParts(world, way, grid, this.look, true)),
      plain: byCell(topParts(world, way, grid, this.look, false)),
    };
    const lanterns = lanternSpots(grid, this.look.lanternGap, first);
    return (this.built = { world, way, grid, lanterns, cells, behind: new Map() });
  }

  /** Zu Beginn jedes Bilds: „Feine Wände drinnen“ an der Spielfläche (sonst einmal aus dem Speicher) */
  begin(ctx: CanvasRenderingContext2D) {
    this.plain = switchOf(this.memo, hostOf(ctx)?.dataset.walls, 'einfach', WALLS_STORE);
  }

  /**
   * Quader eines Felds der Gegend: was dort gebaut ist (fein oder einfach), sonst Mauerwerk ohne Muster bis zu seiner
   * Oberkante (weiter weg vom Gang)
   */
  cell(world: World, x: number, y: number): readonly Box[] {
    const b = this.build(world);
    if (!b) return NONE;
    const k = `${x},${y}`;
    const own = (this.plain ? b.cells.plain : b.cells.fine).get(k);
    if (own) return own;
    let far = b.behind.get(k);
    if (!far) {
      const c = b.grid.cell(x, y);
      const { wall, wallTop } = this.look.colors;
      far = c.wall ? [[x, y, this.look.bottom, 1, 1, c.h - this.look.bottom, wall, wallTop]] : [];
      b.behind.set(k, far);
    }
    return far;
  }

  /**
   * #255 X1c: die Stärke, zu der das Dunkel gleitet: wie hell es an der Figur schon ist (`InsideLook3D.lift`, Zonen, die
   * nach oben heller werden), mit dem Elternschalter höchstens seine Stärke
   */
  private maskAt(d: InsideDark, world: World, state: State, bright: boolean): number {
    return liftedMask(d, this.look.lift?.(world, state.player.x, state.player.y) ?? 0, bright);
  }

  /**
   * Das Dunkel über dem Bild: die Felder der Gegend im Ausschnitt deckend, Lichtinseln weich heraus, ein drawImage mit
   * der Stärke (Grundstärke aus dem Elternschalter, gleitend; nachts so stark wie am Tag). Ohne Werte, Innenraum, Größe oder
   * Zeichenfläche (Tests ohne DOM) nichts
   */
  dark(ctx: CanvasRenderingContext2D, world: World, state: State, sc: InsideScene2D, P: Projection) {
    const m = this.fx;
    m.drawn = null;
    const d = this.look.top;
    const b = this.build(world);
    if (!d || !b || !(sc.width > 0) || !(sc.height > 0)) return;
    const t0 = performance.now();
    m.bright = brightOf(m, hostOf(ctx), storedDark);
    const target = this.maskAt(d, world, state, m.bright);
    const base = levelOf((m.level ??= {}), target, sc.now, sc.reduced, d.fade, d.mask - d.bright);
    // drinnen nimmt die Nacht das Dunkel nicht weg (keine Nachtschicht darüber, in 3D wie am Tag)
    const strength = maskNow(base, 1, 0, 1);
    if (strength < 0.005) return;
    if (m.canvas === undefined) m.canvas = (m.make ?? browserCanvas)();
    if (!m.canvas) return;
    const { win, key } = windowOf(P, sc);
    if (m.cover?.key !== key || m.cover.world !== world)
      m.cover = {
        key,
        world,
        runs: runsOf(
          (x, y) => world.realm(x, y) === this.realm,
          (x, y) => world.cell(x, y).h,
          win,
        ),
      };
    const body = sc.bodies?.get('player');
    const me = body
      ? { x: body.x, y: body.y, z: body.z + (body.hop ?? 0) }
      : { ...state.player, z: world.cell(state.player.x, state.player.y).h };
    const glows = (sc.rides ?? []).filter(
      (r) => r.beacon && world.realm(Math.round(r.x), Math.round(r.y)) === this.realm,
    );
    const more = lightsOf(b.grid, b.way, d, state, world, this.realm, sc.bodies);
    const holes = topHoles(b.grid, b.way, b.lanterns, d, me, glows, more);
    const spots = drawDark(ctx, P, m.canvas, sc, m.cover.runs, holes, strength, d.color);
    if (d.glow) warmSpots(ctx, spots, d.glow, strength / d.mask);
    m.drawn = { strength, spots };
    const cost = (m.cost ??= { n: 0, ms: 0 });
    cost.n++;
    cost.ms += performance.now() - t0;
  }
}
