// Glutküche, Schritt d „Zone 4 mit der Geschichte“ (#255 X4d, Plan docs/games/glutkueche.md): die Küchenhalle gebaut,
// die Geschichte (Zutaten holen und tragen, Kekse backen, kochen am goldenen Kochplatz, das Ende mit dem bunten Ring,
// den Lampen im Saal und dem Andenken draußen), Oma Glimm und der Blasebalg, die Kamera am Kessel, die Durchreiche mit
// dem Wegweiser, Bild und Ton. Nur mit `tryInside('glutkueche')`; ohne Schalter prüft mitwachsen-glutkueche-live.test.ts
// den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, LOOK, figureParts, type Point } from '../../../../data/games/mitwachsen';
import { thingOf as registered } from '../../../../data/games/mitwachsen-dinge';
import { tryInside, tryWegweiser } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { carried, carryKey, handsFree } from '../../mitwachsen-carry';
import { SLIDE } from '../../mitwachsen-inside-geheim';
import { dirOf } from '../../mitwachsen-inside-look';
import { placeMap, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { keepsakes } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { DURCHREICHE, GLUTKUECHE_PLACE } from './mitwachsen-glutkueche';
import { GLUTKUECHE_THINGS } from './mitwachsen-glutkueche-hand';
import {
  BACKEN,
  DONE,
  KEKS_FORMEN,
  RING,
  durchOf,
  geschichteOf,
  glutkuecheSettle,
  glutkuecheStory,
  heldZutat,
  soupReady,
  thingOf,
} from './mitwachsen-glutkueche-geschichte';
import {
  GESCHICHTE_TOENE,
  KEKS_UMRISS,
  RING_FARBEN,
  durchreicheParts,
  geschichteBodies,
  geschichteScore,
  glutkuecheFinds,
  kesselParts,
  keksParts,
  mixed,
  soupColor,
} from './mitwachsen-glutkueche-geschichte-look';
import { BALG_ZUEGE, balgOf, balgParts, glimmParts, glimmPose } from './mitwachsen-glutkueche-glimm-look';
import { GLUTKUECHE_WESEN_TOENE, glutkuecheWesenBodies } from './mitwachsen-glutkueche-wesen-look';
import { glutkuecheWesenOf } from './mitwachsen-glutkueche-wesen';

beforeEach(() => tryInside('glutkueche'));
afterEach(() => {
  tryInside('glutkueche', false);
  tryWegweiser(false);
});

const PACKS = [LAVA_PACK, GLUTKUECHE_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'glutkueche', GLUTKUECHE_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'glutkueche', GLUTKUECHE_PLACE, p);

/** Wach an Feld `p`, Stufe 4, die Ofenklappe wach; dazu ein Stand der Pakete */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', packs = {}): State {
  const s = initialState(
    w,
    { openGates: ['eis', 'wolken', 'lava'], packs: { innen: { wach: ['glutkueche'] }, ...packs } },
    1,
    4,
  );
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
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }));
const whos = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'innenwesen' ? [e.who] : []));
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
/** Ein Feld des Kochplatzes (Plan der Halle 22, 5), das vordere am Kessel (22, 4) und das Feld vor dem Platz (22, 6) */
const platz = (w: World) => on(w, 'kuechenhalle', 22, 5);
const amTopf = (w: World) => on(w, 'kuechenhalle', 22, 4);
const vorPlatz = (w: World) => on(w, 'kuechenhalle', 22, 6);
/** Auf dem Kochplatz, Blick zum Kessel, mit einer Zutat in der Hand und einem Stand der Geschichte */
function amKessel(w: World, thing?: string, geschichte?: unknown): State {
  const story = glutkuecheStory(w);
  const s = at(w, amTopf(w), story.zumKessel, geschichte ? { glutkueche: { geschichte } } : {});
  return { ...s, ...(thing && { thing }) };
}

