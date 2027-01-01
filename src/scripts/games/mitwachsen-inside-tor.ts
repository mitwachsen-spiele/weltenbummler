// Das große Tor eines Geheimorts draußen, für jeden Ort gleich (#355, Teil von #255) – rein, ohne DOM und Three.js.
// Entscheidung des Vaters vom 31.12.2026: „Das Tor zur Eisgrotte ist ziemlich klein. Schau mal die Pyramide an. Das ist
// gewaltig. Das hier nicht.“ und „Die Pyramide ist auch ein Geheimort. Die sollen alle ähnlich sein.“ Darum ist jeder
// Eingang ein Bauwerk in der Größenordnung der Pyramide (11,8 Blöcke hoch, `PEAK` der Wüste): mindestens `TOR.hoch`
// Blöcke hoch und `TOR.breit` Felder breit, mit einem klaren Tor in der Mitte (`TOR.tor`) und dem Feld davor
// (mitwachsen-vorfeld.ts). Wie es aussieht, sagt jede Welt selbst (Eis, Wurzeln, Ofen, Wolken, Damm, Pilz); hier steht nur,
// was für alle gilt:
// - Lage (`TorLage`): Mitte der Tür auf der Karte, Blick hinaus (zum Vorfeld), Boden. Die Teile eines Tors stehen im
//   Rahmen der Tür: `f` nach vorn zum Vorfeld (0 die Mitte der Reihe der Tür), `r` nach rechts vom Blick des Tors, `z`
//   über dem Boden der Tür. Nichts liegt vor der Reihe der Tür (`f` höchstens 0,5): Vorfeld und Weg davor bleiben frei.
// - Platz (`torRoom`): Unten, bis Kopfhöhe (`TOR.kopf`), steht ein Tor nur auf Feldern, die man ohnehin nicht betritt
//   (`torFree`: fest oder offener Himmel, kein Wohnplatz eines Tiers, kein Fahrweg, kein Halt, keine Platte, kein Bett);
//   je Spalte quer zur Tür, wie viele Reihen hinter der Tür so ein Feld liegt. Darüber darf es weiter ausladen (Bogen,
//   Krone, Hut), so blockiert es keinen Weg, keinen Tierplatz und keine Fahrt, und kein Feld der Welt ändert sich (die
//   Abdrücke bleiben).
// - Körper (`torBodies`): in 3D ein Körper je Tor, in 2D einer je Reihe der Karte (so malt 2D jede Reihe an ihrer Stelle,
//   auch wenn das Tor zur Kamera hin steht), fest (`fixed`), über dem Nebel (`landmark`: von weit zu sehen, wie die
//   Pyramide), ohne Fleck am Boden. Steht die Figur hinter dem Tor (im Bild verdeckt), scheint es durch (`torSheer`).
// Verschlossen bleibt es wie seit #330: das schlafende Bild, der Stein davor, die Kamera schwenkt (mit dem größeren Ziel
// `DOOR_REACH`, damit man das ganze Tor sieht). Das Innere bleibt hinter den Schaltern.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Große Tore (#355)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { Dir, Part } from '../../lib/games/front';
import type { Cell } from './mitwachsen-cell';
import { STEP } from './mitwachsen-inside-turn';
import type { RideBody } from './mitwachsen-ride-view';

/**
 * Maße jedes großen Tors (Blöcke und Felder): mindestens so hoch (`hoch`, drei Viertel der Pyramide mit 11,8) und so breit
 * (`breit`) in seiner breitesten Lage; das Tor darin (`tor`) so breit und hoch, dass man es von weit als Tor liest; bis
 * `kopf` über dem Boden steht es nur auf Feldern, die niemand betritt; `tief` Reihen hinter der Tür sucht `torRoom`
 * höchstens, `halb` Spalten zu jeder Seite
 */
export const TOR = {
  hoch: 9,
  breit: 7,
  tor: { breit: 1.6, hoch: 3 },
  kopf: 2.6,
  tief: 6,
  halb: 5,
} as const;

/** Lage eines Tors: Mitte der Tür auf der Karte (Mitte der Felder, Bruchteile), Blick hinaus zum Vorfeld, Boden der Tür */
export type TorLage = { readonly mid: readonly [number, number]; readonly out: Dir; readonly z: number };

/** Die Lage aus den Feldern der Tür, dem Blick hinein (von davor zur Tür) und dem Boden davor */
export function torLage(gate: readonly Point[], inward: Dir, z: number): TorLage {
  const [sx, sy] = gate.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  const out: Dir = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[inward];
  return { mid: [sx / gate.length, sy / gate.length], out, z };
}

