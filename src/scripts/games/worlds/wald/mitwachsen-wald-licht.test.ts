// Bunte Lichterketten am Riesenbaum (#161 Aufgabe B2, Plan docs/games/waldwelt.md): Farben (bunt, auch Rot, nie das
// Aktionsgold, Nachbarn verschieden), Lage (rund um den Rand der Oberseite und unter den Ästen, in den Feldern unter der
// Krone, an das Laub stoßend, niedrig genug zum Laufen), Leuchten (aus sich selbst, weicher Schein bei der Hälfte, nachts
// kräftiger, höchstens 40 Leuchten), nichts blinkt (keine Zeit, einmal gebaut), 2D und 3D dieselben Quader und beide
// melden den Schein.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { WALD, WALD_COLORS } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { HALO_LIMIT, haloCompact } from '../../../../lib/games/shade';
import { paintWith, projection, type HaloAt } from '../../../../lib/games/front';
import { drawLater } from '../../mitwachsen-fine-2d';
import { haloAlpha } from '../../mitwachsen-halo';
import { Geo } from '../../mitwachsen-geo';
import { drawBox, type Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { sortBoxes } from '../../mitwachsen-row';
import { WALD_PACK, worldOf } from '../../test-worlds';
import {
  NORTH,
  TRUNK_H,
  branchBoxes,
  crownBoxes,
  crownCells,
  riesenBoxes,
  waldAnchors,
  waldWide,
  type Out,
  shaftOf,
} from './mitwachsen-wald-baum-look';
import { BAND, BRANCH_BULBS, BULB, isBulb, lightBoxes, rimEdges } from './mitwachsen-wald-licht-look';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const EPS = 1e-9;
const THICK = WALD.tree.crown.top - WALD.tree.crown.base;

/** Farbton (Grad), Sättigung und Helligkeit einer Farbe `#rrggbb` */
function hsv(hex: string): { hue: number; sat: number; val: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo;
  if (!d) return { hue: 0, sat: 0, val: hi };
  const hue = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: (hue * 60 + 360) % 360, sat: d / hi, val: hi };
}

/** Lichter um die Mitte (0, 0), Unterseite der Krone auf 0 */
const lightsOf = (out: Out = NORTH) => lightBoxes(0, 0, THICK, crownCells(out), branchBoxes(0, 0, 0));
const halo = (b: Box) => !!b[9]?.halo;

