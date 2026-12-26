// Garten oben, Schritt d „Zone 4 mit der Geschichte“ (#255 X1d, Plan docs/games/garten-oben.md): der Garten im
// Lichtschacht gebaut, die Geschichte (Wasser holen, Knospis gießen, Lichtfänger drehen, die Sonnenblume geht auf), der
// Geheimweg (Toks Korb-Aufzug hinab ans Höhlenbett, mit dem Wegweiser) und das Andenken draußen. Nur mit
// `tryInside('garten')`; ohne Schalter prüft mitwachsen-garten-live.test.ts den Abdruck der Welt des Kindes.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryWegweiser } from '../../../../data/games/mitwachsen-live';
import { dirOf, insideGrid } from '../../mitwachsen-inside-look';
import { SHOULDER } from '../../mitwachsen-inside-camera';
import { INSIDE_FADE } from '../../mitwachsen-inside-rules';
import { liftedSky } from '../../mitwachsen-inside-look';
import { placeMap } from '../../mitwachsen-inside-zonen';
import { keepsakes } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import type { RideAt } from '../../mitwachsen-ride-view';
import { GARTEN_PACK, HOEHLE_PACK } from '../../test-worlds';
import { GARTEN_PLACE } from './mitwachsen-garten';
import {
  DONE,
  GROW,
  GROW_STEPS,
  OPEN,
  TURN,
  gartenStory,
  geschichteOf,
  progressOf,
  shaftLight,
  sunflowerReady,
  type GartenGeschichte,
} from './mitwachsen-garten-geschichte';
import {
  GESCHICHTE_COLORS,
  GESCHICHTE_TOENE,
  PETAL_FALL,
  POOL,
  gartenFinds,
  geschichteBodies,
  geschichteScore,
  lichtParts,
} from './mitwachsen-garten-geschichte-look';
import {
  GARTEN_LIFT,
  GARTEN_LOOK,
  GARTEN_NOTES,
  GARTEN_SKY,
  gartenLift,
  gartenOrtAt,
  gartenThings,
} from './mitwachsen-garten-look';
import { gartenWesenOf } from './mitwachsen-garten-wesen';
import {
  GARTEN_WESEN_TOENE,
  KNOSPI_HEART,
  SONNE_COLORS,
  gartenWesenBodies,
  gartenWesenScore,
  knospiGrowth,
  sonnenblumeParts,
  sonnenblumePose,
} from './mitwachsen-garten-wesen-look';

beforeEach(() => tryInside('garten'));
afterEach(() => {
  tryInside('garten', false);
  tryWegweiser(false);
});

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

/** Wach an Feld `p` mit Blick `dir`, Stufe 4, Tür zum Garten wach; `packs` dazu */
function at(w: World, p: Point, dir: State['player']['dir'] = 'n', packs: Record<string, unknown> = {}): State {
  const s = initialState(w, { openGates: ['hoehle'], packs: { innen: { wach: ['garten'] }, ...packs } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, player: { x: p[0], y: p[1], dir } };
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
/** Von Feld `from` (Plan) in das Feld `to` (Plan) laufen: die Figur steht auf `from` und drückt einmal dorthin */
function into(w: World, floor: string, from: Point, to: Point, packs: Record<string, unknown> = {}, bucket = false) {
  const a = on(w, floor, ...from);
  const b = on(w, floor, ...to);
  const d = dirOf(a, b)!;
  const s = { ...at(w, a, d, packs), bucket };
  return go(w, s, { type: 'move', dir: d });
}
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }));
const whos = (events: GameEvent[]) =>
  events.flatMap((e) => (e.type === 'innenwesen' && e.act === 'antwort' ? [e.who] : []));
const story = (st: State) => geschichteOf(st.packs, st.day);
const xy = (p: Point) => ({ x: p[0], y: p[1] });
const AT: RideAt = { now: 1000, frac: 0, reduced: false } as RideAt;