describe('Bau: die Küchenhalle (#255 X4d)', () => {
  it('Kessel und Ofenbank fest auf der Höhe der Halle, der Kochplatz begehbar, die Durchreiche in der Wand', () => {
    const w = world();
    const story = glutkuecheStory(w);
    expect(story.kessel).toHaveLength(12);
    expect(story.platz.size).toBe(4);
    const floor = w.cell(...platz(w)).h;
    for (const p of story.kessel) expect(w.cell(...p), key(p)).toMatchObject({ solid: true, h: floor });
    for (const k of story.platz) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      expect(w.cell(x, y).solid).toBe(false);
      // vom Kochplatz geradeaus zum Kessel
      const d = story.zumKessel;
      const step1 = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[d] as [number, number];
      expect(
        story.kessel.some((p) => p[0] === x + step1[0] && p[1] === y + step1[1]) ||
          story.platz.has(key([x + step1[0], y + step1[1]])),
      ).toBe(true);
    }
    for (const p of durchOf(w)[0]!.wall) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'border' });
  });

  it('Funde mit Zutaten: Beeren in der Vorratskammer, Gewürz in der Gewürzstube, Tee in der Teestube', () => {
    const w = world();
    const story = glutkuecheStory(w);
    const byZone = [...story.funde].map(([k, z]) => {
      const [x, y] = k.split(',').map(Number) as [number, number];
      return [zone(w, [x, y]), z];
    });
    expect(byZone.sort()).toEqual([
      ['speisesaal', 'tee'],
      ['warmgang', 'beeren'],
      ['warmgang', 'gewuerz'],
    ]);
    expect(story.tritt.size).toBe(2);
  });
});

describe('Holen und tragen (#255 X4d)', () => {
  it('auf den Fund treten: Jonas nimmt die Zutat (einmal), ein anderer Fund tauscht sie', () => {
    const w = world();
    const story = glutkuecheStory(w);
    const fund = (z: string) =>
      [...story.funde]
        .find(([, v]) => v === z)![0]
        .split(',')
        .map(Number) as unknown as Point;
    let r = go(w, at(w, fund('beeren')), { type: 'tick' });
    expect(r.s.thing).toBe('glutkueche:beeren');
    expect(whos(r.events)).toEqual(['nehmen']);
    expect(whos(go(w, r.s, ...ticks(5)).events)).toEqual([]);
    r = go(w, { ...r.s, player: { ...r.s.player, x: fund('gewuerz')[0], y: fund('gewuerz')[1] } }, { type: 'tick' });
    expect(r.s.thing).toBe('glutkueche:gewuerz');
    expect(heldZutat(r.s)).toBe('gewuerz');
  });

  it('die Zutat bleibt drinnen: raus, dann ist sie weg; draußen nimmt man nichts', () => {
    const w = world();
    const s = { ...at(w, on(w, 'warmgang', 16, 24)), thing: thingOf('tee') };
    const r = go(w, s, { type: 'raus' });
    expect(w.realm(r.s.player.x, r.s.player.y)).toBe('lava');
    expect(r.s.thing).toBeUndefined();
    // über Nacht ist sie weg (Mond-Knopf am Abend ins Ofenbett)
    const night = go(w, { ...s, late: true }, { type: 'mond' });
    expect(night.s.sleeping).toBe(true);
    expect(night.s.thing).toBeUndefined();
  });

  it('getragen in der linken Hand (2D und 3D dieselben Teile), mit eigenem Schlüssel; die Hände sind nicht frei', () => {
    expect(GLUTKUECHE_PACK.things).toBe(GLUTKUECHE_THINGS); // der Kern trägt sie beim Ankommen ein (test-worlds.ts wie im Spiel)
    for (const [id, t] of Object.entries(GLUTKUECHE_THINGS)) {
      expect(registered(id)).toBe(t);
      expect(t.realm).toBe('glutkueche');
      expect(carried({ basket: false, shrooms: false, bucket: false, fish: false, thing: id }, 'glutkueche')).toEqual(
        t.parts,
      );
      expect(carryKey({ basket: false, shrooms: false, bucket: false, fish: false, thing: id }, 'glutkueche')).toBe(
        `-${id}`,
      );
      expect(handsFree({ thing: id })).toBe(false);
      for (const p of t.parts) for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
    }
  });

  it('neben der Figur zu sehen: links an ihrer Hülle vorbei, auf Höhe der Hand mit der Oberkante über der Hüfte (Review X4d)', () => {
    // über der Schulter verdeckte der Körper ein Ding vorn vor dem Bauch, und unten schnitt das Bild es ab
    const figure = figureParts(LOOK);
    const left = Math.min(...figure.map((p) => p[1])); // linke Hülle (Ärmel und Hand)
    const hip = Math.min(...figure.filter((p) => p[6] === LOOK.shirt).map((p) => p[2])); // Unterkante des Hemds
    expect(left).toBeCloseTo(-0.305);
    for (const [id, t] of Object.entries(GLUTKUECHE_THINGS)) {
      const outer = Math.min(...t.parts.map((p) => p[1]));
      const inner = Math.max(...t.parts.map((p) => p[1] + p[4]));
      const top = Math.max(...t.parts.map((p) => p[2] + p[5]));
      expect(outer, id).toBeLessThanOrEqual(-0.55); // weit links an der Figur vorbei
      expect(outer, id).toBeLessThan(left - 0.2);
      expect(inner, id).toBeGreaterThan(left - 0.03); // an der Hand, nicht frei in der Luft
      expect(top, id).toBeGreaterThan(hip + 0.12); // über der Hüfte
    }
  });
});

