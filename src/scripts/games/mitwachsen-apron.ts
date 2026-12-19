// Platz vor einem Zugang – rein, ohne DOM: die freie Bucht vor der Torreihe und darin das Vorfeld. Im Vorfeld fächert
// sich der Boden seiner Welt von der Torreihe in die Lichtung, nach vorn schmaler, mit ausgefranstem Rand. Von oben
// sieht man es in jeder Lage im Felsring, auch wenn die Kamera den Zugang von der Seite sieht. Nur Boden: Höhen, Deko
// und Regeln bleiben (nur Blumen und Grasbüschel weichen). Mitten in der Bucht liegt die Torplatte (mitwachsen-plate.ts).
// Teil des Weltbaus (mitwachsen-world.ts).
// Spezifikation: docs/specs/mitwachsen.md („Was angezeigt wird“: Große Tore)

import { rand01 } from '../../lib/games/rng';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { liveOn } from '../../data/games/mitwachsen-live';
import type { Cell, Ground } from './mitwachsen-cell';
import { PLATE_HALF, PLATE_ROW } from './mitwachsen-plate';

/** Vorfeld je Welt: Boden in ihrem Material vor dem Zugang (der Wald legt einen schmalen Waldweg) */
export const APRON: Record<GateId, Ground> = {
  eis: 'snow',
  sand: 'sand',
  wasser: 'sand',
  lava: 'basalt',
  hoehle: 'cave',
  wald: 'path',
  wolken: 'cloud',
  pilze: 'moss',
};
const APRON_ROWS = 6; // so viele Reihen reicht das Vorfeld in die Lichtung
/** So viele Reihen des Gangs hinter der Torreihe gehören zum Zugang (Becken, Stufen, Platten …): ohne Blumen und Büschel */
export const GATE_FLOOR = 4;

export type Place = { id: GateId; at: (u: number, t: number) => Point; depth: number };

/**
 * Platz der Plattenreihe vor dem Lavator (Lava-Welt, #96; die Platten legt Aufgabe 5): `rows` Felder neben dem Weg zur
 * Torplatte, quer bei `u` (links neben ihr, rechts sitzt der Bote, `BESIDE` in mitwachsen-bay.ts), von der Reihe der
 * Torplatte (`PLATE_ROW`) nach vorn in die Lichtung
 */
export const LAVA_ROW = { u: -(PLATE_HALF + 1), rows: 7 } as const;
/** Felder der Plattenreihe vor dem Tor `p` (`at(u, t)`, Torreihe bei `depth`), die an der Torplatte zuerst */
export const lavaRow = (p: Pick<Place, 'at' | 'depth'>): Point[] =>
  Array.from({ length: LAVA_ROW.rows }, (_, i) => p.at(LAVA_ROW.u, p.depth - PLATE_ROW - i));

/**
 * Bucht vor dem Zugang `p` frei machen (Gras der Lichtung, quer zum Tor von u0 bis u1, nach vorn bis dorthin, wo
 * schon Lichtung ist; vor der Platte auch Reihe 3, wo sie höher, versperrt oder Wasser ist: So verdeckt nichts davor
 * die Platte und man kommt geradeaus hin, Blumen dort bleiben), das Vorfeld darauf legen und die Torplatte hinein: Reihe `PLATE_ROW` vor der Tür, quer von −`PLATE_HALF`
 * bis `PLATE_HALF`, alle Felder auf Höhe 1, begehbar, ohne Deko und Büschel
 */