/** Rechts vom Blick hinaus (Norden: Osten) */
const rightOf = (out: Dir): readonly [number, number] => {
  const [fx, fy] = STEP[out];
  return [-fy, fx];
};

/** Ein Punkt im Rahmen der Tür (`f` nach vorn, `r` nach rechts) auf der Karte (Mitte eines Felds = ganze Zahl) */
export function torMap(l: TorLage, f: number, r: number): [number, number] {
  const [fx, fy] = STEP[l.out];
  const [rx, ry] = rightOf(l.out);
  return [l.mid[0] + fx * f + rx * r, l.mid[1] + fy * f + ry * r];
}

/** Das Feld der Karte unter einem Punkt im Rahmen der Tür */
export const torCell = (l: TorLage, f: number, r: number): Point => {
  const [x, y] = torMap(l, f, r);
  return [Math.round(x), Math.round(y)];
};

/**
 * Felder, auf denen ein Tor unten stehen darf: nicht begehbar (kein Feld, das die Tiere der Welt erreichen, `walk`),
 * fest oder offener Himmel, ohne Fahrweg, Halt, Platte, Portal, Klangstein, Tor und ohne Bett; `ok` prüft dazu, was die
 * Welt erlaubt (Eisfall, Insel, Wulst …)
 */
export function torFree(
  cell: (x: number, y: number) => Cell,
  walk: ReadonlySet<string>,
  ok: (c: Cell) => boolean = () => true,
): (x: number, y: number) => boolean {
  return (x, y) => {
    if (walk.has(`${x},${y}`)) return false;
    const c = cell(x, y);
    if (!(c.solid || c.ground === 'sky')) return false;
    if (c.ride || c.lane || c.stop || c.plate || c.portal || c.story || c.gate || c.deco === 'bed') return false;
    return ok(c);
  };
}

/**
 * Die begehbaren Felder einer Welt (wo ihre Tiere wohnen dürfen, vom Bett aus erreichbar), mit `near` nur die im Umkreis
 * eines Tors, den `torRoom` und `fitTor` fragen: so bleibt es klein (die Welt merkt sich ihre Felder schon, ein Satz aller
 * Felder je Welt kostete in den Guards mit vielen Welten spürbar Speicher)
 */
export function walkOf(
  world: { spotsOf(realm: RegionId): readonly Point[] },
  realm: RegionId,
  near?: TorLage,
): ReadonlySet<string> {
  const reach = TOR.halb + TOR.tief + 2;
  const spots = world.spotsOf(realm);
  const keep = near
    ? spots.filter(([x, y]) => Math.abs(x - near.mid[0]) <= reach && Math.abs(y - near.mid[1]) <= reach)
    : spots;
  return new Set(keep.map(([x, y]) => `${x},${y}`));
}

/**
 * Platz unten je Spalte quer zur Tür: für die Spalten `r` = k + 0,5 (k von −`TOR.halb` bis `TOR.halb` − 1, die Tür
 * selbst sind die beiden mittleren), wie viele Reihen gleich hinter der Reihe der Tür (f = −1, −2 …) frei sind
 * (`free`), höchstens `TOR.tief`; `row`: ob das Feld der Spalte in der Reihe der Tür selbst frei ist (die Tür zählt als
 * frei). Von der Mitte nach außen, wie die Teile sie brauchen: `at(r)` für eine Stelle quer
 */
export type TorRoom = {
  readonly deep: readonly number[];
  readonly row: readonly boolean[];
  at(r: number): { deep: number; row: boolean };
};

export function torRoom(l: TorLage, free: (x: number, y: number) => boolean, gate: readonly Point[]): TorRoom {
  const own = new Set(gate.map(([x, y]) => `${x},${y}`));
  const deep: number[] = [];
  const row: boolean[] = [];
  for (let k = -TOR.halb; k < TOR.halb; k++) {
    const r = k + 0.5;
    const [gx, gy] = torCell(l, 0, r);
    row.push(own.has(`${gx},${gy}`) || free(gx, gy));
    let d = 0;
    while (d < TOR.tief && free(...torCell(l, -(d + 1), r))) d++;
    deep.push(d);
  }
  return {
    deep,
    row,
    at(r) {
      const k = Math.floor(r) + TOR.halb;
      if (k < 0 || k >= deep.length) return { deep: 0, row: false };
      return { deep: deep[k]!, row: row[k]! };
    },
  };
}

/**
 * Teile eines Tors, die unten stehen (unter `TOR.kopf`), nur dort, wo Platz ist: Jeder Quader im Rahmen der Tür wird in
 * Spalten quer geteilt; in Spalten ohne Platz beginnt er erst auf Kopfhöhe (dort lädt er aus), tiefer als der Platz der
 * Spalte wird er hinten gekürzt. Teile ganz über Kopfhöhe bleiben, wie sie sind
 */