/** Ein Stand, in dem alles geschafft ist: alle Blumen im Album, alle Strahlen oben */
function allDone(w: World): Record<string, unknown> {
  const g = gartenStory(w);
  const geschichte: GartenGeschichte = {
    gegossen: {},
    album: [...g.hills.values()],
    strahlen: Object.fromEntries(g.licht.map((l) => [l.id, 0])),
  };
  return { garten: { geschichte } };
}

describe('Bau: Zone 4, der Garten im Lichtschacht (#255 X1d)', () => {
  it('über die Wurzeltreppe W hinauf in den Garten, Blick geradeaus zur Sonnenblume; der Garten ist ganz hell', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const up = on(w, 'glashaus', 19, 1);
    const { s, events } = go(w, at(w, on(w, 'glashaus', 19, 2), 'n'), {
      type: 'move',
      dir: dirOf(on(w, 'glashaus', 19, 2), up)!,
    });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'stair', region: 'garten' });
    const grid = insideGrid(w, way);
    expect(gartenOrtAt(w, grid, [s.player.x, s.player.y])).toBe('garten');
    expect(GARTEN_LIFT.garten).toBe(1);
    expect(gartenLift(w, s.player.x, s.player.y)).toBe(1);
    // die Sonnenblume liegt geradeaus vor der Ankunft (im Plan nach oben), Gesicht zu ihr
    const sun = gartenWesenOf(w).find((x) => x.kind === 'sonnenblume')!;
    expect(sun.cells).toHaveLength(4);
    expect(s.player.dir).toBe(dirOf(on(w, 'garten', 18, 14), on(w, 'garten', 18, 13)));
    expect(sun.dir).toBe(dirOf(on(w, 'garten', 18, 13), on(w, 'garten', 18, 14)));
    for (const p of sun.cells) expect(w.cell(...p).solid).toBe(true);
  });

  it('Aussehen: helles Mint-Moos, Blümchen, ein Kranz aus lila Kristall, der Korb-Aufzug; kein Gold, nichts Rotes', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    const parts = gartenThings(w, grid);
    const g = gartenStory(w);
    // der Korb deckt seine Nische
    for (const p of g.korb!.cells)
      expect(parts.some(([x, y, , pw, pd]) => x < p[0] + 1 && x + pw > p[0] && y < p[1] + 1 && y + pd > p[1])).toBe(
        true,
      );
    // lila Kristalle am Rand des Gartens
    const inGarden = (x: number, y: number) => g.garten.has(key([Math.floor(x), Math.floor(y)]));
    expect(parts.filter(([x, y, , , , , c]) => c === '#cbacff' && inGarden(x, y)).length).toBeGreaterThan(20);
    const all = [
      ...Object.values(GESCHICHTE_COLORS),
      ...Object.values(SONNE_COLORS),
      GARTEN_NOTES.garten.band,
      ...GARTEN_NOTES.garten.floor,
      KNOSPI_HEART,
    ];
    expect(all.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD);
    for (const c of all) {
      const [r, gg, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(gg!, b!), c).toBeLessThan(60);
    }
    // Sonnengelb nie wie Aktionsgold: heller und blasser als das Gold der Knöpfe
    const sat = (c: string) => {
      const [r, gg, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      return (Math.max(r!, gg!, b!) - Math.min(r!, gg!, b!)) / Math.max(r!, gg!, b!);
    };
    expect(sat(SONNE_COLORS.petal)).toBeLessThan(sat(ACTION_GOLD) - 0.1);
  });
});

