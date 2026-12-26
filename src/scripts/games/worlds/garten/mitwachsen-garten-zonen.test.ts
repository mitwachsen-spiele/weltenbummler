// Garten oben, Schritt c „Zonen 2 und 3“ (#255 X1c, Plan docs/games/garten-oben.md): die Moosstufen und das
// Kristall-Glashaus gebaut, über die Wurzeltreppen `U` und `V` zu Fuß erreichbar (die Treppe in den Garten `W` bleibt
// zu), feste Stücke (niedrige Mauer, Erdhügel, Lichtfänger, Teich), das Aussehen je Zone, die Helligkeit, die mit jeder
// Zone steigt, und die Wesen: Knospis auf den Moosstufen, Tropfis am Teich. Nur mit `tryInside('garten')`; ohne
// Schalter prüft mitwachsen-garten-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { liftedMask } from '../../mitwachsen-inside-2d';
import {
  NEAR_KEEP,
  dirOf,
  glideLiftStep,
  insideGrid,
  liftedGround,
  liftedHemi,
  liftedNear,
} from '../../mitwachsen-inside-look';
import { placeMap, planCells } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GARTEN_PACK, HOEHLE_PACK } from '../../test-worlds';
import { FIXED, GARTEN_PLACE, GLASHAUS, MOOSSTUFEN } from './mitwachsen-garten';
import { cellOf } from './mitwachsen-garten-bau';
import {
  GARTEN_COLORS,
  GARTEN_LIFT,
  GARTEN_LOOK,
  GARTEN_NOTES,
  GARTEN_TOP,
  HILL,
  LEDGE,
  gartenCells,
  gartenClutterSpots,
  gartenLift,
  gartenOrtAt,
  gartenThings,
  ortOf,
  saalCrystalSpots,
} from './mitwachsen-garten-look';
import {
  GARTEN_ARTEN,
  GARTEN_WESEN_PLAN,
  KNOSPI_BLUETEN,
  gartenWesenOf,
  knospiBluete,
} from './mitwachsen-garten-wesen';
import {
  GARTEN_WESEN_TOENE,
  KNOSPI_COLORS,
  gartenWesenBodies,
  gartenWesenScore,
  knospiParts,
  knospiPose,
} from './mitwachsen-garten-wesen-look';

beforeEach(() => tryInside('garten'));
afterEach(() => tryInside('garten', false));

