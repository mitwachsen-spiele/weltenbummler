// Strecke des Schlittens im Gletscherkessel und der freie Platz hinter seinem Halt – rein und deterministisch, im Bau des Kessels
// ganz zuletzt (nach Glockenspiel, vor Wohnplätzen und Wohnorten der Tiere): So wird nichts neu gewürfelt, und
// gespeicherte Schneemänner bleiben, wo sie sind. Die Strecke ist eine Schneespur neben der Rutschspur: vom ersten
// Feld hinter dem Tor gerade durch den Gang (zwei Felder neben der Rutschspur, `trackU`), dann auf dem günstigsten Weg
// (Suche mit Kosten) bis an den Halt. Hinter dem Halt bleibt ein Platz frei (3 × 2 Felder, `yardOf`), gleich neben der
// Plattform des Eis-Portals am Schneebett (dort sieht man den Halt vom Bett aus), auf der Seite der Strecke; die Strecke
// läuft gerade auf ihn zu. Bis Issue 25 stand dort der Schlittenschuppen; heute steht nur ein Laternenpfahl auf einem
// seiner Felder (`postOf`). Auf Strecke und Platz weichen nur
// Tannen und Eisblöcke; Felder der Strecke tragen `ride`. Den Pfahl zeigt erst das Fahrzeug (ein Körper, keine
// Zierde im Feld). Auf der Lichtung liegt die Strecke nie im Feld (mitwachsen-sled-route.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Schlitten“)

import { fromKey } from '../../../../lib/games/chunks';
import type { Point } from '../../../../data/games/mitwachsen';
import type { RideId } from '../../../../data/games/mitwachsen-rides';
import type { Cell } from '../../mitwachsen-cell';
import type { Gang, KesselPlace } from '../../mitwachsen-pack-types';
import { key } from './mitwachsen-flood';

/** Lage des Tals samt Mitte (t im Gang), wie `placeKessel` sie liefert */
type Valley = KesselPlace & { centre: number };

/**
 * So weit (Luftlinie) liegt die Mitte des Platzes hinter dem Halt von der Mitte der Plattform des Eis-Portals am Schneebett:
 * `near` bis `far`; findet sich dort kein Halt mit geradem Anlauf (`APPROACH`), bis `wide` (#197 H1: sonst bog die
 * Strecke als Haken in den Halt)
 */
export const YARD_NEAR = { near: 4, far: 9, wide: 12 } as const;
/** Die Strecke hält mindestens so viele Felder Abstand zur Rutschspur (Schachbrett-Abstand) */
export const SLIDE_GAP = 2;
/** … und so viele zu Plattformen des Eis-Portals (am Gegenstück, das auf der Achse der Rutschspur steht: |u| ≥ 4) */
const PLATFORM_GAP = 3;
const RIDE: RideId = 'schlitten';
/** Kosten eines Felds, auf dem eine Tanne oder ein Eisblock weichen müsste (lieber außen herum) */
const CLEAR = 12;
/** Kosten eines Felds neben einem Schneehaufen, Kristall, einer Fischkiste oder einem Eiszapfen */
const BESIDE_THING = 3;
/**
 * Runde Schneespur (#197 H1, Mindesthalbmesser `ROUND` im Bogen-Modul): So viele Felder läuft die Strecke gerade auf den
 * Halt zu (vorher eins: Sie bog als Haken kurz vor dem Halt ein) und hinter der Mündung des Gangs gerade weiter in den
 * Kessel (vorher keins: Sie versetzte sich gleich hinter dem Gang um ein Feld, und die Wände des Gangs ließen den Bogen
 * nicht ausholen)
 */
export const APPROACH = 5;
export const MOUTH_RUN = 4;
/** Aufpreis je verbotenem Feld bis `ROOM` Felder (Schachbrett) um ein Feld: Die Strecke bleibt in der Mitte freier Flächen */
const CROWD = 1;
const ROOM = 2;
/** So weit (Schachbrett) neben der Strecke weichen Tannen, Eisblöcke und Schneewehen: Dort holt ihr Bogen aus (#197 H1) */
export const SLED_BAND = 2;
/** So viel teurer ist ein Halt, auf den die Strecke gegen ihre Richtung zuläuft (vom Gang aus gesehen; ganz entgegen) */
const AGAINST = 300;

