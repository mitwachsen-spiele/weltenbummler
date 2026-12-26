// Baukasten für alle Geheimorte (#255 K1), geprobt an der Pyramide: Bett drinnen wahlweise (ohne Bett schläft und wacht
// man im Bett der Welt draußen, auch nach dem Mond-Knopf), die Zonen neutral (vom Plan auf die Karte, Zone eines Felds),
// die Geheimwand neutral (ein zweiter Ort mit eigenem Schlüssel und Namen) und der Wach-Stern an der wachen Tür. Ohne
// Schalter ändert sich nichts. Plan: docs/games/geheimorte.md, Spec: Abschnitt „Baukasten für alle (#255 K1)“
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive, withoutInside } from '../../../../data/games/mitwachsen-live';
import { DIRS } from '../../../../lib/games/front';
import { BED, buildInside, floorSpots } from '../../mitwachsen-inside';
import { SLIDE, geheimWalls, type GeheimPlan } from '../../mitwachsen-inside-geheim';
import { STERN_COLORS, starStep, sternParts } from '../../mitwachsen-inside-stern';
import { placeMap, planCells, planToMap, zoneOf } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { cellOf, FLOOR_GAP, MASONRY, PYRAMIDE_PLACE, PYRAMIDE_PLANS, PYRAMIDE_STAIRS } from './mitwachsen-pyramide';
import { GEHEIMGAENGE, geheimOf } from './mitwachsen-pyramide-geheim';
import { floorOf } from './mitwachsen-pyramide-glitzi';
import { planToMap as pyramidePlanToMap, signSpots } from './mitwachsen-pyramide-wegweiser';

const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };

beforeEach(() => {
  tryLive('sand');
  tryInside('pyramide');
});
afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

/** Die Etagen der Pyramide ohne Bettkammer-Bett: so baut ein Ort mit dem Bett draußen (Riff, Garten oben) */
const NO_BED = PYRAMIDE_PLANS.map((f) => ({ ...f, rows: f.rows.map((r) => r.replaceAll(BED, '.')) }));
/** Das Paket der Pyramide, das ohne Bett drinnen baut (`bed: 'draussen'`) */
const BEDLESS: typeof PYRAMIDE_PACK = {
  ...PYRAMIDE_PACK,
  inside: (_seed, slot, map) =>
    buildInside(slot, NO_BED, map, {
      fill: MASONRY,
      cellOf,
      walk: PYRAMIDE_PLACE.walk,
      gap: FLOOR_GAP,
      door: PYRAMIDE_PLACE.door.ch,
      stairs: PYRAMIDE_STAIRS,
      bed: 'draussen',
    }),
};

let withBed: World | undefined;
let noBed: World | undefined;
const world = () => (withBed ??= createWorld(1, [SAND_PACK, PYRAMIDE_PACK]));
const bedless = () => (noBed ??= createWorld(1, [SAND_PACK, BEDLESS]));

/** Wach an Feld `p` in der Welt `w`, Stufe 4, Sandtor offen, Tür wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], late = false): State {
  const s = initialState(w, { openGates: ['sand'], packs: structuredClone(AWAKE) }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir: 's' } };
}
function go(w: World, s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [SAND_PACK, BEDLESS]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
/** Tief drinnen: der Absatz der ersten Treppe in der anderen Etage */
const deep = (w: World) => [...w.insides!.get('pyramide')!.stairs.values()][0]!.to;

