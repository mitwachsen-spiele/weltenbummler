// Regeln drinnen (#234 P5, neutral in mitwachsen-inside.ts, Plan docs/games/pyramide-innen.md) an der gebauten Pyramide
// in der Wüste (beide Schalter nur hier an): Vierteldrehungen, das Tür-Ereignis hinein und hinaus, Treppen mit kurzem
// Abblenden, der Raus-Knopf aus jedem Zustand, der Neustart in der Bettkammer (Stufe 4) oder im Zeltbett (Stufe 3) und
// die Tiere, die draußen vor der Tür warten.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside, tryLive, withoutInside } from '../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../lib/games/front';
import { turned, insideMove, INSIDE_FADE } from './mitwachsen-inside-rules';
import type { InsideWay } from './mitwachsen-pack-types';
import { rausLater, rausShown } from './mitwachsen-raus-ui';
import type { MoveCmd } from './mitwachsen-rider';
import { steerInside } from './mitwachsen-inside-steer';
import { insideHere, type InsideView3D } from './mitwachsen-view-3d';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { createWorld, standHeight, type World } from './mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from './test-worlds';

const RULES = [SAND_PACK, PYRAMIDE_PACK];
/** Alle sechs Feuerschalen brennen, die Tür ist über Schlaf aufgewacht (#217 Aufgabe 11, #234 P2) */
const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };

beforeEach(() => {
  tryLive('sand');
  tryInside('pyramide');
});
afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

let built: World | undefined;
/** Seed 1 mit Wüste und Pyramide (gebaut mit beiden Schaltern, einmal) */
const world = () => (built ??= createWorld(1, RULES));
const way = (): InsideWay => world().insides!.get('pyramide')!;
const k = ([x, y]: readonly [number, number]) => `${x},${y}`;
const back: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };
const toward = (from: readonly [number, number], to: readonly [number, number]): Dir =>
  (Object.entries(DIRS).find(
    ([, [dx, dy]]) => Math.sign(to[0] - from[0]) === dx && Math.sign(to[1] - from[1]) === dy,
  )?.[0] ?? 'n') as Dir;

/** Wach an Feld `at`, Stufe `age`, Sandtor offen, Tür wach */
function at(p: readonly [number, number], age: 3 | 4 = 4, dir: Dir = 's'): State {
  const s = initialState(world(), { openGates: ['sand'], packs: structuredClone(AWAKE) }, 1, age);
  return { ...s, sleeping: false, wokeAt: -100, player: { x: p[0], y: p[1], dir } };
}