describe('Plätzchen-Ofen (#255 X4d)', () => {
  it('3,5 s auf der Trittplatte: ein Keks, seine Form ins Album, Jonas hat ihn in der Hand; einmal je Stehen', () => {
    const w = world();
    const [tritt] = [...glutkuecheStory(w).tritt];
    const p = tritt!.split(',').map(Number) as unknown as Point;
    let r = go(w, at(w, p), ...ticks(BACKEN - 1));
    expect(whos(r.events)).toEqual([]);
    r = go(w, r.s, { type: 'tick' });
    expect(whos(r.events)).toEqual(['keks']);
    expect(r.s.thing).toBe('glutkueche:keks');
    expect(geschichteOf(r.s.packs)).toMatchObject({ gebacken: 1, album: ['phoenix'] });
    expect(whos(go(w, r.s, ...ticks(60)).events)).toEqual([]);
    // ein Schritt weg und wieder hin (der Kern zählt das Stehen neu): die nächste Form
    const again = go(w, { ...r.s, still: 0 }, ...ticks(BACKEN));
    expect(geschichteOf(again.s.packs)).toMatchObject({ gebacken: 2, album: ['phoenix', 'feuersalamander'] });
  });

  it('die Formen der Reihe nach, jede einmal im Album; nach acht von vorn', () => {
    const w = world();
    const p = [...glutkuecheStory(w).tritt][0]!.split(',').map(Number) as unknown as Point;
    let s = at(w, p);
    for (let i = 0; i < 9; i++) s = go(w, { ...s, still: 0 }, ...ticks(BACKEN)).s;
    const st = geschichteOf(s.packs);
    expect(st.gebacken).toBe(9);
    expect(st.album).toEqual([...KEKS_FORMEN]);
  });
});