describe('Oben offen (#255 X1d, neutral `InsideLook3D.open`)', () => {
  it('oben offen: Hintergrund und Nebel gleiten mit der Helligkeit (hoch `SKY_CURVE`) vom Dunkel zum Himmel; ohne `open` dunkel', () => {
    const dark = GARTEN_LOOK.dark;
    expect(GARTEN_LOOK.open).toBe(GARTEN_SKY);
    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    expect(hex(liftedSky(dark, GARTEN_SKY, 0))).toBe(dark);
    expect(hex(liftedSky(dark, GARTEN_SKY, 1))).toBe(GARTEN_SKY);
    expect(hex(liftedSky(dark, undefined, 1))).toBe(dark);
    // hoch 1,5: auf den Moosstufen noch näher am Dunkel als am Himmel, steigend mit jeder Zone
    const red = (l: number) => liftedSky(dark, GARTEN_SKY, l) >> 16;
    const lifts = [GARTEN_LIFT.wurzeltunnel, GARTEN_LIFT.moosstufen, GARTEN_LIFT.glashaus, GARTEN_LIFT.garten];
    for (let i = 1; i < lifts.length; i++) expect(red(lifts[i]!)).toBeGreaterThan(red(lifts[i - 1]!));
    expect(red(GARTEN_LIFT.moosstufen) - parseInt(dark.slice(1, 3), 16)).toBeLessThan(
      (parseInt(GARTEN_SKY.slice(1, 3), 16) - parseInt(dark.slice(1, 3), 16)) * 0.5,
    );
  });
});

describe('Wasser holen und gießen (#255 X1d)', () => {
  it('an der Tropfquelle: mit leeren Händen schöpfen, ein Tropfi hüpft; mit voller Kanne sanft anstoßen', () => {
    const w = world();
    const { s, events } = into(w, 'wurzeltunnel', [4, 14], [4, 13]);
    expect(s.bucket).toBe(true);
    expect(events.some((e) => e.type === 'fill')).toBe(true);
    expect(whos(events)).toContain('tropfi');
    expect([s.player.x, s.player.y]).toEqual(on(w, 'wurzeltunnel', 4, 14)); // die Figur bleibt stehen
    const full = into(w, 'wurzeltunnel', [4, 14], [4, 13], {}, true);
    expect(full.events.some((e) => e.type === 'bump')).toBe(true);
    expect([full.s.player.x, full.s.player.y]).toEqual(on(w, 'wurzeltunnel', 4, 14));
  });

  it('am Tropfi-Teich: schöpfen, der Tropfi auf dem Blatt hüpft; mit voller Kanne antwortet er nur', () => {
    const w = world();
    const { s, events } = into(w, 'glashaus', [8, 17], [8, 16]);
    expect(s.bucket).toBe(true);
    expect(whos(events)).toEqual(['tropfi']);
    const full = into(w, 'glashaus', [8, 17], [8, 16], {}, true);
    expect(full.s.bucket).toBe(true);
    expect(full.events.some((e) => e.type === 'fill')).toBe(false);
  });

  it('gießen: mit voller Kanne in den Hügel, der Spross wächst in drei Stufen in 2 s, dann geht die Knospi auf', () => {
    const w = world();
    const g = gartenStory(w);
    const knospi = g.hills.get(key(on(w, 'moosstufen', 15, 6)))!;
    let { s, events } = into(w, 'moosstufen', [15, 7], [15, 6], {}, true);
    expect(s.bucket).toBe(false);
    expect(events.some((e) => e.type === 'pour')).toBe(true);
    expect(story(s).gegossen[knospi]).toBe(s.tick);
    expect(story(s).album).toEqual([knospi]);
    // drei sichtbare Stufen, dann offen
    const t0 = s.tick;
    expect([0, 7, 14, 19, 20].map((d) => knospiGrowth(t0, t0 + d))).toEqual([1, 2, 3, 3, 'offen']);
    expect(GROW).toBe(20);
    expect(GROW_STEPS).toBe(3);
    ({ s, events } = go(w, s, ...ticks(GROW)));
    expect(whos(events).filter((x) => x === 'bluete')).toHaveLength(1);
    expect(whos(events)).toContain('knospi'); // sie gähnt
    // nichts klingt doppelt: weitere Takte still
    expect(whos(go(w, s, ...ticks(30)).events).filter((x) => x === 'bluete')).toEqual([]);
  });

  it('heute schon gegossen: Hineinlaufen ist eine Antwort, die Kanne bleibt voll; am nächsten Tag schläft sie wieder', () => {
    const w = world();
    const g = gartenStory(w);
    const knospi = g.hills.get(key(on(w, 'moosstufen', 15, 6)))!;
    const packs = { garten: { geschichte: { tag: 0, gegossen: { [knospi]: -100 }, album: [knospi], strahlen: {} } } };
    const again = into(w, 'moosstufen', [15, 7], [15, 6], packs, true);
    expect(again.s.bucket).toBe(true);
    expect(whos(again.events)).toEqual(['knospi']);
    // am nächsten Spieltag: wieder Knospe, wieder gießen; das Album behält die Blume einmal
    const s0 = { ...at(w, on(w, 'moosstufen', 15, 7), 'n', packs), day: 1, bucket: true };
    expect(story(s0).gegossen).toEqual({});
    expect(story(s0).album).toEqual([knospi]);
    const d = dirOf(on(w, 'moosstufen', 15, 7), on(w, 'moosstufen', 15, 6))!;
    const next = go(w, s0, { type: 'move', dir: d });
    expect(next.s.bucket).toBe(false);
    expect(story(next.s).album).toEqual([knospi]);
    expect(story(next.s).tag).toBe(1);
  });

  it('ohne Kanne: die Knospi antwortet wie in Schritt c, nichts wird gegossen', () => {
    const w = world();
    const { s, events } = into(w, 'moosstufen', [15, 7], [15, 6]);
    expect(whos(events)).toEqual(['knospi']);
    expect(story(s).album).toEqual([]);
  });
});