function go(s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, world(), c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const move = (dir: Dir): Cmd => ({ type: 'move', dir });
const inside = (events: readonly GameEvent[]) => events.filter((e) => e.type === 'inside');

/** In der Türnische, ein Feld vor der Tür, mit zwei Tieren der Wüste in der Kette dahinter */
function inNiche(age: 3 | 4 = 4) {
  const { gate, porch } = way();
  const inward = toward(porch[0]!, gate[0]!);
  const niche: [number, number] = [porch[0]![0] + DIRS[inward][0], porch[0]![1] + DIRS[inward][1]];
  const s = at(niche, age, inward);
  const friends = s.animals.filter((a) => a.realm === 'sand' && a.mode === 'wander').slice(0, 2);
  expect(friends).toHaveLength(2);
  friends.forEach((a, i) => {
    Object.assign(a, { mode: 'follow', x: porch[i]![0], y: porch[i]![1] });
    s.followers.push(a.id);
  });
  return { s, inward, friends: friends.map((a) => a.id) };
}

describe('der Weg durch die Tür in der gebauten Welt', () => {
  it('Tür draußen hinter der Nische, Ankunft drinnen hinter der Tür der Halle, Blick hinein', () => {
    const w = world();
    const { gate, porch, inner, landing, inward, outward } = way();
    expect(gate).toHaveLength(2);
    expect(porch).toHaveLength(2);
    expect(inner).toHaveLength(2);
    expect(landing).toHaveLength(2);
    for (const p of gate) expect(w.cell(...p).solid).toBe(true); // die Tür draußen ist fest: Man läuft dagegen
    for (const p of [...porch, ...landing, ...inner]) expect(standHeight(w, ['sand'], ...p)).not.toBeNull();
    for (const p of porch) expect(w.realm(...p)).toBe('sand');
    for (const p of [...inner, ...landing]) expect(w.realm(...p)).toBe('pyramide');
    // von der Ankunft einen Schritt zurück liegt die Tür drinnen: hinein und gleich wieder hinaus geht mit einem Schritt
    landing.forEach((p, i) =>
      expect(k([p[0] + DIRS[back[inward]][0], p[1] + DIRS[back[inward]][1]])).toBe(k(inner[i]!)),
    );
    expect(outward).toBe(back[toward(porch[0]!, gate[0]!)]);
  });

  it('jede Treppe führt an einen freien Absatz der anderen Etage; ein Schritt zurück steht wieder auf der Treppe', () => {
    const w = world();
    const { stairs } = way();
    expect(stairs.size).toBe(8); // S und G, je 2 breit, in je zwei Etagen
    for (const [cell, { to, dir }] of stairs) {
      expect(stairs.has(k(to)), cell).toBe(false);
      expect(w.realm(...to)).toBe('pyramide');
      expect(standHeight(w, [], ...to)).not.toBeNull();
      const behind = k([to[0] + DIRS[back[dir]][0], to[1] + DIRS[back[dir]][1]]);
      expect(stairs.has(behind), cell).toBe(true); // nach vorn geht es von der Treppe weg
    }
  });
});

describe('Tür-Ereignis hinein und hinaus (P5)', () => {
  it('bei wacher Tür hinein: Abblenden, drinnen an der Ankunft, Blick hinein; die Tiere warten draußen', () => {
    const { s, inward, friends } = inNiche();
    const before = structuredClone(s.packs);
    const r = go(s, move(inward));
    const { landing, gate, porch } = way();
    expect([r.s.player.x, r.s.player.y]).toEqual(landing[0]);
    expect(r.s.player.dir).toBe(way().inward);
    expect(world().realm(r.s.player.x, r.s.player.y)).toBe('pyramide');
    expect(inside(r.events)).toEqual([{ type: 'inside', what: 'in', region: 'pyramide', fade: INSIDE_FADE.in }]);
    expect(r.s.followers).toEqual([]);
    expect(r.events.filter((e) => e.type === 'wait').map((e) => (e as { id: string }).id)).toEqual(friends);
    for (const id of friends) {
      const a = r.s.animals.find((t) => t.id === id)!;
      expect(a.mode).toBe('wait');
      expect(world().realm(a.x, a.y)).toBe('sand'); // draußen, auf Feldern der Wüste
      expect(standHeight(world(), ['sand'], a.x, a.y)).not.toBeNull();
      // nicht im Weg: weg von Tür und Platz davor, und nahe der Tür
      for (const p of [...gate, ...porch])
        expect(Math.max(Math.abs(a.x - p[0]), Math.abs(a.y - p[1]))).toBeGreaterThan(1);
      expect(Math.max(Math.abs(a.x - porch[0]![0]), Math.abs(a.y - porch[0]![1]))).toBeLessThanOrEqual(6);
    }
    // hineingehen ändert keinen Spielstand, außer dass der Ort seit #255 K2 als betreten gilt (die Tür-Kette)
    expect(r.s.packs).toEqual({ ...before, innen: { ...(before.innen as object), betreten: ['pyramide'] } });
  });

  it('zu Fuß durch die Tür drinnen hinaus: vor der Tür, Blick hinaus, die Wartenden reihen sich wieder ein', () => {
    const { s, inward, friends } = inNiche();
    const inn = go(s, move(inward)).s;
    const r = go(inn, move(back[way().inward]));
    expect([r.s.player.x, r.s.player.y]).toEqual(way().porch[0]);
    expect(r.s.player.dir).toBe(way().outward);
    expect(inside(r.events)).toEqual([{ type: 'inside', what: 'out', region: 'pyramide', fade: INSIDE_FADE.out }]);
    expect(r.events.filter((e) => e.type === 'rejoin')).toHaveLength(2);
    expect(r.s.followers).toEqual(friends);
    // der nächste Schritt hinaus geht ganz normal, die Kette folgt
    const out = go(r.s, move(way().outward));
    expect(out.events.some((e) => e.type === 'step')).toBe(true);
  });

  it('ein Gast aus einer anderen Gegend (Lichtung, kam per Portal mit) wartet auch abseits und kommt wieder mit', () => {
    const { s, inward, friends } = inNiche();
    const { gate, porch } = way();
    const guest = s.animals.find((a) => a.realm === 'lichtung' && a.mode === 'wander')!;
    expect(guest).toBeDefined();
    // er steht direkt vor der Tür in der Kette (dort, wo `landed` die Folgenden nach einer Reise hinstellt)
    Object.assign(guest, {
      mode: 'follow',
      x: porch[1]![0] + DIRS[back[inward]][0],
      y: porch[1]![1] + DIRS[back[inward]][1],
    });
    s.followers.push(guest.id);
    for (const leave of [move(back[way().inward]), { type: 'raus' } as Cmd]) {
      const inn = go(s, move(inward)).s;
      const g = inn.animals.find((a) => a.id === guest.id)!;
      expect(g.mode).toBe('wait');
      expect(world().realm(g.x, g.y)).toBe('sand'); // draußen, auf einem freien Feld der Wüste
      for (const p of [...gate, ...porch])
        expect(Math.max(Math.abs(g.x - p[0]), Math.abs(g.y - p[1])), k(p)).toBeGreaterThan(1);
      const out = go(inn, leave);
      expect(out.s.followers).toHaveLength(3);
      expect(new Set(out.s.followers)).toEqual(new Set([...friends, guest.id]));
      const h = out.s.animals.find((a) => a.id === guest.id)!;
      expect(h.mode).toBe('follow');
      expect(h.door).toBeUndefined();
    }
  });

  it('bei Stufe 3 schläft die Tür: Kein Hineingehen, die Tür antwortet wie bisher', () => {
    const { s, inward } = inNiche(3);
    const r = go(s, move(inward));
    expect(inside(r.events)).toEqual([]);
    expect(world().realm(r.s.player.x, r.s.player.y)).toBe('sand');
    expect(r.s.followers).toHaveLength(2);
  });

  it('ohne die sechs Feuerschalen (Sturm) oder ohne aufgewachte Tür auch nicht', () => {
    for (const packs of [{ innen: { wach: ['pyramide'] } }, { sand: { fackeln: [0, 1, 2, 3, 4, 5] } }]) {
      const { s, inward } = inNiche();
      const r = go({ ...s, packs }, move(inward));
      expect(inside(r.events)).toEqual([]);
      expect(world().realm(r.s.player.x, r.s.player.y)).toBe('sand');
    }
  });

  it('ohne den Schalter der Pyramide gibt es keinen Innenraum: Die Tür bleibt Kulisse, auch mit ihrem Paket', () => {
    tryInside('pyramide', false);
    // seit P11 ist die Pyramide an: zum Vergleich hält `withoutInside` ihren Schalter zurück
    withoutInside('pyramide', () => {
      const w = createWorld(1, RULES);
      expect(w.insides?.size).toBe(0);
      const s = initialState(w, { openGates: ['sand'], packs: AWAKE }, 1, 4);
      const r = step({ ...s, sleeping: false, wokeAt: -100 }, w, { type: 'raus' }, undefined, undefined, RULES);
      expect(r.events).toEqual([]);
      expect(rausShown(w, r.state)).toBe(false);
    });
  });
});

describe('Treppen mit kurzem Abblenden (P5)', () => {
  it('auf die Treppe: in die andere Etage an den Absatz, Blick weg von der Treppe; zurück dieselbe Treppe', () => {
    const { stairs } = way();
    const [, first] = [...stairs][0]!;
    const s = at(first.to, 4, first.dir);
    const up = go(s, move(back[first.dir]));
    expect(inside(up.events)).toEqual([{ type: 'inside', what: 'stair', region: 'pyramide', fade: INSIDE_FADE.stair }]);
    const there: [number, number] = [up.s.player.x, up.s.player.y];
    expect(k(there)).not.toBe(k(first.to));
    expect([...stairs.values()].some((v) => k(v.to) === k(there) && v.dir === up.s.player.dir)).toBe(true);
    const down = go(up.s, move(back[up.s.player.dir]));
    expect([down.s.player.x, down.s.player.y]).toEqual(first.to);
    expect(down.s.player.dir).toBe(first.dir);
  });

  it('von der Halle über den Irrgarten in die Grabkammer und zurück: vier Treppen, keine Tür', () => {
    const { landing, inward, stairs } = way();
    let s = at(landing[0]!, 4, inward);
    // die Treppe der Halle liegt geradeaus hinter der Tür: nach Norden der Etage bis zur Treppe
    const seen: string[] = [];
    for (let i = 0; i < 60 && seen.length < 2; i++) {
      const r = go(s, move(s.player.dir));
      s = r.s;
      if (inside(r.events).length) seen.push(k([s.player.x, s.player.y]));
    }
    expect(seen).toHaveLength(2); // Halle → Irrgarten → Grabkammer: geradeaus durch den Mittelgang
    expect([...stairs.values()].map((v) => k(v.to))).toEqual(expect.arrayContaining(seen));
  });
});

describe('wer drinnen folgt (heute niemand, später Wesen), kommt mit', () => {
  it('über die Treppe und durch den Raus-Knopf: neben der Figur, in ihrer Gegend', () => {
    const [, stair] = [...way().stairs][0]!;
    const s = at(stair.to, 4, stair.dir);
    const a = s.animals.find((t) => t.realm === 'sand')!;
    a.mode = 'follow';
    [a.x, a.y] = world().spotsOf('pyramide')[0]!;
    s.followers.push(a.id);
    const up = go(s, move(back[stair.dir]));
    const b = up.s.animals.find((t) => t.id === a.id)!;
    expect(Math.max(Math.abs(b.x - up.s.player.x), Math.abs(b.y - up.s.player.y))).toBeLessThanOrEqual(2);
    expect(world().realm(b.x, b.y)).toBe('pyramide');
    const out = go(up.s, { type: 'raus' });
    const c = out.s.animals.find((t) => t.id === a.id)!;
    expect(world().realm(c.x, c.y)).toBe('sand');
    expect(out.s.followers).toContain(a.id);
  });
});

describe('Raus-Knopf aus jedem Zustand (P5)', () => {
  const spots = () =>
    world()
      .spotsOf('pyramide')
      .filter((_, i) => i % 97 === 0);

  it('von überall drinnen ein Befehl: draußen vor der Tür, Blick hinaus, warm abgeblendet', () => {
    expect(spots().length).toBeGreaterThan(8); // über alle drei Etagen verteilt
    for (const p of spots()) {
      const r = go(at(p), { type: 'raus' });
      expect([r.s.player.x, r.s.player.y], k(p)).toEqual(way().porch[0]);
      expect(r.s.player.dir).toBe(way().outward);
      expect(inside(r.events)).toEqual([{ type: 'inside', what: 'raus', region: 'pyramide', fade: INSIDE_FADE.raus }]);
      expect(rausShown(world(), r.s)).toBe(false);
    }
  });

  it('auch gleich nach einer Treppe, beim Drehen, abends mit der Bett-Blase und mit Wartenden draußen', () => {
    const { s, inward, friends } = inNiche();
    const inn = go(s, move(inward)).s;
    const [, stair] = [...way().stairs][0]!;
    const states = [
      inn,
      go(at(stair.to, 4, stair.dir), move(back[stair.dir])).s, // eben über die Treppe gekommen
      go(inn, insideMove(inn.player.dir, 'rechts')).s, // mitten in einer Drehung (die Regeln drehen sofort)
      { ...inn, late: true }, // spät: Die Bett-Blase ist offen, Raus heißt trotzdem raus, nicht ins Bett
    ];
    for (const st of states) {
      expect(rausShown(world(), st)).toBe(true);
      const r = go(st, { type: 'raus' });
      expect(world().realm(r.s.player.x, r.s.player.y)).toBe('sand');
      expect(r.s.sleeping).toBe(false);
      expect(r.s.packs).toEqual(st.packs); // was drinnen geschafft ist, bleibt
    }
    const r = go(inn, { type: 'raus' });
    expect(r.s.followers).toEqual(friends); // die Wartenden kommen wieder mit
  });

  it('während eine Welt öffnet: Der Druck wird gemerkt und gilt einmal, sobald sie steht (kein zweites Tippen)', () => {
    const later = rausLater();
    let outs = 0;
    const go = () => outs++;
    later.press(false, go); // die alte Welt ruht noch
    expect(outs).toBe(0);
    later.stand(go); // die Welt steht
    expect(outs).toBe(1);
    later.stand(go); // nur einmal
    expect(outs).toBe(1);
    later.press(true, go); // steht die Welt, gleich
    expect(outs).toBe(2);
  });

  it('draußen und im Schlaf tut er nichts (im Bett der Bettkammer gibt es keinen Knopf)', () => {
    const outside = at(way().porch[1]!);
    expect(rausShown(world(), outside)).toBe(false);
    expect(go(outside, { type: 'raus' }).events).toEqual([]);
    const bed = world().homes.pyramide.bed;
    const asleep = {
      ...at(world().homes.pyramide.wake[0]!),
      sleeping: true,
      player: { x: bed[0], y: bed[1], dir: 's' as Dir },
    };
    expect(rausShown(world(), asleep)).toBe(false);
    const r = go(asleep, { type: 'raus' });
    expect(r.events).toEqual([]);
    expect(r.s.sleeping).toBe(true); // weckt nicht
  });
});

describe('Drehen ist kein Schritt (P5)', () => {
  it('eine Vierteldrehung dreht nur die Figur: kein Schritt, die Kette rückt nicht, kein Takt vergeht', () => {
    const { s, inward } = inNiche();
    const inn = go(s, move(inward)).s;
    for (const key of ['links', 'rechts', 'um'] as const) {
      const r = go(inn, insideMove(inn.player.dir, key));
      expect([r.s.player.x, r.s.player.y]).toEqual([inn.player.x, inn.player.y]);
      expect(r.s.player.dir).toBe(turned(inn.player.dir, { links: -1, rechts: 1, um: 2 }[key]));
      expect(r.events.filter((e) => e.type === 'step' || e.type === 'bump')).toEqual([]);
      expect(r.s.tick).toBe(inn.tick);
      expect(r.s.animals).toEqual(inn.animals);
    }
    // „vor“ geht danach in die neue Richtung
    const turnedRight = go(inn, insideMove(inn.player.dir, 'um')).s;
    const r = go(turnedRight, insideMove(turnedRight.player.dir, 'vor'));
    expect(inside(r.events)).toEqual([{ type: 'inside', what: 'out', region: 'pyramide', fade: INSIDE_FADE.out }]);
  });
});

describe('Neustart (P5): Bettkammer bei Stufe 4, Zeltbett bei Stufe 3', () => {
  it('wer drinnen war, wacht bei Stufe 4 in der Bettkammer auf, bei Stufe 3 im Zeltbett, bei zu Sandtor auf der Lichtung', () => {
    const w = world();
    const position = [...way().landing[0]!] as [number, number];
    const bedOf = (s: State) => [s.player.x, s.player.y];
    expect(bedOf(initialState(w, { openGates: ['sand'], position }, 1, 4))).toEqual(w.homes.pyramide.bed);
    expect(bedOf(initialState(w, { openGates: ['sand'], position }, 1, 3))).toEqual(w.homes.sand.bed);
    expect(bedOf(initialState(w, { openGates: ['sand'], position }))).toEqual(w.homes.sand.bed); // ohne Stufe gilt 3
    expect(bedOf(initialState(w, { openGates: [], position }, 1, 4))).toEqual(w.homes.lichtung.bed);
    expect(initialState(w, { openGates: ['sand'], position }, 1, 4).age).toBe(4);
  });

  it('ohne den Schalter der Pyramide (Paket da oder nicht) wacht, wer drinnen war, im Zeltbett auf', () => {
    const position = [...way().landing[0]!] as [number, number]; // mit beiden Schaltern gemerkt
    tryInside('pyramide', false);
    // seit P11 ist die Pyramide an: zum Vergleich hält `withoutInside` ihren Schalter zurück
    withoutInside('pyramide', () => {
      for (const packs of [[SAND_PACK], RULES]) {
        const w = createWorld(1, packs);
        for (const age of [3, 4] as const)
          expect(initialState(w, { openGates: ['sand'], position }, 1, age).player).toMatchObject({
            x: w.homes.sand.bed[0],
            y: w.homes.sand.bed[1],
          });
      }
    });
  });

  it('mit dem Schalter (seit P11 an), aber ohne das Paket (Stufe 3 holt es nie): wer drinnen war, wacht im Zeltbett auf', () => {
    const position = [...way().landing[0]!] as [number, number];
    tryInside('pyramide', false); // nur der echte Schalter `PYRAMIDE_LIVE`, kein Blick hinein
    const w = createWorld(1, [SAND_PACK]);
    expect(w.worlds).not.toContain('pyramide');
    for (const age of [3, 4] as const)
      expect(initialState(w, { openGates: ['sand'], position }, 1, age).player).toMatchObject({
        x: w.homes.sand.bed[0],
        y: w.homes.sand.bed[1],
      });
  });

  it('wer draußen in der Wüste war, wacht im Zeltbett auf, gleich welche Stufe', () => {
    const w = world();
    const position = [...way().porch[0]!] as [number, number];
    for (const age of [3, 4] as const)
      expect(initialState(w, { openGates: ['sand'], position }, 1, age).player).toMatchObject({
        x: w.homes.sand.bed[0],
        y: w.homes.sand.bed[1],
      });
  });

  it('in der Bettkammer einschlafen und am Morgen dort aufwachen; danach ist der Raus-Knopf wieder da', () => {
    const w = world();
    const bed = w.homes.pyramide.bed;
    const from = w.homes.pyramide.wake[0]!;
    const asleep = go(at(from, 4, toward(from, bed)), move(toward(from, bed))).s;
    expect(asleep.sleeping).toBe(true);
    let s = asleep;
    for (let i = 0; i < SLEEP_LOCK; i++) s = go(s, { type: 'tick' }).s;
    const awake = go(s, move('s')).s;
    expect(awake.sleeping).toBe(false);
    expect(w.realm(awake.player.x, awake.player.y)).toBe('pyramide');
    expect(rausShown(w, awake)).toBe(true);
  });
});

// Pfeile drinnen über die Schulter (#234 P6) gelten nach dem Zustand, nicht nach dem zuletzt gezeichneten Bild
// (`insideHere`): Gleich nach „raus“ geht ein Pfeil draußen einen Schritt wie draußen, statt die Figur nur zu drehen; gleich
// nach dem Eintreten dreht „rechts“ schon auf der Stelle. Schlafend, bei reduzierter Bewegung oder „Kamera bewegen: aus“
// bleiben die Pfeile wie draußen.
describe('Pfeile drinnen nach dem Zustand (P6)', () => {
  const own: InsideView3D = {
    realm: 'pyramide',
    draw: () => true,
    steer: (c, s) => steerInside(c, s.player.dir, false),
  };
  const views = { inside: (r: string) => (r === 'pyramide' ? own : undefined) };
  const steer = (s: State, c: MoveCmd, allowed = true) => {
    const v = insideHere(views, world(), s, allowed);
    return v ? v.steer(c, s) : c;
  };
  const arrow = (dir: Dir): MoveCmd => ({ type: 'move', dir, fresh: true });

  it('raus, gleich danach ein Pfeil: draußen ein Schritt in diese Richtung, keine Drehung', () => {
    const out = go(at(world().spotsOf('pyramide')[0]!), { type: 'raus' }).s;
    expect(world().realm(out.player.x, out.player.y)).not.toBe('pyramide');
    // ein Pfeil, der drinnen nur drehen würde (nicht „vor“), und draußen ist dort Platz
    const stepped = (['e', 's', 'w'] as const)
      .map((d) => ({ d, r: go(out, steer(out, arrow(d))!).s }))
      .filter(({ r }) => r.player.x !== out.player.x || r.player.y !== out.player.y);
    expect(stepped.length).toBeGreaterThan(0);
    for (const { d, r } of stepped) {
      expect(steer(out, arrow(d))).toEqual(arrow(d));
      expect([r.player.x - out.player.x, r.player.y - out.player.y]).toEqual(DIRS[d]);
    }
  });

  it('gleich nach dem Eintreten: rechts dreht auf der Stelle, hoch geht vor; schlafend oder ohne eigene Ansicht wie draußen', () => {
    const [x, y] = way().landing[0]!;
    const inn = at([x, y], 4, way().inward);
    expect(steer(inn, arrow('e'))).toEqual({ type: 'move', dir: turned(way().inward, 1), turn: true, fresh: true });
    expect(steer(inn, arrow('n'))).toEqual({ type: 'move', dir: way().inward, fresh: true });
    expect(steer({ ...inn, sleeping: true }, arrow('e'))).toEqual(arrow('e'));
    expect(steer(inn, arrow('e'), false)).toEqual(arrow('e'));
  });
});