describe('Lichterketten: bunt, auch Rot (#161 Aufgabe B2)', () => {
  const lights = lightsOf();
  const bulbs = lights.filter(isBulb);

  it('sechs Farben reihum: Rot, Gelb, Grün, Blau, Rosa, Violett; hell und satt; nie das Aktionsgold', () => {
    const used = new Set(bulbs.map((b) => b[6]));
    expect([...used].sort()).toEqual([...WALD_COLORS.lights].sort());
    const named = (lo: number, hi: number) =>
      WALD_COLORS.lights.filter((c) => {
        const { hue } = hsv(c);
        return lo <= hi ? hue >= lo && hue < hi : hue >= lo || hue < hi;
      });
    expect(named(345, 15), 'Rot').toHaveLength(1);
    expect(named(45, 70), 'Gelb').toHaveLength(1);
    expect(named(90, 150), 'Grün').toHaveLength(1);
    expect(named(195, 240), 'Blau').toHaveLength(1);
    expect(named(300, 345), 'Rosa').toHaveLength(1);
    expect(named(250, 290), 'Violett').toHaveLength(1);
    for (const c of WALD_COLORS.lights) {
      expect(hsv(c).val, c).toBeGreaterThan(0.9); // Lichter, keine dunklen Klötzchen
      expect(hsv(c).sat, c).toBeGreaterThan(0.4);
      expect(c.toLowerCase(), c).not.toBe(ACTION_GOLD);
    }
    // Rot ist dabei: Die Regel „nur die Kappe des Spechts ist rot“ gilt für die Lichter nicht mehr (#161)
    const red = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16);
    expect(WALD_COLORS.lights.some((c) => red(c) >= 60)).toBe(true);
    // das grüne Licht ist heller als jedes Laub der Krone (es hebt sich ab)
    const greenLight = named(90, 150)[0]!;
    for (const c of [...WALD_COLORS.crown, WALD_COLORS.crownLight])
      expect(hsv(greenLight).val).toBeGreaterThan(hsv(c).val);
    // das Kabel ist dunkel und nicht rot
    expect(hsv(WALD_COLORS.lightCord).val).toBeLessThan(0.3);
  });

  it('rund um den Rand: an jeder Kante eines Randfelds eine Birne, Nachbarn in verschiedenen Farben', () => {
    const edges = rimEdges(crownCells());
    const rim = bulbs.filter((b) => b[2] >= THICK - EPS);
    expect(rim).toHaveLength(edges.length);
    expect(edges.length).toBeGreaterThan(60); // der ganze Rand des Dachs
    for (let i = 0; i < rim.length; i++) {
      const [a, b] = [rim[i]!, rim[(i + 1) % rim.length]!];
      expect(a[6], `Birne ${i}`).not.toBe(b[6]);
    }
    // unter jedem Ast eine kurze Kette
    expect(bulbs.filter((b) => b[2] < 0)).toHaveLength(3 * BRANCH_BULBS);
  });

  it('der weiche Schein: jede zweite Birne am Rand, jede Farbe dabei, keine unter den Ästen; höchstens 40 Leuchten', () => {
    const lit = bulbs.filter(halo);
    // unter dem Dach kein Schein: Der Durchgang der Leuchten malt über das Bild und kennt das Dach davor nicht
    expect(bulbs.filter((b) => b[2] < 0 && halo(b))).toEqual([]);
    expect(lit.length).toBe(bulbs.filter((b) => b[2] >= THICK - EPS).length / 2);
    for (const b of lit) expect(haloCompact(b[3], b[4], b[5])).toBe(true);
    expect(lit.length).toBeLessThanOrEqual(40);
    expect(lit.length).toBeLessThan(HALO_LIMIT / 1.5); // Laterne, Baumhaus, Glitzi und Eicheln behalten ihre Leuchten
    expect(lit.length).toBeGreaterThan(bulbs.length / 3);
    expect(new Set(lit.map((b) => b[6])).size).toBe(WALD_COLORS.lights.length);
    for (const b of bulbs) expect(b[8]).toBe('glow'); // leuchten aus sich selbst
    for (const b of lights.filter((b) => !isBulb(b))) {
      expect(b[6]).toBe(WALD_COLORS.lightCord); // sonst nur das Kabel, wie Laub `see`
      expect(b[8]).toBe('see');
    }
  });
});

