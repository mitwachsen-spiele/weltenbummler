import { describe, expect, it } from 'vitest';
import { GATES, type GateId, type Point } from '../../data/games/mitwachsen';
import {
  CARRIER,
  MEADOW_COUNT,
  MEADOW_FLOWERS,
  MEADOW_HEART,
  WAY_BACK,
  meadowVoxels,
} from '../../data/games/mitwachsen-abbau';
import { ACTION_GOLD } from '../../data/games/mitwachsen';
import { GOLD } from '../../data/games/mitwachsen-portals';
import { GRID, PORTAL_IDS, platformLook, type PortalId } from '../../data/games/mitwachsen-portals';
import { RIDES } from '../../data/games/mitwachsen-rides';
import {
  RAZE_KEYS,
  RAZE_NEAR,
  RAZE_TICKS,
  isRazed,
  meadowSeed,
  platformsToRaze,
  razeKey,
  razePortals,
  whole,
  awakeLook,
  worldOfPortal,
  type Razer,
  type RazeEvent,
} from './mitwachsen-abbau';
import { FADE_MS, RAZE_MS, RAZE_STEPS, RazeLook, carrierAt, comeFrom, razeFrame } from './mitwachsen-abbau-look';
import type { Portal } from './mitwachsen-portal';
import { lookOf } from './mitwachsen-platform-2d';
import type { Vehicle } from './mitwachsen-rider';
import { migrate, newWorld, progressFrom, withProgress } from './mitwachsen-save';
import { initialState, progressOf, step, type GameEvent, type State } from './mitwachsen-state';
import { landed, wakePortals, type PortalEvent } from './mitwachsen-travel';
import {
  BUILT,
  EIS_PACK,
  GRUBE_PACK,
  LAVA_PACK,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  worldOf,
} from './test-worlds';
import { sled } from './worlds/eis/mitwachsen-sled';
import { train } from './worlds/bahn/mitwachsen-train';
import { ballon } from './worlds/lava/mitwachsen-ballon';
import { traktor } from './worlds/wald/mitwachsen-traktor';
import { segler } from './worlds/sand/mitwachsen-segler-fahrt';
import { muschelboot } from './worlds/wasser/mitwachsen-muschelboot-fahrt';
import { schnirkel } from './worlds/pilze/mitwachsen-schnirkel-fahrt';
import { drache } from './worlds/wolken/mitwachsen-flight';
import { withSpecht } from './mitwachsen-specht-save';

const all = () => true;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const portals = new Map<PortalId, Portal>([
  ['eis', { gate: [50, 0], home: [9, 0] }],
  ['lava', { gate: [-50, 0], home: [-9, 0] }],
  ['sand', { gate: [0, 50], home: [0, 9] }],
  ['eiskessel', { gate: [200, 0], home: [230, 0], bed: [232, 0] }],
  ['hoehlensee', { gate: [300, 0], home: [330, 0], bed: [332, 0], later: 'maulwurf' }],
]);