describe('Lichtfänger (#255 X1d)', () => {
  it('hineinlaufen: er dreht sich und schickt einen Strahl; gehaltener Pfeil still; danach glänzt er nur', () => {
    const w = world();
    const g = gartenStory(w);
    expect(g.licht).toHaveLength(3);
    let { s, events } = into(w, 'glashaus', [13, 7], [13, 6]);
    const id = g.licht.find((l) => key(l.at) === key(on(w, 'glashaus', 13, 6)))!.id;
    expect(whos(events)).toEqual(['lichtfaenger']);
    expect(story(s).strahlen[id]).toBe(s.tick);
    const d = dirOf(on(w, 'glashaus', 13, 7), on(w, 'glashaus', 13, 6))!;
    ({ s, events } = go(w, s, { type: 'move', dir: d }));
    expect(whos(events)).toEqual([]); // drückt noch dagegen: still
    // einen Schritt weg und wieder hinein: er glänzt, bleibt gedreht
    const back = dirOf(on(w, 'glashaus', 13, 6), on(w, 'glashaus', 13, 7))!;
    ({ s, events } = go(w, s, { type: 'move', dir: back }, { type: 'move', dir: d }, { type: 'move', dir: d }));
    expect(whos(events)).toEqual(['lichtglanz']);
    expect(Object.keys(story(s).strahlen)).toEqual([id]);
  });

  it('Bild: gedreht eine Vierteldrehung weiter, mit warmweißer Fläche und Strahl hinauf; in 3D stufenlos', () => {
    expect(lichtParts(false).length).toBeLessThan(lichtParts(true).length);
    const w = world();
    const s0 = at(w, on(w, 'glashaus', 13, 7));
    const g = gartenStory(w);
    const body = (s: State, now = 1000) =>
      geschichteBodies(s, w, { ...AT, now }).find((b) => b.id === `innen:${g.licht[0]!.id}`)!;
    const before = body(s0);
    const turnedAt = {
      ...s0,
      packs: { garten: { geschichte: { gegossen: {}, album: [], strahlen: { [g.licht[0]!.id]: s0.tick } } } },
    };
    const mid = body({ ...turnedAt, tick: s0.tick + 5 });
    const after = body({ ...turnedAt, tick: s0.tick + 20 });
    expect(mid.yaw).toBeDefined();
    expect(after.yaw).toBeUndefined();
    expect(after.dir).not.toBe(before.dir);
    expect(after.shine).toBe(true);
    // bei stillem Bild gleich gedreht
    expect(
      geschichteBodies({ ...turnedAt, tick: s0.tick + 1 }, w, { ...AT, reduced: true }).find((b) => b.id === after.id)!
        .yaw,
    ).toBeUndefined();
  });
});

