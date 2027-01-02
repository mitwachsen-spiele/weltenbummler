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
// - In keiner Höhe (`placeTor`, `clearTor`): über Fahrwegen, Halten, Platten, Portalen und dem, was die Welt dazu sperrt
//   (die Runde der Eichelgondel samt Seil, der Weltenpilz und die Hutrutsche), Review von #355.
// - Körper (`torBodies`): in 3D ein Körper je Tor, in 2D einer je Reihe der Karte (so malt 2D jede Reihe an ihrer Stelle,
//   auch wenn das Tor zur Kamera hin steht), fest (`fixed`), über dem Nebel (`landmark`: von weit zu sehen, wie die
//   Pyramide), ohne Fleck am Boden. Steht die Figur hinter dem Tor (im Bild verdeckt), scheint es durch (`torSheer`).
//   Verdeckt ein Teil im Bild eine Platte, einen Halt, ein Portal, einen Klangstein, das Bett oder den Wohnplatz eines
//   Tiers (`torKeep`, `torCovers`) und ist Jonas nah dabei (`TOR_NEAR`), kommt es in einen zweiten, durchscheinenden
//   Körper, samt dem, was darauf sitzt.
// Verschlossen bleibt es wie seit #330: das schlafende Bild, der Stein davor, die Kamera schwenkt (mit dem Ziel
// `DOOR_REACH` wie an der Pyramide, damit man das ganze Tor sieht). Das Innere bleibt hinter den Schaltern.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Große Tore (#355)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { LEVEL_H, TILE_D, type Dir, type Part } from '../../lib/games/front';
import type { Cell } from './mitwachsen-cell';
import { STEP } from './mitwachsen-inside-turn';
import type { RideBody } from './mitwachsen-ride-view';

/**
 * Maße jedes großen Tors (Blöcke und Felder): mindestens so hoch (`hoch`, drei Viertel der Pyramide mit 11,8) und so breit
 * (`breit`) in seiner breitesten Lage, und von vorn mit so viel Umriss (`flaeche`, Blöcke × Felder, `torFlaeche`); das
 * Tor darin (`tor`) so breit und hoch, dass man es von weit als Tor liest; bis `kopf` über dem Boden steht es nur auf
 * Feldern, die niemand betritt; `tief` Reihen hinter der Tür sucht `torRoom` höchstens, `halb` Spalten zu jeder Seite.
 * Warum nicht so breit wie die Pyramide (24 Felder, von Süden 153 Umriss): Sie ist ein Berg, den Jonas besteigt, und
 * füllt eine eigene Gegend. Ein Tor steht an einer Tür zwischen Wegen, Tierplätzen und Fahrten; unten hat es meist nur die
 * zwei Felder der Tür. Es wirkt wie die Pyramide durch die Höhe (drei Viertel), eine klare Öffnung und einen Umriss von
 * gut einem Fünftel der Pyramide (`flaeche`, über das Doppelte der kleinen Türen vor #355), und die Kamera am Vorfeld
 * zeigt es so groß im Bild wie die Pyramide an ihrer Platte (`DOOR_REACH`, mitwachsen-vorfeld.ts)
 */