describe('Bett drinnen wahlweise (#255 K1)', () => {
  it('ohne Bett drinnen: dasselbe Zuhause wie die Welt mit der Tür, kein Bett im Innenraum, Tür und Treppen wie sonst', () => {
    const w = bedless();
    expect(w.insides?.has('pyramide')).toBe(true);
    expect(w.homes.pyramide).toBe(w.homes.sand); // Bett, Aufwachen, Wiese: die der Wüste
    expect(w.realm(...w.homes.pyramide.bed)).toBe('sand');
    const way = w.insides!.get('pyramide')!;
    expect(way.stairs.size).toBe(world().insides!.get('pyramide')!.stairs.size);
    // mit Bett drinnen wie bisher: die Bettkammer
    expect(world().realm(...world().homes.pyramide.bed)).toBe('pyramide');
    expect(world().homes.pyramide).not.toBe(world().homes.sand);
  });

  it('Mond-Knopf drinnen am Abend ohne Bett drinnen: kurz abblenden, dann schläft die Figur im Bett draußen', () => {
    const w = bedless();
    const { s, events } = go(w, at(w, deep(w), true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'pyramide' });
    expect(events.some((e) => e.type === 'sleep')).toBe(true);
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.sand.bed]);
    expect(w.realm(s.player.x, s.player.y)).toBe('sand');
    // am Morgen wacht sie draußen auf, nie tief drinnen
    let night = s;
    for (let i = 0; i < SLEEP_LOCK; i++) night = go(w, night, { type: 'tick' }).s;
    const morning = go(w, night, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('sand');
  });

  it('Neustart mit Spielstand drinnen ohne Bett drinnen: im Bett draußen, bei Stufe 4 wie bei Stufe 3', () => {
    const w = bedless();
    const inside = deep(w);
    for (const age of [3, 4] as const) {
      const s = initialState(w, { openGates: ['sand'], position: [...inside], packs: structuredClone(AWAKE) }, 1, age);
      expect([s.player.x, s.player.y], `Stufe ${age}`).toEqual([...w.homes.sand.bed]);
    }
  });
});

describe('Zonen als Etagen für jeden Ort (#255 K1)', () => {
  it('vom Plan auf die Karte: die Tür im Plan fällt auf die Tür drinnen, je Welt einmal gerechnet', () => {
    const w = world();
    const way = w.insides!.get('pyramide')!;
    const map = planToMap(way, PYRAMIDE_PLACE)!;
    const doors = planCells(PYRAMIDE_PLACE, 'halle', PYRAMIDE_PLACE.door.ch);
    expect(doors.map(([c, r]) => map('halle', c, r))).toEqual(way.inner);
    expect(placeMap(w, 'pyramide', PYRAMIDE_PLACE)).toBe(placeMap(w, 'pyramide', PYRAMIDE_PLACE)); // einmal je Welt
  });

  // Die Pyramide wie vor K1: Fixwerte, gerechnet mit dem Stand von feat/255-geheimorte-k0 (planToMap und floorOf noch in
  // der Pyramide). Die Seeds wie im Test der Wegweiser (Tür nach Westen, Osten und zweimal Norden an verschiedenen Stellen); gepinnt sind die Felder der Tür, der
  // Weg davor, jedes Zeichen außer Boden und Wand (Tür, Treppen, Bett, Funde) auf der Karte, die Käferwand
  // (`geheimOf`), die Wegweiser (`signSpots`) und die Zone jedes begehbaren Felds (`floorOf` = `zoneOf`). Wandfelder
  // tragen seit K1 ihre Zone mit (vorher keine); das nutzt niemand, der nur auf begehbaren Feldern fragt
  const BEFORE_K1: Readonly<Record<number, { inner: string; hash: string }>> = {
    1: { inner: '[[-203,23],[-203,24]]', hash: 'e7b864b2' },
    2: { inner: '[[209,26],[209,27]]', hash: '9e5c2ff1' },
    28: { inner: '[[-35,-236],[-34,-236]]', hash: '631076da' },
    140: { inner: '[[-26,-332],[-25,-332]]', hash: '7ae82522' },
  };
  /** FNV-1a über den Text, 8 Hex-Ziffern */
  const fnv = (text: string) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(16).padStart(8, '0');
  };
  for (const [seed, pinned] of Object.entries(BEFORE_K1))
    it(`Seed ${seed}: Tür, Treppen, Funde, Käferwand, Wegweiser und Zonen der Pyramide wie vor K1`, () => {
      const w = createWorld(Number(seed), [SAND_PACK, PYRAMIDE_PACK]);
      const way = w.insides!.get('pyramide')!;
      const map = pyramidePlanToMap(way)!;
      const anchors: unknown[] = [];
      const floors: unknown[] = [];
      for (const f of PYRAMIDE_PLANS)
        f.rows.forEach((row, r) =>
          [...row].forEach((ch, c) => {
            const p = map(f.id, c, r);
            if (ch !== '.' && ch !== '#' && ch !== ' ') anchors.push([f.id, ch, c, r, ...p]);
            if (PYRAMIDE_PLACE.walk(ch)) floors.push([...p, floorOf(w, p)]);
          }),
        );
      expect(JSON.stringify(way.inner)).toBe(pinned.inner);
      const fp = { inner: way.inner, landing: way.landing, anchors, geheim: geheimOf(w), signs: signSpots(w), floors };
      expect(fnv(JSON.stringify(fp))).toBe(pinned.hash);
    });

  it('die Zone eines Felds: jede Treppe führt in die Zone ihres Paars, die Ankunft liegt in der Zone der Tür', () => {
    const w = world();
    const way = w.insides!.get('pyramide')!;
    for (const p of way.landing) expect(zoneOf(w, 'pyramide', PYRAMIDE_PLACE, p)).toBe('halle');
    for (const { ch, floors } of PYRAMIDE_STAIRS)
      for (const [from, to] of [floors, [floors[1], floors[0]]] as const)
        for (const [c, r] of planCells(PYRAMIDE_PLACE, from, ch)) {
          const there = way.stairs.get(`${planToMap(way, PYRAMIDE_PLACE)!(from, c, r).join(',')}`)!;
          expect(zoneOf(w, 'pyramide', PYRAMIDE_PLACE, there.to), `${ch} ${from}`).toBe(to);
        }
    // jedes begehbare Feld der Pläne hat seine Zone (die Werte wie vor K1 pinnt der Test je Seed oben)
    for (const f of PYRAMIDE_PLANS)
      for (const spot of floorSpots(f, { x0: 0, y0: 0, x1: 0, y1: 0 }).filter((s) => PYRAMIDE_PLACE.walk(s.ch))) {
        const c = spot.u - f.at[0];
        const r = f.rows.length - 1 - (spot.v - f.at[1]);
        const p = planToMap(way, PYRAMIDE_PLACE)!(f.id, c, r);
        expect(zoneOf(w, 'pyramide', PYRAMIDE_PLACE, p)).toBe(f.id);
      }
  });

  it('ohne Innenraum (Schalter aus) keine Abbildung und keine Zone', () => {
    tryInside('pyramide', false);
    // seit #234 P11 ist die Pyramide an: zum Vergleich hält `withoutInside` ihren Schalter zurück
    const w = withoutInside('pyramide', () => createWorld(1, [SAND_PACK, PYRAMIDE_PACK]));
    expect(w.insides?.has('pyramide')).toBe(false);
    expect(placeMap(w, 'pyramide', PYRAMIDE_PLACE)).toBeNull();
    expect(zoneOf(w, 'pyramide', PYRAMIDE_PLACE, [0, 0])).toBeUndefined();
  });
});