describe('Die Sonnenblume und das Ende der Geschichte (#255 X1d)', () => {
  it('jede Blume und jeder Strahl macht den Schacht heller; ganz offen ganz hell', () => {
    const w = world();
    const g = gartenStory(w);
    const ids = [...g.hills.values()];
    let last = -1;
    for (let n = 0; n <= ids.length; n++) {
      const l = shaftLight(w, { gegossen: {}, album: ids.slice(0, n), strahlen: {} });
      expect(l).toBeGreaterThan(last);
      last = l;
    }
    expect(shaftLight(w, geschichteOf(allDone(w)))).toBe(1);
    expect(shaftLight(w, { gegossen: {}, album: [], strahlen: {}, offen: 0 })).toBe(1);
  });

  it('sind alle Blumen im Album und alle Strahlen oben, geht sie auf, sobald Jonas im Garten ist; draußen das Andenken', () => {
    const w = world();
    const packs = allDone(w);
    expect(sunflowerReady(w, geschichteOf(packs))).toBe(true);
    // im Glashaus noch nicht
    const below = go(w, at(w, on(w, 'glashaus', 18, 7), 'n', packs), ...ticks(3));
    expect(story(below.s).offen).toBeUndefined();
    // im Garten: im nächsten Takt
    const { s, events } = go(w, at(w, on(w, 'garten', 18, 14), 'n', packs), ...ticks(2));
    expect(story(s).offen).toBeDefined();
    expect(whos(events)).toEqual(['sonnenblume-auf']);
    expect(keepsakes(s.packs)).toEqual(['garten']);
    // nur einmal
    expect(whos(go(w, s, ...ticks(OPEN + 10)).events)).toEqual([]);
  });

  it('fehlt eine Blume oder ein Strahl, schläft sie weiter; nichts eilt, nichts geht verloren', () => {
    const w = world();
    const done = geschichteOf(allDone(w));
    const oneLess = { ...done, album: done.album.slice(1) };
    expect(sunflowerReady(w, oneLess)).toBe(false);
    const { s } = go(w, at(w, on(w, 'garten', 18, 14), 'n', { garten: { geschichte: oneLess } }), ...ticks(5));
    expect(story(s).offen).toBeUndefined();
    expect(keepsakes(s.packs)).toEqual([]);
  });

  it('hineinlaufen: schlafend nickt sie und brummt, offen gähnt sie; sie steht fest, rollt nie', () => {
    const w = world();
    const sleeping = into(w, 'garten', [18, 8], [18, 7]);
    expect(whos(sleeping.events)).toEqual(['sonnenblume']);
    expect(gartenWesenOf(w).find((b) => b.kind === 'sonnenblume')!.lane).toBeUndefined();
    expect(sonnenblumePose(0.3, false, false).nod).toBeGreaterThan(0);
    expect(sonnenblumePose(0.3, true, false).yawn).toBe(true);
    expect(sonnenblumePose(undefined, true, false)).toEqual({ eyes: 'auf', yawn: false, nod: 0 });
  });

  it('Bild: schlafend eine Knospe, beim Aufgehen wächst der Kranz aus Blütenblättern; bei stillem Bild gleich offen', () => {
    const closed = sonnenblumeParts(0, 'zu', false);
    const open = sonnenblumeParts(1, 'auf', false);
    const petals = (ps: ReturnType<typeof sonnenblumeParts>) => ps.filter((p) => p[6] === SONNE_COLORS.petal).length;
    expect(petals(open)).toBeGreaterThanOrEqual(12);
    expect(petals(closed)).toBeLessThan(5);
    expect(Math.max(...open.map((p) => p[2] + p[5]))).toBeGreaterThan(2.5); // groß: höher als die Figur
    const w = world();
    const packs = { garten: { geschichte: { gegossen: {}, album: [], strahlen: {}, offen: 10 } } };
    const s = at(w, on(w, 'garten', 18, 14), 'n', packs);
    const sun = (t: number, reduced = false) =>
      gartenWesenBodies({ ...s, tick: t }, w, { ...AT, reduced }).find((b) => b.id === 'innen:sonnenblume')!;
    expect(sun(10).key).toContain(':0:');
    expect(sun(10 + OPEN).key).toContain(':1:');
    expect(sun(10, true).key).toContain(':1:');
    expect(progressOf(10, 10 + OPEN / 2, OPEN)).toBeCloseTo(0.5);
  });

  it('Licht unter dem Schacht: wächst mit dem Fortschritt; offen segeln Blütenblätter, bei stillem Bild liegen sie', () => {
    const w = world();
    const s = at(w, on(w, 'garten', 18, 14));
    const span = (packs: Record<string, unknown>, a: RideAt = AT) => {
      const rows = geschichteBodies({ ...s, packs }, w, a).filter((b) => b.id.startsWith('innen:garten:licht'));
      return rows.length;
    };
    expect(span({})).toBeLessThan(span(allDone(w)));
    expect(POOL.max).toBeGreaterThan(POOL.min);
    // der Lichtfleck bleibt hellgrün, nie Weiß (Review X1e: der Boden um die Figur blendete)
    for (const c of [GESCHICHTE_COLORS.pool, GESCHICHTE_COLORS.poolMid, GESCHICHTE_COLORS.poolCore]) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(g).toBeGreaterThan(r! + 15);
      expect(g).toBeGreaterThan(b! + 30);
      expect(Math.max(r!, b!)).toBeLessThan(210);
    }
    const open = { garten: { geschichte: { gegossen: {}, album: [], strahlen: {}, offen: 0 } } };
    const petals = (a: RideAt) =>
      geschichteBodies({ ...s, packs: open }, w, a).filter((b) => b.id.startsWith('innen:garten:blatt'));
    expect(petals(AT).length).toBeGreaterThan(5);
    const h = w.cell(...on(w, 'garten', 18, 14)).h;
    expect(Math.max(...petals(AT).map((b) => b.z))).toBeGreaterThan(h + 1);
    for (const b of petals({ ...AT, reduced: true })) expect(b.z).toBeLessThan(h + 0.1);
    // Review X1e: nie höher als das Auge der Kamera über der Schulter (sonst hängen sie als Latten im Himmel) und nie
    // außerhalb des Lichtflecks unter dem Schacht, zu jeder Zeit
    const [mx, my] = gartenStory(w).mitte!;
    for (let now = 0; now < 40_000; now += 1300)
      for (const b of petals({ ...AT, now })) {
        expect(b.z).toBeLessThanOrEqual(h + PETAL_FALL.from + 1e-9);
        expect(b.z).toBeGreaterThanOrEqual(h);
        expect(Math.hypot(b.x - mx, b.y - my)).toBeLessThanOrEqual(POOL.min + 1);
        expect(Math.max(...b.parts.map((p) => p[2] + p[5]))).toBeLessThan(0.1);
        expect(b.shine).toBe(true); // hell wie im Sonnenlicht, auch von unten
      }
    expect(PETAL_FALL.from).toBeLessThan(SHOULDER.up);
    // ohne offene Sonnenblume keine Blätter; nicht in den anderen Zonen
    expect(geschichteBodies(s, w, AT).filter((b) => b.id.startsWith('innen:garten:blatt'))).toEqual([]);
    const below = at(w, on(w, 'glashaus', 18, 7));
    expect(geschichteBodies({ ...below, packs: open }, w, AT).filter((b) => b.id.startsWith('innen:garten:'))).toEqual(
      [],
    );
  });

  it('Album: je Knospi eine gepresste Blume, gefunden, sobald sie einmal aufging; nur im Garten', () => {
    const w = world();
    const g = gartenStory(w);
    const first = [...g.hills.values()][0]!;
    const finds = gartenFinds({ packs: { garten: { geschichte: { album: [first] } } }, tick: 0, day: 0 }, 'garten')!;
    expect(finds).toHaveLength(10);
    expect(finds.filter((f) => f.found).map((f) => f.id)).toEqual([`garten:${first}`]);
    expect(gartenFinds({ packs: {}, tick: 0, day: 0 }, 'hoehle')).toBeUndefined();
  });

  it('Album: gerade gegossen noch nicht zu sehen (gespeichert schon), nach dem Aufgehen gefunden', () => {
    const w = world();
    const knospi = gartenStory(w).hills.get(key(on(w, 'moosstufen', 15, 6)))!;
    const poured = into(w, 'moosstufen', [15, 7], [15, 6], {}, true).s;
    expect(story(poured).album).toEqual([knospi]); // Raus jetzt: nichts geht verloren
    const shown = (s: State) =>
      gartenFinds(s, 'garten')!
        .filter((f) => f.found)
        .map((f) => f.id);
    expect(shown(poured)).toEqual([]);
    expect(shown(go(w, poured, ...ticks(GROW - 1)).s)).toEqual([]);
    expect(shown(go(w, poured, ...ticks(GROW)).s)).toEqual([`garten:${knospi}`]);
    // am nächsten Spieltag schläft die Knospi wieder, die Blume bleibt im Album zu sehen
    expect(shown({ ...poured, day: poured.day + 1 })).toEqual([`garten:${knospi}`]);
  });
});