const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * Gang-u der Strecke: Sie liegt in der Bucht vor dem Tor bei u = −2 der Torplatte (`plateRow`, u wächst nach
 * [−out.y, out.x]); `gang.at` zählt u in Richtung von x bzw. y. Je nach Lage des Tors ist das +2 oder −2.
 */
export function trackU(gang: Pick<Gang, 'at'>): number {
  const [ox, oy] = gang.at(0, 0);
  const out = [gang.at(0, 1)[0] - ox, gang.at(0, 1)[1] - oy] as const;
  const across = [gang.at(1, 0)[0] - ox, gang.at(1, 0)[1] - oy] as const;
  return -2 * (across[0] * -out[1] + across[1] * out[0]);
}

/**
 * Felder des freien Platzes hinter dem Halt `stop`, auf den die Strecke aus Richtung `[dx, dy]` (vom vorletzten Feld zum Halt)
 * zuläuft: 3 Felder breit, 2 tief, gleich hinter dem Halt
 */
export function yardOf([sx, sy]: Point, [dx, dy]: Point): Point[] {
  const out: Point[] = [];
  for (let a = 1; a <= 2; a++) for (let b = -1; b <= 1; b++) out.push([sx + dx * a - dy * b, sy + dy * a + dx * b]);
  return out;
}

/**
 * Feld des Laternenpfahls am Halt `stop` (Richtung wie bei `yardOf`): schräg hinter dem Halt, auf dem freien Platz. Das
 * Feld gleich hinter dem Halt bleibt frei, dorthin läuft das Zugtier aus, wenn der Schlitten ankommt
 */
export const postOf = ([sx, sy]: Point, [dx, dy]: Point): Point => [sx + dx - dy, sy + dy + dx];

/** Ist das Feld ein Eisblock zum Klettern (eine Stufe über dem Schnee, kein See, kein Eisberg)? */
const isBlock = (c: Cell) => c.ground === 'ice' && c.h >= 2 && !c.solid && !c.color && !c.slide;
/** Muss hier etwas weichen (Tanne, Eisblock)? */
export const blocked = (c: Cell) => c.tree === 'snowpine' || isBlock(c);
/** Das Feld, wenn Tanne oder Eisblock geweicht sind: Schnee auf seiner Höhe (der Block sinkt auf den Schnee ringsum) */
export const cleared = (c: Cell): Cell =>
  c.tree === 'snowpine'
    ? { ...c, deco: null, solid: false, tree: undefined }
    : isBlock(c)
      ? { ...c, ground: 'snow', h: c.h - 1 }
      : c;

/** Alle Felder bis `r` (Schachbrett) um die Felder `cells` */
function grow(cells: Iterable<string>, r: number): Set<string> {
  const out = new Set<string>();
  for (const k of cells) {
    const [x, y] = fromKey(k);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) out.add(key(x + dx, y + dy));
  }
  return out;
}

/** Die Felder `cells` samt einem Feld ringsum: Dort wohnt kein Tier, so fahren die Bögen von Schlitten und Raupe frei (#175 D4) */
export const besideSled = (cells: Iterable<string>): Set<string> => grow(cells, 1);

/**
 * Wo die Strecke nie liegt: Rutschspur und `SLIDE_GAP − 1` daneben, Plattformen samt `PLATFORM_GAP − 1`, Wiese,
 * Klangstein, Fischkisten und Eiszapfen samt Nachbarn; außerdem jedes Feld, das nicht blanker Boden des Kessels ist
 * (Seen, Eisfall, Eisberg, Wasser, Festes außer Tannen)
 */
