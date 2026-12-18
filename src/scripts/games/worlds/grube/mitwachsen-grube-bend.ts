// Gleis der Grubenbahn auf dem Bogen (#175 Aufgabe D3) – rein und deterministisch: Aus der Treppe der Runde, die die
// Grotte festlegt (`Cell.lane`, rechtwinklig, worlds/hoehle/mitwachsen-lane.ts), wird mit dem gemeinsamen Bogen-Modul
// (src/lib/games/bend.ts: zweimal gleitend gemittelt, Ecken als Kreisbögen, `bendLine`) ein geschwungenes, geschlossenes
// Gleis. Das gerade Stück am Halt bleibt genau auf seinen Feldern (`capsOf`), so schließt sich die Runde am Sitz ohne
// Knick. Im engen Glitzergang hat der Bogen kaum Platz: Wo er über ein Feld führte, das nicht frei ist (Pfosten,
// Zaunkristalle, Fels; die Felder der Schranke an den Enden des Gangs sind frei, wo er sie quert, werden sie Klingeltor),
// oder eine Schiene darüber ragte, wird das Fenster dort Schritt für Schritt schmaler und zuletzt der Bogen enger (bis
// `LAST_BEND` im Bogen-Modul); auf der offenen Strecke läuft er weit. Schwellen über so einem Feld enden kürzer. Für die Regeln zählen die
// Felder unter dem Bogen (`path`, je Feld ein Schritt in x oder y, jedes nur einmal), das Bild zeichnet Schienen und
// Schwellen des schmalen Gleises als feines Modell genau auf dem Bogen (`fine`, im Raster von einem Achtel Feld,
// src/lib/games/rail-fine.ts). Funkel setzt seinen Bogen aus den Punkten der Mittellinie (`Lane.spots`) wieder zusammen
// (`spotsCurve`, mitwachsen-funkel.ts). Teil des Pakets der Grubenbahn.
// Spezifikation: docs/specs/mitwachsen.md („Die Grubenbahn Funkel“, Gleis im Bogen; „Fahren auf dem Bogen“)

import { LAST_BEND, bendLine, capsOf, nearestOf, type Faults } from '../../../../lib/games/bend';
import { slantLine } from '../../../../lib/games/bend-slant';
import { roundPath, spreadArcs, type Curve, type Spot } from '../../../../lib/games/curve';
import { TEXEL, along, railMarks, railSheets, type Fine, type RailGauge } from '../../../../lib/games/rail-fine';
import type { Point } from '../../../../data/games/mitwachsen';

/**
 * Das schmale Gleis der Grubenbahn: Schienen je drei Sechzehntel neben der Mittellinie (auf einer Geraden in Spalte 2
 * und 5 des Felds, die Höhlenbahn in Spalte 1 und 6), kurze Schwellen, zwei je Feld
 */
export const GRUBE_GAUGE: RailGauge = { gauge: 0.1875, sleeper: { half: 0.34, depth: 0.16, every: 0.5, first: 0.25 } };
/** So fein (Felder längs des Bogens) liegen die Punkte der Mittellinie (`Lane.spots`) */
export const SPOT_STEP = 1 / 8;
/** Vom festen Stück am Halt an wird das Fenster je Punkt der Treppe um so viel breiter (`capsOf`): weich, aber bald weit */
const CAP_RATE = 1;

/** Was das Gleis über die Felder wissen muss (wie sie nach dem Graben sind) */
export type LoopGround = {
  /** liegt der Punkt `i` der Treppe fest (das gerade Stück am Halt)? */
  fixed(i: number): boolean;
  /**
   * geht die Linie genau durch die Mitte des Punkts `i` der Treppe (`slantLine`: fest, dazu die Klingeltore und die
   * Felder davor bzw. danach, #197 H3)? Ohne: wie `fixed`
   */
  pinned?(i: number): boolean;
  /** darf der Bogen über das Feld (x, y) führen, das nicht in der Treppe ist (frei und eben)? */
  free(x: number, y: number): boolean;
  /** darf eine Schiene oder Schwelle über das Feld (x, y) ragen (frei, kein Pfosten, kein Kristall, kein Fels)? */
  foot(x: number, y: number): boolean;
  /** Höhe des Bodens auf (x, y) */
  h(x: number, y: number): number;
  /**
   * Zu welchem Ende des Gangs gehört das Feld (x, y) der Schranke (Ende des Gangs oder Pfosten daneben; undefined
   * abseits der Schranke)? Je Ende quert der Bogen höchstens eins davon: Jedes gequerte wird Klingeltor, und ein Tor
   * steht nur auf einem Feld je Ende (`gangOf`); ein zweites wäre ein unsichtbar fester Platz
   */
  gate?(x: number, y: number): 'in' | 'out' | undefined;
};