describe('Geheimweg: Toks Korb-Aufzug (#255 X1d)', () => {
  it('genau einer, im Garten am Rand; hineintreten: der Korb sinkt langsam, Jonas steht vor der Tür am Höhlenbett', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const g = gartenStory(w);
    expect(g.korb!.cells).toHaveLength(2);
    for (const p of g.korb!.cells) expect(g.garten.has(key(p))).toBe(true);
    const { s, events } = into(w, 'garten', [36, 17], [37, 17]);
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'sinken', fade: INSIDE_FADE.sinken });
    expect(w.realm(s.player.x, s.player.y)).toBe('hoehle');
    expect(way.porch.some((q) => key(q) === key([s.player.x, s.player.y]))).toBe(true);
    const bed = w.homes.hoehle.bed;
    expect(Math.abs(s.player.x - bed[0]) + Math.abs(s.player.y - bed[1])).toBeLessThanOrEqual(7);
  });

  it('daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (nur mit `WEGWEISER_LIVE`)', () => {
    const w = world();
    const s = at(w, on(w, 'garten', 36, 17));
    const sign = () => geschichteBodies(s, w, AT).filter((b) => b.id === 'innen:wegweiser:korb');
    expect(sign()).toEqual([]);
    tryWegweiser();
    const [b] = sign();
    expect(b).toBeDefined();
    // er steht neben der Reihe vor dem Korb, auf Boden des Gartens, nie im Korb
    const cell: Point = [Math.floor(b!.x + 0.5), Math.floor(b!.y + 0.5)];
    expect(w.cell(...cell).solid).toBe(false);
    expect(gartenStory(w).korb!.cells.some((p) => key(p) === key(cell))).toBe(false);
  });
});

