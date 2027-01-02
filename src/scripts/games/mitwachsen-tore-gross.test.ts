// Große Tore (#355, Vater 31.12.2026): Jeder Eingang eines Geheimorts ist ein großes Wahrzeichen wie die Pyramide, von
// weit zu sehen, im Stil seiner Welt. Geprüft je Tür über mehrere Seeds, ohne Schalter (wie das Kind es sieht: alle Türen
// verschlossen, #330): groß genug, unten nur auf Feldern, die niemand betritt (kein Weg, keine Fahrt, kein Tierplatz),
// nichts auf der Reihe davor oder dem Vorfeld, kein Gold an der schlafenden Tür, 2D und 3D dieselbe Form, die Figur
// dahinter scheint durch. Die Felder der Welt ändert das Tor nicht (Abdrücke in den *-live.test.ts bleiben gleich).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Große Tore (#355)“), Regel in docs/games/geheimorte.md
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { LEVEL_H, TILE_D, type Part } from '../../lib/games/front';
import type { RideAt, RideBody } from './mitwachsen-ride-view';
import { initialState, type State } from './mitwachsen-state';
import { createWorld, type World } from './mitwachsen-world';
import type { GateTheme, RegionId } from '../../data/games/mitwachsen';
import { TOR, TOR_NEAR, isTor, torFlaeche, walkOf } from './mitwachsen-inside-tor';
import { camPose } from './mitwachsen-camera';
import { TURN_REST, turnView } from './mitwachsen-turn';
import { TARGET_DEG, lageOf } from './mitwachsen-turn-pace';
import { DOOR_REACH, doorFronts } from './mitwachsen-vorfeld';
import { kroneRoute } from './worlds/wald/mitwachsen-gondel';
import { hutCells } from './worlds/pilze/mitwachsen-hutrutsche';
import { weltenpilzOf } from './worlds/pilze/mitwachsen-weltenpilz';
import {
  EISGROTTE_PACK,
  EIS_PACK,
  GLUTKUECHE_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  LICHTERNETZ_PACK,
  PILZE_PACK,
  RIFF_PACK,
  WALD_PACK,
  WASSER_PACK,
  BIBERBAU_PACK,
  WOLKENSCHLOSS_PACK,
  WOLKEN_PACK,
} from './test-worlds';
import { spaltBodies } from './worlds/eis/mitwachsen-eisgrotte-tuer-look';
import { tuerBodies } from './worlds/hoehle/mitwachsen-garten-tuer-look';
import { ofenklappeBodies } from './worlds/lava/mitwachsen-glutkueche-tuer-look';
import { hutklappeBodies } from './worlds/pilze/mitwachsen-lichternetz-tuer-look';
import { tauchstegBodies } from './worlds/wasser/mitwachsen-riff-tuer-look';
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
  // seit #255 X2b: der Tauchsteg zum Riff am Südufer der Bucht, davor ein Korallentor im Wasser
  { id: 'riff', realm: 'wasser', packs: [WASSER_PACK, RIFF_PACK], gates: ['wasser'], bodies: tauchstegBodies },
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
/** Die Teile eines 3D-Körpers im Rahmen quer × hoch (für den Umriss von vorn): quer ist x oder y, je nach Tür */
function frontParts(b: RideBody, gate: readonly (readonly [number, number])[]): Part[] {
  const alongX = gate.length > 1 && gate[0]![0] !== gate[1]![0];
  return b.parts.map((p) => [0, alongX ? p[0] : p[1], p[2], 1, alongX ? p[3] : p[4], p[5], p[6]] as Part);
}

/** Felder, über denen in der Welt etwas in der Luft fährt oder ein anderes Wahrzeichen steht (je Tür, samt Rand) */
function aloftOf(id: RegionId, w: World): Set<string> {
  const pad = (cells: Iterable<readonly [number, number]>) => {
    const out = new Set<string>();
    for (const [x, y] of cells)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.add(`${x + dx},${y + dy}`);
    return out;
  };
  if (id === 'biberbau') return pad(kroneRoute(w)?.path ?? []);
  if (id === 'lichternetz') return pad([...(weltenpilzOf(w)?.cells ?? []), ...hutCells(w)]);
  return new Set();
}