export const TOR = {
  hoch: 9,
  breit: 7,
  flaeche: 28,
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
 * Welt erlaubt (Eisfall, Insel, Wulst …). `open` nennt, was eine Welt sonst noch wie offenen Himmel nimmt (#255 X2b: das
 * tiefe Wasser der Bucht am Tauchsteg, dort geht niemand und fährt kein Boot); ohne `open` wie bisher nur fest oder Himmel
 */
export function torFree(
  cell: (x: number, y: number) => Cell,
  walk: ReadonlySet<string>,
  ok: (c: Cell) => boolean = () => true,
  open: (c: Cell, x: number, y: number) => boolean = () => false,
): (x: number, y: number) => boolean {
  return (x, y) => {
    if (walk.has(`${x},${y}`)) return false;
    const c = cell(x, y);
    if (!(c.solid || c.ground === 'sky' || open(c, x, y))) return false;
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

/**
 * Ein Tor an seinen Platz stellen (so macht es jede Welt): unten nur auf freien Feldern (`torFree` mit dem, was die Welt
 * erlaubt, `ok`, und dem, was sie wie offenen Himmel nimmt, `open`; `torRoom`, `fitTor`), in keiner Höhe über Fahrwegen,
 * Halten, Platten, Portalen und dem, was die Welt dazu sperrt (`extra`, `torBlocked`, `clearTor`)
 */
export function placeTor(
  world: { cell(x: number, y: number): Cell; spotsOf(realm: RegionId): readonly Point[] },
  realm: RegionId,
  l: TorLage,
  gate: readonly Point[],
  parts: readonly Part[],
  ok?: (c: Cell) => boolean,
  extra?: ReadonlySet<string>,
  open?: (c: Cell, x: number, y: number) => boolean,
): Part[] {
  const cell = (x: number, y: number) => world.cell(x, y);
  const free = torFree(cell, walkOf(world, realm, l), ok, open);
  return clearTor(l, fitTor(parts, torRoom(l, free, gate)), torBlocked(cell, extra));
}

/** Felder und ihre Nachbarn im Umkreis `pad` (für `placeTor`: die Strecke einer Fahrt samt Seil, Gondel oder Rand) */
export function around(cells: Iterable<readonly [number, number]>, pad = 1): Set<string> {
  const out = new Set<string>();
  for (const [x, y] of cells)
    for (let dy = -pad; dy <= pad; dy++) for (let dx = -pad; dx <= pad; dx++) out.add(`${x + dx},${y + dy}`);
  return out;
}

/** Ein Quader im Rahmen der Tür auf der Karte: x, y (Mitte eines Felds = ganze Zahl), Breiten, in Feldern */
export function partOnMap(l: TorLage, p: Part): { x0: number; y0: number; x1: number; y1: number } {
  const [f, r, , d, w] = p;
  const a = torMap(l, f, r);
  const b = torMap(l, f + d, r + w);
  return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
}

/**
 * Felder, über denen ein Tor in keiner Höhe stehen darf (#355 Review): Fahrwege, Halte, Platten, Portale (auch hoch
 * oben fährt dort etwas oder man schaut hin), dazu was die Welt meldet (`extra`: Strecke einer Fahrt in der Luft, die
 * Seilbahn, die Rutsche vom Hut, ein anderes Wahrzeichen)
 */
export function torBlocked(
  cell: (x: number, y: number) => Cell,
  extra: ReadonlySet<string> = new Set(),
): (x: number, y: number) => boolean {
  return (x, y) => {
    if (extra.has(`${x},${y}`)) return true;
    const c = cell(x, y);
    return !!(c.ride || c.lane || c.stop || c.plate || c.portal);
  };
}

/** Schnittstellen eines Bereichs `a0` … `a1` an den Rändern der Felder (Rand bei `b` + ganze Zahl) */
function cutsIn(a0: number, a1: number, b: number): number[] {
  const out = [a0];
  for (let c = Math.floor(a0 - b) + 1 + b; c < a1 - 1e-6; c++) if (c > a0 + 1e-6) out.push(c);
  out.push(a1);
  return out;
}

/** Bruchteil, bei dem im Rahmen der Tür entlang `f` (vorn) und `r` (rechts) die Ränder der Felder liegen */
function edgesOf(l: TorLage): { f: number; r: number } {
  const frac = (v: number) => ((v % 1) + 1) % 1;
  // entlang einer Achse der Karte mit Schritt ±1: ein Rand liegt, wo die Karte bei k + 0,5 ist
  const edge = ([dx, dy]: readonly [number, number]) =>
    dx ? frac((0.5 - l.mid[0]) * dx) : frac((0.5 - l.mid[1]) * dy);
  return { f: edge(STEP[l.out]), r: edge(rightOf(l.out)) };
}

/**
 * Was von einem Tor über gesperrten Feldern (`torBlocked`) liegt, fällt weg, in jeder Höhe: Ein Teil, das so ein Feld
 * berührt, wird an den Rändern der Felder geteilt, die Stücke darüber fallen weg, die übrigen bleiben (längs wieder
 * zusammengefügt). Teile, die nichts Gesperrtes berühren, bleiben, wie sie sind
 */
export function clearTor(l: TorLage, parts: readonly Part[], blocked: (x: number, y: number) => boolean): Part[] {
  const e = edgesOf(l);
  const out: Part[] = [];
  for (const p of parts) {
    const [f, r, z, d, w, h] = p;
    const fc = cutsIn(f, f + d, e.f);
    const rc = cutsIn(r, r + w, e.r);
    const hit = (i: number, j: number) => blocked(...torCell(l, (fc[i]! + fc[i + 1]!) / 2, (rc[j]! + rc[j + 1]!) / 2));
    let any = false;
    for (let i = 0; i + 1 < fc.length && !any; i++) for (let j = 0; j + 1 < rc.length && !any; j++) any = hit(i, j);
    if (!any) {
      out.push(p);
      continue;
    }
    for (let j = 0; j + 1 < rc.length; j++) {
      let start: number | null = null;
      for (let i = 0; i + 1 <= fc.length; i++) {
        const keep = i + 1 < fc.length && !hit(i, j);
        if (keep && start === null) start = fc[i]!;
        if (!keep && start !== null) {
          out.push([start, rc[j]!, z, fc[i]! - start, rc[j + 1]! - rc[j]!, h, ...tail(p)]);
          start = null;
        }
      }
    }
  }
  return out;
}

/** Ein Feld, auf das man schauen muss, mit seiner Höhe: Platte, Halt, Portal, Klangstein, Bett, Wohnplatz eines Tiers */
export type TorKeep = readonly [x: number, y: number, h: number];

/**
 * Die Felder um ein Tor, die es im Bild nicht verdecken darf (#355 Review): Platten, Halte, Portale, Klangsteine, das
 * Bett und die Wohn- und Ruheplätze der Tiere (`World.spawns`, `World.rests`). Liegt eins im Schatten des Tors im Bild
 * (`torCovers`), scheint dort das Tor durch, wie wenn die Figur dahinter steht
 */
export function torKeep(
  world: {
    cell(x: number, y: number): Cell;
    readonly spawns?: ReadonlyMap<string, Point>;
    readonly rests?: ReadonlyMap<string, Point>;
  },
  l: TorLage,
): TorKeep[] {
  const R = TOR.halb + TOR.tief + 8;
  const [mx, my] = [Math.round(l.mid[0]), Math.round(l.mid[1])];
  const near = ([x, y]: Point) => Math.abs(x - mx) <= R && Math.abs(y - my) <= R;
  const seen = new Set<string>();
  const out: TorKeep[] = [];
  const add = ([x, y]: Point) => {
    const k = `${x},${y}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push([x, y, world.cell(x, y).h]);
  };
  for (let y = my - R; y <= my + R; y++)
    for (let x = mx - R; x <= mx + R; x++) {
      const c = world.cell(x, y);
      if (c.plate || c.stop || c.portal || c.story || c.deco === 'bed') add([x, y]);
    }
  for (const p of [...(world.spawns?.values() ?? []), ...(world.rests?.values() ?? [])]) if (near(p)) add(p);
  return out;
}

/**
 * Wie weit ein Punkt im Bild je Block Höhe nach Norden rückt, in Feldern: 2D (eine Ebene 40 px, eine Reihe 44 px) und 3D
 * in Ruhe (Kamera 55° von oben aus Süden)
 */
export const LIFT = { plan: LEVEL_H / TILE_D, deep: 1 / Math.tan((55 * Math.PI) / 180) } as const;

/**
 * Verdeckt ein Quader des Tors (auf der Karte, `partOnMap`, Höhe `z0` … `z1` über dem Boden `base`) im Bild ein Feld,
 * auf das man schauen muss? Die Kamera schaut von Süden: Er verdeckt, was quer in ihm liegt und im Bild hinter ihm,
 * also nördlich seiner Vorderkante, bis so weit, wie er hoch ist (`lift` je Block), samt einem Block über dem Feld (ein
 * Tier, ein Pfosten)
 */
export function torCovers(
  m: { x0: number; y0: number; x1: number; y1: number },
  z0: number,
  z1: number,
  base: number,
  k: TorKeep,
  lift: number,
): boolean {
  const [x, y, h] = k;
  if (m.x1 <= x - 0.5 + 1e-6 || m.x0 >= x + 0.5 - 1e-6) return false;
  if (y - 0.5 >= m.y1 - 1e-6) return false; // davor: es kommt im Bild später, liegt obenauf
  // senkrecht im Bild, in Feldern nach Süden: der Quader von seiner Oberkante hinten bis zum Fuß vorn
  const top = m.y0 - (base + z1) * lift;
  const foot = m.y1 - (base + z0) * lift;
  const from = y - 0.5 - (h + 1) * lift;
  const to = y + 0.5 - h * lift;
  return top < to - 1e-6 && foot > from + 1e-6;
}

/** Alle Körper großer Tore (für Tests und Bild: das Tor von den kleinen Körpern davor unterscheiden) */
const TORE = new WeakSet<RideBody>();
/** Ist dieser Körper ein Stück eines großen Tors (`torBodies`)? */
export const isTor = (b: RideBody): boolean => TORE.has(b);

/**
 * Die Körper eines Tors: `plan` (2D) einer je Reihe der Karte, sonst (3D) einer für alles. Teile im Rahmen der Tür
 * (ohne Augen-Flächen: die bringt jedes Wesen in seinem eigenen Körper); alle Körper schauen nach Osten (vorn Osten,
 * rechts Süden), so liegen die Teile in Feldern der Karte. `sheer`: durchscheinend (die Figur steht dahinter). `keep`:
 * Felder, auf die man schauen muss (`torKeep`): Die Teile, die eins davon im Bild verdecken, kommen in einen zweiten,
 * durchscheinenden Körper (in 2D je Reihe, in 3D einer)
 */
export function torBodies(
  id: string,
  key: string,
  l: TorLage,
  parts: readonly Part[],
  plan: boolean,
  sheer = false,
  keep: readonly TorKeep[] = [],
): RideBody[] {
  const [ax, ay] = [Math.round(l.mid[0]), Math.round(l.mid[1])];
  const lift = plan ? LIFT.plan : LIFT.deep;
  type Piece = { q: Part; hides: boolean; m: { x0: number; y0: number; x1: number; y1: number } };
  const rows = new Map<number, Piece[]>();
  const put = (row: number, p: Part, x0: number, y0: number, x1: number, y1: number) => {
    const by = plan ? row : ay;
    const q: Part = [x0 - ax, y0 - by, p[2], x1 - x0, y1 - y0, p[5], p[6], p[7], undefined, p[9]];
    const m = { x0, y0, x1, y1 };
    const hides = keep.some((k) => torCovers(m, p[2], p[2] + p[5], l.z, k, lift));
    rows.set(row, [...(rows.get(row) ?? []), { q, hides, m }]);
  };
  for (const p of parts) {
    const m = partOnMap(l, p);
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
  const make = (row: number, ps: readonly Part[], hides: boolean): RideBody => {
    const suffix = hides ? ':durch' : '';
    const through = sheer || hides;
    return tagged({
      id: `${id}${plan ? `:${row - ay}` : ''}${suffix}`,
      key: `${key}:${plan ? row - ay : '3d'}${suffix}${through ? ':s' : ''}`,
      x: ax,
      y: plan ? row : ay,
      z: l.z,
      dir: 'e' as const,
      parts: ps,
      foot: 0,
      fixed: true,
      landmark: true,
      ...(through ? { sheer: true as const } : {}),
    });
  };
  const out: RideBody[] = [];
  for (const [row, ps] of rows) {
    // was auf einem durchscheinenden Teil sitzt (darüber, auf seiner Grundfläche), scheint mit: ein Hut ganz, nicht nur
    // seine untere Lage
    const over = (a: Piece, b: Piece) =>
      a.q[2] >= b.q[2] - 1e-6 &&
      Math.min(a.m.x1, b.m.x1) - Math.max(a.m.x0, b.m.x0) > 1e-6 &&
      Math.min(a.m.y1, b.m.y1) - Math.max(a.m.y0, b.m.y0) > 1e-6;
    for (let grew = true; grew;) {
      grew = false;
      for (const a of ps)
        if (!a.hides && ps.some((b) => b.hides && over(a, b))) {
          a.hides = true;
          grew = true;
        }
    }
    const rest = ps.filter((x) => !x.hides).map((x) => x.q);
    const hid = ps.filter((x) => x.hides).map((x) => x.q);
    if (rest.length) out.push(make(row, rest, false));
    if (hid.length) out.push(make(row, hid, true));
  }
  return out;
}

const tagged = (b: RideBody): RideBody => {
  TORE.add(b);
  return b;
};
/** Ein Körper, der zum großen Tor gehört, ohne Teil seiner Form zu sein (das Licht auf der Garteninsel): `isTor` kennt ihn */
export const asTor = tagged;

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

/**
 * Umriss eines Tors von vorn (Blöcke × Felder): die Fläche, die seine Teile quer (`r`) und hoch (`z`) zusammen bedecken,
 * auf ein Zehntel genau gerastert (wie man es von weit vor der Tür sieht)
 */
export function torFlaeche(parts: readonly Part[]): number {
  const cells = new Set<number>();
  for (const [, r, z, , w, h] of parts)
    for (let a = Math.ceil(r * 10 - 1e-6); a < (r + w) * 10 - 1e-6; a++)
      for (let b = Math.ceil(z * 10 - 1e-6); b < (z + h) * 10 - 1e-6; b++) cells.add((a + 1000) * 4000 + b + 1000);
  return cells.size / 100;
}

/**
 * So nah (Felder, größerer Achsenabstand) muss Jonas einem Feld sein, auf das man schauen muss (`torKeep`), damit das Tor
 * davor durchscheint: etwa ein halbes Bild; von weiter weg bleibt es ganz zu sehen
 */
export const TOR_NEAR = 9;

/** Gemerkt je Welt: die Teile je Tor und Zustand, die Körper je Ansicht und Durchscheinen (je Bild nichts Neues) */
const PARTS = new WeakMap<object, Map<string, readonly Part[]>>();
const KEEPS = new WeakMap<object, Map<string, readonly TorKeep[]>>();
const BODIES = new WeakMap<object, Map<string, RideBody[]>>();

/**
 * Die Körper eines großen Tors je Bild (gemerkt je Welt): `id` die Kennung (in 2D mit der Reihe dahinter), `state` ein
 * kurzer Schlüssel für den Zustand des Bilds (schlafend, wach …), `make` baut die Teile im Rahmen der Tür (einmal je
 * Welt und Zustand; unten schon auf den Platz zugeschnitten, `fitTor`). `plan`: 2D; `player` das Feld der Figur;
 * `plate` die Felder des Vorfelds einer verschlossenen Tür (dort dreht die Kamera in 3D zum Tor, leer bei wacher Tür);
 * `keep` die Felder, die das Tor nicht verdecken darf (`torKeep`, einmal je Welt und Zustand gefragt)
 */
export function torShown(
  world: { cell(x: number, y: number): Cell },
  id: string,
  state: string,
  l: TorLage,
  make: () => readonly Part[],
  view: { plan?: boolean },
  player: Point,
  plate: readonly Point[],
  keep: () => readonly TorKeep[] = () => [],
): RideBody[] {
  let pm = PARTS.get(world);
  if (!pm) PARTS.set(world, (pm = new Map<string, readonly Part[]>()));
  const pk = `${id}:${state}`;
  let parts = pm.get(pk);
  if (!parts) pm.set(pk, (parts = make()));
  let km = KEEPS.get(world);
  if (!km) KEEPS.set(world, (km = new Map<string, readonly TorKeep[]>()));
  let kept = km.get(id);
  if (!kept) km.set(id, (kept = keep()));
  const plan = !!view.plan;
  const turned = !plan && plate.some(([x, y]) => x === player[0] && y === player[1]);
  const sheer = torSheer(l, parts, player, turned);
  let bm = BODIES.get(world);
  if (!bm) BODIES.set(world, (bm = new Map<string, RideBody[]>()));
  // Platten, Halte und Portale immer; Tierplätze, Bett und Geschichten nur nah bei Jonas (dort sucht er; von weit bleibt
  // das Tor ganz zu sehen). Auf dem Vorfeld schaut die 3D-Kamera zum Tor, nicht von Süden: dort verdeckt es nichts dahinter
  const always = (c: Cell) => !!(c.plate || c.stop || c.portal);
  const near = turned
    ? []
    : kept.flatMap((k, i) =>
        always(world.cell(k[0], k[1])) || Math.max(Math.abs(k[0] - player[0]), Math.abs(k[1] - player[1])) <= TOR_NEAR
          ? [i]
          : [],
      );
  const bk = `${pk}:${plan ? 2 : 3}:${sheer ? 's' : ''}:${near.join('.')}`;
  let bodies = bm.get(bk);
  if (!bodies)
    bm.set(
      bk,
      (bodies = torBodies(
        id,
        `${id}:${state}`,
        l,
        parts,
        plan,
        sheer,
        near.map((i) => kept[i]!),
      )),
    );
  return bodies;
}