describe('Kochen am goldenen Kochplatz (#255 X4d)', () => {
  it('auf den Kochplatz treten: Jonas schaut zum Kessel, Oma Glimm gähnt; umdrehen bleibt', () => {
    const w = world();
    const story = glutkuecheStory(w);
    const r = go(w, at(w, vorPlatz(w), 'w'), { type: 'move', dir: dirOf(vorPlatz(w), platz(w))! }, { type: 'tick' });
    expect([r.s.player.x, r.s.player.y]).toEqual(platz(w));
    expect(r.s.player.dir).toBe(story.zumKessel);
    expect(whos(r.events)).toContain('glimm');
    const back = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
    const turned = go(w, r.s, { type: 'move', dir: back[story.zumKessel], turn: true }, ...ticks(3));
    expect(turned.s.player.dir).toBe(back[story.zumKessel]);
  });

  it('mit einer Zutat in den Kessel: blubb, die Suppe wechselt die Farbe, ein kleiner Ring; mit leeren Händen nur leise', () => {
    const w = world();
    const s = amKessel(w, thingOf('beeren'));
    const r = go(w, s, { type: 'move', dir: s.player.dir });
    expect(whos(r.events)).toEqual(['kessel']);
    expect(r.s.thing).toBeUndefined();
    expect([r.s.player.x, r.s.player.y]).toEqual(amTopf(w));
    const st = geschichteOf(r.s.packs);
    expect(st).toMatchObject({ kessel: ['beeren'], zonen: ['warmgang'] });
    expect(st.fertig).toBeUndefined();
    expect(soupColor(st.kessel)).not.toBe(soupColor([]));
    // leere Hände: ein leises Blubb, einmal je Annäherung
    const empty = go(w, r.s, { type: 'move', dir: s.player.dir });
    expect(whos(empty.events)).toEqual(['blubb']);
    expect(whos(go(w, empty.s, { type: 'move', dir: s.player.dir }).events)).toEqual([]);
  });

  it('aus jeder Zone etwas, gleich welche Reihenfolge: der große bunte Ring, der Blasebalg zieht, draußen das Andenken', () => {
    const w = world();
    for (const order of [
      ['tee', 'keks', 'gewuerz'],
      ['keks', 'beeren', 'beeren', 'tee'],
    ] as const) {
      let s = amKessel(w);
      const all: GameEvent[] = [];
      for (const z of order) {
        const r = go(w, { ...s, thing: thingOf(z), tick: s.tick + 40 }, { type: 'move', dir: s.player.dir });
        s = r.s;
        all.push(...r.events);
      }
      const st = geschichteOf(s.packs);
      expect(soupReady(st)).toBe(true);
      expect(st.fertig).toBeDefined();
      expect(whos(all).filter((x) => x === 'ring')).toHaveLength(1);
      expect(whos(all)).toContain('blasebalg');
      expect(keepsakes(s.packs)).toEqual(['glutkueche']);
      // danach blubbert er weiter, kein zweiter Ring
      const more = go(w, { ...s, thing: thingOf('beeren') }, { type: 'move', dir: s.player.dir });
      expect(whos(more.events)).toEqual(['kessel']);
    }
  });

  it('nach dem Laden (Takt wieder 0): der Ring steigt nicht noch einmal, alles bleibt fertig', () => {
    const w = world();
    const s = amKessel(w, undefined, {
      kessel: ['beeren', 'keks', 'tee'],
      zonen: ['warmgang', 'backstube', 'speisesaal'],
      album: ['phoenix'],
      gebacken: 1,
      zuletzt: 500,
      fertig: 500,
    });
    const settled = { ...s, tick: 0 };
    glutkuecheSettle(settled);
    expect(geschichteOf(settled.packs)).toMatchObject({ fertig: DONE, zuletzt: DONE });
    const r = go(w, s, ...ticks(RING + 5));
    expect(whos(r.events).filter((x) => x === 'ring')).toEqual([]);
  });

  it('kaputter Spielstand: nichts geschafft, Unbekanntes fällt weg', () => {
    expect(geschichteOf({})).toEqual({ kessel: [], zonen: [], album: [], gebacken: 0 });
    expect(
      geschichteOf({
        glutkueche: { geschichte: { kessel: ['beeren', 'stein', 3], album: ['x', 'lavawal'], gebacken: -2 } },
      }),
    ).toEqual({ kessel: ['beeren'], zonen: [], album: ['lavawal'], gebacken: 0 });
  });
});

describe('Geheimweg: die Durchreiche (#255 X4d)', () => {
  it('genau einer; hineinlaufen: die Klappe schwingt auf; danach hindurch in den warmen Gang, nah an Tür und Bett', () => {
    const w = world();
    expect(durchOf(w)).toHaveLength(1);
    const g = durchOf(w)[0]!;
    const s = at(w, g.from[0]!, g.into);
    const first = go(w, s, { type: 'move', dir: g.into });
    expect(whos(first.events)).toEqual(['durchreiche']);
    const early = go(w, first.s, { type: 'move', dir: g.into });
    expect(zone(w, [early.s.player.x, early.s.player.y])).toBe('kuechenhalle');
    const open = go(w, first.s, ...ticks(SLIDE + 1)).s;
    const through = go(w, open, { type: 'move', dir: g.into });
    expect(through.events.find((e) => e.type === 'inside')).toBeDefined();
    expect([through.s.player.x, through.s.player.y]).toEqual(on(w, 'warmgang', ...DURCHREICHE.to[0]!));
    expect(zone(w, [through.s.player.x, through.s.player.y])).toBe('warmgang');
    const bed = w.homes.glutkueche.bed;
    expect(Math.abs(through.s.player.x - bed[0]) + Math.abs(through.s.player.y - bed[1])).toBeLessThanOrEqual(15);
  });

  it('Bild: die Klappe schwingt nach oben auf, offen warmes Licht dahinter; daneben der Wegweiser (mit `WEGWEISER_LIVE`)', () => {
    const tall = (p: number) =>
      Math.max(
        ...durchreicheParts(p)
          .filter((x) => x[9]?.skin === 'holz')
          .map((x) => x[5]),
      );
    expect(tall(0)).toBeCloseTo(1.38, 5);
    expect(tall(1)).toBeLessThan(0.1);
    expect(durchreicheParts(0).some((x) => x[9]?.halo)).toBe(false);
    expect(durchreicheParts(1).some((x) => x[9]?.halo)).toBe(true);
    const w = world();
    const g = durchOf(w)[0]!;
    const s = at(w, g.from[0]!, g.into);
    const sign = () => geschichteBodies(s, w, AT).filter((b) => b.id === 'innen:wegweiser:durchreiche');
    expect(sign()).toEqual([]);
    tryWegweiser();
    const [b] = sign();
    expect(b).toBeDefined();
    const cell: Point = [Math.floor(b!.x + 0.5), Math.floor(b!.y + 0.5)];
    expect(w.cell(...cell).solid).toBe(false);
    expect(zone(w, cell)).toBe('kuechenhalle');
  });
});

