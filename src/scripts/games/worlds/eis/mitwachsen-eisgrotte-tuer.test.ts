// Die Tür zur Eisgrotte im Tal der Eis-Welt (#255 X3b): der Spalt im Fuß des Eisfalls und das Eisbärkind im Bild,
// schlafend und wach, der weiße Wach-Stern; ohne Schalter nichts. Lage und Felder je Seed prüft
// mitwachsen-eisgrotte-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside, withoutTueren } from '../../../../data/games/mitwachsen-live';
import { KESSEL_COLORS } from '../../../../data/games/worlds/eis/mitwachsen-kessel';
import type { Cell } from '../../mitwachsen-cell';
import { STERN_COLORS } from '../../mitwachsen-inside-stern';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { EISGROTTE_PACK, EIS_PACK } from '../../test-worlds';
import { SPALT, isFall, placeSpalt, spaltAt } from './mitwachsen-eisgrotte-tuer';
import {
  BAER_WAVE,
  EISTOR,
  SPALT_BLOCK,
  SPALT_COLORS,
  andenkenParts,
  baerParts,
  spaltBodies,
  spaltOf,
  spaltParts,
} from './mitwachsen-eisgrotte-tuer-look';
import { isTor, torLage } from '../../mitwachsen-inside-tor';

afterEach(() => tryInside('eisgrotte', false));

const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
let on: World | undefined;
const world = () => {
  tryInside('eisgrotte');
  return (on ??= createWorld(1, [EIS_PACK, EISGROTTE_PACK]));
};
const state = (w: World, wach: boolean, age: 3 | 4 = 4): State =>
  initialState(w, { openGates: ['eis'], packs: wach ? { innen: { wach: ['eisgrotte'] } } : {} }, 1, age);
const colors = (parts: readonly (readonly unknown[])[]) => new Set(parts.flatMap((p) => [p[6], p[7]]));

const FALL: Cell = { h: 6, ground: 'ice', deco: 'rock', region: 'border', solid: true, color: KESSEL_COLORS.fall };
const ICE: Cell = { h: 1, ground: 'ice', deco: null, region: 'eis', solid: false };

describe('wo der Spalt liegt (`spaltAt`, rein)', () => {
  it('gerade hinter dem Portal, die Mitte und rechts daneben, in der vorderen Reihe des Falls; davor das Becken', () => {
    // Blick nach Norden (das Bett im Süden), der Fall beginnt in der Mitte 8 Felder, rechts daneben 9 Felder hinter dem Portal
    const cells = new Map<string, Cell>();
    for (let y = -20; y <= 0; y++) for (let x = -3; x <= 3; x++) cells.set(`${x},${y}`, ICE);
    for (let y = -20; y <= -8; y++) cells.set(`0,${y}`, FALL);
    for (let y = -20; y <= -9; y++) cells.set(`1,${y}`, FALL);
    const s = spaltAt([0, 0], [0, 50], (x, y) => cells.get(`${x},${y}`));
    expect(s).toEqual({
      gate: [
        [0, -8],
        [1, -8],
      ],
      porch: [
        [0, -7],
        [1, -7],
      ],
      inward: 'n',
    });
    // nach Osten gedreht (das Bett im Westen): rechts vom Blick ist Süden
    const east = spaltAt([0, 0], [-50, 0], (x) => (x >= 5 ? FALL : ICE));
    expect(east?.gate).toEqual([
      [5, 0],
      [5, 1],
    ]);
    expect(east?.inward).toBe('e');
    // ohne Fall in Reichweite kein Spalt
    expect(spaltAt([0, 0], [0, 50], () => ICE)).toBeUndefined();
    expect(SPALT.across).toEqual([0, 1]);
  });

  it('wie vor #327 (`withoutTueren`) ohne Schalter: keine Tür gemeldet, kein Feld geändert, nichts im Bild', () => {
    withoutTueren(() => {
      const map = new Map<string, Cell>([['0,-8', FALL]]);
      expect(placeSpalt([0, 0], [0, 50], map)).toBeUndefined();
      expect(map.get('0,-8')).toBe(FALL);
      const w = createWorld(1, [EIS_PACK]);
      expect(spaltBodies(state(w, true), w, AT)).toEqual([]);
    });
  });

  it('seit #327 ohne Schalter (Vater, 28.12.2026): der Spalt steht, schlafend, auch mit `wach` im Spielstand', () => {
    const w = createWorld(1, [EIS_PACK]);
    expect(w.insides?.get('eisgrotte')).toBeUndefined();
    expect(spaltBodies(state(w, true), w, AT).map((b) => b.id)).toEqual(['eis:spalt', 'eis:eisbaerkind']);
  });

  it('mit Schalter: die zwei Felder werden fest und niedrig in der Farbe des Falls, sie bleiben als Fall erkennbar', () => {
    tryInside('eisgrotte');
    const cells = new Map<string, Cell>();
    for (let y = -20; y <= 0; y++) for (let x = -3; x <= 3; x++) cells.set(`${x},${y}`, y <= -8 ? FALL : ICE);
    const door = placeSpalt([0, 0], [0, 50], cells)!;
    expect(door.gate).toEqual([
      [0, -8],
      [1, -8],
    ]);
    expect(cells.get('0,-8')).toMatchObject({ h: 1, solid: true, region: 'eis' });
    expect(isFall(cells.get('0,-8'))).toBe(true);
    // ein zweites Mal gelegt: dieselbe Stelle (der Bau legt ihn zum Schluss noch einmal)
    expect(placeSpalt([0, 0], [0, 50], cells)?.gate).toEqual(door.gate);
  });
});

