// Pyramide von innen, Ansicht von oben (#234 P8): ohne 3D zeichnet die 2D-Ansicht die Pyramide aus denselben Teilen wie
// über der Schulter (Sandstein, Platten in Spielarten und Tönen, Fries mit Bildzeichen, Mosaik, Sand, kleine Dinge, Bett,
// Treppen, Laternen) mit feinen Mustern, darüber das gemeinsame Dunkel aus der Höhle (mitwachsen-dark.ts) mit den Werten
// der Pyramide; in 3D bei reduzierter Bewegung und „Kamera bewegen: aus“ dieselbe Szene mit der Kamera von oben. Das
// Zeichnen im Browser prüft „Spiel: Ansicht von oben drinnen …“ (e2e/smoke.spec.ts).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryInside, tryLive, withoutInside } from '../../../../data/games/mitwachsen-live';
import type { Projection } from '../../../../lib/games/front';
import { brightness, mixRgb, rgbOf, type MaskCanvas } from '../../mitwachsen-dark';
import { InsideTop, boxOf, topHoles, topParts, warmSpots } from '../../mitwachsen-inside-2d';
import { INSIDE_TOP, InsideEye, topView } from '../../mitwachsen-inside-eye';
import { blockers, cutOf, shoulderOf, viewOf } from '../../mitwachsen-inside-camera';
import { steerInside } from '../../mitwachsen-inside-steer';
import { insideGrid, lanternSpots, wallsNear, type LookGrid } from '../../mitwachsen-inside-look';
import { WALLS_KEY, caveLabel, cavePressed } from '../../mitwachsen-menu';
import { initialState, type State } from '../../mitwachsen-state';
import { WALLS_STORE, switchOf } from '../../mitwachsen-switch';
import type { MoveCmd } from '../../mitwachsen-rider';
import { insideTop } from '../../mitwachsen-view';
import { shoulderOn, steerArrow, type InsideView3D } from '../../mitwachsen-view-3d';
import { createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { pack, view } from './index';
import { PYRAMIDE_COLORS, PYRAMIDE_LOOK, PYRAMIDE_NOTES, PYRAMIDE_TOP } from './mitwachsen-pyramide-look';

const P: Projection = (x, y, z) => [x * 10, (y - z) * 10];
/** Eine Vierteldrehung nach links */
const CLOCK_LEFT = { n: 'w', e: 'n', s: 'e', w: 's' } as const;

/** Zeichenfläche, die nur zählt (für das Dunkel) */
function counting() {
  const calls: string[] = [];
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get: (t, k: string) =>
      k in t
        ? t[k]
        : k === 'canvas'
          ? undefined
          : () => {
              calls.push(String(k));
              if (k === 'createRadialGradient') return { addColorStop: () => {} };
              return undefined;
            },
    set: (t, k: string, v) => ((t[k] = v), true),
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
const canvasOf = () => ({ width: 0, height: 0, getContext: () => counting().ctx }) as unknown as MaskCanvas;

describe('Pyramide von oben (P8)', () => {
  let world: World;
  let grid: LookGrid;
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
    world = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    grid = insideGrid(world, world.insides!.get('pyramide')!);
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });

  it('das Paket bringt die Ansicht von oben für seine Gegend; der Kern findet sie nur, wenn die Figur dort ist und gebaut ist', () => {
    expect(pack.view).toBe(view);
    expect(view.inside).toBeInstanceOf(InsideTop);
    expect(view.inside?.realm).toBe('pyramide');
    expect(view.decos).toEqual({});
    expect(insideTop([view], world, 'pyramide')).toBe(view.inside);
    expect(insideTop([view], world, 'sand')).toBeUndefined();
    expect(insideTop([view], createWorld(1, [SAND_PACK]), 'pyramide')).toBeUndefined(); // ohne gebauten Innenraum
    expect(insideTop([], world, 'pyramide')).toBeUndefined(); // Paket noch nicht da
    // der Grund hinter ihr ist das warme Dunkel selbst
    expect(view.inside?.heaven).toEqual([PYRAMIDE_COLORS.shade, PYRAMIDE_COLORS.shade, PYRAMIDE_COLORS.shade]);
  });

  it('Felder aus den Teilen von drinnen: Platten in Spielarten, Sandstein am Gang, Fries mit Bildzeichen in der Farbe des Orts', () => {
    const top = new InsideTop(PYRAMIDE_LOOK);
    const skins = new Set<string>();
    for (const [x, y] of wallsNear(grid)) for (const b of top.cell(world, x, y)) if (b[9]?.skin) skins.add(b[9].skin);
    for (const [x, y] of grid.floors) {
      const boxes = top.cell(world, x, y);
      expect(boxes.length).toBeGreaterThan(0);
      for (const b of boxes) if (b[9]?.skin) skins.add(b[9].skin);
      // die Platte zuerst, oben in einem Ton des Orts (oder des Mosaiks)
      const tones = Object.values(PYRAMIDE_NOTES).flatMap((n) => [...n.floor, n.mosaic]);
      expect(tones).toContain(boxes[0]![7]);
    }
    expect([...skins].sort()).toEqual(['band', 'platte', 'platte2', 'platte3', 'sandstein']);
    // Fries in der Farbe des Orts (sechs Orte, sechs Farben)
    const bands = new Set(
      grid.floors.flatMap(([x, y]) =>
        top
          .cell(world, x, y)
          .filter((b) => b[9]?.skin === 'band')
          .map((b) => b[6]),
      ),
    );
    expect([...bands].sort()).toEqual(
      Object.values(PYRAMIDE_NOTES)
        .map((n) => n.band)
        .sort(),
    );
  });

  it('Mauerwerk weiter weg schlicht bis zu seiner Oberkante; „Feine Wände drinnen: aus“ nimmt die Muster, nicht die Farben', () => {
    const top = new InsideTop(PYRAMIDE_LOOK);
    // ein Feld Mauerwerk weit weg vom Gang: in der Ecke der freien Stelle
    const xs = grid.floors.map(([x]) => x);
    const ys = grid.floors.map(([, y]) => y);
    let far: [number, number] | undefined;
    /** Mauerwerk mit 3 Feldern Mauerwerk ringsum */
    const alone = (x: number, y: number) => {
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) if (!grid.cell(x + dx, y + dy).wall) return false;
      return true;
    };
    for (let y = Math.min(...ys) - 8; !far && y <= Math.max(...ys) + 8; y++)
      for (let x = Math.min(...xs) - 8; !far && x <= Math.max(...xs) + 8; x++) {
        if (world.realm(x, y) !== 'pyramide') continue;
        if (alone(x, y)) far = [x, y];
      }
    if (!far) throw new Error('kein Mauerwerk weit weg vom Gang');
    const [wall] = top.cell(world, ...far);
    expect(wall).toEqual([
      ...far,
      PYRAMIDE_LOOK.bottom,
      1,
      1,
      grid.cell(...far).h - PYRAMIDE_LOOK.bottom,
      PYRAMIDE_COLORS.wall,
      PYRAMIDE_COLORS.wallTop,
    ]);
    const [x, y] = grid.floors[0]!;
    const fine = top.cell(world, x, y);
    const host = { dataset: { walls: 'einfach' } };
    const ctx = { canvas: { closest: () => host } } as unknown as CanvasRenderingContext2D;
    top.begin(ctx);
    const plain = top.cell(world, x, y);
    expect(plain.some((b) => b[9]?.skin)).toBe(false);
    expect(plain[0]![7]).toBe(fine[0]![7]); // derselbe Ton der Platte
    host.dataset.walls = 'fein';
    top.begin(ctx);
    expect(top.cell(world, x, y)).toBe(fine);
  });

  it('kleine Dinge, Bett, Sarkophag, Treppen, Sand und Laternen von oben wie über der Schulter', () => {
    const way = world.insides!.get('pyramide')!;
    const fine = topParts(world, way, grid, PYRAMIDE_LOOK, true);
    const colors = new Set(fine.map((p) => p[6]));
    for (const c of [
      PYRAMIDE_COLORS.bed,
      PYRAMIDE_COLORS.stone,
      PYRAMIDE_COLORS.stair,
      PYRAMIDE_COLORS.drift,
      PYRAMIDE_COLORS.clay,
      PYRAMIDE_COLORS.lamp,
      PYRAMIDE_COLORS.bracket,
    ])
      expect(colors).toContain(c);
    // als Quader: Seiten in der Farbe des Teils, oben in seiner Oberseite (sonst seiner Farbe), Muster bleibt
    expect(boxOf([1, 2, 3, 1, 1, 1, '#111111'])).toEqual([
      1,
      2,
      3,
      1,
      1,
      1,
      '#111111',
      '#111111',
      undefined,
      undefined,
      undefined,
    ]);
    expect(boxOf([1, 2, 3, 1, 1, 1, '#111111', '#222222', undefined, { skin: 'band' }])[9]).toEqual({ skin: 'band' });
  });

  it('Dunkel: warm, nie Schwarz; der Boden liegt dämmrig wie in der Grotte, mit „hell“ deutlich heller', () => {
    const shade = rgbOf(PYRAMIDE_TOP.color);
    expect(brightness(shade)).toBeGreaterThanOrEqual(0.08);
    const [r, g, b] = shade;
    expect(r).toBeGreaterThan(g); // warm: Rot vor Grün vor Blau, kein Rot im Sinn von Gefahr
    expect(g).toBeGreaterThan(b);
    expect(r).toBeLessThan(140);
    // jede Farbe drinnen unter dem Dunkel: nie dunkler als das Dunkel selbst, außer sie ist es schon
    for (const c of [
      ...Object.values(PYRAMIDE_COLORS),
      ...Object.values(PYRAMIDE_NOTES).flatMap((n) => [n.band, ...n.floor, n.mosaic]),
    ]) {
      const base = rgbOf(c);
      const under = brightness(mixRgb(base, shade, PYRAMIDE_TOP.mask));
      expect(under).toBeGreaterThanOrEqual(Math.min(brightness(base), brightness(shade)) - 1e-9);
    }
    const floor = rgbOf(PYRAMIDE_NOTES.halle.floor[0]);
    const dim = brightness(mixRgb(floor, shade, PYRAMIDE_TOP.mask));
    expect(dim).toBeGreaterThan(0.1);
    expect(dim).toBeLessThan(0.16); // unter der Dämmerung von draußen (0,16)
    expect(brightness(mixRgb(floor, shade, PYRAMIDE_TOP.bright))).toBeGreaterThan(2 * dim - 0.05);
    expect(PYRAMIDE_TOP.bright).toBe(0.3); // wie „Höhle hell“
  });

  it('Lichtinseln: zuerst um die Figur, dann die nächsten Laternen und die Tür (Tageslicht), höchstens `most`', () => {
    const way = world.insides!.get('pyramide')!;
    const lanterns = lanternSpots(grid, PYRAMIDE_LOOK.lanternGap, [
      ...way.landing,
      ...[...way.stairs.values()].map((s) => s.to),
    ]);
    const [lx, ly] = way.landing[0]!;
    const holes = topHoles(grid, way, lanterns, PYRAMIDE_TOP, { x: lx, y: ly, z: 1 });
    expect(holes[0]).toEqual({ x: lx + 0.5, y: ly + 0.5, z: 1, r: PYRAMIDE_TOP.hole, open: 1 });
    expect(holes.length).toBe(Math.min(PYRAMIDE_TOP.most, 1 + lanterns.length + way.inner.length));
    const dist = holes.slice(1).map((h) => Math.hypot(h.x - lx - 0.5, h.y - ly - 0.5) - h.r);
    expect(dist).toEqual([...dist].sort((a, b) => a - b));
    // an der Ankunft hinter der Tür: das Tageslicht der Tür ist dabei
    expect(holes.some((h) => h.r === PYRAMIDE_TOP.door)).toBe(true);
    expect(holes.some((h) => h.r === PYRAMIDE_TOP.lantern)).toBe(true);
  });

  it('zeichnet das Dunkel mit seiner Stärke, „hell“ gleitet hinüber, nachts gleich stark; ohne Zeichenfläche nichts', () => {
    const top = new InsideTop(PYRAMIDE_LOOK);
    top.fx.make = canvasOf;
    const [lx, ly] = world.insides!.get('pyramide')!.landing[0]!;
    const state: State = { ...initialState(world), player: { x: lx, y: ly, dir: 'n' } };
    const sc = (extra: object = {}) => ({
      width: 400,
      height: 300,
      now: 0,
      reduced: false,
      cam: { x: lx, y: ly },
      ...extra,
    });
    const main = counting();
    top.dark(main.ctx, world, state, sc(), P);
    expect(top.fx.drawn?.strength).toBeCloseTo(PYRAMIDE_TOP.mask);
    expect(main.calls.filter((c) => c === 'drawImage')).toHaveLength(1);
    expect(top.fx.cover!.runs.length).toBeGreaterThan(0);
    // „Dunkle Orte hell“ an der Spielfläche: gleitet in 1 s hinüber
    const host = { dataset: { cave: '1' } };
    const onHost = {
      ctx: new Proxy(counting().ctx, {
        get: (t, k) =>
          k === 'canvas' ? { closest: () => host } : (t as unknown as Record<string | symbol, unknown>)[k],
      }),
    };
    top.dark(onHost.ctx, world, state, sc({ now: 1000 }), P);
    expect(top.fx.drawn?.strength).toBeCloseTo(PYRAMIDE_TOP.mask);
    top.dark(onHost.ctx, world, state, sc({ now: 1500 }), P);
    expect(top.fx.drawn?.strength).toBeCloseTo((PYRAMIDE_TOP.mask + PYRAMIDE_TOP.bright) / 2);
    top.dark(onHost.ctx, world, state, sc({ now: 2000 }), P);
    expect(top.fx.drawn?.strength).toBeCloseTo(PYRAMIDE_TOP.bright);
    expect(top.fx.bright).toBe(true);
    // Einschlafen in der Bettkammer: drinnen nimmt die Nacht das Dunkel nicht weg (keine Nachtschicht drinnen, wie in 3D)
    top.dark(onHost.ctx, world, state, sc({ now: 2100, night: 0.4 }), P);
    expect(top.fx.drawn?.strength).toBeCloseTo(PYRAMIDE_TOP.bright);
    top.dark(onHost.ctx, world, state, sc({ now: 2200, night: 0.9 }), P);
    expect(top.fx.drawn?.strength).toBeCloseTo(PYRAMIDE_TOP.bright);
    const none = new InsideTop(PYRAMIDE_LOOK);
    none.fx.make = () => null;
    none.dark(counting().ctx, world, state, sc(), P);
    expect(none.fx.drawn).toBeNull();
    const empty = new InsideTop(PYRAMIDE_LOOK);
    empty.fx.make = canvasOf;
    empty.dark(counting().ctx, createWorld(1, [SAND_PACK]), state, sc(), P);
    expect(empty.fx.drawn).toBeNull();
  });

  it('Randfälle: ohne Innenraum keine Felder, ohne Werte kein Dunkel; der Hüpfer der Figur hebt ihren Lichtkreis', () => {
    const bare = createWorld(1, [SAND_PACK]);
    expect(new InsideTop(PYRAMIDE_LOOK).cell(bare, 0, 0)).toEqual([]);
    const flat = new InsideTop({ ...PYRAMIDE_LOOK, top: undefined });
    flat.fx.make = canvasOf;
    const [lx, ly] = world.insides!.get('pyramide')!.landing[0]!;
    const state: State = { ...initialState(world), player: { x: lx, y: ly, dir: 'n' } };
    const sc = { width: 400, height: 300, now: 0, reduced: false, cam: { x: lx, y: ly } };
    flat.dark(counting().ctx, world, state, sc, P);
    expect(flat.fx.drawn).toBeNull();
    expect(flat.heaven).toEqual([PYRAMIDE_COLORS.dark, PYRAMIDE_COLORS.dark, PYRAMIDE_COLORS.dark]);
    const top = new InsideTop(PYRAMIDE_LOOK);
    top.fx.make = canvasOf;
    const bodies = new Map([['player', { x: lx, y: ly, z: 1, hop: 0.5 }]]);
    top.dark(counting().ctx, world, state, { ...sc, bodies }, P);
    const [cx, cy] = P(lx + 0.5, ly + 0.5, 1.5);
    expect(top.fx.drawn?.spots[0]).toMatchObject({ cx, cy });
    // ohne Größe nichts; der warme Schein nur über Inseln größer als ein Pixel und nur, solange es dunkel ist
    top.dark(counting().ctx, world, state, { ...sc, width: 0 }, P);
    expect(top.fx.drawn).toBeNull();
    const c = counting();
    warmSpots(
      c.ctx,
      [
        { cx: 1, cy: 1, r: 0.5 },
        { cx: 9, cy: 9, r: 20 },
      ],
      { color: '#ffcf8a', alpha: 0.2 },
      1,
    );
    expect(c.calls.filter((k) => k === 'createRadialGradient')).toHaveLength(1);
    const none = counting();
    warmSpots(none.ctx, [{ cx: 9, cy: 9, r: 20 }], { color: '#ffcf8a', alpha: 0.2 }, 0);
    expect(none.calls).toEqual([]);
  });

  it('Elternschalter wie in 3D: Spielfläche vor dem Speicher, sonst einmal gelesen; gesperrt wie ohne Eintrag', () => {
    expect(WALLS_STORE).toBe(WALLS_KEY); // gleich wie im Menü
    const memo: Record<string, boolean> = {};
    expect(switchOf(memo, 'einfach', 'einfach', WALLS_STORE)).toBe(true);
    expect(switchOf(memo, 'fein', 'einfach', WALLS_STORE)).toBe(false);
    expect(switchOf(memo, undefined, 'einfach', WALLS_STORE)).toBe(false); // ohne Speicher (Node): wie ohne Eintrag
    memo[WALLS_STORE] = true;
    expect(switchOf(memo, undefined, 'einfach', WALLS_STORE)).toBe(true);
    // Speicher da: einmal gelesen; gesperrt: wie ohne Eintrag
    const g = globalThis as { localStorage?: unknown };
    g.localStorage = { getItem: (k: string) => (k === WALLS_STORE ? '1' : null) };
    try {
      expect(switchOf({}, undefined, 'einfach', WALLS_STORE)).toBe(true);
      g.localStorage = {
        getItem: () => {
          throw new Error('gesperrt');
        },
      };
      expect(switchOf({}, undefined, 'einfach', WALLS_STORE)).toBe(false);
    } finally {
      delete g.localStorage;
    }
  });

  it('Etikett des Schalters (#255 K1): „Dunkle Orte hell“, sobald es einen Innenraum gibt, dann gedrückt, wenn hell; ohne ihn wie bisher', () => {
    expect(caveLabel(false)).toBe('Dunkle Orte hell: aus');
    expect(caveLabel(true)).toBe('Dunkle Orte hell: an');
    expect([cavePressed(false), cavePressed(true)]).toEqual([false, true]);
    tryInside('pyramide', false);
    expect(caveLabel(false)).toBe('Dunkle Orte hell: aus'); // seit #234 P11 ist die Pyramide an, auch ohne Blick hinein
    // ohne Innenraum (den Schalter der Pyramide hält `withoutInside` zurück) wie bisher
    withoutInside('pyramide', () => {
      expect(caveLabel(false)).toBe('Höhle dunkel: an');
      expect(caveLabel(true)).toBe('Höhle dunkel: aus');
      expect([cavePressed(false), cavePressed(true)]).toEqual([true, false]);
      tryInside('garten'); // jeder Innenraum, nicht nur die Pyramide
      expect(caveLabel(true)).toBe('Dunkle Orte hell: an');
      tryInside('garten', false);
    });
    tryInside('pyramide');
  });

  it('„Kamera bewegen“ drinnen an und aus (Review P8): von oben Pfeile nach der Himmelsrichtung, über der Schulter Drehen; kein Sprung beim Wechsel', () => {
    const way = world.insides!.get('pyramide')!;
    const [x, y] = way.landing[0]!;
    const state: State = { ...initialState(world), player: { x, y, dir: way.inward }, sleeping: false };
    const eye = new InsideEye();
    // die Szene drinnen, wie sie steuert (ohne Zeichner): Drehen über ihre Kamera
    const scene: InsideView3D = {
      realm: 'pyramide',
      draw: () => true,
      steer: (cmd, st) => steerInside(cmd, st.player.dir, eye.turn.turning),
    };
    const views = { inside: (r: string) => (r === 'pyramide' ? scene : undefined) };
    const right: MoveCmd = { type: 'move', dir: 'e', fresh: true };
    const arrow = (calm: boolean, reduced = false) =>
      steerArrow(views, world, state, shoulderOn({ reduced, calm }), right);
    expect(arrow(false)).toMatchObject({ turn: true }); // über der Schulter: rechts dreht
    expect(arrow(true)).toEqual(right); // „Kamera bewegen: aus“ mitten im Raum: nach Osten, wie draußen
    expect(arrow(false, true)).toEqual(right); // reduzierte Bewegung ebenso
    expect(arrow(false)).toMatchObject({ turn: true }); // wieder an: wieder Drehen
    // draußen bleibt jeder Pfeil, wie er ist
    const out = world.insides!.get('pyramide')!.porch[0]!;
    expect(steerArrow(views, world, { ...state, player: { x: out[0], y: out[1], dir: 'n' } }, true, right)).toEqual(
      right,
    );
    // die Kamera: über der Schulter, dann von oben, dann wieder über der Schulter, Bild für Bild (16 ms)
    const cell = grid.cell;
    const body = { x, y, z: cell(x, y).h };
    let t = 1000;
    for (let i = 0; i < 20; i++) eye.frame(cell, body, way.inward, (t += 16), false, 'schulter');
    const top = eye.frame(cell, body, way.inward, (t += 16), false, 'oben');
    expect(top.fresh).toBe(false);
    expect(top.view).toEqual(topView(top.pose));
    // von oben dreht das Bild nicht: eine neue Richtung steht sofort
    const left = CLOCK_LEFT[way.inward];
    const turned = eye.frame(cell, body, left, (t += 16), false, 'oben');
    expect(eye.turn.turning).toBe(false);
    expect(((turned.pose.quarter % 4) + 4) % 4).toBe(['n', 'e', 's', 'w'].indexOf(left));
    // zurück über die Schulter: kein Nachdrehen, die Kamera steht gleich an ihrem Ziel (kein Gleiten von einem alten Ort)
    const back = eye.frame(cell, body, left, t + 16, false, 'schulter');
    expect(back.fresh).toBe(false);
    expect(back.pose.quarter).toBe(turned.pose.quarter);
    expect(eye.cam).toEqual(shoulderOf(cell, back.pose));
    expect(back.view).toEqual(viewOf(cell, back.pose, 'schulter', eye.cam));
    expect(eye.turn.turning).toBe(false);
  });

  it('3D von oben: hoch über der Figur, südlich, Blick nach Norden; in fast jedem Feld steht keine Wand vor ihr', () => {
    const pose = { x: 10, y: 20, z: 1, quarter: 1 };
    const v = topView(pose);
    expect(v.eye).toEqual([10.5, 1 + INSIDE_TOP.up, 20.5 + INSIDE_TOP.south]);
    expect(v.look[0]).toBe(10.5);
    expect(v.look[2]).toBe(20.5);
    const pitch = (Math.atan2(INSIDE_TOP.up, INSIDE_TOP.south) * 180) / Math.PI;
    expect(pitch).toBeGreaterThan(60); // steil genug für Gänge von 2 Feldern
    expect(pitch).toBeLessThan(70); // nicht nur der Haarschopf von oben
    const cell = grid.cell;
    let hidden = 0;
    for (const [x, y] of grid.floors) {
      const z = cell(x, y).h;
      const eye = topView({ x, y, z, quarter: 0 }).eye;
      if (blockers(cell, eye, [x + 0.5, z + 1.1, y + 0.5]).length) hidden++;
      // wo doch, blendet die Szene höchstens die Felder davor aus (wie über der Schulter)
      expect(cutOf(cell, { x, y, z, quarter: 0 }, eye).length).toBeLessThanOrEqual(2);
    }
    expect(hidden / grid.floors.length).toBeLessThan(0.05);
  });
});
