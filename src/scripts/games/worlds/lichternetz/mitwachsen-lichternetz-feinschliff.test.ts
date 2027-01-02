// Lichternetz, Schritt e „Feinschliff mit zweiter Messung“ (#255 X7e, Plan docs/games/lichternetz.md): jede Zone ihr
// Licht (neutral `zoneLift`, `zoneOpen`), von oben in 2D die leuchtenden Fäden mit Schein nur wie Perlen (die Figur
// bleibt auf einem leuchtenden Weg zu sehen), im Herz Schein nur am ersten der drei Stränge. Die Töne prüft
// mitwachsen-lichternetz-toene.test.ts. Nur mit `tryInside('lichternetz')`; ohne Schalter prüft
// mitwachsen-lichternetz-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { placeMap } from '../../mitwachsen-inside-zonen';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { LICHTERNETZ_PACK, PILZE_PACK } from '../../test-worlds';
import { LICHTERNETZ_PLACE, LICHTERNETZ_PLANS, WALK } from './mitwachsen-lichternetz';
import { DONE, lichternetzStory } from './mitwachsen-lichternetz-geschichte';
import {
  FADEN_SCHEIN,
  GESCHICHTE_COLORS,
  fadenBoxes,
  geschichteBodies,
} from './mitwachsen-lichternetz-geschichte-look';
import {
  LICHTERNETZ_BOUNCE,
  LICHTERNETZ_HIMMEL,
  LICHTERNETZ_LIFT,
  LICHTERNETZ_OPEN,
  lichternetzHimmel,
  lichternetzLift,
} from './mitwachsen-lichternetz-licht';
import { LICHTERNETZ_LOOK, lichternetzCells } from './mitwachsen-lichternetz-look';

