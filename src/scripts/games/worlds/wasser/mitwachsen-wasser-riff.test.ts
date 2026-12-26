// Rand der Wasserwelt (#235 W2 „Riff als Rand“, Plan docs/games/wasserwelt.md, Konzept „Der Rand“): ein Riff aus hellen,
// runden Felsen mit Schaum am Fuß, im Norden als hohe Klippe, statt des Platzhalters. Geprüft wie die Sandberge der
// Wüste (worlds/sand/mitwachsen-sand-berg.test.ts): die Regel am Rand (innerste Reihe zwei über jedem begehbaren
// Nachbarn), im Norden höher als im Süden, die Figur vorn nie verdeckt (Felsen vor ihr niedrig und durchscheinend), helle
// Felsen, der Kontrast 3 : 1 zu Sand, Gras und Weg am nassen Fuß, so wie 2D und 3D ihn zeichnen, Schaum am Fuß zu Land
// und See, alles im eigenen Feld, 2D und 3D dieselben Quader, kein Weg hinaus (`WALLED`, nichts Fremdes aufgedeckt) und
// die Antwort beim Dagegenlaufen. Bis W12 nur mit Schalter (`tryLive('wasser')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { litColor, type Normal } from '../../../../lib/games/light';
import { vertexShade } from '../../../../lib/games/shade';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { WASSER, WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { EDGE_EVERY, edgeAnswer, edgeOf } from '../../mitwachsen-edge';
import { Fog, REVEAL, WALLED, hideOf } from '../../mitwachsen-fog';
import { WASSER_MAP, mapColor } from '../../mitwachsen-map';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, type World } from '../../mitwachsen-world';
import { GROUND_TOPS, contrast, drawnGround, drawnSide, drawnTop, least, lum, rgbOf } from '../../test-contrast';
import { WASSER_PACK, worldOf } from '../../test-worlds';
import { RIFF, placeWasser } from './mitwachsen-wasser';
import { crestAt, frontOf, needAt, riffHeight, standsIn } from './mitwachsen-wasser-riff';
import { RIFF_MASS, openSides, riffBoxes, riffDeco } from './mitwachsen-wasser-riff-look';
import { pack } from '.';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

const key = (x: number, y: number) => `${x},${y}`;
/** Seeds: gerade hinter dem Gang (1), daneben (2), gedreht (16: der Gang zeigt in der Karte nach Osten oder Westen) */
const SEEDS = [1, 2, 16];
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, WASSER_PACK) as ReturnType<typeof placeWasser>;

/** Alle Felsen des Riffs der Wasserwelt eines Seeds (Grundriss, Sandweg vom Gang und was beim Bau unerreichbar war) */
function riffsOf(w: World, seed: number): [number, number][] {
  const cells = placeOf(seed).cells;
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const out: [number, number][] = [];
  for (let y = Math.min(...ys) - 12; y <= Math.max(...ys) + 12; y++)
    for (let x = Math.min(...xs) - 12; x <= Math.max(...xs) + 12; x++)
      if (w.cell(x, y).deco === 'riff' && w.realm(x, y) === 'wasser') out.push([x, y]);
  return out;
}
const boxesAt = (w: World, x: number, y: number) => riffDeco(w, w.cell(x, y), x, y, {} as never)!;
const isWet = (b: Box) => b[6] === C.riffNass[0];
const isFoam = (b: Box) => b[6] === C.schaum;
/** Was 2D vom nassen Fuß zeichnet: oben und die Seite */
const WET_DRAWN = [drawnTop(C.riffNass[1]), drawnSide(C.riffNass[0])];
const ROCKS = [C.riff, C.riffZwei, C.riffKuppe];