describe('Spalt im Bild (#255 X3b)', () => {
  it('schlafend: der Block mit dem Spalt unter Raureif, das Eisbärkind liegt davor mit geschlossenen Augen, kein Stern', () => {
    const w = world();
    const bodies = spaltBodies(state(w, false), w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['eis:spalt', 'eis:eisbaerkind']);
    const block = bodies[0]!;
    expect(colors(block.parts).has(SPALT_COLORS.frost)).toBe(true);
    expect(colors(block.parts).has(SPALT_COLORS.crack[0])).toBe(true);
    expect(colors(block.parts).has(SPALT_COLORS.crackCore)).toBe(false);
    // seit #355 ist der Block das große Eistor (`isTor`, in Feldern der Karte), es steht über dem Spalt und schaut
    // zum Becken: die Öffnung liegt vorn auf der Reihe der Tür (mitwachsen-tore-gross.test.ts)
    expect(isTor(block)).toBe(true);
    const s = spaltOf(w)!;
    const l = torLage(s.gate, s.inward, block.z);
    expect(l.out).toBe({ n: 's', s: 'n', e: 'w', w: 'e' }[s.inward]);
    expect([block.x, block.y]).toEqual([Math.round(l.mid[0]), Math.round(l.mid[1])]);
    expect(Math.max(...bodies[1]!.parts.map((p) => p[2] + p[5]))).toBeLessThan(0.35); // eingerollt, flach
  });

  it('wach (Stufe 4, über Schlaf): Der Spalt schimmert türkis, das Eisbärkind sitzt und winkt, darüber der weiße Stern', () => {
    const w = world();
    const bodies = spaltBodies(state(w, true), w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['eis:spalt', 'eis:eisbaerkind', 'eis:stern']);
    expect(colors(bodies[0]!.parts).has(SPALT_COLORS.crackCore)).toBe(true);
    expect(colors(bodies[0]!.parts).has(SPALT_COLORS.frost)).toBe(false);
    expect(colors(bodies[2]!.parts).has(STERN_COLORS.arm)).toBe(true);
    // es winkt langsam: zwei Bilder, je `BAER_WAVE` ms; still: die Tatze bleibt oben
    const k0 = spaltBodies(state(w, true), w, { ...AT, now: 0 })[1]!.key;
    const k1 = spaltBodies(state(w, true), w, { ...AT, now: BAER_WAVE })[1]!.key;
    expect(k0).not.toBe(k1);
    const calm = spaltBodies(state(w, true), w, { ...AT, now: BAER_WAVE, reduced: true })[1]!.key;
    expect(calm).toBe(spaltBodies(state(w, true), w, { ...AT, now: 0, reduced: true })[1]!.key);
    expect(BAER_WAVE).toBeGreaterThanOrEqual(800);
    // Stufe heruntergestellt: Der Spalt schläft wieder
    expect(spaltBodies(state(w, true, 3), w, AT).map((b) => b.id)).not.toContain('eis:stern');
  });

  it('eigene Farben, kein Gold, kein Rot; der Block bleibt unter dem Fall (5 über dem Boden), der Spalt in ihm', () => {
    const all = [
      ...spaltParts(true),
      ...spaltParts(false),
      ...baerParts(true, 0),
      ...baerParts(true, 2),
      ...baerParts(false),
    ];
    for (const c of colors(all)) {
      if (typeof c !== 'string') continue;
      expect(c).not.toBe(ACTION_GOLD);
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(g!, b!), c).toBeLessThan(60);
    }
    expect(Math.max(...spaltParts(false).map((p) => p[2] + p[5]))).toBeLessThanOrEqual(SPALT_BLOCK.h + 1e-9);
    expect(SPALT_BLOCK.h).toBeLessThan(5);
    expect(SPALT_BLOCK.crack.h).toBeLessThan(SPALT_BLOCK.h);
    // die Tatze hebt sich
    const top = (paw: 0 | 1 | 2) => Math.max(...baerParts(true, paw).map((p) => p[2] + p[5]));
    expect(top(2)).toBeGreaterThan(top(0));
  });
});