describe('Bild der Geschichte (#255 X4d)', () => {
  it('der Kessel in der Halle: Suppe in der Mischfarbe, Glut nur unter dem Kessel, kein Gold', () => {
    const w = world();
    const s = amKessel(w, undefined, { kessel: ['tee'], zonen: ['speisesaal'], album: [], gebacken: 0 });
    const bodies = geschichteBodies(s, w, AT);
    const k = bodies.find((b) => b.id === 'innen:kessel')!;
    expect(k).toBeDefined();
    expect(k.parts.some((p) => p[6] === soupColor(['tee']))).toBe(true);
    for (const b of bodies)
      for (const p of b.parts) for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
    expect(mixed(['#000000', '#ffffff'])).toBe('#808080');
    expect(kesselParts('#123456', -1).length).toBeLessThan(kesselParts('#123456', 0).length);
  });

  it('nach dem Kochen ein kleiner Ring, am Ende der große bunte; still steht er auf halber Höhe', () => {
    const w = world();
    const s = amKessel(w, undefined, {
      kessel: ['tee'],
      zonen: ['warmgang', 'backstube', 'speisesaal'],
      album: [],
      gebacken: 0,
      zuletzt: 0,
      fertig: 0,
    });
    const ids = (at: RideAt, tick: number) => geschichteBodies({ ...s, tick }, w, at).map((b) => b.id);
    expect(ids(AT, 5)).toEqual(expect.arrayContaining(['innen:ringlein', 'innen:ring']));
    expect(ids(AT, RING + 1)).not.toContain('innen:ring');
    const ring = geschichteBodies({ ...s, tick: 5 }, w, AT).find((b) => b.id === 'innen:ring')!;
    expect(new Set(ring.parts.map((p) => p[6]))).toEqual(new Set(RING_FARBEN));
    expect(
      geschichteBodies({ ...s, tick: 5 }, w, { ...AT, reduced: true }).find((b) => b.id === 'innen:ring')!.key,
    ).toBe('innen:ring:0.50');
  });

  it('die Lampen im Saal leuchten erst, wenn die Suppe fertig ist', () => {
    const w = world();
    const saal = at(w, on(w, 'speisesaal', 17, 19));
    expect(geschichteBodies(saal, w, AT)).toEqual([]);
    const done = at(w, on(w, 'speisesaal', 17, 19), 'n', {
      glutkueche: { geschichte: { kessel: [], zonen: [], album: [], gebacken: 0, fertig: DONE } },
    });
    const lamps = geschichteBodies(done, w, AT);
    expect(lamps).toHaveLength(3);
    for (const b of lamps) expect(b.parts.some((p) => p[9]?.halo)).toBe(true);
  });

  it('auf der Trittplatte glüht der Ofen heller, gleich nach dem Backen liegt der Keks vor dem Glas', () => {
    const w = world();
    const p = [...glutkuecheStory(w).tritt][0]!.split(',').map(Number) as unknown as Point;
    const glow = (still: number) => geschichteBodies({ ...at(w, p), still }, w, AT).map((b) => b.key);
    expect(glow(0)).toEqual([]);
    expect(glow(5)).toEqual(['innen:backen:1:false']);
    expect(glow(BACKEN)).toEqual(['innen:backen:4:false']);
    expect(glow(BACKEN + 2)).toEqual(['innen:backen:4:true']);
  });

  it('draußen keine Körper der Geschichte', () => {
    const w = world();
    const s = at(w, w.homes.lava.bed);
    expect(geschichteBodies(s, w, AT)).toEqual([]);
  });

  it('Album: acht Kekse, gefunden, sobald gebacken; flach; nur in der Glutküche', () => {
    const s = { packs: { glutkueche: { geschichte: { album: ['lavawal'] } } } };
    const finds = glutkuecheFinds(s, 'glutkueche')!;
    expect(finds).toHaveLength(8);
    expect(finds.filter((f) => f.found).map((f) => f.id)).toEqual(['glutkueche:keks-lavawal']);
    expect(glutkuecheFinds(s, 'lava')).toBeUndefined();
    for (const f of KEKS_FORMEN) {
      expect(KEKS_UMRISS[f]).toHaveLength(7);
      const parts = keksParts(f);
      expect(parts.length).toBeGreaterThan(8);
      for (const p of parts) expect(p[5]).toBeLessThanOrEqual(0.03);
    }
  });
});

