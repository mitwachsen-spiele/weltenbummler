// Große Tore (#355, Vater 31.12.2026): Jeder Eingang eines Geheimorts ist ein großes Wahrzeichen wie die Pyramide, von
// weit zu sehen, im Stil seiner Welt. Geprüft je Tür über mehrere Seeds, ohne Schalter (wie das Kind es sieht: alle Türen
// verschlossen, #330): groß genug, unten nur auf Feldern, die niemand betritt (kein Weg, keine Fahrt, kein Tierplatz),
// nichts auf der Reihe davor oder dem Vorfeld, kein Gold an der schlafenden Tür, 2D und 3D dieselbe Form, die Figur
// dahinter scheint durch. Die Felder der Welt ändert das Tor nicht (Abdrücke in den *-live.test.ts bleiben gleich).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Große Tore (#355)“), Regel in docs/games/geheimorte.md
import { describe, expect, it } from 'vitest';
import type { Part } from '../../lib/games/front';
import type { RideAt, RideBody } from './mitwachsen-ride-view';
import { initialState, type State } from './mitwachsen-state';
import { createWorld, type World } from './mitwachsen-world';
import type { GateTheme, RegionId } from '../../data/games/mitwachsen';
import { TOR, isTor, walkOf } from './mitwachsen-inside-tor';
import {
  EISGROTTE_PACK,
  EIS_PACK,
  GLUTKUECHE_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  LICHTERNETZ_PACK,
  PILZE_PACK,
  WALD_PACK,
  BIBERBAU_PACK,
  WOLKENSCHLOSS_PACK,
  WOLKEN_PACK,
} from './test-worlds';
import { spaltBodies } from './worlds/eis/mitwachsen-eisgrotte-tuer-look';
import { tuerBodies } from './worlds/hoehle/mitwachsen-garten-tuer-look';
import { ofenklappeBodies } from './worlds/lava/mitwachsen-glutkueche-tuer-look';
import { hutklappeBodies } from './worlds/pilze/mitwachsen-lichternetz-tuer-look';
import { eingangBodies } from './worlds/wald/mitwachsen-biberbau-tuer-look';
import { aufzugBodies } from './worlds/wolken/mitwachsen-wolkenschloss-tuer-look';

/** Gold ist Aktion: an einer verschlossenen Tür nie (Farben der Aktion im Spiel) */
const GOLDS = ['#f0a531', '#ffd45a', '#b46a0c', '#ffd47e'];

type Tuer = {
  readonly id: RegionId;
  readonly realm: RegionId;
  readonly packs: Parameters<typeof createWorld>[1];
  readonly gates: readonly GateTheme[];
  readonly bodies: (s: State, w: World, at: RideAt) => RideBody[];
};

const TUEREN: readonly Tuer[] = [
  { id: 'garten', realm: 'hoehle', packs: [HOEHLE_PACK], gates: ['hoehle'], bodies: tuerBodies },
  { id: 'eisgrotte', realm: 'eis', packs: [EIS_PACK, EISGROTTE_PACK], gates: ['eis'], bodies: spaltBodies },
  {
    id: 'glutkueche',
    realm: 'lava',
    packs: [LAVA_PACK, GLUTKUECHE_PACK],
    gates: ['eis', 'wolken', 'lava'],
    bodies: ofenklappeBodies,
  },
  {
    id: 'wolkenschloss',
    realm: 'wolken',
    packs: [WOLKEN_PACK, WOLKENSCHLOSS_PACK],
    gates: ['eis', 'wolken'],
    bodies: aufzugBodies,
  },
  { id: 'biberbau', realm: 'wald', packs: [WALD_PACK, BIBERBAU_PACK], gates: ['wald'], bodies: eingangBodies },
  {
    id: 'lichternetz',
    realm: 'pilze',
    packs: [PILZE_PACK, LICHTERNETZ_PACK],
    gates: ['pilze'],
    bodies: hutklappeBodies,
  },
];
const SEEDS = [1, 7, 42, 2026, 11];
/** So weit dürfen Simse und Kanten über Kopfhöhe über die Reihe der Tür hinausragen (Felder) */
const LIP = 0.2;
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const PLAN: RideAt = { ...AT, plan: true };

/** Die Felder, die ein Teil eines Körpers bedeckt (Mitte eines Felds = ganze Zahl, wie die Körper liegen) */
function cellsOf(b: RideBody, p: Part): [number, number][] {
  const [x0, y0] = [b.x + p[0], b.y + p[1]];
  const [x1, y1] = [x0 + p[3], y0 + p[4]];
  const out: [number, number][] = [];
  for (let x = Math.round(x0 + 1e-6); x - 0.5 < x1 - 1e-6; x++)
    for (let y = Math.round(y0 + 1e-6); y - 0.5 < y1 - 1e-6; y++) out.push([x, y]);
  return out;
}
const volume = (bodies: readonly RideBody[]) =>
  bodies.reduce((v, b) => v + b.parts.reduce((s, p) => s + p[3] * p[4] * p[5], 0), 0);