describe('Nach dem Laden (#255 X1d Review): der Takt beginnt bei 0, nichts läuft noch einmal ab', () => {
  it('gegossen, gedreht und offen bei Takt 500 am selben Tag: von 0 bis 600 kein Ton, alles bleibt fertig', () => {
    const w = world();
    const g = gartenStory(w);
    const hills = [...g.hills.values()];
    const geschichte: GartenGeschichte = {
      tag: 0,
      gegossen: { [hills[0]!]: 500, [hills[1]!]: 500 },
      album: [hills[0]!, hills[1]!],
      strahlen: Object.fromEntries(g.licht.map((l) => [l.id, 500])),
      offen: 500,
    };
    let s: State = { ...at(w, on(w, 'garten', 18, 14), 'n', { garten: { geschichte } }), tick: 0, day: 0 };
    const heard: string[] = [];
    while (s.tick < 600) {
      const r = go(w, s, { type: 'tick' });
      s = r.s;
      heard.push(...whos(r.events));
      const st = story(s);
      for (const t of [...Object.values(st.gegossen)]) expect(progressOf(t, s.tick, GROW)).toBe(1);
      for (const t of Object.values(st.strahlen)) expect(progressOf(t, s.tick, TURN)).toBe(1);
      expect(progressOf(st.offen, s.tick, OPEN)).toBe(1);
    }
    expect(s.tick).toBeGreaterThanOrEqual(600);
    expect(heard.filter((x) => ['bluete', 'lichtfaenger', 'sonnenblume-auf'].includes(x))).toEqual([]);
    // aufgeräumt: im Spielstand steht nur noch „längst fertig“
    expect(Object.values(story(s).gegossen)).toEqual([DONE, DONE]);
    expect(story(s).offen).toBe(DONE);
  });

  it('frisch gegossen: aufgeräumt wird erst nach dem Aufgehen, der Spross geht genau einmal auf', () => {
    const w = world();
    const knospi = gartenStory(w).hills.get(key(on(w, 'moosstufen', 15, 6)))!;
    const poured = into(w, 'moosstufen', [15, 7], [15, 6], {}, true).s;
    const garden = { ...poured, player: { ...poured.player, ...xy(on(w, 'garten', 18, 14)) } };
    const r = go(w, garden, ...ticks(GROW + 5));
    expect(whos(r.events).filter((x) => x === 'bluete')).toHaveLength(1);
    expect(story(r.s).gegossen[knospi]).toBe(DONE);
  });
});