describe('Abbau: welche Plattform zu welcher Welt gehört', () => {
  it('die Portale der Tore heißen wie ihr Tor, die Gegenstücke stehen in WAY_BACK, der stille See gehört zu keiner', () => {
    for (const g of GATES) expect(worldOfPortal(g.id)).toBe(g.id);
    expect(worldOfPortal('eiskessel')).toBe('eis');
    expect(worldOfPortal('wolkenhimmel')).toBe('wolken');
    expect(worldOfPortal('hoehlensee')).toBeUndefined();
    expect(Object.values(WAY_BACK)).not.toContain('hoehlensee');
  });

  it('je Portal zwei Kennungen im Spielstand, alle verschieden', () => {
    expect(RAZE_KEYS).toHaveLength(PORTAL_IDS.length * 2);
    expect(new Set(RAZE_KEYS).size).toBe(RAZE_KEYS.length);
    expect(razeKey('eis', 'home')).toBe('eis:home');
    expect(isRazed(['eis:home'], 'eis', 'home')).toBe(true);
    expect(isRazed(['eis:home'], 'eis', 'gate')).toBe(false);
    expect(whole(['eis:home'], 'eis')).toBe(false);
    expect(whole(['eis:home'], 'lava')).toBe(true);
  });

  it('ist eine Seite abgebaut, sieht die andere schlafend aus: kein Gold-Rahmen, kein Leuchten, grau auf der Karte', () => {
    expect(awakeLook(['eis'], [], 'eis')).toBe(true);
    expect(awakeLook([], [], 'eis')).toBe(false);
    expect(awakeLook(['eis'], ['eis:home'], 'eis')).toBe(false);
    expect(awakeLook(['eis'], ['eis:gate'], 'eis')).toBe(false);
    expect(awakeLook(['eis', 'lava'], ['eis:home'], 'lava')).toBe(true);
    // die Plattform, deren Abbau gerade läuft, behält ihr Aussehen, bis sie geschrumpft ist; die andere schläft schon
    const scene = new Map([['eis:home', { k: 0.3, g: 0, fade: false }]]);
    expect(awakeLook(['eis'], ['eis:home'], 'eis', scene)).toBe(true);
    // 2D: die übrige Plattform am Tor zeigt den matten Schlaf, ohne Gold
    const state = { portals: ['eis'] as PortalId[], razed: ['eis:home'], arrived: null };
    expect(lookOf(state, 'eis', [3, 4])).toBe('asleep');
    expect(lookOf({ ...state, razed: [] }, 'eis', [3, 4])).toBe('ready');
    expect(lookOf({ ...state, arrived: [3, 4] }, 'eis', [3, 4])).toBe('asleep');
    const golden = (look: 'asleep' | 'ready') =>
      platformLook('eis', 'gate', look).some((v) => ('gold' in v && v.gold) || v.glow);
    expect(golden('ready')).toBe(true);
    expect(golden('asleep')).toBe(false);
  });
});

describe('Abbau: wann eine Plattform abgebaut wird', () => {
  const linked = (g: GateId): boolean => g === 'eis' || g === 'lava' || g === 'sand';

  it('nur nah (höchstens RAZE_NEAR Felder zur Mitte, auch schräg), offen, verbunden und erkundet', () => {
    const at = (x: number, y: number, open: GateId[] = ['eis'], l = linked, seen = all) =>
      platformsToRaze(portals, [], open, l, x, y, seen).map((p) => razeKey(p.id, p.side));
    expect(at(9 + RAZE_NEAR, RAZE_NEAR)).toEqual(['eis:home']);
    expect(at(9 + RAZE_NEAR + 1, 0)).toEqual([]);
    expect(at(9, 0, [])).toEqual([]); // Welt noch zu: Vorfreude, sie bleibt
    expect(at(9, 0, ['eis'], () => false)).toEqual([]); // ohne Fahrzeug kein Weg ohne Portal: Sie bleibt
    expect(at(9, 0, ['eis'], linked, () => false)).toEqual([]); // im Nebel nie
    expect(at(50, 0)).toEqual(['eis:gate']); // auch die Plattform neben dem Tor
    expect(at(205, 0)).toEqual(['eiskessel:gate']); // und das Gegenstück in der Welt
    expect(at(300, 0, ['eis', 'hoehle'], () => true)).toEqual([]); // das Portal am stillen See bleibt immer
  });

  it('Welten, die nie aufgehen, behalten ihre Plattformen, auch wenn sonst alles passt', () => {
    expect(platformsToRaze(portals, [], ['eis'], linked, 0, 9, all)).toEqual([]);
  });

  it('abgebaut bleibt abgebaut: nie zweimal; die nächste Plattform zuerst', () => {
    expect(platformsToRaze(portals, ['eis:home'], ['eis'], linked, 9, 0, all)).toEqual([]);
    const two = new Map<PortalId, Portal>([
      ['eis', { gate: [50, 0], home: [4, 0] }],
      ['lava', { gate: [-50, 0], home: [0, 3] }],
    ]);
    expect(platformsToRaze(two, [], ['eis', 'lava'], linked, 0, 0, all).map((p) => p.id)).toEqual(['lava', 'eis']);
  });
});