/**
 * Verdeckt ein Quader (auf der Karte, Boden `base`) in 2D ein Feld (Höhe `h`, darauf `above` Blöcke)? Eigene Rechnung mit
 * den Maßen des Bilds (eine Reihe `TILE_D`, eine Ebene `LEVEL_H` Pixel), unabhängig vom Tor-Modul: Das Feld liegt quer im
 * Quader und wird vor ihm gemalt (nördlich seiner Vorderkante), und im Bild überlappen sich beide
 */
function hides2d(b: RideBody, p: Part, [x, y, h]: readonly [number, number, number], above: number): boolean {
  const [x0, y0, x1, y1] = [b.x + p[0], b.y + p[1], b.x + p[0] + p[3], b.y + p[1] + p[4]];
  if (x1 <= x - 0.5 + 1e-6 || x0 >= x + 0.5 - 1e-6 || y - 0.5 >= y1 - 1e-6) return false;
  const top = y0 * TILE_D - (b.z + p[2] + p[5]) * LEVEL_H;
  const foot = y1 * TILE_D - (b.z + p[2]) * LEVEL_H;
  const from = (y - 0.5) * TILE_D - (h + above) * LEVEL_H;
  const to = (y + 0.5) * TILE_D - h * LEVEL_H;
  return top < to - 1e-3 && foot > from + 1e-3;
}

const volume = (bodies: readonly RideBody[]) =>
  bodies.reduce((v, b) => v + b.parts.reduce((s, p) => s + p[3] * p[4] * p[5], 0), 0);