export function fitTor(parts: readonly Part[], room: TorRoom): Part[] {
  const out: Part[] = [];
  for (const p of parts) {
    const [, r, z, , w] = p;
    if (z >= TOR.kopf - 1e-6) {
      out.push(p);
      continue;
    }
    // quer an den Grenzen der Felder schneiden (r = ganze Zahl)
    const cuts = [r];
    for (let c = Math.floor(r) + 1; c < r + w - 1e-6; c++) cuts.push(c);
    cuts.push(r + w);
    for (let i = 0; i + 1 < cuts.length; i++) out.push(...fitSlice(p, cuts[i]!, cuts[i + 1]!, room));
  }
  return out;
}

/** Ein Stück eines Teils quer von `r0` bis `r1` auf den Platz seiner Spalte zugeschnitten (`fitTor`) */
function fitSlice(p: Part, r0: number, r1: number, room: TorRoom): Part[] {
  const [f, , z, d, , h] = p;
  const { deep, row } = room.at((r0 + r1) / 2);
  // hinterste freie Kante: hinter der Reihe der Tür `deep` Reihen, die Reihe der Tür nur, wenn frei
  const back = -0.5 - deep;
  const front = row ? 0.5 : -0.5;
  const f0 = Math.max(f, back);
  const f1 = Math.min(f + d, deep > 0 || row ? front : back);
  const low: Part | null = f1 - f0 > 1e-6 ? [f0, r0, z, f1 - f0, r1 - r0, h, ...tail(p)] : null;
  const out: Part[] = low ? [low] : [];
  // was unten keinen Platz hat, schwebt erst ab Kopfhöhe (ein Bogen, eine Krone)
  if (z + h <= TOR.kopf) return out;
  const rests: [number, number][] = [];
  if (!low) rests.push([f, f + d]);
  else {
    if (f < f0 - 1e-6) rests.push([f, f0]);
    if (f + d > f1 + 1e-6) rests.push([f1, f + d]);
  }
  for (const [a, b] of rests) out.push([a, r0, TOR.kopf, b - a, r1 - r0, z + h - TOR.kopf, ...tail(p)]);
  return out;
}

const tail = (p: Part) => p.slice(6) as [string, (string | null)?, ('f' | 'r' | 'l')?, Part[9]?];

/** Ein Quader im Rahmen der Tür auf der Karte: x, y (Mitte eines Felds = ganze Zahl), Breiten, in Feldern */
export function partOnMap(l: TorLage, p: Part): { x0: number; y0: number; x1: number; y1: number } {
  const [f, r, , d, w] = p;
  const a = torMap(l, f, r);
  const b = torMap(l, f + d, r + w);
  return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
}

/** Alle Körper großer Tore (für Tests und Bild: das Tor von den kleinen Körpern davor unterscheiden) */
const TORE = new WeakSet<RideBody>();
/** Ist dieser Körper ein Stück eines großen Tors (`torBodies`)? */
export const isTor = (b: RideBody): boolean => TORE.has(b);

/**
 * Die Körper eines Tors: `plan` (2D) einer je Reihe der Karte, sonst (3D) einer für alles. Teile im Rahmen der Tür
 * (ohne Augen-Flächen: die bringt jedes Wesen in seinem eigenen Körper); alle Körper schauen nach Osten (vorn Osten,
 * rechts Süden), so liegen die Teile in Feldern der Karte. `sheer`: durchscheinend (die Figur steht dahinter)
 */
export function torBodies(
  id: string,
  key: string,
  l: TorLage,
  parts: readonly Part[],
  plan: boolean,
  sheer = false,
): RideBody[] {
  const [ax, ay] = [Math.round(l.mid[0]), Math.round(l.mid[1])];
  const onMap = parts.map((p) => ({ p, m: partOnMap(l, p) }));
  const rows = new Map<number, Part[]>();
  const put = (row: number, p: Part, x0: number, y0: number, x1: number, y1: number) => {
    const by = plan ? row : ay;
    const q: Part = [x0 - ax, y0 - by, p[2], x1 - x0, y1 - y0, p[5], p[6], p[7], undefined, p[9]];
    rows.set(row, [...(rows.get(row) ?? []), q]);
  };
  for (const { p, m } of onMap) {
    if (!plan) {
      put(ay, p, m.x0, m.y0, m.x1, m.y1);
      continue;
    }
    // in Reihen der Karte schneiden (Reihe y reicht von y − 0,5 bis y + 0,5)
    for (let row = Math.round(m.y0 + 1e-6); row - 0.5 < m.y1 - 1e-6; row++) {
      const y0 = Math.max(m.y0, row - 0.5);
      const y1 = Math.min(m.y1, row + 0.5);
      if (y1 - y0 > 1e-6) put(row, p, m.x0, y0, m.x1, y1);
    }
  }
  return [...rows].map(([row, ps]) =>
    tagged({
      id: plan ? `${id}:${row - ay}` : id,
      key: `${key}:${plan ? row - ay : '3d'}${sheer ? ':s' : ''}`,
      x: ax,
      y: plan ? row : ay,
      z: l.z,
      dir: 'e' as const,
      parts: ps,
      foot: 0,
      fixed: true,
      landmark: true,
      ...(sheer ? { sheer: true as const } : {}),
    }),
  );
}