describe('Abbau in den Regeln (razePortals)', () => {
  const base = (over: Partial<Razer> = {}): Razer => ({
    tick: 100,
    sleeping: false,
    player: { x: 9, y: 2 },
    openGates: ['eis'],
    razed: [],
    ...over,
  });
  const run = (s: Razer, linked = (g: GateId) => g === 'eis') => {
    const events: RazeEvent[] = [];
    razePortals(s, { portals }, linked, all, events);
    return events;
  };

  it('beginnt einen Abbau, merkt ihn sofort und meldet ihn einmal', () => {
    const s = base();
    expect(run(s)).toEqual([{ type: 'raze', id: 'eis', side: 'home' }]);
    expect(s.razed).toEqual(['eis:home']);
    expect(s.razing).toEqual({ id: 'eis', side: 'home', at: 100 });
    expect(run(s)).toEqual([]);
  });

  it('immer nur einer zur Zeit: der nächste erst nach RAZE_TICKS', () => {
    const two = new Map<PortalId, Portal>([
      ['eis', { gate: [50, 0], home: [4, 0] }],
      ['lava', { gate: [-50, 0], home: [0, 3] }],
    ]);
    const s = base({ player: { x: 0, y: 0 }, openGates: ['eis', 'lava'] });
    const go = () => {
      const events: RazeEvent[] = [];
      razePortals(s, { portals: two }, () => true, all, events);
      return events.map((e) => e.id);
    };
    expect(go()).toEqual(['lava']);
    s.tick += RAZE_TICKS - 1;
    expect(go()).toEqual([]);
    s.tick += 1;
    expect(go()).toEqual(['eis']);
  });

  it('nicht im Schlaf, nicht im Fahrzeug, nicht oben auf der Krone', () => {
    expect(run(base({ sleeping: true }))).toEqual([]);
    expect(run(base({ ride: { id: 'schlitten' } }))).toEqual([]);
    expect(run(base({ deck: { ride: 'seilzug' } }))).toEqual([]);
  });
});

describe('Abbau: ein Portal mit abgebauter Plattform reist und erwacht nicht mehr', () => {
  const world = worldOf(1);
  const eis = world.portals.get('eis')!;

  it('auf die Mitte der verbliebenen Plattform treten bringt nirgends hin', () => {
    const s = initialState(world, { openGates: ['eis'], portals: ['eis'], razed: ['eis:home'] });
    s.player = { x: eis.gate[0], y: eis.gate[1], dir: 's' };
    s.arrived = null;
    const events: PortalEvent[] = [];
    landed(s, world, events);
    expect(events).toEqual([]);
    expect([s.player.x, s.player.y]).toEqual([...eis.gate]);
    // ohne Abbau reiste sie
    const t = initialState(world, { openGates: ['eis'], portals: ['eis'] });
    t.player = { x: eis.gate[0], y: eis.gate[1], dir: 's' };
    landed(t, world, events);
    expect(events.map((e) => e.type)).toEqual(['teleport']);
  });

  it('eine Plattform mit abgebautem Gegenstück erwacht nicht', () => {
    const s = initialState(world, { razed: ['eis:home'] });
    s.sleeping = false;
    s.player = { x: eis.gate[0] + 2, y: eis.gate[1], dir: 's' };
    const events: PortalEvent[] = [];
    wakePortals(s, world, all, events);
    expect(events).toEqual([]);
  });
});

describe('Abbau im Spiel (step) mit einem Fahrzeug, das verbindet', () => {
  const world = worldOf(1);
  const eis = world.portals.get('eis')!;
  const kessel = world.portals.get('eiskessel')!;
  /** Ein Fahrzeug der Eis-Welt, das verbindet oder nicht (`Vehicle.links`), ohne Strecke */
  const rulesOf = (links: boolean) => [
    {
      rules: {
        bump: () => false,
        vehicle: { spec: RIDES.find((r) => r.id === 'schlitten')!, route: () => undefined, links: () => links },
      },
    },
  ];
  const awake = (over: Partial<State> = {}): State => ({
    ...initialState(world, { openGates: ['eis'], portals: ['eis', 'eiskessel'] }),
    sleeping: false,
    tick: 500,
    ...over,
  });
  const tick = (s: State, links = true) => step(s, world, { type: 'tick' }, all, undefined, rulesOf(links));

  it('nah an der Plattform im Kreis um das Bett: abgebaut, gespeichert, ein Ereignis', () => {
    const s = awake({ player: { x: eis.home[0] + 4, y: eis.home[1], dir: 's' } });
    const r = tick(s);
    expect(r.state.razed).toContain('eis:home');
    expect(r.events.filter((e: GameEvent) => e.type === 'raze')).toEqual([{ type: 'raze', id: 'eis', side: 'home' }]);
    expect(progressOf(r.state).razed).toContain('eis:home');
    expect(s.razed).toEqual([]); // alte Zustände bleiben gültig
  });

  it('ohne verbindendes Fahrzeug bleibt sie (kein Weg ohne Portal)', () => {
    const s = awake({ player: { x: eis.home[0] + 1, y: eis.home[1], dir: 's' } });
    expect(tick(s, false).state.razed).toEqual([]);
  });

  it('das Gegenstück in der Eis-Welt wird abgebaut, wenn die Figur dort nah kommt', () => {
    const s = awake({ player: { x: kessel.home[0] + 2, y: kessel.home[1], dir: 's' } });
    expect(cheb([s.player.x, s.player.y], kessel.home)).toBeLessThanOrEqual(RAZE_NEAR);
    expect(tick(s).state.razed).toContain('eiskessel:home');
  });

  it('ohne Fahrzeug-Paket (es fehlt) wird nichts abgebaut', () => {
    const s = awake({ player: { x: eis.home[0] + 1, y: eis.home[1], dir: 's' } });
    expect(step(s, world, { type: 'tick' }, all).state.razed).toEqual([]);
  });
});