/**
 * Das Gleis der Runde auf dem Bogen: die Felder unter ihm (`path`, vom Sitz einmal herum zurück zum Sitz, das letzte
 * Feld wieder das erste), je Feld die Punkte der Mittellinie (`spots`, das letzte Feld ohne: es ist das erste; das Feld
 * davor trägt die Punkte bis zur Mitte des Sitzes), je Feld die Quader des feinen Gleises (`fine`, das letzte Feld ohne)
 * und der Bogen selbst; `how` wie es liegt: rund aus Schrägen und Bögen (`slant`, `slantLine`, #197 H3), wie bis H3
 * geglättet (`smooth`, `bendLine`, Notfall in `bendLoop`) oder genau auf der Treppe (`stair`, `stairLoop`)
 */
export type LoopLay = {
  path: Point[];
  spots: [number, number][][];
  fine: Fine[][];
  curve: Curve;
  how: 'slant' | 'smooth' | 'stair';
};

const keyOf = (x: number, y: number) => `${x},${y}`;
const round3 = (v: number) => Math.round(v * 1000) / 1000 + 0;

/**
 * Wo das Gleis aus der Treppe `g` nicht passt (für `bendLine`, Index in `pts`): ein Feld unter dem Bogen außerhalb der
 * Treppe, das nicht frei ist oder anders hoch als die Treppe dort, ein Feld doppelt (außer Anfang und Ende, beides der
 * Sitz), ein zweites Feld der Schranke am selben Ende des Gangs (`LoopGround.gate`); mit `feet` dazu ein Stück Schiene über einem Feld, über das sie nicht ragen darf (Schwellen enden dort kürzer)
 */
function faultsOf(g: readonly Point[], ground: LoopGround, feet: boolean): Faults {
  const inG = new Set(g.map((p) => keyOf(...p)));
  return (pts, curve, path) => {
    const bad: number[] = [];
    const near = (p: Point) => nearestOf(pts, p[0], p[1]);
    const seen = new Set<string>();
    const ends = new Map<'in' | 'out', string>();
    path.forEach((p, i) => {
      const k = keyOf(...p);
      if (i < path.length - 1 && seen.has(k)) bad.push(near(p));
      seen.add(k);
      const end = ground.gate?.(...p);
      if (end && (ends.get(end) ?? k) !== k) bad.push(near(p));
      else if (end) ends.set(end, k);
      if (inG.has(k)) return;
      const j = near(p);
      const q = g[j]!;
      if (!ground.free(...p) || ground.h(...p) !== ground.h(...q)) bad.push(j);
    });
    if (bad.length || !feet) return bad;
    // Schienen: jedes Feld unter ihnen ist ein Feld des Bogens oder eins, über das sie ragen dürfen
    const own = new Set(path.map((p) => keyOf(...p)));
    const done = new Map<string, boolean>();
    const line = along(curve, path, SPOT_STEP);
    for (const m of railMarks(line, GRUBE_GAUGE, 0, TEXEL)) {
      if (!m.layer) continue; // Schwellen enden über so einem Feld kürzer (`railTexels` mit `clip`)
      const [cx, cy] = [Math.round(m.x), Math.round(m.y)];
      const k = keyOf(cx, cy);
      if (own.has(k)) continue;
      let ok = done.get(k);
      if (ok === undefined) done.set(k, (ok = ground.foot(cx, cy)));
      const q = line[m.owner]!;
      if (!ok) bad.push(nearestOf(pts, q.x, q.y));
    }
    return bad;
  };
}

/**
 * Das Gleis der Runde aus der Treppe `g` (Felder vom Sitz einmal herum zurück zum Sitz, je eins neben dem vorigen) auf
 * dem Bogen: zuerst aus schrägen Geraden und Kreisbögen (`slantLine`, #197 H3: Die Stufen der gewellten Wand werden
 * Schrägen, jede Ecke ein Bogen von meist 3 Feldern, nie unter 2; die Grotte hält dafür um den geplanten Bogen Platz,
 * worlds/hoehle/mitwachsen-lane.ts), mit allem geprüft (Felder, Schienen, Schranke). Nur wenn das nicht geht (in keiner
 * der Seeds 1–900), wie bis #197 H3 geglättet (`bendLine`): mit allem, dann ohne die Schienen zu prüfen, zuletzt genau
 * auf der Treppe mit engen Bögen an den Ecken (das passt immer: Jede Ecke bleibt in ihrem Feld). Undefined nur ohne
 * Treppe
 */