export function forecourt(seed: number, map: Map<string, Cell>, p: Place, [u0, u1]: readonly [number, number]) {
  for (let u = u0; u <= u1; u++)
    for (let t = p.depth - 1; t >= p.depth - 60; t--) {
      const [x, y] = p.at(u, t);
      const c = map.get(`${x},${y}`);
      // weiter innen ist schon Lichtung; vor der Platte (Reihe 3) nur, wenn man dort eben und frei auf sie zugeht
      // (Wasser der Lichtung liegt auf Höhe 0)
      const flat = c?.h === 1 && !c.solid;
      if (
        c?.region === 'lichtung' &&
        t < p.depth - 2 &&
        (flat || Math.abs(u) > PLATE_HALF || t < p.depth - (PLATE_ROW + 1))
      )
        break;
      map.set(`${x},${y}`, { h: 1, ground: 'grass', deco: null, region: 'lichtung', solid: false });
    }
  if (p.id === 'eis') clearSledLane(map, p);
  if (p.id === 'wald') clearTraktorLane(map, p);
  apron(seed, map, p.id, p.at, p.depth);
  if (p.id === 'lava' && liveOn('lava')) clearRow(map, p);
  for (let u = -PLATE_HALF; u <= PLATE_HALF; u++) {
    const [x, y] = p.at(u, p.depth - PLATE_ROW);
    const c = map.get(`${x},${y}`)!; // eben gesetzt: Die Bucht reicht immer bis Reihe 2
    map.set(`${x},${y}`, { ...c, h: 1, deco: null, solid: false, tufts: 0, plate: p.id });
  }
}

/**
 * Vorfeld des Lavators: Platz für die Plattenreihe (`lavaRow`), eben, frei und begehbar, Gras der Lichtung, auch wo der
 * Felsring neben dem Tor nach innen ragt (nie Tor oder Turm); nur mit `LAVA_LIVE` (sonst bleibt die Lichtung des Kindes,
 * wie sie ist)
 */
function clearRow(map: Map<string, Cell>, p: Place) {
  for (const [x, y] of lavaRow(p)) {
    const c = map.get(`${x},${y}`);
    if (!c || c.gate || c.part || (c.region !== 'lichtung' && c.region !== 'border')) continue;
    const ground = c.ground === 'basalt' ? 'basalt' : 'grass';
    map.set(`${x},${y}`, { h: 1, ground, deco: null, region: 'lichtung', solid: false, tufts: 0 });
  }
}

/**
 * Gasse des Schlittens vor dem Eistor (#197 H1, runde Schneespur): Seine Strecke läuft durch die Tür bei u = −2 der
 * Torplatte (`trackAt` in mitwachsen-ride-sled.ts) gerade in die Lichtung. Lag dort gleich
 * hinter der Tür ein Teich, Busch, Baum oder Fels, musste sie auf ein, zwei Reihen ausweichen, ihr Bogen wurde zum
 * Haken (Halbmesser bis 0,5 Feld). Darum bleibt vor dem Eistor ein Platz `rows` Reihen tief frei, quer `wide` Felder
 * zu beiden Seiten der Mitte, auf der Seite der Strecke `side` (dort biegt sie oft ab): Gras der Lichtung, eben, ohne
 * Zierde, Teich oder Busch. Für jede Welt gleich, mit und ohne Paket der Eis-Welt (die Lichtung bleibt dieselbe); nie
 * Tor oder Turm, Fels des Rands nur in der Breite der Bucht
 */
export const SLED_LANE = { rows: 9, wide: 5, side: 7 } as const;
export function clearSledLane(map: Map<string, Cell>, p: Place) {
  const [ox, oy] = p.at(0, 0);
  const out = [p.at(0, 1)[0] - ox, p.at(0, 1)[1] - oy] as const;
  const across = [p.at(1, 0)[0] - ox, p.at(1, 0)[1] - oy] as const;
  const lane = 2 * (out[1] * across[0] - out[0] * across[1]); // u der Strecke, wie `trackAt`
  const [u0, u1] = lane < 0 ? [-SLED_LANE.side, SLED_LANE.wide] : [-SLED_LANE.wide, SLED_LANE.side];
  for (let r = 1; r <= SLED_LANE.rows; r++)
    for (let u = u0; u <= u1; u++) {
      const [x, y] = p.at(u, p.depth - r);
      const c = map.get(`${x},${y}`);
      // Fels des Rands nur in der Breite der Bucht (dort ist er ohnehin frei), weiter außen bleibt der Felsring
      const rock = c?.deco === 'rock' && Math.abs(u) <= SLED_LANE.wide;
      if (!c || c.gate || c.part || (c.region !== 'lichtung' && !rock) || (c.deco === 'rock' && !rock)) continue;
      map.set(`${x},${y}`, { h: 1, ground: 'grass', deco: null, region: 'lichtung', solid: false });
    }
}