describe('Abbau: Spielstände', () => {
  const world = worldOf(1);

  it('alte Stände ohne Eintrag laden mit nichts abgebaut; Unbekanntes fällt weg', () => {
    const old = { ...newWorld('a', 1, 'Alt') } as Record<string, unknown>;
    delete old.razed;
    expect(migrate(old)?.razed).toEqual([]);
    expect(migrate({ ...old, razed: ['eis:home', 'quatsch', 7, 'eis:home', 'sand:gate'] })?.razed).toEqual([
      'eis:home',
      'sand:gate',
    ]);
    expect(initialState(world, {}).razed).toEqual([]);
    expect(initialState(world, { razed: ['eis:home', 'kaputt'] }).razed).toEqual(['eis:home']);
  });

  it('übersteht Speichern und Laden', () => {
    const w = newWorld('b', 1, 'Neu');
    const p = { ...progressFrom(w), razed: ['eis:gate', 'eiskessel:home'] };
    expect(progressFrom(withProgress(w, p)).razed).toEqual(['eis:gate', 'eiskessel:home']);
  });
});

describe('Abbau: welche Fahrzeuge ihre Welt verbinden (Vehicle.links)', () => {
  const s = (openGates: GateId[], packs: Record<string, unknown> = {}) => ({ openGates, packs });

  it('der Schlitten erst nach der ersten Heimfahrt (Stufe fest)', () => {
    expect(sled.links!(s(['eis'], { fahrt: { schlitten: { stage: 'bereit' } } }))).toBe(false);
    expect(sled.links!(s(['eis'], { fahrt: { schlitten: { stage: 'fest' } } }))).toBe(true);
    expect(sled.links!(s([], { fahrt: { schlitten: { stage: 'fest' } } }))).toBe(false);
  });

  it('der Zug erst ab Ausbau 2 mit offenem Höhlentor (vorher nur bis zum Prellbock)', () => {
    expect(train.links!(s(['eis', 'hoehle'], { bahn: { built: 1 } }))).toBe(false);
    expect(train.links!(s(['eis'], BUILT))).toBe(false);
    expect(train.links!(s(['eis', 'hoehle'], BUILT))).toBe(true);
  });

  it('der Glutballon bei offenem Lavator, der Traktor bei offenem Tor nach der Fahrt der Öffnung', () => {
    expect(ballon.links!(s([]))).toBe(false);
    expect(ballon.links!(s(['lava']))).toBe(true);
    expect(traktor.links!(s([]))).toBe(false);
    expect(traktor.links!(s(['wald']))).toBe(true);
    expect(traktor.links!(s(['wald'], withSpecht({}, { stage: 'faellig' })))).toBe(false);
    expect(traktor.links!(s(['wald'], withSpecht({}, { stage: 'offen' })))).toBe(true);
  });

  it('der Sandsegler bei offenem Sandtor (#217 Aufgabe 9; die Fahrt der Öffnung kommt mit Aufgabe 10)', () => {
    expect(segler.links!(s([]))).toBe(false);
    expect(segler.links!(s(['sand']))).toBe(true);
  });

  it('das Muschelboot bei offenem Muscheltor (#235 W10b; die Fahrt der Öffnung mit den Ottern kommt mit W11)', () => {
    expect(muschelboot.links!(s([]))).toBe(false);
    expect(muschelboot.links!(s(['wasser']))).toBe(true);
  });

  it('Schnirkel bei offenem Pilztor (#298 PZ10; die Fahrt der Öffnung mit der Nachtschnecke kommt mit PZ11)', () => {
    expect(schnirkel.links!(s([]))).toBe(false);
    expect(schnirkel.links!(s(['pilze']))).toBe(true);
  });

  it('Glitzi als Begleiter bei offenem Wolkentor, vorher nicht', () => {
    expect(drache.links!(s(['wolken'], { fahrt: { wolken: { stage: 'bereit' } } }))).toBe(false);
    expect(drache.links!(s(['wolken'], { fahrt: { wolken: { stage: 'offen' } } }))).toBe(true);
    expect(drache.links!(s([], { fahrt: { wolken: { stage: 'offen' } } }))).toBe(false);
  });

  it('jedes Pendel zur Lichtung sagt es, Rundfahrten, Spielgeräte und Rutschen nicht', () => {
    const shuttles: Vehicle[] = [sled, train, ballon, traktor, drache, segler, muschelboot, schnirkel];
    for (const v of shuttles) expect(v.spec.out, v.spec.id).toBeDefined();
    expect(shuttles.map((v) => v.spec.id).sort()).toEqual(
      RIDES.filter((r) => r.out)
        .map((r) => r.id)
        .sort(),
    );
    const more = [EIS_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK].flatMap(
      (p) => [...(p.rules?.more ?? [])],
    );
    expect(more.length).toBeGreaterThan(0);
    expect(more.filter((v) => 'links' in v).map((v) => v.spec.id)).toEqual([]);
  });
});