describe.each(TUEREN)('Große Tore (#355): $id', (t) => {
  it.each(SEEDS)('Seed %i: groß wie ein Wahrzeichen, unten nur auf freien Feldern, nichts davor, kein Gold', (seed) => {
    const w = createWorld(seed, t.packs);
    const door = w.doors?.get(t.id);
    expect(door).toBeDefined();
    const s = initialState(w, { openGates: [...t.gates] }, seed, 4);
    const tor = t.bodies(s, w, AT).filter(isTor);
    expect(tor).toHaveLength(1); // in 3D ein Körper
    const body = tor[0]!;
    expect(body.landmark).toBe(true); // über dem Nebel, von weit zu sehen
    // groß: so hoch wie gefordert, quer so breit (auf der Karte, je nach Blick der Tür)
    const top = Math.max(...body.parts.map((p) => p[2] + p[5]));
    expect(top).toBeGreaterThanOrEqual(TOR.hoch);
    const cells = body.parts.flatMap((p) => cellsOf(body, p));
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const across = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 1;
    expect(across).toBeGreaterThanOrEqual(TOR.breit);
    // unten (unter Kopfhöhe) nur auf der Tür selbst oder auf Feldern, die niemand betritt
    const gate = new Set(door!.gate.map(([x, y]) => `${x},${y}`));
    const walk = walkOf(w, t.realm);
    for (const p of body.parts.filter((q) => q[2] < TOR.kopf - 1e-6))
      for (const [x, y] of cellsOf(body, p)) {
        const key = `${x},${y}`;
        if (gate.has(key)) continue;
        const c = w.cell(x, y);
        expect({ key, walk: walk.has(key), ride: !!c.ride, lane: !!c.lane, stop: !!c.stop }).toEqual({
          key,
          walk: false,
          ride: false,
          lane: false,
          stop: false,
        });
      }
    // nichts auf der Reihe davor und dem Vorfeld (dort steht der Stein, dort steht Jonas): unter Kopfhöhe gar nichts,
    // darüber höchstens ein Sims oder eine Kante (`LIP`) über die Reihe der Tür hinaus
    const front = [...door!.porch, ...(door!.vorfeld ?? [])];
    for (const p of body.parts)
      for (const [x, y] of front) {
        const [x0, y0] = [body.x + p[0], body.y + p[1]];
        const ox = Math.min(x0 + p[3], x + 0.5) - Math.max(x0, x - 0.5);
        const oy = Math.min(y0 + p[4], y + 0.5) - Math.max(y0, y - 0.5);
        if (ox <= 1e-6 || oy <= 1e-6) continue;
        expect(p[2]).toBeGreaterThanOrEqual(TOR.kopf - 1e-6);
        expect(Math.min(ox, oy)).toBeLessThanOrEqual(LIP + 1e-6);
      }
    // verschlossen: kein Gold
    for (const p of body.parts) for (const g of GOLDS) expect([p[6], p[7]]).not.toContain(g);
  });

  it('2D und 3D dieselbe Form: in 2D nur in Reihen der Karte geschnitten, je Reihe ein Körper', () => {
    const w = createWorld(1, t.packs);
    const s = initialState(w, { openGates: [...t.gates] }, 1, 4);
    const three = t.bodies(s, w, AT).filter(isTor);
    const two = t.bodies(s, w, PLAN).filter(isTor);
    expect(two.length).toBeGreaterThan(1);
    expect(volume(two)).toBeCloseTo(volume(three), 6);
    for (const b of two) for (const p of b.parts) expect(p[1]).toBeGreaterThanOrEqual(-0.5 - 1e-6);
    for (const b of two) for (const p of b.parts) expect(p[1] + p[4]).toBeLessThanOrEqual(0.5 + 1e-6);
    expect(new Set(two.map((b) => b.id)).size).toBe(two.length);
  });

  it('gemerkt: je Bild nichts Neues, solange sich Welt, Zustand und Durchscheinen nicht ändern', () => {
    const w = createWorld(1, t.packs);
    const s = initialState(w, { openGates: [...t.gates] }, 1, 4);
    const a = t.bodies(s, w, PLAN).filter(isTor);
    const b = t.bodies(s, w, { ...PLAN, now: 5000 }).filter(isTor);
    expect(b).toEqual(a);
    expect(b[0]).toBe(a[0]);
  });
});