describe('Lichterketten: Lage', () => {
  const span = (b: Box) => [b[0], b[1], b[2], b[0] + b[3], b[1] + b[4], b[2] + b[5]] as const;
  const into = (a: Box, b: Box) => {
    const [p, q] = [span(a), span(b)];
    return [0, 1, 2].every((i) => Math.min(p[i + 3]!, q[i + 3]!) - Math.max(p[i]!, q[i]!) > 1e-6);
  };

  it('in jeder Lage des Tors: alles in den Feldern unter der Krone, niedrig über der Oberseite oder unter einem Ast', () => {
    for (const out of [NORTH, [0, 1], [1, 0], [-1, 0]] as const) {
      const cells = new Set(crownCells(out).map(([x, y]) => `${x},${y}`));
      const branches = branchBoxes(0, 0, 0);
      for (const b of lightsOf(out)) {
        const [x0, y0, z0, x1, y1, z1] = span(b);
        if (z0 >= THICK - EPS) {
          // oben: in einem Feld der Krone, im Streifen an seiner Kante, höchstens eine Birne hoch
          const [fx, fy] = [Math.floor(x0 + EPS), Math.floor(y0 + EPS)];
          expect(x1 <= fx + 1 + EPS && y1 <= fy + 1 + EPS, span(b).join()).toBe(true);
          expect(cells.has(`${fx},${fy}`), span(b).join()).toBe(true);
          expect(z1 - THICK).toBeLessThanOrEqual(BULB.h + EPS);
          expect(BULB.h).toBeLessThan(0.2); // darüber läuft man (Aufgabe B3)
          const edge = Math.min(x0 - fx, fx + 1 - x1, y0 - fy, fy + 1 - y1);
          expect(edge).toBeLessThanOrEqual(BAND);
        } else {
          // unter einem Ast: in seinem Grundriss, gleich darunter, über dem Kopf der Figur
          const under = branches.find(
            ([bx, by, , w, d]) => x0 >= bx - EPS && x1 <= bx + w + EPS && y0 >= by - EPS && y1 <= by + d + EPS,
          );
          expect(under, span(b).join()).toBeDefined();
          expect(z1).toBeLessThanOrEqual(under![2] + EPS);
          expect(TRUNK_H + z0).toBeGreaterThan(1.7);
        }
      }
    }
    expect(BAND).toBeLessThanOrEqual(0.2 + EPS); // die Büschel auf den Kacheln beginnen erst 0,2 von ihrem Rand
  });

  it('stoßen an das Laub und aneinander, statt hineinzustecken (2D malt Quader nacheinander)', () => {
    const lights = lightsOf();
    const crown = crownBoxes(0, 0, 0);
    const bad = lights.flatMap((a, i) =>
      [...crown, ...lights.slice(i + 1)].filter((b) => into(a, b)).map((b) => `${span(a).join()} | ${span(b).join()}`),
    );
    expect(bad).toEqual([]);
    // jede Birne oben sitzt auf dem Dach, jede unten hängt am Kabel
    for (const b of lights.filter(isBulb))
      if (b[2] >= THICK - EPS) expect(b[2]).toBeCloseTo(THICK, 9);
      else expect(lights.some((c) => !isBulb(c) && Math.abs(c[2] - (b[2] + b[5])) < EPS)).toBe(true);
  });

  it('wenige Quader: alle Ketten zusammen weniger als 200 (Leistung: 2D malt sie einzeln, wenn etwas durchscheint)', () => {
    const lights = lightsOf();
    expect(lights.length).toBeLessThan(200);
    expect(crownBoxes(0, 0, 0).length + lights.length).toBeLessThan(460);
  });
});

describe('Lichterketten: nichts blinkt, abends heller', () => {
  it('die Quader hängen von keiner Zeit ab: gleich bei jedem Aufruf, je Welt einmal gebaut', () => {
    expect(lightBoxes.length).toBe(5); // Mitte, Höhe, Felder, Äste – keine Uhr
    expect(lightsOf()).toEqual(lightsOf());
    const w = worldOf(1, [WALD_PACK]);
    const [ax, ay] = waldAnchors(w)[0]!;
    const first = waldWide(w, w.cell(ax, ay), ax, ay);
    expect(waldWide(w, w.cell(ax, ay), ax, ay)).toBe(first); // aus dem Merker: kein neues Bild je Takt
  });

  it('am Abend und in der Nacht leuchtet der Schein kräftiger, nie im Takt (nur über die Nacht, ohne Zeit)', () => {
    expect(haloAlpha(1)).toBeGreaterThan(haloAlpha(0.5));
    expect(haloAlpha(0.5)).toBeGreaterThan(haloAlpha(0));
    expect(haloAlpha.length).toBe(1);
  });
});