beforeEach(() => tryInside('lichternetz'));
afterEach(() => tryInside('lichternetz', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]));
const hex = (s: string) => parseInt(s.slice(1), 16);
const rgb = (s: string) => [(hex(s) >> 16) & 255, (hex(s) >> 8) & 255, hex(s) & 255] as const;
const luma = (s: string) => {
  const [r, g, b] = rgb(s);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const GOLDS = [ACTION_GOLD, ...Object.values(GOLD)].map((g) => g.toLowerCase());
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const PLAN: RideAt = { ...AT, plan: true };
const ALL = { knoten: { 'knoten-1': DONE, 'knoten-2': DONE, 'knoten-3': DONE }, fertig: DONE, herz: DONE };

/** Wach an Feld `p`, Stufe 4, die Klappe wach, die Geschichte erzählt */
function at(w: World, p: readonly [number, number]): State {
  const packs = { innen: { wach: ['lichternetz'] }, lichternetz: { geschichte: ALL } };
  const s = initialState(w, { openGates: ['pilze'], packs }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, tick: 100, player: { x: p[0], y: p[1], dir: 'n' } };
}
const halos = (bs: readonly RideBody[]) => bs.flatMap((b) => b.parts).filter((p) => p[9]?.halo).length;

describe('Lichternetz: jede Zone ihr Licht, dämmrig (#255 X7e)', () => {
  it('jedes begehbare Feld einer Zone hat die Helligkeit und die Farbe seiner Zone; das Aussehen nimmt beides', () => {
    const w = world();
    const place = placeMap(w, 'lichternetz', LICHTERNETZ_PLACE)!;
    let n = 0;
    for (const plan of LICHTERNETZ_PLANS) {
      const id = plan.id as keyof typeof LICHTERNETZ_LIFT;
      expect(LICHTERNETZ_LIFT[id], plan.id).toBeDefined();
      plan.rows.forEach((row, r) =>
        [...row].forEach((ch, c) => {
          if (!WALK.has(ch)) return;
          n++;
          const p = place(plan.id, c, r);
          expect(lichternetzLift(w, ...p), `${plan.id} ${c},${r}`).toBe(LICHTERNETZ_LIFT[id]);
          expect(lichternetzHimmel(w, ...p)).toBe(LICHTERNETZ_HIMMEL[id]);
          expect(LICHTERNETZ_LOOK.lift?.(w, ...p)).toBe(LICHTERNETZ_LIFT[id]);
          expect(LICHTERNETZ_LOOK.openAt?.(w, ...p)).toBe(LICHTERNETZ_HIMMEL[id]);
        }),
      );
    }
    expect(n).toBeGreaterThan(2000);
    expect(lichternetzLift(w, 0, 0)).toBe(0);
    expect(lichternetzHimmel(w, 0, 0)).toBeUndefined();
    expect(LICHTERNETZ_LOOK.open).toBe(LICHTERNETZ_OPEN);
    expect(LICHTERNETZ_LOOK.light.bounce).toBe(LICHTERNETZ_BOUNCE);
  });

  it('dämmrig, nie dunkel: jede Zone zwischen 0,15 und 0,4; die Fadengänge am dämmrigsten, der Lamellensaal am hellsten', () => {
    const v = Object.values(LICHTERNETZ_LIFT);
    for (const x of v) {
      expect(x).toBeGreaterThanOrEqual(0.15);
      expect(x).toBeLessThanOrEqual(0.4);
    }
    expect(Math.min(...v)).toBe(LICHTERNETZ_LIFT.fadengaenge);
    expect(Math.max(...v)).toBe(LICHTERNETZ_LIFT.lamellensaal);
    expect(LICHTERNETZ_LIFT.knollenkeller).toBeGreaterThan(LICHTERNETZ_LIFT.fadengaenge);
  });

  it('die Farben der Hub-Seite: Erdbraun, Rosa-Grau, Creme (die hellste), Lila; kein Gold', () => {
    const { fadengaenge, knollenkeller, lamellensaal, herz } = LICHTERNETZ_HIMMEL;
    for (const c of [LICHTERNETZ_OPEN, LICHTERNETZ_BOUNCE, ...Object.values(LICHTERNETZ_HIMMEL)])
      expect(GOLDS).not.toContain(c.toLowerCase());
    const [r1, g1, b1] = rgb(fadengaenge); // warmes Erdbraun: Rot vor Grün vor Blau
    expect(r1).toBeGreaterThan(g1);
    expect(g1).toBeGreaterThan(b1);
    const [r2, g2, b2] = rgb(knollenkeller); // Rosa-Grau: Rot vorn, Blau über Grün, gedämpft
    expect(r2).toBeGreaterThan(b2);
    expect(b2).toBeGreaterThan(g2);
    expect(r2 - g2).toBeLessThan(48);
    const [r4, g4, b4] = rgb(herz); // Lila: Blau und Rot über Grün
    expect(b4).toBeGreaterThan(r4);
    expect(r4).toBeGreaterThan(g4);
    for (const c of [fadengaenge, knollenkeller, herz]) expect(luma(lamellensaal)).toBeGreaterThan(luma(c));
  });
});

describe('Lichternetz: leuchtende Fäden, die Figur bleibt zu sehen (#255 X7e)', () => {
  const way: [number, number][] = Array.from({ length: 9 }, (_, i) => [i, 0]);
  const flat = { cell: () => ({ h: 0 }) } as unknown as Pick<World, 'cell'>;
  const lit = way.map(() => true);
  const count = (boxes: ReturnType<typeof fadenBoxes>) => boxes.flat().filter((b) => b[8]?.halo).length;

  it('`fadenBoxes`: über der Schulter jedes leuchtende Stück mit Schein; von oben nur jedes dritte Feld, ein Stück', () => {
    const all = fadenBoxes(flat, way, 0, lit);
    expect(count(all)).toBe(all.flat().length);
    const sparse = fadenBoxes(flat, way, 0, lit, true, true);
    expect(count(sparse)).toBe(Math.ceil(way.length / FADEN_SCHEIN));
    sparse.forEach((field, i) => expect(field.filter((b) => b[8]?.halo).length).toBe(i % FADEN_SCHEIN ? 0 : 1));
    // ohne Schein bleibt er leuchtend (Farbe), matt hat er keinen
    const none = fadenBoxes(flat, way, 0, lit, false);
    expect(count(none)).toBe(0);
    expect(none.flat().every((b) => b[6] === GESCHICHTE_COLORS.lit)).toBe(true);
    expect(
      count(
        fadenBoxes(
          flat,
          way,
          0,
          way.map(() => false),
        ),
      ),
    ).toBe(0);
  });

  it('im Herz: von oben Schein nur am ersten der drei Stränge, höchstens ein Schein je drei Felder; über der Schulter alle drei mit Schein', () => {
    const w = world();
    const story = lichternetzStory(w);
    const s = at(w, story.ankunft[Math.floor(story.ankunft.length / 2)]!);
    const strands = (ride: RideAt) =>
      [0, 1, 2].map((i) => geschichteBodies(s, w, ride).filter((b) => b.id.startsWith(`innen:ankunft-${i}`)));
    // über der Schulter wie in Schritt d: jeder leuchtende Strang mit Schein
    for (const bs of strands(AT)) expect(halos(bs)).toBeGreaterThan(0);
    const [a, b, c] = strands(PLAN);
    expect(halos(a!)).toBeGreaterThan(0);
    expect(halos(b!)).toBe(0);
    expect(halos(c!)).toBe(0);
    // alle drei leuchten (Farbe), über der Schulter und von oben
    for (const bs of [...strands(AT), a!, b!, c!])
      expect(bs.flatMap((x) => x.parts).some((p) => p[6] === GESCHICHTE_COLORS.lit)).toBe(true);
    const plan = [a!, b!, c!].flat();
    expect(halos(plan)).toBeLessThanOrEqual(Math.ceil(story.ankunft.length / FADEN_SCHEIN));
    // auf dem Feld der Figur selbst höchstens ein Schein
    const here = plan.filter((x) => x.x === s.player.x && x.y === s.player.y);
    expect(halos(here)).toBeLessThanOrEqual(1);
  });

  it('die Fäden der Knoten: von oben wie Perlen, über der Schulter wie bisher; der Knoten selbst leuchtet mit Schein', () => {
    const w = world();
    const k = lichternetzStory(w).knoten[0]!;
    const s = at(w, k.faden[1]!);
    const faden = (ride: RideAt) => geschichteBodies(s, w, ride).filter((b) => b.id.startsWith(`innen:faden-${k.id}`));
    expect(halos(faden(PLAN))).toBe(Math.ceil(k.faden.length / FADEN_SCHEIN));
    expect(halos(faden(AT))).toBeGreaterThan(k.faden.length);
    expect(halos(geschichteBodies(s, w, PLAN).filter((b) => b.id === `innen:${k.id}`))).toBeGreaterThan(0);
    expect(lichternetzCells(w, 'k').length).toBe(12);
  });
});