describe('Das Andenken der Eisgrotte (#255 X3d)', () => {
  it('der Eisfall schimmert türkis, sobald die Geschichte drinnen erzählt ist, für immer; kein Feld ändert sich', () => {
    const w = world();
    const gate = spaltOf(w)!.gate.map((p) => ({ ...w.cell(...p) }));
    const plain = state(w, true);
    const kept: State = {
      ...plain,
      packs: { ...plain.packs, innen: { wach: ['eisgrotte'], andenken: ['eisgrotte'] } },
    };
    const ids = (s: State) => spaltBodies(s, w, AT).map((b) => b.id);
    expect(ids(plain)).not.toContain('eis:andenken');
    expect(ids(kept)).toContain('eis:andenken');
    expect(ids(kept)).toHaveLength(ids(plain).length + 1);
    // auch mit schlafendem Spalt (nur das Andenken ist neu)
    const asleep: State = { ...state(w, false), packs: { innen: { andenken: ['eisgrotte'] } } };
    expect(ids(asleep)).toContain('eis:andenken');
    const parts = andenkenParts();
    expect(colors(parts)).toContain(SPALT_COLORS.keepsake);
    // seit #355 vorn am großen Eistor (nicht mehr im Fall hinter dem kleinen Block): auf seiner Vorderseite, über der
    // Öffnung und links und rechts in den Säulen, unter seiner Spitze
    for (const p of parts) expect(p[0]).toBeGreaterThan(0.4); // vorn an der Reihe der Tür
    expect(parts.some((p) => p[1] < -1)).toBe(true);
    expect(parts.some((p) => p[1] > 1)).toBe(true);
    expect(parts.some((p) => p[2] >= SPALT_BLOCK.h)).toBe(true);
    for (const p of parts) expect(p[2] + p[5]).toBeLessThan(EISTOR.hoch);
    for (const c of [SPALT_COLORS.keepsake, SPALT_COLORS.keepsakeGlint]) expect(c).not.toBe(ACTION_GOLD);
    expect(spaltOf(w)!.gate.map((p) => ({ ...w.cell(...p) }))).toEqual(gate);
    // ohne Schalter kein Andenken; der Spalt steht seit #327 trotzdem, schlafend (Vater, 28.12.2026)
    tryInside('eisgrotte', false);
    expect(spaltBodies(kept, w, AT).map((b) => b.id)).toEqual(['eis:spalt', 'eis:eisbaerkind']);
  });
});