function forbidden(cells: readonly Point[], map: ReadonlyMap<string, Cell>) {
  const pick = (f: (c: Cell) => boolean) => cells.map(([x, y]) => key(x, y)).filter((k) => f(map.get(k)!));
  const near = new Set([
    ...grow(
      pick((c) => !!c.slide),
      SLIDE_GAP - 1,
    ),
    ...grow(
      pick((c) => !!c.portal),
      PLATFORM_GAP - 1,
    ),
    ...grow(
      pick((c) => !!c.garden || c.deco === 'klangstein' || c.deco === 'fishcrate' || c.deco === 'icicle'),
      1,
    ),
  ]);
  return (x: number, y: number) => {
    const c = map.get(key(x, y));
    if (!c || c.region !== 'eis' || near.has(key(x, y)) || c.ground === 'water' || c.deco === 'bed') return true;
    if (c.solid) return c.tree !== 'snowpine';
    return c.ground === 'ice' && !isBlock(c);
  };
}

/**
 * Strecke und freien Platz hinter dem Halt in die Karte bauen (`map`, der fertige Kessel): Liefert die Felder von Strecke und Platz
 * (als "x,y"; dort wohnt kein Tier). Findet sich kein Platz, bleibt alles, wie es war (dann gibt es keinen Schlitten).
 */
export function sledGround(gang: Gang, place: Valley, map: Map<string, Cell>): ReadonlySet<string> {
  const u = trackU(gang);
  const straight: Point[] = [];
  let t = gang.depth + 1;
  for (; t < place.centre && map.get(key(...gang.at(u, t)))?.region !== 'eis'; t++) straight.push(gang.at(u, t));
  const mouth = gang.at(u, t);
  const no = forbidden(place.cells, map);
  if (no(...mouth)) return new Set();
  const height = (x: number, y: number) => cleared(map.get(key(x, y))!).h;
  // hinter der Mündung gerade weiter in den Kessel, solange es geht (`MOUTH_RUN`)
  const run: Point[] = [mouth];
  for (let k = 1; k <= MOUTH_RUN; k++) {
    const p = gang.at(u, t + k);
    if (no(...p) || Math.abs(height(...p) - height(...run.at(-1)!)) > 1) break;
    run.push(p);
  }
  const crowd = crowdOf(no);
  const near = yardSpots(gang, place, map, no, height, run.at(-1)!, YARD_NEAR.far);
  const wide = yardSpots(gang, place, map, no, height, run.at(-1)!, YARD_NEAR.wide);
  // zuerst mit geradem Anlauf auf den Halt (`APPROACH` Felder), nah an der Plattform, dann weiter weg, dann mit kürzerem
  // Anlauf bis auf ein Feld; zuletzt auch mit Kehre davor wie bisher: Es gibt immer eine Strecke, wo es vorher eine gab
  const shorter = (turn: boolean) =>
    Array.from({ length: APPROACH - 1 }, (_, k) => ({ approach: APPROACH - 1 - k, spots: near, turn }));
  const passes = [
    { approach: APPROACH, spots: near, turn: false },
    { approach: APPROACH, spots: wide, turn: false },
    ...shorter(false),
    { approach: APPROACH, spots: near, turn: true },
    ...shorter(true),
  ];
  for (const { approach, spots, turn } of passes)
    for (const { stop, dir, shed } of spots) {
      const lane = Array.from({ length: approach }, (_, k): Point => [
        stop[0] - dir[0] * (approach - k),
        stop[1] - dir[1] * (approach - k),
      ]);
      // der Anlauf: erlaubt, je Schritt höchstens eine Stufe (das Feld vor dem Halt ist eben, `yardSpots`)
      if (lane.some(([x, y], k) => no(x, y) || Math.abs(height(x, y) - height(...(lane[k + 1] ?? stop))) > 1)) continue;
      // die Strecke kommt von hinten an den Anlauf: seine Felder samt Nachbarn quer sind für den Weg gesperrt
      const shut = new Set(
        [
          ...shed,
          stop,
          ...[stop, ...lane.slice(1)].flatMap(([x, y]) => N4.map(([dx, dy]): Point => [x + dx, y + dy])),
        ].map((p) => key(...p)),
      );
      const before = lane[0]!;
      shut.delete(key(...before));
      if (run.some((p) => shut.has(key(...p)))) continue;
      const from = run.at(-1)!;
      const way = cheapest(from, before, (x, y) => no(x, y) || shut.has(key(x, y)), map, height, crowd);
      // der Weg davor läuft nicht gegen die Richtung des Halts, sonst kehrte er dicht davor (zuletzt doch, `turn`)
      if (!way || (!turn && against(way, dir))) continue;
      const track = induced([...straight, ...run.slice(0, -1), ...way, ...lane.slice(1), stop], height);
      for (const [x, y] of [...track, ...shed]) map.set(key(x, y), cleared(map.get(key(x, y))!));
      clearFront(
        map,
        frontOf(stop, lane.at(-1)!).filter(([x, y]) => !no(x, y)),
      );
      for (const [x, y] of track) map.set(key(x, y), { ...map.get(key(x, y))!, ride: RIDE });
      clearBand(track, map, no);
      return new Set([...track, ...shed].map((p) => key(...p)));
    }
  return new Set();
}