export function bendLoop(g: readonly Point[], ground: LoopGround): LoopLay | undefined {
  if (g.length < 3) return undefined;
  const caps = capsOf(g.length, (i) => ground.fixed(i), CAP_RATE);
  const slant = slantLine(g, faultsOf(g, ground, true), (i) => (ground.pinned ?? ground.fixed)(i));
  const laid =
    slant ??
    bendLine(g, faultsOf(g, ground, true), undefined, caps) ??
    bendLine(g, faultsOf(g, ground, false), undefined, caps) ??
    bendLine(
      g,
      faultsOf(g, ground, false),
      undefined,
      g.map(() => 0),
    );
  if (!laid) return undefined;
  const { curve, path } = laid;
  const line = along(curve, path, SPOT_STEP);
  const spots: [number, number][][] = path.map(() => []);
  for (const q of line) spots[q.k]!.push([round3(q.x), round3(q.y)]);
  // das letzte Feld ist wieder der Sitz: Die Punkte bis zu seiner Mitte (die Runde schließt sich dort gerade) trägt das
  // Feld davor, so liegt jeder Punkt der Mittellinie genau einmal in der Reihe
  const cells = path.slice(0, -1);
  const own = [...spots.slice(0, -2), [...spots.at(-2)!, ...spots.at(-1)!]];
  const fine = railSheets(
    cells,
    own,
    (x, y) => ground.h(x, y),
    GRUBE_GAUGE,
    true,
    (x, y) => ground.foot(x, y),
  );
  return { path, spots: own, fine, curve, how: slant ? 'slant' : 'smooth' };
}

/**
 * Notfall, wenn `bendLoop` nichts findet (gibt es in keiner Welt): das Gleis genau auf der Treppe `g` (vom Sitz einmal
 * herum zurück zum Sitz), je Feld seine Mitte als Punkt der Mittellinie, das letzte Feld dazu die des Sitzes
 */
export function stairLoop(g: readonly Point[], ground: Pick<LoopGround, 'h' | 'foot'>): LoopLay {
  const path = g.map(([x, y]): Point => [x, y]);
  const cells = path.slice(0, -1);
  const spots = cells.map((p, i): [number, number][] => [
    [p[0], p[1]],
    ...(i === cells.length - 1 ? [[path[0]![0], path[0]![1]] as [number, number]] : []),
  ]);
  return {
    path,
    spots,
    fine: railSheets(
      cells,
      spots,
      (x, y) => ground.h(x, y),
      GRUBE_GAUGE,
      true,
      (x, y) => ground.foot(x, y),
    ),
    curve: roundPath(g, LAST_BEND),
    how: 'stair',
  };
}

/** So weit (Felder) rundet `spotsCurve` die Ecken zwischen den Punkten der Mittellinie: weiter als jeder Bogen des Gleises */
const SPOT_ROUND = 50;

/**
 * Der Bogen einer Runde, zusammengesetzt aus den Punkten der Mittellinie je Feld (`spots`, in Reihe vom Sitz an, je ein
 * Achtel Feld): `curve` vom Sitz einmal herum zurück zum Sitz (aus `roundPath`: Je zwei Nachbarn teilen sich das Stück
 * zwischen ihnen, der Bogen folgt dem gelegten genau, auf einer Geraden bleibt er gerade), `arcs` je Feld der Runde
 * samt dem Sitz am Ende die Stelle darauf (wie `cellsAlong`: die Mitte der Strecke über dem Feld, sanft gemittelt).
 * Undefined mit weniger als zwei Punkten
 */
export function spotsCurve(
  spots: readonly (readonly (readonly [number, number])[])[],
): { curve: Curve; arcs: number[] } | undefined {
  const first = spots[0]?.[0];
  if (!first) return undefined;
  const pts: Spot[] = [];
  const spans: [number, number][] = [];
  let s = 0;
  const add = (q: readonly [number, number]) => {
    const last = pts.at(-1);
    if (last) {
      const d = Math.hypot(q[0] - last[0], q[1] - last[1]);
      if (d < 1e-6) return;
      s += d;
    }
    pts.push(q);
  };
  for (const list of spots) {
    const from = s;
    list.forEach(add);
    spans.push([from, s]);
  }
  // zurück zum Sitz: die Mitte des ersten Felds
  const from = s;
  add(first);
  spans.push([from, s]);
  if (pts.length < 2) return undefined;
  const curve = roundPath(pts, SPOT_ROUND);
  const k = curve.length / Math.max(1e-9, s); // Sehnen gegen Bogen: gleicht die Stellen an die Länge an
  return {
    curve,
    arcs: spreadArcs(
      spans.map(([a, b]) => [a * k, b * k]),
      curve.length,
    ),
  };
}