describe('Riff der Wasserwelt: Höhe', () => {
  it.each(SEEDS)(
    'Seed %i: jeder Fels hat eine Höhe, die innerste Reihe liegt zwei über jedem begehbaren Nachbarn, im Norden steht eine hohe Klippe',
    (seed) => {
      const w = wasserWorld(seed);
      const riffs = riffsOf(w, seed);
      expect(riffs.length).toBeGreaterThan(800);
      const bad: string[] = [];
      let [high, inner] = [0, 0];
      for (const [x, y] of riffs) {
        const c = w.cell(x, y);
        const h = riffHeight(c);
        if (c.h !== WASSER.floor || !c.solid || c.region !== 'border') bad.push(`${x},${y}: Feld verändert`);
        if (h < WASSER.riff.foot) bad.push(`${x},${y}: ${h}`);
        if (h + 1e-9 < needAt(w, c, x, y)) bad.push(`${x},${y}: ${h} unter der Regel am Rand`);
        if (h >= 5) high++;
        if (needAt(w, c, x, y) > 0) inner++;
        if (h > WASSER.riff.north + WASSER.riff.bump + 0.05) bad.push(`${x},${y}: ${h} zu hoch`);
      }
      expect(bad).toEqual([]);
      expect(inner).toBeGreaterThan(200); // die innerste Reihe ringsum
      expect(high).toBeGreaterThan(40); // die hohe Klippe im Norden
    },
  );

  it('der Kamm: im Süden und bis zur Mitte niedrig, nach Norden weich bis zur hohen Klippe', () => {
    const [, cy] = WASSER.centre;
    expect(crestAt(cy - 30)).toBe(WASSER.riff.south);
    expect(crestAt(cy)).toBe(WASSER.riff.south);
    expect(crestAt(cy + WASSER.shape.ry + 5)).toBe(WASSER.riff.north);
    let last = 0;
    for (let v = cy - 40; v <= cy + 50; v++) {
      expect(crestAt(v)).toBeGreaterThanOrEqual(last);
      last = crestAt(v);
    }
    expect(WASSER.riff.foot).toBeGreaterThanOrEqual(2); // „mindestens zwei Stufen über dem Boden“ (Konzept)
  });
});