/** So viele Felder vor dem Anlauf zählen, ob der Weg gegen die Richtung des Halts läuft (`against`) */
const BACK = 8;
/** Läuft der Weg `way` auf seinen letzten `BACK` Feldern gegen die Richtung `dir` (Kosinus unter −0,2): eine Kehre vor dem Halt? */
function against(way: readonly Point[], dir: Point): boolean {
  const [a, b] = [way[Math.max(0, way.length - 1 - BACK)]!, way.at(-1)!];
  const [vx, vy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(vx, vy);
  return len > 0 && (vx * dir[0] + vy * dir[1]) / len < -0.2;
}

/** Aufpreis je Feld nach der Zahl verbotener Felder bis `ROOM` ringsum (`CROWD` je Feld), je Feld einmal gezählt */
function crowdOf(no: (x: number, y: number) => boolean) {
  const known = new Map<string, number>();
  return (x: number, y: number) => {
    const k = key(x, y);
    let n = known.get(k);
    if (n === undefined) {
      n = 0;
      for (let dy = -ROOM; dy <= ROOM; dy++) for (let dx = -ROOM; dx <= ROOM; dx++) if (no(x + dx, y + dy)) n += CROWD;
      known.set(k, n);
    }
    return n;
  };
}

/**
 * Neben der Strecke `track` weichen Tannen, Eisblöcke und Schneewehen bis `SLED_BAND` Felder weit (#197 H1, wie
 * `clearBeside` an der Runde der Schneeraupe): Dort holt der Bogen des Schlittens aus. Nicht auf verbotenen Feldern
 * (`no`), und nur, wo danach keine Stufe über eins zu einem Nachbarn entsteht (ein Eisblock ist auch Stufe eines Eisbergs)
 */
function clearBand(track: readonly Point[], map: Map<string, Cell>, no: (x: number, y: number) => boolean) {
  const on = new Set(track.map((p) => key(...p)));
  const near = new Set<string>();
  for (const [x, y] of track)
    for (let dy = -SLED_BAND; dy <= SLED_BAND; dy++)
      for (let dx = -SLED_BAND; dx <= SLED_BAND; dx++) near.add(key(x + dx, y + dy));
  for (const k of near) {
    const c = map.get(k);
    if (!c || on.has(k) || c.region !== 'eis') continue;
    const [x, y] = fromKey(k);
    if (c.deco === 'snowdrift' && !c.solid) {
      map.set(k, { ...c, deco: null });
      continue;
    }
    if (!blocked(c) || no(x, y)) continue;
    const after = cleared(c);
    const steep = N4.some(([dx, dy]) => {
      const n = map.get(key(x + dx, y + dy));
      return !!n && !n.solid && n.ground !== 'water' && Math.abs(n.h - after.h) > 1;
    });
    if (steep) continue;
    if (c.tree === 'snowpine')
      for (const lee of [1, 2]) {
        const n = map.get(key(x + lee, y));
        if (n?.deco === 'snowdrift') map.set(key(x + lee, y), { ...n, deco: null });
      }
    map.set(k, { ...after, deco: null });
  }
}

/** Vor Schlitten und Zugtier weichen Tannen und Eisblöcke samt den Schneewehen im Lee der Tanne: Nichts verdeckt sie */
function clearFront(map: Map<string, Cell>, cells: readonly Point[]) {
  for (const [x, y] of cells) {
    const c = map.get(key(x, y));
    if (!c || !blocked(c)) continue;
    const lee = c.tree === 'snowpine' ? [1, 2] : [];
    for (const d of lee) {
      const n = map.get(key(x + d, y));
      if (n?.deco === 'snowdrift') map.set(key(x + d, y), { ...n, deco: null });
    }
    map.set(key(x, y), cleared(c));
  }
}

type YardSpot = { stop: Point; dir: Point; shed: Point[]; cost: number };

/**
 * Felder vor Schlitten und Zugtier zur Kamera hin (sie schaut von Süden): je zwei Felder südlich vom Halt und vom Feld
 * davor. Steht dort etwas Hohes, verdeckt es das Fahrzeug (Issue 17: in 10 von 120 Tälern, sechsmal eine Tanne, viermal
 * ein Kristall)
 */
const frontOf = (stop: Point, before: Point): Point[] =>
  [stop, before].flatMap(([x, y]): Point[] => [
    [x, y + 1],
    [x, y + 2],
  ]);
/** So viel teurer ist ein Platz, vor dem etwas Festes steht, das nie weicht (Kristall, Schneehaufen, Kiste, Klippe) */
const HIDDEN = 1000;

/**
 * Plätze für den Halt mit seinem freien Platz, der beste zuerst: Mitte `YARD_NEAR` von der Plattform des Eis-Portals am Schneebett, auf der
 * Seite der Strecke (über die Rutschspur führt sie nie), alle Felder samt Halt und dem Feld davor eben und erlaubt.
 * Bevorzugt, wo nichts Festes vor dem Fahrzeug steht (zur Kamera hin, `frontOf`), dann wo am wenigsten weichen muss,
 * dann so nah wie möglich an der Plattform. Ohne Plattform keiner.
 */
function yardSpots(
  gang: Gang,
  { cells }: Valley,
  map: ReadonlyMap<string, Cell>,
  no: (x: number, y: number) => boolean,
  height: (x: number, y: number) => number,
  from: Point,
  far: number,
): YardSpot[] {
  const [ox, oy] = gang.at(0, 0);
  const across = [gang.at(1, 0)[0] - ox, gang.at(1, 0)[1] - oy] as const;
  const side = Math.sign(trackU(gang));
  const plate = cells.find(([x, y]) => {
    const p = map.get(key(x, y))?.portal;
    return p?.side === 'home' && p.at === 'centre';
  });
  if (!plate) return [];
  const spots: YardSpot[] = [];
  for (const stop of cells)
    for (const dir of N4) {
      const [cx, cy] = [stop[0] + dir[0] * 1.5 - plate[0], stop[1] + dir[1] * 1.5 - plate[1]];
      const r = Math.hypot(cx, cy);
      if (r < YARD_NEAR.near || r > far) continue;
      if ((cx * across[0] + cy * across[1]) * side <= 0) continue;
      const shed = yardOf(stop, dir);
      const all = [...shed, stop, [stop[0] - dir[0], stop[1] - dir[1]] as const];
      if (all.some(([x, y]) => no(x, y))) continue;
      const h = height(...stop);
      if (all.some(([x, y]) => height(x, y) !== h)) continue;
      // was vor dem Fahrzeug steht: Tannen und Eisblöcke weichen (zählen wie auf dem Platz), anderes Festes verdeckt es
      const front = frontOf(stop, all.at(-1)!).map((p) => map.get(key(...p)));
      const clear = [...all.map((p) => map.get(key(...p))), ...front].filter((c) => c && blocked(c)).length;
      const hidden = front.filter((c) => c?.solid && !blocked(c)).length;
      // läuft die Strecke gegen ihre Richtung auf den Halt zu (vom Ende des Gangs aus), müsste sie kehren (#197 H1)
      const [vx, vy] = [stop[0] - from[0], stop[1] - from[1]];
      const along = (vx * dir[0] + vy * dir[1]) / (Math.hypot(vx, vy) || 1);
      spots.push({ stop, dir, shed, cost: hidden * HIDDEN + clear * 100 + ((1 - along) / 2) * AGAINST + r });
    }
  return spots.sort((a, b) => a.cost - b.cost || a.stop[0] - b.stop[0] || a.stop[1] - b.stop[1]);
}

/**
 * Günstigster Weg von `from` nach `to` über erlaubte Felder (Schritte höchstens eine Stufe, nachdem Tannen und
 * Eisblöcke geweicht sind): jedes Feld 1, Tanne oder Eisblock darauf `CLEAR`, neben Haufen, Kristall, Kiste oder
 * Zapfen `BESIDE_THING`, Höhenwechsel 1 mehr. Ohne Weg undefined.
 */
export function cheapest(
  from: Point,
  to: Point,
  no: (x: number, y: number) => boolean,
  map: ReadonlyMap<string, Cell>,
  height: (x: number, y: number) => number,
  extra?: (x: number, y: number) => number,
): Point[] | undefined {
  const costs = new Map<string, number>(); // je Feld einmal: Die Suche fragt jedes von bis zu vier Seiten
  const cost = (x: number, y: number) => {
    const k = key(x, y);
    let n = costs.get(k);
    if (n === undefined) costs.set(k, (n = weigh(x, y)));
    return n;
  };
  const weigh = (x: number, y: number) => {
    const c = map.get(key(x, y))!;
    let n = 1 + (blocked(c) ? CLEAR : 0) + (c.deco === 'snowdrift' ? 1 : 0) + (extra?.(x, y) ?? 0);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const d = map.get(key(x + dx, y + dy));
        if (d && d.solid && d.tree !== 'snowpine' && d.region === 'eis') n += BESIDE_THING;
      }
    return n;
  };
  const dist = new Map<string, number>([[key(...from), 0]]);
  const prev = new Map<string, string>();
  const buckets: Point[][] = [[from]];
  for (let d = 0; d < buckets.length; d++)
    for (const [x, y] of buckets[d] ?? []) {
      if (dist.get(key(x, y)) !== d) continue;
      if (x === to[0] && y === to[1]) {
        const path: Point[] = [];
        for (let k: string | undefined = key(x, y); k; k = prev.get(k)) path.unshift(fromKey(k));
        return path;
      }
      for (const [dx, dy] of N4) {
        const [nx, ny] = [x + dx, y + dy];
        if (no(nx, ny) || Math.abs(height(nx, ny) - height(x, y)) > 1) continue;
        const nd = d + cost(nx, ny) + (height(nx, ny) !== height(x, y) ? 1 : 0);
        if (nd >= (dist.get(key(nx, ny)) ?? Infinity)) continue;
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(x, y));
        (buckets[nd] ??= []).push([nx, ny]);
      }
    }
  return undefined;
}

/**
 * Abkürzungen herausnehmen: Berührt ein Feld ein späteres (nicht das nächste), fällt alles dazwischen weg. So berührt
 * jedes Feld der Strecke nur seinen Vorgänger und Nachfolger, und eine Suche über die Felder mit `ride` findet genau sie.
 */
function induced(path: readonly Point[], height: (x: number, y: number) => number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i]!;
    out.push([x, y]);
    for (let j = path.length - 1; j > i + 1; j--) {
      const [jx, jy] = path[j]!;
      if (Math.abs(jx - x) + Math.abs(jy - y) === 1 && Math.abs(height(jx, jy) - height(x, y)) <= 1) {
        i = j - 1;
        break;
      }
    }
  }
  return out;
}