describe.each(TUEREN)('Große Tore (#355): $id', (t) => {
  it.each(SEEDS)('Seed %i: groß wie ein Wahrzeichen, unten nur auf freien Feldern, nichts davor, kein Gold', (seed) => {
    const w = createWorld(seed, t.packs);
    const door = w.doors?.get(t.id);
    expect(door).toBeDefined();
    const s = initialState(w, { openGates: [...t.gates] }, seed, 4);
    // ohne die Lichter, die selbst glimmen (`beacon`: Leuchtmoos auf der Garteninsel, ein Loch im Dunkel der Grotte)
    const tor = t.bodies(s, w, AT).filter((b) => isTor(b) && !b.beacon);
    // in 3D ein Körper, dazu höchstens einer, der durchscheint (dort verdeckt er im Bild eine Platte, einen Tierplatz …)
    expect(tor.filter((b) => !b.sheer).length).toBeLessThanOrEqual(1);
    expect(tor.length).toBeGreaterThanOrEqual(1);
    expect(tor.length).toBeLessThanOrEqual(2);
    const body = { ...tor[0]!, parts: tor.flatMap((b) => b.parts) };
    expect(body.landmark).toBe(true); // über dem Nebel, von weit zu sehen
    // groß: so hoch wie gefordert, quer so breit (auf der Karte, je nach Blick der Tür), von vorn mit genug Umriss
    const top = Math.max(...body.parts.map((p) => p[2] + p[5]));
    expect(top).toBeGreaterThanOrEqual(TOR.hoch);
    const cells = body.parts.flatMap((p) => cellsOf(body, p));
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const across = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 1;
    expect(across).toBeGreaterThanOrEqual(TOR.breit);
    expect(torFlaeche(frontParts(body, door!.gate))).toBeGreaterThanOrEqual(TOR.flaeche);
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

  it.each(SEEDS)(
    'Seed %i: in keiner Höhe über einer Fahrt, einem Halt, einer Platte, einem Portal oder der Strecke in der Luft',
    (seed) => {
      const w = createWorld(seed, t.packs);
      const s = initialState(w, { openGates: [...t.gates] }, seed, 4);
      const aloft = aloftOf(t.id, w);
      for (const b of t.bodies(s, w, AT).filter(isTor))
        for (const p of b.parts)
          for (const [x, y] of cellsOf(b, p)) {
            const c = w.cell(x, y);
            const key = `${x},${y}`;
            expect({
              key,
              z: p[2],
              ride: !!(c.ride || c.lane || c.stop),
              plate: !!(c.plate || c.portal),
              aloft: aloft.has(key),
            }).toEqual({
              key,
              z: p[2],
              ride: false,
              plate: false,
              aloft: false,
            });
          }
    },
  );

  it.each(SEEDS)(
    'Seed %i: in 2D verdeckt es eine Platte, einen Halt, ein Portal (immer) oder einen Tierplatz nah bei Jonas nur durchscheinend',
    (seed) => {
      const w = createWorld(seed, t.packs);
      const s0 = initialState(w, { openGates: [...t.gates] }, seed, 4);
      const door = w.doors!.get(t.id)!;
      const [vx, vy] = (door.vorfeld ?? door.porch)[0]!;
      const [gx, gy] = door.gate[0]!;
      const things: [number, number, number][] = [];
      for (let y = gy - 24; y <= gy + 24; y++)
        for (let x = gx - 24; x <= gx + 24; x++) {
          const c = w.cell(x, y);
          if (c.plate || c.stop || c.portal) things.push([x, y, c.h]);
        }
      // Platten, Halte, Portale: dort scheint es immer durch, wo Jonas auch steht
      for (const b of t.bodies(s0, w, PLAN).filter((q) => isTor(q) && !q.sheer))
        for (const p of b.parts)
          for (const k of things)
            expect({ body: b.id, at: k, hides: hides2d(b, p, k, 0) }).toMatchObject({ hides: false });
      // Tierplätze nah bei Jonas (er steht auf dem Vorfeld): dort scheint das Tor durch
      const s = { ...s0, player: { ...s0.player, x: vx, y: vy } };
      const homes: [number, number, number][] = [...w.spawns.values()]
        .filter(([x, y]) => Math.max(Math.abs(x - vx), Math.abs(y - vy)) <= TOR_NEAR)
        .map(([x, y]) => [x, y, w.cell(x, y).h]);
      for (const b of t.bodies(s, w, PLAN).filter((q) => isTor(q) && !q.sheer))
        for (const p of b.parts)
          for (const k of homes)
            expect({ body: b.id, home: k, hides: hides2d(b, p, k, 1) }).toMatchObject({ hides: false });
    },
  );

  it.each(SEEDS)(
    'Seed %i: die Kamera am Vorfeld zeigt das ganze Tor und die Figur davor (im Hochformat das Tor von unten bis oben)',
    (seed) => {
      const w = createWorld(seed, t.packs);
      const s = initialState(w, { openGates: [...t.gates] }, seed, 4);
      const front = doorFronts(w, s.packs, 4).find((f) => f.id === `tuer:${t.id}`);
      expect(front?.reach).toEqual(DOOR_REACH);
      const lage = lageOf(front!.out);
      const view = turnView({ ...TURN_REST, p: 1, yaw: TARGET_DEG[lage] }, front!.reach);
      const [px, py] = front!.plate[0]!;
      const at = [px + 0.5, w.cell(px, py).h, py + 0.5] as const;
      const tor = t.bodies(s, w, AT).filter(isTor);
      for (const aspect of [16 / 9, 4 / 3, 0.5]) {
        const k = Math.min(1.8, Math.max(1, 0.95 / aspect));
        const { eye, look } = camPose(at, view, k, front!.out);
        const cam = new PerspectiveCamera(34, aspect, 0.5, 140);
        cam.position.set(...eye);
        cam.lookAt(...look);
        cam.updateMatrixWorld();
        // im Hochformat zählt nur die Höhe (die Drehung schaut schräg, ein breites Tor ragt dort seitlich hinaus wie die Pyramide)
        const seen = (x: number, h: number, z: number) => {
          const v = new Vector3(x, h, z).project(cam);
          return (aspect < 1 || Math.abs(v.x) <= 1) && Math.abs(v.y) <= 1 && v.z < 1;
        };
        expect(seen(...at)).toBe(true);
        // die oberen Ecken jedes Teils (in 3D: vorn x, rechts z, Höhe y; Mitte eines Felds bei + 0,5)
        for (const b of tor)
          for (const p of b.parts)
            for (const [dx, dz] of [
              [0, 0],
              [p[3], 0],
              [0, p[4]],
              [p[3], p[4]],
            ] as const)
              expect({
                aspect,
                part: p.slice(0, 6),
                seen: seen(b.x + 0.5 + p[0] + dx, b.z + p[2] + p[5], b.y + 0.5 + p[1] + dz),
              }).toMatchObject({
                seen: true,
              });
      }
    },
  );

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