describe('Riff der Wasserwelt: Bild', () => {
  it.each(SEEDS)(
    'Seed %i: die Figur vorn nie verdeckt: vor einem Feld, auf dem man steht, niedrig wie die Sichtlinie und über der untersten Lage durchscheinend (unterste Lage, nasser Fuß und Schaum fest, höchstens `foot` hoch), sonst fest; alles im eigenen Feld',
    (seed) => {
      const w = wasserWorld(seed);
      const bad: string[] = [];
      let [front, solid] = [0, 0];
      for (const [x, y] of riffsOf(w, seed)) {
        const s = frontOf(w, x, y);
        const boxes = boxesAt(w, x, y);
        const h = riffHeight(w.cell(x, y));
        if (s !== undefined) {
          front++;
          if (h > WASSER.riff.foot + WASSER.riff.slope * (s - 1) + 1e-9) bad.push(`${x},${y}: ${h} vor der Figur`);
          // fest bleiben nur die unterste Lage (bis `foot`), der nasse Fuß und der Schaum: die Linie des Riffs bleibt
          // geschlossen (in 3D wie in 2D), und sie decken die Figur nie
          const low = boxes.filter((b) => b[2] < w.cell(x, y).h + 1e-9);
          for (const b of low) {
            if (b[8] === 'see') bad.push(`${x},${y}: unten durchscheinend`);
            if (b[5] > WASSER.riff.foot + 1e-9) bad.push(`${x},${y}: unten ${b[5]} hoch`);
          }
          if (!low.some((b) => !isWet(b))) bad.push(`${x},${y}: vorn ohne feste unterste Lage`);
          for (const b of boxes.filter((q) => q[8] !== 'see'))
            if (!low.includes(b) && !isFoam(b)) bad.push(`${x},${y}: vorn über der untersten Lage fest`);
          if (!boxes.some((b) => b[8] === 'see')) bad.push(`${x},${y}: vorn nicht durchscheinend`);
          // durchscheinend ohne Schattenwurf: Die Schattenkarte kennt das Durchscheinen nicht (Bildrate am Bett, im Plan)
          if (boxes.some((b) => !b[9]?.noShadow)) bad.push(`${x},${y}: vorn mit Schatten`);
        } else {
          solid++;
          if (boxes.some((b) => b[8] === 'see')) bad.push(`${x},${y}: hinten durchscheinend`);
        }
        const top = Math.max(...boxes.map((b) => b[2] + b[5]));
        if (Math.abs(top - (w.cell(x, y).h + Math.max(h, 1))) > 0.08) bad.push(`${x},${y}: oben ${top}`);
        for (const [bx, by, , bw, bd] of boxes)
          if (bx < x - 1e-9 || by < y - 1e-9 || bx + bw > x + 1 + 1e-9 || by + bd > y + 1 + 1e-9)
            bad.push(`${x},${y}: außerhalb`);
      }
      expect(bad).toEqual([]);
      expect(front).toBeGreaterThan(100);
      expect(solid).toBeGreaterThan(300);
    },
  );

  it.each(SEEDS)(
    'Seed %i: an jeder Seite zu einem Feld, auf dem man steht, und zum See ein nasser Fuß mit Schaum; tief im Riff nur Fels',
    (seed) => {
      const w = wasserWorld(seed);
      const bad: string[] = [];
      let [toLand, toWater, deep] = [0, 0, 0];
      for (const [x, y] of riffsOf(w, seed)) {
        const open = openSides(w, x, y);
        const boxes = boxesAt(w, x, y);
        const wet = boxes.filter(isWet).length;
        const foam = boxes.filter(isFoam).length;
        const sides = open.filter(Boolean).length;
        if (wet !== sides) bad.push(`${x},${y}: ${wet} nasse Füße an ${sides} Seiten`);
        if (foam < 2 * sides) bad.push(`${x},${y}: zu wenig Schaum`);
        if (!sides && boxes.length !== RIFF_MASS.deep.length)
          bad.push(`${x},${y}: tief im Riff ${boxes.length} Quader`);
        if (open.includes('stand')) toLand++;
        if (open.includes('water')) toWater++;
        if (!sides) deep++;
        // jede Seite zu einem Feld, auf dem man steht, ist offen (auch zum Sandweg)
        for (const [i, [dx, dy]] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ].entries())
          if (standsIn(w, x + dx!, y + dy!) && open[i] !== 'stand') bad.push(`${x},${y}: Seite ${i} zu`);
      }
      expect(bad).toEqual([]);
      expect(toLand).toBeGreaterThan(150);
      expect(toWater).toBeGreaterThan(5); // die Klippe am See im Norden
      expect(deep).toBeGreaterThan(300);
    },
  );

  it('2D und 3D zeichnen dieselben Quader; tief im Riff, am Rand, vorn: nie rot, nie golden', async () => {
    const w = wasserWorld(1);
    const v3 = await pack.view3d!();
    const at = { picked: {}, packs: {} } as never;
    const riffs = riffsOf(w, 1);
    const pick = [riffs[0]!, riffs.find(([x, y]) => frontOf(w, x, y) !== undefined)!, riffs.at(-1)!];
    for (const [x, y] of pick) {
      const c = w.cell(x, y);
      const flat = pack.view!.decos.riff!(w, c, x, y, at);
      expect(flat).toEqual(v3.decos.riff!(w, c, x, y, at));
      expect(flat).toEqual(boxesAt(w, x, y));
      for (const b of flat!)
        for (const col of [b[6], b[7]]) {
          // Fels, nasser Fuß und Schaum sind Grau und Weiß: kaum Farbe, darum nie rot, nie golden
          const rgb = rgbOf(col);
          expect(Math.max(...rgb) - Math.min(...rgb), col).toBeLessThan(40);
          for (const gold of [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light]) expect(col).not.toBe(gold);
        }
    }
    expect(riffDeco(w, { ...RIFF, deco: 'steg' }, 0, 0, at)).toBeNull();
    expect(pack.view!.crowns).toBe(true); // vor Tieren und Booten durchscheinend wie die Sandberge
    expect(v3.crowns).toBe(true);
  });

  it('helle, runde Felsen: hell und warmgrau, oben auf der Kuppe am hellsten, die Lagen nach oben schmaler', () => {
    for (const [side, top] of ROCKS) {
      expect(lum(top)).toBeGreaterThan(0.45);
      expect(lum(side)).toBeGreaterThan(0.35);
      expect(lum(top)).toBeGreaterThan(lum(side));
      const [r, , b] = rgbOf(top);
      expect(r).toBeGreaterThanOrEqual(b); // warm, kein Blau
    }
    expect(lum(C.riffKuppe[1])).toBeGreaterThan(Math.max(lum(C.riff[1]), lum(C.riffZwei[1])));
    const c = { ...RIFF, note: 30 };
    const open = ['stand', null, 'stand', null] as const;
    const rock = riffBoxes(c, 4, 7, open, false).filter((b) => !isWet(b) && !isFoam(b));
    expect(rock).toHaveLength(4);
    for (let i = 1; i < rock.length; i++) {
      expect(rock[i]![3]).toBeLessThan(rock[i - 1]![3]); // schmaler
      expect(rock[i]![2]).toBeCloseTo(rock[i - 1]![2] + rock[i - 1]![5], 9); // liegt auf
    }
    expect(rock.at(-1)![7]).toBe(C.riffKuppe[1]);
    // Gelände wie die Sandberge: ohne helle Oberkante und ohne Schattenwurf in 3D (Bildrate vor der Klippe, im Plan)
    for (const b of rock) expect(b[9]?.plain).toBe(true);
    expect(rock.at(-1)![2] + rock.at(-1)![5]).toBeCloseTo(1 + 3, 9); // so hoch, wie `note` sagt
    // der Sockel tritt an den offenen Seiten hinter den nassen Fuß zurück, zu den anderen Felsen füllt er das Feld
    [4, 7 + RIFF_MASS.inset, 1, 1, 1 - 2 * RIFF_MASS.inset].forEach((v, i) => expect(rock[0]![i]).toBeCloseTo(v, 9));
    // tief im Riff drei Lagen, oben die Kuppe
    const deep = riffBoxes(c, 4, 7, [null, null, null, null], false);
    expect(deep).toHaveLength(3);
    expect(deep.at(-1)![7]).toBe(C.riffKuppe[1]);
    for (const tiers of [RIFF_MASS.edge, RIFF_MASS.deep])
      expect(tiers.reduce((sum, [, share]) => sum + share, 0)).toBeCloseTo(1, 9);
  });
});