/**
 * Hofplatz des Traktors vor dem Tor im Spechtbaum (#199, wackeliger Browser-Test „Traktor fährt vom Bett über die
 * Baumscheibe ins Waldbett“): Seine Spur durchs Tor läuft gerade neben der Torplatte vorbei (quer `BESIDE`, `lanesOf` in
 * worlds/wald/mitwachsen-traktor.ts) bis mindestens eine Reihe vor sie, dann schwingt er in die Lichtung. Lag dort ein
 * Teich, Baum, Busch oder Hügel (die Bucht ist neben der Platte nur bis zu ihrer Reihe frei), fand er in etwa 1 von 60
 * Welten keinen Weg: kein Traktor, die Wald-Welt ging nicht auf. Darum bleibt vor dem Tor im Spechtbaum ein Platz `rows`
 * Reihen tief und quer `wide` Felder zu beiden Seiten der Mitte frei: Teich, Hindernis, hohe Zierde oder Hügel dort
 * werden ebenes Gras der Lichtung, auch Fels des Rands, der in den Platz ragt; flache Zierde (Blumen, Farn, Pilze) und
 * ebenes Gras bleiben, wie sie sind. Für jede Welt gleich; nie Tor oder Turm
 */
export const TRAKTOR_LANE = { rows: 8, wide: 4 } as const;
const FLAT_DECO: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern', 'mushroom']);
export function clearTraktorLane(map: Map<string, Cell>, p: Place) {
  for (let r = 1; r <= TRAKTOR_LANE.rows; r++)
    for (let u = -TRAKTOR_LANE.wide; u <= TRAKTOR_LANE.wide; u++) {
      const [x, y] = p.at(u, p.depth - r);
      const c = map.get(`${x},${y}`);
      // auch Fels des Rands, der in den Platz ragt (wie die Gasse des Schlittens); weiter außen bleibt der Felsring
      if (!c || c.gate || c.part || (c.region !== 'lichtung' && c.deco !== 'rock')) continue;
      const free =
        c.region === 'lichtung' && c.h === 1 && !c.solid && c.ground !== 'water' && (!c.deco || FLAT_DECO.has(c.deco));
      if (!free) map.set(`${x},${y}`, { h: 1, ground: 'grass', deco: null, region: 'lichtung', solid: false });
    }
}

/** Vorfeld des Zugangs `id` in `map` legen: `at(u, t)` Feld quer zum Tor (u) und nach außen (t), Torreihe bei `depth` */
function apron(seed: number, map: Map<string, Cell>, id: GateId, at: (u: number, t: number) => Point, depth: number) {
  const [half, shrink] = id === 'wald' ? [1.6, 0.15] : [4, 0.55]; // halbe Breite an der Torreihe, Abnahme je Reihe
  for (let r = 0; r < APRON_ROWS; r++)
    for (let u = -6; u <= 6; u++) {
      const [x, y] = at(u, depth - 1 - r);
      const c = map.get(`${x},${y}`);
      if (!c || c.region !== 'lichtung' || c.ground === 'water' || c.solid) continue;
      if (Math.abs(u) > half - r * shrink + (rand01(seed, x, y, 61) - 0.5) * 1.4) continue;
      map.set(`${x},${y}`, { ...c, ground: APRON[id], tufts: undefined, deco: c.deco === 'flower' ? null : c.deco });
    }
}