const tagged = (b: RideBody): RideBody => {
  TORE.add(b);
  return b;
};

/**
 * Steht die Figur (Feld `p`) im Bild hinter dem Tor? Die Kamera schaut in 2D und ohne Drehung in 3D von Süden: Dann
 * verdeckt ein Tor alles, was nördlich seiner Vorderkante liegt, quer so weit es reicht, bis so viele Reihen dahinter,
 * wie es hoch ist. Auf dem Vorfeld dreht die Kamera in 3D zum Tor (`turned`), dort verdeckt es nichts
 */
export function torSheer(l: TorLage, parts: readonly Part[], p: Point, turned: boolean): boolean {
  if (turned || !parts.length) return false;
  let [x0, x1, y1, top] = [Infinity, -Infinity, -Infinity, 0];
  for (const q of parts) {
    const m = partOnMap(l, q);
    [x0, x1, y1, top] = [Math.min(x0, m.x0), Math.max(x1, m.x1), Math.max(y1, m.y1), Math.max(top, q[2] + q[5])];
  }
  const [x, y] = p;
  // die Figur (ihr Feld reicht von x − 0,5 bis x + 0,5) steht quer im Tor, nördlich seiner Vorderkante, nicht zu weit
  return x + 0.5 > x0 + 1e-6 && x - 0.5 < x1 - 1e-6 && y < y1 && y > y1 - top - 1;
}

/** Größe eines Tors aus seinen Teilen: höchster Punkt über dem Boden, größte Breite quer (Felder), Tiefe nach hinten */
export function torSize(parts: readonly Part[]): { hoch: number; breit: number; tief: number } {
  let [r0, r1, f0, top] = [Infinity, -Infinity, Infinity, 0];
  for (const [f, r, z, , w, h] of parts)
    [r0, r1, f0, top] = [Math.min(r0, r), Math.max(r1, r + w), Math.min(f0, f), Math.max(top, z + h)];
  return { hoch: top, breit: r1 - r0, tief: -0.5 - f0 };
}

/** Gemerkt je Welt: die Teile je Tor und Zustand, die Körper je Ansicht und Durchscheinen (je Bild nichts Neues) */
const PARTS = new WeakMap<object, Map<string, readonly Part[]>>();
const BODIES = new WeakMap<object, Map<string, RideBody[]>>();

/**
 * Die Körper eines großen Tors je Bild (gemerkt je Welt): `id` die Kennung (in 2D mit der Reihe dahinter), `state` ein
 * kurzer Schlüssel für den Zustand des Bilds (schlafend, wach …), `make` baut die Teile im Rahmen der Tür (einmal je
 * Welt und Zustand; unten schon auf den Platz zugeschnitten, `fitTor`). `plan`: 2D; `player` das Feld der Figur;
 * `plate` die Felder des Vorfelds einer verschlossenen Tür (dort dreht die Kamera in 3D zum Tor, leer bei wacher Tür)
 */
export function torShown(
  world: object,
  id: string,
  state: string,
  l: TorLage,
  make: () => readonly Part[],
  view: { plan?: boolean },
  player: Point,
  plate: readonly Point[],
): RideBody[] {
  let pm = PARTS.get(world);
  if (!pm) PARTS.set(world, (pm = new Map<string, readonly Part[]>()));
  const pk = `${id}:${state}`;
  let parts = pm.get(pk);
  if (!parts) pm.set(pk, (parts = make()));
  const plan = !!view.plan;
  const turned = !plan && plate.some(([x, y]) => x === player[0] && y === player[1]);
  const sheer = torSheer(l, parts, player, turned);
  let bm = BODIES.get(world);
  if (!bm) BODIES.set(world, (bm = new Map<string, RideBody[]>()));
  const bk = `${pk}:${plan ? 2 : 3}:${sheer ? 's' : ''}`;
  let bodies = bm.get(bk);
  if (!bodies) bm.set(bk, (bodies = torBodies(id, `${id}:${state}`, l, parts, plan, sheer)));
  return bodies;
}