const PACKS = [HOEHLE_PACK, GARTEN_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Ein Feld des Plans einer Zone auf der Karte */
const on = (w: World, floor: string, c: number, r: number): Point => placeMap(w, 'garten', GARTEN_PLACE)!(floor, c, r);

/** Wach an Feld `p`, Stufe 4, Tür zum Garten wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', late = false): State {
  const s = initialState(w, { openGates: ['hoehle'], packs: { innen: { wach: ['garten'] } } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir } };
}
function go(w: World, s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, PACKS);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
/** Die Zone eines Felds der Karte (aus dem Raum, `ortOf`) */
function zoneAt(w: World, p: readonly [number, number]): string | undefined {
  const grid = insideGrid(w, w.insides!.get('garten')!);
  const o = gartenOrtAt(w, grid, p);
  if (!o) return undefined;
  return o === 'garten'
    ? 'garten'
    : ['moos', 'pilzecke'].includes(o)
      ? 'moosstufen'
      : ['aufgang', 'saal', 'teich'].includes(o)
        ? 'glashaus'
        : 'wurzeltunnel';
}

describe('Bau: Moosstufen und Glashaus (#255 X1c)', () => {
  it('feste Stücke liegen fest in der Gegend auf der Höhe des Bodens daneben, die niedrige Mauer auf der oberen Stufe', () => {
    expect([...FIXED].sort()).toEqual(['L', 'O', 'h', 'm', '~']);
    for (const ch of FIXED) expect(cellOf(ch, 1)).toMatchObject({ h: 2, solid: true, region: 'garten' });
    const w = world();
    // die Mauer zwischen Stufe 4 (Höhe 0) und Stufe 5 (Höhe 1) liegt auf der Höhe der Stufe 5
    const [c, r] = planCells(GARTEN_PLACE, 'moosstufen', 'm').find(([, rr]) => rr === 16)!;
    expect(w.cell(...on(w, 'moosstufen', c, r))).toMatchObject({ h: 2, solid: true, region: 'garten' });
    expect(w.cell(...on(w, 'moosstufen', c, r - 1)).h).toBe(2);
    expect(w.cell(...on(w, 'moosstufen', c, r + 1)).h).toBe(1);
    for (const [floor, ch] of [
      ['moosstufen', 'h'],
      ['glashaus', 'L'],
      ['glashaus', '~'],
    ] as const)
      for (const p of gartenCells(w, ch, floor)) expect(w.cell(...p), `${ch} ${key(p)}`).toMatchObject({ solid: true });
  });

  it('über die Wurzeltreppen zu Fuß hinauf und wieder hinab, mit kurzem Abblenden; seit X1d auch in den Garten', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    // jede Treppe: von ihrem Absatz aus darauf treten, in der anderen Zone ankommen, und dieselbe Treppe zurück
    const zones = new Set<string>();
    for (const [cell, arrival] of way.stairs) {
      const [sx, sy] = cell.split(',').map(Number) as [number, number];
      // vom Absatz vor dieser Treppe (der Ankunft der Gegenrichtung) auf sie treten
      const fronts = [...way.stairs.values()].filter((v) => Math.abs(v.to[0] - sx) + Math.abs(v.to[1] - sy) === 1);
      expect(fronts.length, cell).toBeGreaterThan(0);
      const front = fronts[0]!;
      const d = dirOf(front.to, [sx, sy])!;
      const { s, events } = go(w, at(w, front.to, d), { type: 'move', dir: d });
      expect(
        events.find((e) => e.type === 'inside'),
        cell,
      ).toMatchObject({ what: 'stair', region: 'garten' });
      expect([s.player.x, s.player.y]).toEqual([...arrival.to]);
      expect(zoneAt(w, arrival.to)).not.toBe(zoneAt(w, front.to));
      zones.add(zoneAt(w, arrival.to)!);
    }
    expect([...zones].sort()).toEqual(['garten', 'glashaus', 'moosstufen', 'wurzeltunnel']);
    // die Treppe hinauf in den Garten: seit Schritt d offen (#255 X1d)
    for (const p of gartenCells(w, 'W')) expect(way.stairs.has(key(p))).toBe(true);
  });

  it('Raus aus Moosstufen und Glashaus: sofort vor der Tür am Höhlenbett; Mond-Knopf am Abend ins Höhlenbett', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    for (const p of [on(w, 'moosstufen', 23, 6), on(w, 'glashaus', 18, 7), on(w, 'moosstufen', 39, 23)]) {
      expect(w.cell(...p).solid).toBe(false);
      const { s } = go(w, at(w, p), { type: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('hoehle');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
    const { s } = go(w, at(w, on(w, 'glashaus', 18, 7), 'n', true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.hoehle.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(w.realm(morning.player.x, morning.player.y)).toBe('hoehle');
  });
});

describe('Aussehen: Moosstufen und Glashaus (#255 X1c)', () => {
  it('Räume je Zone: Moos und Pilzecke auf den Stufen, Aufgang, Saal und Teich im Glashaus', () => {
    expect(ortOf(21, 19, 'moosstufen')).toBe('moos');
    expect(ortOf(39, 23, 'moosstufen')).toBe('pilzecke');
    expect(ortOf(18, 7, 'glashaus')).toBe('saal');
    expect(ortOf(19, 14, 'glashaus')).toBe('aufgang');
    expect(ortOf(8, 17, 'glashaus')).toBe('teich');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    expect(gartenOrtAt(w, grid, gartenCells(w, 'P')[0]!)).toBe('pilzecke');
    expect(gartenOrtAt(w, grid, gartenCells(w, 'C')[0]!)).toBe('teich');
    expect(gartenOrtAt(w, grid, gartenCells(w, '8')[0]!)).toBe('saal');
    expect(gartenOrtAt(w, grid, gartenCells(w, '5')[0]!)).toBe('moos');
  });

  it('mit jeder Zone heller: das Dunkel von oben dünner, das Grundlicht in 3D heller; „Dunkle Orte hell“ gilt weiter', () => {
    expect(GARTEN_LIFT.wurzeltunnel).toBe(0);
    expect(GARTEN_LIFT.moosstufen).toBeGreaterThan(GARTEN_LIFT.wurzeltunnel);
    expect(GARTEN_LIFT.glashaus).toBeGreaterThan(GARTEN_LIFT.moosstufen);
    expect(GARTEN_LIFT.glashaus).toBeLessThan(1); // ganz hell wird erst der Garten oben (Schritt d)
    const w = world();
    const deep = gartenCells(w, '8')[0]!;
    expect(GARTEN_LOOK.lift?.(w, ...deep)).toBe(gartenLift(w, ...deep));
    expect(gartenLift(w, ...gartenCells(w, '1')[0]!)).toBe(0);
    expect(gartenLift(w, ...gartenCells(w, '5')[0]!)).toBe(GARTEN_LIFT.moosstufen);
    expect(gartenLift(w, ...gartenCells(w, '8')[0]!)).toBe(GARTEN_LIFT.glashaus);
    expect(gartenLift(w, ...w.homes.hoehle.bed)).toBe(0); // draußen nichts
    // die Stärken: Tunnel wie in Schritt b, dann dünner; mit dem Elternschalter nie dunkler als „hell“
    const masks = [0, GARTEN_LIFT.moosstufen, GARTEN_LIFT.glashaus].map((l) => liftedMask(GARTEN_TOP, l, false));
    expect(masks[0]).toBe(GARTEN_TOP.mask);
    expect(masks[1]).toBeLessThan(masks[0]!);
    expect(masks[2]).toBeLessThan(masks[1]!);
    expect(liftedMask(GARTEN_TOP, 0, true)).toBe(GARTEN_TOP.bright);
    expect(liftedMask(GARTEN_TOP, GARTEN_LIFT.glashaus, true)).toBeLessThanOrEqual(GARTEN_TOP.bright);
    expect(liftedMask(GARTEN_TOP, 1, false)).toBe(0);
    const l = GARTEN_LOOK.light;
    expect(liftedHemi(l, 0, false)).toBe(l.hemi);
    expect(liftedHemi(l, GARTEN_LIFT.glashaus, false)).toBeGreaterThan(liftedHemi(l, GARTEN_LIFT.moosstufen, false));
    expect(liftedHemi(l, 0, true)).toBe(l.bright);
    expect(liftedHemi(l, 1, false)).toBe(l.bright);
    // #255 X1e: das Licht um die Figur wird erst in den hellen Zonen schwächer, ohne `lift` (Pyramide) bleibt es
    expect(liftedNear(l.near, 0)).toBe(l.near);
    expect(liftedNear(l.near, 0.5)).toBe(l.near);
    expect(liftedNear(l.near, GARTEN_LIFT.glashaus)).toBeLessThan(l.near);
    expect(liftedNear(l.near, GARTEN_LIFT.garten)).toBeCloseTo(l.near * NEAR_KEEP);
    // #255 X1e: von unten im Tunnel Nachtlila, im Garten das zurückgeworfene Licht des Mooses; ohne `bounce` (Pyramide) bleibt es
    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    expect(hex(liftedGround(l, 0))).toBe(l.ground);
    expect(hex(liftedGround(l, 1))).toBe(l.bounce);
    expect((liftedGround(l, GARTEN_LIFT.moosstufen) >> 8) & 255).toBeGreaterThan(parseInt(l.ground.slice(3, 5), 16));
    expect(hex(liftedGround({ ground: l.ground }, 1))).toBe(l.ground);
    // es gleitet: von Zone zu Zone gut eine Sekunde, nicht sprunghaft (Hub-Seite: 1 bis 2 Sekunden)
    const step = GARTEN_LIFT.moosstufen * GARTEN_TOP.mask;
    expect((step / (GARTEN_TOP.mask - GARTEN_TOP.bright)) * GARTEN_TOP.fade).toBeGreaterThanOrEqual(1000);
  });

  it('3D: das Grundlicht gleitet beim Zonenwechsel über 1 bis 2 s, springt nur bei reduzierter Bewegung', () => {
    const target = GARTEN_LIFT.moosstufen;
    // Bild für Bild mit `fps` Bildern je Sekunde ab Tunnel (0), so lange, bis `sec` vergangen sind
    const after = (sec: number, fps: number) => {
      let v: number | undefined = 0;
      for (let i = 0; i < Math.round(sec * fps); i++) v = glideLiftStep(v, target, 1 / fps, false);
      return v;
    };
    for (const fps of [60, 10]) {
      expect(after(0.3, fps)).toBeLessThan(target * 0.6); // kurz nach der Treppe klar noch nicht dort
      expect(after(1, fps)).toBeLessThan(target * 0.9); // nicht vor einer Sekunde fast ganz
      expect(after(2, fps)).toBeGreaterThanOrEqual(target * 0.9); // nach zwei Sekunden fast ganz
    }
    // im Saal (etwa 10 Bilder je Sekunde) gleich schnell wie bei 60: echte Zeit, nicht gekappt
    expect(Math.abs(after(1, 10) - after(1, 60))).toBeLessThan(0.02);
    expect(glideLiftStep(0, target, 1 / 60, true)).toBe(target); // reduzierte Bewegung, Lücke: sofort
    expect(glideLiftStep(undefined, target, 1 / 60, false)).toBe(target); // erstes Bild drinnen: gleich dort
  });

  it('Dinge: Sprossen an U, V und W (seit X1d) in beiden Zonen, Mauern, Hügel, Pilzecke, Sockel der Lichtfänger, Teich', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    const parts = gartenThings(w, grid);
    const covered = (p: readonly [number, number]) =>
      parts.some(([x, y, , pw, pd]) => x < p[0] + 1 && x + pw > p[0] && y < p[1] + 1 && y + pd > p[1]);
    for (const ch of ['U', 'V', 'W', 'm', 'h', 'L', '~', 'P']) {
      const cells = gartenCells(w, ch);
      expect(cells.length, ch).toBeGreaterThan(0);
      for (const p of cells) expect(covered(p), `${ch} ${key(p)}`).toBe(true);
    }
    // die niedrige Mauer bleibt niedrig: höchstens `LEDGE` (und ein Polster) über der oberen Stufe
    for (const p of gartenCells(w, 'm')) {
      const h = grid.cell(...p).h;
      const top = Math.max(
        ...parts
          .filter(([x, y]) => Math.floor(x + 0.001) === p[0] && Math.floor(y + 0.001) === p[1])
          .map((q) => q[2] + q[5]),
      );
      expect(top - h).toBeLessThanOrEqual(LEDGE + 0.12 + 1e-9);
      expect(LEDGE).toBeLessThan(0.5);
    }
  });

  it('klare Kristalle nur im Saal, nie an Tür, Treppen oder Funden; Moos und Pilze dort, wo es vorher war', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    const saal = saalCrystalSpots(w, grid);
    expect(saal.length).toBeGreaterThan(5);
    for (const p of saal) expect(gartenOrtAt(w, grid, [p.x, p.y])).toBe('saal');
    const keep = ['T', 'U', 'V', 'W', 'Q', 'P', 'C'].flatMap((ch) => gartenCells(w, ch));
    for (const p of [...saal, ...gartenClutterSpots(w, grid)])
      for (const q of keep) expect(Math.max(Math.abs(p.x - q[0]), Math.abs(p.y - q[1])), key(q)).toBeGreaterThan(1);
  });

  it('Farben der neuen Zonen: Mint-Moos, klarer Kristall; kein Gold, nichts Rotes', () => {
    const all: string[] = [
      ...Object.values(GARTEN_COLORS),
      ...Object.values(GARTEN_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(KNOSPI_COLORS),
      ...KNOSPI_BLUETEN,
    ];
    expect(all.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD);
    for (const c of all) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(g!, b!), c).toBeLessThan(60);
    }
    expect(GARTEN_NOTES.saal.mosaic).toBeDefined(); // Rauten aus Kristall im Saal
  });
});

describe('Wesen: Knospis auf den Moosstufen, Tropfis am Teich (#255 X1c)', () => {
  it('auf jedem Erdhügel eine Knospi (zehn), auf jeder Stufe mindestens zwei, jede mit Gesicht zur Treppe', () => {
    const w = world();
    const knospis = gartenWesenOf(w).filter((b) => b.kind === 'knospi');
    const hills = gartenCells(w, 'h', 'moosstufen');
    expect(knospis).toHaveLength(10);
    expect(knospis.map((b) => key(b.cells[0]!)).sort()).toEqual(hills.map(key).sort());
    // je Stufe (Höhe) mindestens zwei
    const byLevel = new Map<number, number>();
    for (const b of knospis) byLevel.set(w.cell(...b.cells[0]!).h, (byLevel.get(w.cell(...b.cells[0]!).h) ?? 0) + 1);
    expect([...byLevel.keys()].sort()).toEqual([1, 2, 3]);
    for (const n of byLevel.values()) expect(n).toBeGreaterThanOrEqual(2);
    // Gesicht nach unten zur Treppe U (im Plan Zeile größer), keine rollt
    for (const b of knospis) {
      expect(b.lane).toBeUndefined();
      const [c, r] = GARTEN_WESEN_PLAN.find((p) => p.id === b.id)!.at;
      expect(b.dir).toBe(dirOf(on(w, 'moosstufen', c, r), on(w, 'moosstufen', c, r + 1)));
    }
    expect(GARTEN_ARTEN.knospi.roll).toBeUndefined();
    // die Farben reihum, mindestens fünf verschiedene
    expect(new Set(knospis.map((b) => knospiBluete(b.id))).size).toBeGreaterThanOrEqual(5);
  });

  it('jeden Hügel erreicht man zu Fuß von vorn; Hineinlaufen: Die Knospi gähnt einmal „mmh“, gehaltener Pfeil still', () => {
    const w = world();
    const knospis = gartenWesenOf(w).filter((b) => b.kind === 'knospi');
    for (const b of knospis) {
      const [c, r] = GARTEN_WESEN_PLAN.find((p) => p.id === b.id)!.at;
      const front = on(w, 'moosstufen', c, r + 1);
      expect(w.cell(...front).solid, b.id).toBe(false);
    }
    const b = knospis[0]!;
    const [c, r] = GARTEN_WESEN_PLAN.find((p) => p.id === b.id)!.at;
    const front = on(w, 'moosstufen', c, r + 1);
    const d = dirOf(front, b.cells[0]!)!;
    const first = go(w, at(w, front, d), { type: 'move', dir: d });
    const said = first.events.filter((e) => e.type === 'innenwesen');
    expect(said).toEqual([{ type: 'innenwesen', x: b.cells[0]![0], y: b.cells[0]![1], who: 'knospi', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([...front]);
    expect(go(w, first.s, { type: 'move', dir: d }).events.some((e) => e.type === 'innenwesen')).toBe(false);
    const score = gartenWesenScore(said[0] as never)!;
    expect(score).toEqual([...GARTEN_WESEN_TOENE.knospi]);
    // leise, weich, kurz, fallend: nichts im Takt, nur diese Antwort
    expect(
      score.every(([, len, wave, gain, slide]) => wave === 'sine' && len < 0.4 && gain <= 0.03 && slide <= 1),
    ).toBe(true);
    // wer in einem Besuch nah kommt, hört nichts von selbst
    expect(gartenWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'knospi', act: 'nah' })).toEqual([]);
  });

  it('Bild der Knospi: auf ihrem Hügel, Augen zu im Schlaf; die Antwort blinzelt, reckt sich und gähnt', () => {
    expect(knospiPose(undefined, false)).toEqual({ eyes: 'zu', yawn: false, sway: 0, rise: 0 });
    expect(knospiPose(0.1, false)).toMatchObject({ eyes: 'auf', yawn: false, rise: 1 });
    expect(Math.abs(knospiPose(0.25, false).sway)).toBeGreaterThan(0);
    expect(knospiPose(0.7, false)).toMatchObject({ eyes: 'auf', yawn: true, rise: 1 });
    expect(knospiPose(0.95, false)).toEqual({ eyes: 'zu', yawn: false, sway: 0, rise: 0.5 });
    expect(knospiPose(0.25, true)).toEqual({ eyes: 'auf', yawn: true, sway: 0, rise: 1 }); // still: ein festes Bild
    // gereckt ragt ihr Scheitel über den Kopf der Figur (1,3) hinaus, auch über der Schulter zu sehen
    const top = (rise: number) =>
      Math.max(...knospiParts(KNOSPI_BLUETEN[0], 'auf', false, 0, 0, rise).map((q) => q[2] + q[5]));
    expect(HILL + top(1)).toBeGreaterThan(1.3);
    expect(HILL + top(0)).toBeLessThan(1);
    const bloom = KNOSPI_BLUETEN[0];
    const parts = knospiParts(bloom, 'zu', false);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(bloom)).toBe(true);
    expect(colors.has(KNOSPI_COLORS.sepal)).toBe(true);
    // offen sind die Augen höher als geschlossen
    const eyeH = (eyes: 'zu' | 'auf') => knospiParts(bloom, eyes, false).find((p) => p[6] === KNOSPI_COLORS.eye)![5];
    expect(eyeH('auf')).toBeGreaterThan(eyeH('zu'));
    const w = world();
    const b = gartenWesenOf(w).find((x) => x.kind === 'knospi')!;
    const s = at(w, gartenCells(w, '5')[0]!);
    const bodies = gartenWesenBodies(s, w, { now: 0, frac: 0, reduced: false } as never);
    const k = bodies.find((x) => x.id === `innen:${b.id}`)!;
    expect(k.z).toBeCloseTo(w.cell(...b.cells[0]!).h + HILL);
    expect(k.key).toContain('knospi');
  });

  it('zwei Tropfis am Teich: auf den Blättern im Wasser, einer gleich am Fund C, einer hüpft; das Ufer bleibt frei', () => {
    const w = world();
    const teich = gartenWesenOf(w).filter((b) => b.id === 'tropfi-teich' || b.id === 'tropfi-blatt');
    expect(teich).toHaveLength(2);
    const water = new Set(gartenCells(w, '~').map(key));
    for (const b of teich)
      for (const p of [...b.cells, ...(b.lane ?? [])]) expect(water.has(key(p)), key(p)).toBe(true);
    const [fund] = gartenCells(w, 'C');
    const sitter = teich.find((b) => b.id === 'tropfi-teich')!;
    expect(Math.abs(sitter.cells[0]![0] - fund![0]) + Math.abs(sitter.cells[0]![1] - fund![1])).toBe(1);
    // jede Stelle seiner Bahn hat Ufer davor (begehbar, kein Wesen): Jonas kann neben ihm hergehen
    const hupf = teich.find((b) => b.id === 'tropfi-blatt')!;
    expect(hupf.lane).toHaveLength(3);
    for (const p of hupf.lane!) {
      const shore = (
        [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ] as const
      )
        .map(([dx, dy]) => [p[0] + dx, p[1] + dy] as const)
        .filter((q) => !w.cell(...q).solid && w.realm(...q) === 'garten');
      expect(shore.length, key(p)).toBeGreaterThan(0);
    }
    // Hineinlaufen vom Fund aus: „plip“
    const d = dirOf(fund!, sitter.cells[0]!)!;
    const r = go(w, at(w, fund!, d), { type: 'move', dir: d });
    expect(r.events.filter((e) => e.type === 'innenwesen')).toEqual([
      { type: 'innenwesen', x: sitter.cells[0]![0], y: sitter.cells[0]![1], who: 'tropfi', act: 'antwort' },
    ]);
  });

  it('kein Wesen der neuen Zonen auf Treppe, Ankunft oder Fund; die Wege bleiben frei (nur feste Stücke und Wasser)', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const keep = new Set(
      [
        ...way.landing,
        ...[...way.stairs.keys()].map((k) => k.split(',').map(Number) as unknown as Point),
        ...[...way.stairs.values()].map((v) => v.to),
      ]
        .concat(['P', 'C', 'V', 'U', 'W'].flatMap((ch) => gartenCells(w, ch)))
        .map(key),
    );
    for (const b of gartenWesenOf(w).filter((x) => x.id !== 'tropfi-quelle' && x.id !== 'tropfi-hupf'))
      for (const p of [...b.cells, ...(b.lane ?? [])]) {
        expect(keep.has(key(p)), `${b.id} ${key(p)}`).toBe(false);
        expect(w.cell(...p).solid, `${b.id} ${key(p)}`).toBe(true); // auf Hügel oder im Teich, nie auf dem Weg
      }
    // die Moosstufen und das Glashaus haben ihre Wesen nur in ihren Zonen
    for (const b of gartenWesenOf(w)) {
      const plan = GARTEN_WESEN_PLAN.find((p) => p.id === b.id)!;
      expect(zoneAt(w, b.cells[0]!), b.id).toBe(plan.floor);
    }
    expect([MOOSSTUFEN.id, GLASHAUS.id]).toEqual(['moosstufen', 'glashaus']);
  });
});