/** Farbton (Grad) und Sättigung (HSV, 0 … 1) einer Farbe `#rrggbb` */
function hueSat(c: string): [number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b);
  if (!d) return [0, 0];
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, d / max];
}
/** Liest sich wie Gold: Farbton höchstens 12° von einem Gold-Ton des Spiels entfernt und nicht blass */
function nearGold(c: string): boolean {
  const [h, s] = hueSat(c);
  const tones = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light].map((g) => hueSat(g)[0]);
  return s > 0.35 && tones.some((t) => Math.abs(h - t) <= 12);
}

describe('Abbau im Bild', () => {
  it('Blumen in den Farben der Welt, immer gleich an derselben Stelle, im Raster, nie am Rand', () => {
    for (const theme of ['eis', 'hoehle', 'lava', 'wald', 'wolken'] as const) {
      const v = meadowVoxels(theme, meadowSeed([9, 3]));
      expect(v).toEqual(meadowVoxels(theme, meadowSeed([9, 3])));
      expect(v.filter((p) => p.layer === 2 && MEADOW_FLOWERS[theme].includes(p.color))).toHaveLength(MEADOW_COUNT * 4);
      expect(v.every((p) => p.x >= 1 && p.z >= 1 && p.x < GRID - 1 && p.z < GRID - 1)).toBe(true);
      expect(v.filter((p) => nearGold(p.color)).map((p) => p.color)).toEqual([]); // kein Gold
    }
    expect(meadowVoxels('eis', meadowSeed([9, 3]))).not.toEqual(meadowVoxels('eis', meadowSeed([-9, 3])));
  });

  it('keine Blüte und keine Mitte in der Nähe von Gold (Farbton nah an einem Gold-Ton und kräftig)', () => {
    const golds = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
    for (const g of golds) expect(nearGold(g), g).toBe(true); // die Prüfung erkennt jedes Gold
    const all = [...Object.values(MEADOW_FLOWERS).flat(), MEADOW_HEART];
    expect(all.filter(nearGold)).toEqual([]);
  });

  it('im Wald kein Rot unter den Blumen', () => {
    const red = (c: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
      return r > 180 && g < 110 && b < 110;
    };
    expect(MEADOW_FLOWERS.wald.some(red)).toBe(false);
  });

  it('die Plattform sinkt und die Blumen wachsen, beides nur vorwärts; bei reduzierter Bewegung kurz ausblenden', () => {
    let last = { k: 0, g: 0 };
    for (let t = 0; t <= RAZE_MS; t += 50) {
      const f = razeFrame(t, false);
      expect(f.k).toBeGreaterThanOrEqual(last.k);
      expect(f.g).toBeGreaterThanOrEqual(last.g);
      last = f;
    }
    expect(razeFrame(0, false)).toMatchObject({ k: 0, g: 0 });
    expect(razeFrame(RAZE_STEPS.lift, false)).toMatchObject({ k: 1 });
    expect(razeFrame(RAZE_MS, false)).toMatchObject({ k: 1, g: 1 });
    expect(razeFrame(FADE_MS, true)).toEqual({ k: 1, g: 1, fade: true });
  });

  it('das Tier kommt, trägt drei Steine weg, winkt und ist am Ende weg; ohne Modell keins', () => {
    const scene = {
      id: 'eis' as PortalId,
      side: 'home' as const,
      centre: [9, 0] as Point,
      away: [1, 0] as Point,
      fig: [0, 0] as Point,
    };
    const h = () => 1;
    const first = carrierAt(scene, 0, h)!;
    const lifted = carrierAt(scene, RAZE_STEPS.lift - 10, h)!;
    const gone = carrierAt(scene, RAZE_STEPS.carry + 10, h)!;
    expect(first.x).toBeCloseTo(13);
    expect(lifted.x).toBeLessThan(first.x);
    expect(gone.x).toBeGreaterThan(first.x);
    const stones = (b: { parts: readonly unknown[] }) => b.parts.length;
    expect(stones(lifted)).toBeGreaterThan(stones(first));
    expect(carrierAt(scene, RAZE_MS, h)).toBeUndefined();
    expect(carrierAt(scene, RAZE_MS - 1, h)).toBeUndefined(); // zuletzt klein geworden
    expect(CARRIER.eis).toBe('pinguin');
  });

  it('nach dem Laden ohne Szene; was neu abgebaut wird, spielt seine Szene; reduziert ohne Tier', () => {
    const look = new RazeLook();
    const centre = (): Point => [9, 0];
    const p = { x: 0, y: 0 };
    expect(look.frame(['lava:home'], centre, p, 0, false).size).toBe(0);
    expect(look.bodies(() => 1, 0)).toEqual([]);
    const f = look.frame(['lava:home', 'eis:home'], centre, p, 100, false);
    expect([...f.keys()]).toEqual(['eis:home']);
    expect(look.bodies(() => 1, 200)).toHaveLength(1);
    expect(look.frame(['lava:home', 'eis:home'], centre, p, 100 + RAZE_MS, false).size).toBe(0);
    const calm = new RazeLook();
    calm.frame([], centre, p, 0, true);
    expect(calm.frame(['eis:home'], centre, p, 10, true).get('eis:home')?.fade).toBe(true);
    expect(calm.bodies(() => 1, 20)).toEqual([]);
  });

  it('das Tier kommt von der Seite, wo Platz ist (im Bild), sonst von der Figur abgewandt', () => {
    const c: Point = [10, 0];
    const me = { x: 0, y: 0 };
    expect(comeFrom(c, me, () => true)).toEqual([-0, 1]);
    expect(comeFrom(c, me, (_x, y) => y <= 0)).toEqual([0, -1]);
    expect(comeFrom(c, me, (x, y) => y === 0 && x > 10)).toEqual([1, 0]);
    expect(comeFrom(c, me, (x, y) => x === 10 && y === 4)).toBeUndefined(); // nur eins der beiden Felder frei
    expect(comeFrom(c, me, () => false)).toBeUndefined(); // ringsum Himmel: kein Tier
  });

  it('ohne Platz kommt kein Tier: die Plattform schwindet allein', () => {
    const look = new RazeLook();
    const centre = (): Point => [9, 0];
    const p = { x: 0, y: 0 };
    look.frame([], centre, p, 0, false, () => false);
    const f = look.frame(['wolken:home'], centre, p, 10, false, () => false);
    expect(f.get('wolken:home')?.fade).toBe(false);
    expect(look.bodies(() => 1, RAZE_STEPS.come)).toEqual([]);
    expect(look.frame(['wolken:home'], centre, p, RAZE_STEPS.lift, false, () => false).get('wolken:home')?.k).toBe(1);
  });

  it('nach dem Wechsel der Welt ohne Szene, auch wenn die neue mehr abgebaut hat als die alte', () => {
    const look = new RazeLook();
    const centre = (): Point => [9, 0];
    const p = { x: 0, y: 0 };
    look.frame(['eis:home'], centre, p, 0, false);
    look.reset(); // eine andere Welt wird geladen
    expect(look.frame(['eis:home', 'wolken:home'], centre, p, 10, false).size).toBe(0);
    expect(look.bodies(() => 1, 20)).toEqual([]);
  });
});