describe('Geheimwand für jeden Ort (#255 K1)', () => {
  /** Ein zweiter Ort mit derselben Wand, aber eigenem Schlüssel im Spielstand und eigenem Namen */
  const PROBE = geheimWalls({
    region: 'pyramide',
    pack: 'probe',
    place: PYRAMIDE_PLACE,
    plans: GEHEIMGAENGE,
    who: 'milchglas',
  });

  it('dieselben Wände auf der Karte wie die Käferwand der Pyramide', () => {
    expect(PROBE.of(world())).toEqual(geheimOf(world()));
  });

  it('hineinlaufen: Die Wand gleitet auf (eigener Name, eigener Schlüssel), danach hindurch; die Pyramide bleibt unberührt', () => {
    const w = world();
    const g = PROBE.of(w)[0]!;
    const s: State = { ...at(w, g.from[0]!), tick: 50 };
    const into: MoveCmd = { type: 'move', dir: g.into, fresh: true };
    const events: GameEvent[] = [];
    expect(PROBE.meet(s, w, into, events)).toBe(true);
    expect(events).toEqual([
      { type: 'innenwesen', x: g.wall[0]![0], y: g.wall[0]![1], who: 'milchglas', act: 'antwort' },
    ]);
    expect(PROBE.open(s.packs)).toEqual({ [g.id]: 50 });
    expect((s.packs.pyramide as { geheim?: unknown } | undefined)?.geheim).toBeUndefined();
    expect(PROBE.slid(s.packs, g.id, 50 + SLIDE - 1)).toBe(false);
    const later: State = { ...s, tick: 50 + SLIDE };
    PROBE.settle(later);
    expect(PROBE.open(later.packs)).toEqual({ [g.id]: -SLIDE });
    const through: GameEvent[] = [];
    expect(PROBE.meet(later, w, into, through)).toBe(true);
    expect([later.player.x, later.player.y]).toEqual([...g.to[0]!]);
    expect(through.map((e) => e.type === 'inside' && e.what)).toEqual(['geheim']);
    // ohne Innenraum keine Wand
    tryInside('pyramide', false);
    // seit #234 P11 ist die Pyramide an: „ohne Innenraum“ hält ihren Schalter mit `withoutInside` zurück
    expect(PROBE.of(withoutInside('pyramide', () => createWorld(1, [SAND_PACK, PYRAMIDE_PACK])))).toEqual([]);
  });

  it('über zwei Zonen (`toFloor`, #255 X3a): die andere Seite in der anderen Zone, hindurch steht Jonas dort', () => {
    // die Käferwand im Irrgarten, drüben aber in der Halle an ihrer Westwand (so führt die Schmelzwand der Eisgrotte
    // vom Flockensaal zurück in die Bettkammer)
    const plan: GeheimPlan = {
      ...GEHEIMGAENGE[0]!,
      id: 'zone',
      toFloor: 'halle',
      to: [
        [1, 3],
        [1, 4],
      ],
      back: [
        [0, 3],
        [0, 4],
      ],
      look: [1, 0],
    };
    const ZONE = geheimWalls({ region: 'pyramide', pack: 'probe', place: PYRAMIDE_PLACE, plans: [plan], who: 'probe' });
    const w = world();
    const map = placeMap(w, 'pyramide', PYRAMIDE_PLACE)!;
    const [g, kaefer] = [ZONE.of(w)[0]!, geheimOf(w)[0]!];
    expect([g.wall, g.from, g.into]).toEqual([kaefer.wall, kaefer.from, kaefer.into]); // diesseits wie die Käferwand
    expect(g.to).toEqual([map('halle', 1, 3), map('halle', 1, 4)]);
    expect(g.back).toEqual([map('halle', 0, 3), map('halle', 0, 4)]);
    expect(g.to.map((p) => zoneOf(w, 'pyramide', PYRAMIDE_PLACE, p))).toEqual(['halle', 'halle']);
    expect([w.cell(...g.to[0]!).solid, w.cell(...g.back[0]!).solid]).toEqual([false, true]);
    const into: MoveCmd = { type: 'move', dir: g.into, fresh: true };
    const s: State = { ...at(w, g.from[0]!), tick: 50 };
    expect(ZONE.meet(s, w, into, [])).toBe(true); // gleitet auf
    const later: State = { ...s, tick: 50 + SLIDE };
    expect(ZONE.meet(later, w, into, [])).toBe(true); // hindurch
    expect([later.player.x, later.player.y]).toEqual([...g.to[0]!]);
    expect(later.player.dir).toBe(g.out);
  });

  it('nur von der tiefen Seite, nie im Fahrzeug, nie per Antippen', () => {
    const w = world();
    const g = PROBE.of(w)[0]!;
    const s = at(w, g.from[0]!);
    const back = (Object.keys(DIRS) as (keyof typeof DIRS)[]).find((d) => d !== g.into)!;
    expect(PROBE.meet(s, w, { type: 'move', dir: back, fresh: true }, [])).toBe(false);
    expect(PROBE.meet(s, w, { type: 'move', dir: g.into, fresh: true, tap: true }, [])).toBe(false);
    expect(PROBE.open(s.packs)).toEqual({});
  });
});

describe('Wach-Stern an jeder wachen Tür (#255 K1)', () => {
  it('weiß, nie Gold; funkelt langsam in drei Stufen ohne Sprung, still in der Mitte', () => {
    for (const step of [0, 1, 2] as const)
      for (const p of sternParts(step)) {
        expect(p[6]).not.toBe(ACTION_GOLD);
        expect(Object.values(STERN_COLORS)).toContain(p[6]);
      }
    const steps = Array.from({ length: 40 }, (_, i) => starStep(i * 300, false));
    expect(new Set(steps)).toEqual(new Set([0, 1, 2]));
    for (let i = 1; i < steps.length; i++) expect(Math.abs(steps[i]! - steps[i - 1]!)).toBeLessThanOrEqual(1);
    expect(new Set(Array.from({ length: 40 }, (_, i) => starStep(i * 300, true)))).toEqual(new Set([1]));
    expect(sternParts(2)[1]![4]).toBeGreaterThan(sternParts(0)[1]![4]); // groß breiter als klein
  });
});