describe('Oma Glimm und der Blasebalg (#255 X4d)', () => {
  it('Oma Glimm sitzt auf der Ofenbank neben dem Kessel, der Blasebalg in seiner Kammer; beide bleiben an ihrem Platz', () => {
    const w = world();
    const glimm = glutkuecheWesenOf(w).find((b) => b.id === 'glimm')!;
    const balg = glutkuecheWesenOf(w).find((b) => b.id === 'blasebalg')!;
    expect(glimm.cells).toHaveLength(2);
    expect(balg.cells).toHaveLength(2);
    expect(glimm.lane).toBeUndefined();
    for (const p of glimm.cells) expect(w.cell(...p).solid).toBe(true);
    // gleich neben dem Kessel
    const story = glutkuecheStory(w);
    expect(glimm.cells.some((p) => story.kessel.some((k) => Math.abs(k[0] - p[0]) + Math.abs(k[1] - p[1]) === 1))).toBe(
      true,
    );
    const s = amKessel(w);
    const bodies = glutkuecheWesenBodies(s, w, AT).filter((b) => b.id === 'innen:glimm' || b.id === 'innen:blasebalg');
    expect(bodies).toHaveLength(2);
  });

  it('Oma Glimm gähnt, rührt und kichert; still kichert sie; kein Gold, kein Rot', () => {
    expect(glimmPose(undefined, false)).toBe('doest');
    expect(glimmPose(0.1, false)).toBe('gaehnt');
    expect(glimmPose(0.5, false)).toBe('ruehrt');
    expect(glimmPose(0.9, false)).toBe('kichert');
    expect(glimmPose(0.1, true)).toBe('kichert');
    const reach = (pose: Parameters<typeof glimmParts>[0]) =>
      Math.max(
        ...glimmParts(pose, 1)
          .filter((p) => p[9]?.skin === 'holz')
          .map((p) => p[1] + p[4]),
      );
    expect(reach('ruehrt')).toBeGreaterThan(reach('doest'));
    for (const pose of ['doest', 'gaehnt', 'ruehrt', 'kichert'] as const)
      for (const p of glimmParts(pose)) for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
  });

  it('der Blasebalg zieht dreimal in ungleichen Abständen, still halb', () => {
    const gaps = BALG_ZUEGE.slice(1).map((z, i) => z[0] - BALG_ZUEGE[i]![0]);
    expect(new Set(gaps.map((g) => g.toFixed(2))).size).toBe(gaps.length);
    expect(balgOf(undefined, false)).toBe(0);
    expect(balgOf(0.11, false)).toBe(1);
    expect(balgOf(0.26, false)).toBe(0);
    expect(balgOf(0.5, true)).toBe(0.5);
    const top = (sq: number) => Math.max(...balgParts(sq).map((p) => p[2] + p[5]));
    expect(top(1)).toBeLessThan(top(0));
  });
});

describe('Töne der Geschichte (#255 X4d)', () => {
  it('nur als Antwort, leise, kurz; kein „Pling“ (kein hoher Einzelton über C6)', () => {
    const all = {
      ...GESCHICHTE_TOENE,
      glimm: GLUTKUECHE_WESEN_TOENE.glimm,
      blasebalg: GLUTKUECHE_WESEN_TOENE.blasebalg,
    };
    for (const [who, tones] of Object.entries(all)) {
      for (const [hz, len, , gain, , delay] of tones) {
        expect(gain, who).toBeLessThanOrEqual(0.026);
        expect(len + delay, who).toBeLessThanOrEqual(2.6);
        expect(hz, who).toBeLessThanOrEqual(1046.5);
      }
      if (who in GESCHICHTE_TOENE)
        expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })).toEqual(tones);
    }
    expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who: 'fuenkchen', act: 'antwort' })).toBeUndefined();
  });

  it('zehn Minuten in der Halle ohne zu tun: still', () => {
    const w = world();
    const s = at(w, on(w, 'kuechenhalle', 22, 12));
    expect(whos(go(w, s, ...ticks(6000)).events)).toEqual([]);
  });
});