describe('Töne der Geschichte (#255 X1d)', () => {
  it('nur als Antwort, leise und kurz, nichts im Takt', () => {
    const all = [...Object.values(GESCHICHTE_TOENE).flat(), ...GARTEN_WESEN_TOENE.sonnenblume];
    for (const [hz, len, , gain, , delay] of all) {
      expect(gain).toBeLessThanOrEqual(0.03);
      expect(len + delay).toBeLessThan(1.2);
      expect(hz).toBeGreaterThan(100);
    }
    for (const who of Object.keys(GESCHICHTE_TOENE))
      expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })!.length).toBeGreaterThan(0);
    expect(gartenWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'sonnenblume', act: 'antwort' })!.length).toBe(2);
    expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who: 'tropfi', act: 'antwort' })).toBeUndefined();
  });

  it('zehn Minuten im Garten ohne Zutun: kein Ton von selbst', () => {
    const w = world();
    const { events } = go(w, at(w, on(w, 'garten', 18, 14), 'n', allDone(w)), ...ticks(2));
    const quiet = go(
      w,
      at(w, on(w, 'garten', 18, 14), 'n', { garten: { geschichte: { ...geschichteOf(allDone(w)), offen: 0 } } }),
      ...ticks(6000),
    );
    expect(whos(events)).toEqual(['sonnenblume-auf']);
    expect(quiet.events.filter((e) => e.type === 'innenwesen')).toEqual([]);
  });
});