describe('Lichterketten in der gebauten Welt (Seed 1), 2D und 3D', () => {
  let w: World;
  let wide: readonly Box[];
  beforeAll(() => {
    w = worldOf(1, [WALD_PACK]);
    const [ax, ay] = waldAnchors(w)[0]!;
    wide = waldWide(w, w.cell(ax, ay), ax, ay)!;
  });

  it('an der Krone: das große Ding trägt Dach und Ketten, in 2D und 3D dieselben Quader', async () => {
    const bulbs = wide.filter(isBulb);
    expect(bulbs.length).toBe(lightsOf(w.gates.get('wald')!.out).filter(isBulb).length);
    const [ax, ay] = waldAnchors(w)[0]!;
    const c = w.cell(ax, ay);
    const at = { picked: {}, packs: {} } as never;
    const v3 = await pack.view3d!();
    const in3d = v3.decos[c.deco!]!(w, c, ax, ay, at)!;
    for (const b of bulbs) expect(in3d).toContainEqual(b);
    expect(pack.view!.wide!.draw(w, ax, ay)).toEqual(wide);
    // Dach und Ketten zusammen, sortiert (das Feld vorn links am Stamm: die Mitte liegt drei Felder rechts, zwei hinten);
    // dazu Loch und Galgen des Seilzugs (#161 Aufgabe B3)
    const n = WALD.tree.trunk;
    const [cx, cy] = [ax + n / 2, ay - n / 2 + 1];
    const s = shaftOf(w)!;
    const lift = { hole: [s.at[0] - cx, s.at[1] - cy] as const, post: [s.post[0] - cx, s.post[1] - cy] as const };
    const all = riesenBoxes(cx, cy, c.h + TRUNK_H, w.gates.get('wald')!.out, lift);
    expect(wide).toEqual(sortBoxes(all));
  });

  it('2D meldet den Schein jeder leuchtenden Birne beim Zeichnen (auch im Bild-Cache), in ihrer Farbe', () => {
    const got: HaloAt[] = [];
    const noop = () => undefined;
    const ctx = new Proxy({}, { get: () => noop, set: () => true }) as unknown as CanvasRenderingContext2D;
    const pen = { face: noop, halo: (h: HaloAt) => void got.push(h) };
    const P = projection(0, 0, 590, 410, 1);
    for (const b of wide) drawBox(ctx, P, b, pen);
    const lit = wide.filter((b) => isBulb(b) && halo(b));
    expect(got.length).toBe(lit.length);
    expect(new Set(got.map((h) => h.color))).toEqual(new Set(lit.map((b) => b[6])));
  });

  it('2D zeichnet die Birnen im großen Ding scharf (ohne Maler, wie in 3D), meldet aber ihren Schein', () => {
    // wie `laterRow` in mitwachsen-render.ts das große Ding zeichnet (einzeln oder ins Bild des Caches): `drawLater`
    let faces = 0;
    const got: HaloAt[] = [];
    const noop = () => undefined;
    const ctx = new Proxy({}, { get: () => noop, set: () => true }) as unknown as CanvasRenderingContext2D;
    const painter = { face: () => void faces++, halo: noop };
    paintWith(ctx, painter); // der Maler des Kontexts, wie im Spiel
    const P = projection(0, 0, 590, 410, 1);
    for (const b of wide) {
      const before = faces;
      drawLater(ctx, P, b, { halo: (h: HaloAt) => void got.push(h) });
      if (isBulb(b)) expect(faces, 'Birne ohne Maler').toBe(before);
      else expect(faces, 'Laub und Kabel fein').toBeGreaterThan(before);
    }
    paintWith(ctx, null);
    const lit = wide.filter((b) => isBulb(b) && halo(b));
    expect(got.length).toBe(lit.length);
    expect(new Set(got.map((h) => h.color))).toEqual(new Set(lit.map((b) => b[6])));
  });

  it('3D: die Birnen kommen ins Leuchtmaterial (nachts nicht dunkler) und melden ihren Schein', () => {
    // wie die 3D-Ansicht Quader der Art `'glow'` baut (`packed` in mitwachsen-3d.ts): x, Höhe, z
    const glow = new Geo();
    for (const [bx, by, bz, wd, d, bh, side, top, kind, how] of wide)
      if (kind === 'glow') glow.box(bx, bz, by, wd, bh, d, side, top, 'white', undefined, how);
    const lit = wide.filter((b) => isBulb(b) && halo(b));
    expect(glow.halos.length).toBe(lit.length);
    expect(glow.empty).toBe(false);
  });
});