describe('Riff der Wasserwelt: Kontrast 3 : 1', () => {
  it('der nasse Fuß hat 3 : 1 gegen jeden Ton von Sand, Gras und Weg, so wie 2D zeichnet; die hellen Felsen allein hätten es nicht', () => {
    for (const [name, tones] of Object.entries(GROUND_TOPS)) {
      const ground = drawnGround(tones);
      for (const col of WET_DRAWN) expect(least(col, ground), `${col} gegen ${name}`).toBeGreaterThanOrEqual(3);
    }
    // die hellen Felsen gegen den Sand: kaum Kontrast, darum der nasse Fuß
    const sand = drawnGround(GROUND_TOPS.sand);
    for (const [side, top] of ROCKS) {
      expect(least(drawnTop(top), sand)).toBeLessThan(3);
      expect(least(drawnSide(side), sand)).toBeLessThan(3);
    }
    // der Schaum ist weiß und hebt sich vom nassen Fuß ab, auf dem er liegt
    expect(contrast(C.schaum, C.riffNass[1])).toBeGreaterThan(7);
  });

  it('der nasse Fuß hat 3 : 1 auch so, wie 3D ihn zeichnet: oben und seine Seiten nach jeder Richtung im Licht der Szene', () => {
    const UP: Normal = [0, 1, 0];
    const SIDES: Normal[] = [
      [0, 0, 1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 0, -1],
    ];
    const { sideTop, sideBottom, topFront, topBack } = vertexShade();
    const drawn = [
      ...[topFront, topBack].map((k) => litColor(C.riffNass[1], UP, k)),
      ...SIDES.flatMap((n) => [sideTop, sideBottom].map((k) => litColor(C.riffNass[0], n, k))),
    ];
    for (const [name, tones] of Object.entries(GROUND_TOPS)) {
      const lit = tones.map((t) => litColor(t, UP));
      for (const col of drawn) expect(least(col, lit), `${col} gegen ${name}`).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(SEEDS)(
    'Seed %i: in der gebauten Welt grenzt jeder Fels an ein Feld, auf dem man steht, nur mit dem nassen Fuß; dessen Boden ist Sand, Gras oder Weg',
    (seed) => {
      const w = wasserWorld(seed);
      const grounds = new Set<string>();
      for (const [x, y] of riffsOf(w, seed))
        for (const [dx, dy] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ] as const)
          if (standsIn(w, x + dx, y + dy)) grounds.add(w.cell(x + dx, y + dy).ground);
      for (const g of grounds) expect(Object.keys(GROUND_TOPS), g).toContain(g);
      expect(grounds.has('sand')).toBe(true);
    },
  );

  it('Karte: das Riff im Ton seines nassen Fußes, 3 : 1 gegen den Sand', () => {
    expect(WASSER_MAP.riff).toBe(C.riffNass[1]);
    expect(mapColor(RIFF)).toBe(C.riffNass[1]);
    expect(least(WASSER_MAP.riff, GROUND_TOPS.sand)).toBeGreaterThanOrEqual(3);
  });
});

const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;
type Dir = keyof typeof DIRS;

/** Ein freies Feld der Wasserwelt am Riff (nicht im Zuhause), nah am Bett gesucht, mit dem Schritt dagegen */
function besideRiff(w: World, [fx, fy]: readonly [number, number]) {
  for (let d = 1; d < 40; d++)
    for (let y = fy - d; y <= fy + d; y++)
      for (let x = fx - d; x <= fx + d; x++) {
        if (!standsIn(w, x, y) || w.cell(x, y).garden) continue;
        const hit = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
          ([, [dx, dy]]) => w.cell(x + dx, y + dy).deco === 'riff',
        );
        if (hit) return { x, y, dir: hit[0], tx: x + hit[1][0], ty: y + hit[1][1] };
      }
  throw new Error('kein Riff');
}

describe('Riff der Wasserwelt: Rand', () => {
  it('hinter dem Riff wird nichts Fremdes aufgedeckt (`WALLED`): an jedem Feld am Rand nur Felder der Wasserwelt', () => {
    expect(WALLED.has('wasser')).toBe(true);
    const w = wasserWorld(1);
    const edge = new Set<string>();
    for (const [x, y] of riffsOf(w, 1))
      for (const [dx, dy] of Object.values(DIRS)) if (standsIn(w, x + dx, y + dy)) edge.add(key(x + dx, y + dy));
    expect(edge.size).toBeGreaterThan(150);
    let outside = 0;
    for (const k of [...edge].filter((_, i) => i % 4 === 0)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const fog = new Fog();
      fog.reveal(x, y, REVEAL, hideOf(w, x, y));
      for (let dy = -REVEAL; dy <= REVEAL; dy++)
        for (let dx = -REVEAL; dx <= REVEAL; dx++)
          if (fog.has(x + dx, y + dy) && w.realm(x + dx, y + dy) !== 'wasser') outside++;
      expect(fog.has(x, y)).toBe(true);
    }
    expect(outside).toBe(0);
  });

  it('Antwort beim Dagegenlaufen: Rand-Art `riff`, der weiche Ton und ein paar weiße Schaumflocken; still bei reduzierter Bewegung', () => {
    expect(edgeOf(RIFF)).toBe('riff');
    expect(edgeOf({ ...RIFF, deco: 'leuchtturm', region: 'wasser' })).toBeNull(); // der Leuchtturm ist kein Rand
    expect(edgeAnswer('riff', RIFF, false)).toEqual({ sound: 'soft', warm: false, show: 'puffs' });
    expect(edgeAnswer('riff', RIFF, true)).toEqual({ sound: 'soft', warm: false, show: null });
  });

  it('im Spiel: `edge` statt Anstoßen, die Figur bleibt stehen, höchstens alle 1,5 s', () => {
    const w = wasserWorld(1);
    const b = besideRiff(w, w.homes.wasser.bed);
    const s0 = initialState(w, {});
    const s: State = { ...s0, sleeping: false, wokeAt: -100, player: { x: b.x, y: b.y, dir: b.dir }, animals: [] };
    const edges = (events: readonly GameEvent[]) => events.filter((e) => e.type === 'edge');
    const first = step(s, w, { type: 'move', dir: b.dir, fresh: true });
    expect(edges(first.events)).toEqual([{ type: 'edge', kind: 'riff', x: b.tx, y: b.ty }]);
    expect(first.events.some((e) => e.type === 'bump')).toBe(false);
    expect(first.state.player).toMatchObject({ x: b.x, y: b.y });
    const again = step(first.state, w, { type: 'move', dir: b.dir, fresh: true });
    expect(again.events.filter((e) => e.type === 'edge' || e.type === 'bump')).toEqual([]);
    let t = first.state;
    for (let i = 0; i < EDGE_EVERY; i++) t = step(t, w, { type: 'tick' }).state;
    expect(edges(step(t, w, { type: 'move', dir: b.dir, fresh: true }).events)).toHaveLength(1);
  });
});
