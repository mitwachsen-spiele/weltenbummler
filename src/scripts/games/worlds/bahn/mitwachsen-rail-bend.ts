// Gleis der Höhlenbahn auf dem Bogen (#175 Aufgabe D2) – rein und deterministisch: Aus der Treppe der Felder, die die
// Trassen-Suche findet (mitwachsen-trace.ts, rechtwinklig), wird mit dem gemeinsamen Bogen-Modul (src/lib/games/bend.ts:
// zweimal gleitend gemittelt, Ecken als Kreisbögen, `bendLine`) ein geschwungenes Gleis, auch schräg; feste gerade
// Stücke (Gleis am Bahnsteig, Bucht mit Einschnitt und Tunnelportal, Tür) bleiben genau auf ihren Feldern (`capsOf`).
// Für die Regeln zählen die Felder unter dem Bogen (`bendRails`: Felder je ein Schritt in x oder y, Höhe je Feld mit
// Rampen höchstens einer Stufe je `LINE.ramp` Felder, auf der Lichtung mit Einschnitt), das Bild zeichnet Schienen und
// Schwellen als feines Modell genau auf dem Bogen, seit #188 Aufgabe F2 glatt ohne Raster (`railSheets`: Schienen als
// durchgehende Bänder, Schwellen als gedrehte Rechtecke; Schwellen ragen dabei über den Rand ihres Felds, die Felder
// darunter müssen frei sein und gleich hoch werden). Der Zug setzt seinen Bogen aus den Punkten der Mittellinie (`Rail.spots`) wieder zusammen
// (mitwachsen-train-line.ts). Teil des Pakets der Bahn.
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Gleis als Boden; „Fahren auf dem Bogen“)

import { bendLine, capsOf, nearestOf } from '../../../../lib/games/bend';
import { cornerLine } from '../../../../lib/games/bend-corner';
import type { Curve, Spot } from '../../../../lib/games/curve';
import {
  TEXEL,
  along,
  railMarks,
  railSheets as fineSheets,
  texelOf,
  type Fine,
  type RailGauge,
} from '../../../../lib/games/rail-fine';
import type { Point } from '../../../../data/games/mitwachsen';
import { LINE } from '../../../../data/games/worlds/bahn/mitwachsen-bahn';

export { TEXEL, along, type Fine };
/** So weit (Felder) liegt jede Schiene neben der Mittellinie (auf einer Geraden in Spalte 1 und 6 des Felds) */
export const GAUGE = 0.3125;
/**
 * Schwellen: halbe Länge quer zum Gleis, Tiefe längs, Abstand längs des Bogens, Stelle der ersten (Felder ab dem Anfang
 * der Linie; auf einer Geraden zwei je Feld, je ein Viertel vor und hinter der Mitte)
 */
export const SLEEPER = { half: 0.44, depth: 0.2, every: 0.5, first: 0.25 } as const;
/** So fein (Felder längs des Bogens) liegen die Punkte der Mittellinie (`Rail.spots`) */
export const SPOT_STEP = 1 / 8;
/** Spur der Höhlenbahn für das feine Gleis (src/lib/games/rail-fine.ts) */
export const BAHN_GAUGE: RailGauge = { gauge: GAUGE, sleeper: SLEEPER };

/** Was das Gleis über die Felder wissen muss */
export type RailGround = {
  /**
   * Felder, die sich selbst berühren, als Fehler melden (die Linie wird dort schmaler, bis auf die Treppe)? Sonst passt
   * so eine Linie nicht und der Aufrufer sucht weiter; nur der letzte Versuch nimmt das an, damit jede Welt ihr Gleis
   * bekommt
   */
  tidy?: boolean;
  /** liegt der Punkt `i` der Treppe fest (gerades Stück, auf dem der Bogen genau bleibt)? */
  fixed(i: number): boolean;
  /**
   * Runde Ecken (#197 H2): Liegt der Punkt `i` der Treppe genau auf einem festen geraden Stück (ohne das Feld weiter wie
   * `fixed`)? Dann wird jede Ecke der Treppe ein Kreisbogen (`cornerLine` im Bogen-Modul) statt geglättet (`bendLine`)
   */
  core?: (i: number) => boolean;
  /** darf Gleis (Bogen oder ein Stück Schwelle) auf dem Feld (x, y) liegen, das nicht in der Treppe ist? */
  free(x: number, y: number): boolean;
  /** Höhe des Gleises auf dem Punkt `i` der Treppe */
  z(i: number): number;
  /** Höhe des Geländes auf (x, y); undefined: Wasser (nur unter dem Bogen selbst erlaubt, ein Damm) */
  h(x: number, y: number): number | undefined;
  /** darf das Gleis tiefer liegen als das Gelände (Einschnitt; Lichtung) oder liegt es genau darauf (Grotte)? */
  cut: boolean;
};

/**
 * So viel (Felder) ebenes Gleis bleibt zwischen dem Ende eines Bogens und der nächsten Stufe (#197 H2): Die Stellen der
 * Felder auf dem Bogen sind sanft gemittelt (`spreadArcs`), dicht am Bogen begänne die Rampe des Zugs sonst schon auf
 * dem höheren Feld (gemessen 0,16 Felder tief, Seed 1)
 */
const LEVEL_GAP = 0.5;

/**
 * Runde Ecken (#197 H2): Wie weit (Felder) reicht von der Ecke `i` der Treppe die Ebene des Gleises bis zur nächsten
 * Stufe (zwischen zwei Punkten der Treppe, also ein halbes Feld vor dem höheren bzw. tieferen), weniger `LEVEL_GAP`? So
 * weit höchstens wird ihr Bogen: In einem Bogen läge eine Rampe schräg unter dem Zug
 */
function levelRoom(n: number, ground: Pick<RailGround, 'z'>): (i: number) => number {
  const steps: number[] = [];
  for (let j = 1; j < n; j++) if (ground.z(j) !== ground.z(j - 1)) steps.push(j - 0.5);
  return (i) => steps.reduce((m, s) => Math.min(m, Math.abs(s - i) - LEVEL_GAP), Infinity);
}

/**
 * Das Gleis auf dem Bogen: die Felder unter ihm (`path`, Anfang und Ende wie die Treppe, je Feld ein Schritt in x oder
 * y), je Feld die Höhe des Gleises (`z`) und die Punkte der Mittellinie darüber (`spots`), die Felder, über die nur
 * Schwellen ragen, mit der Höhe, die sie bekommen (`foot`), und der Bogen selbst
 */
export type RailLay = {
  path: Point[];
  z: number[];
  spots: [number, number][][];
  foot: { at: Point; z: number }[];
  curve: Curve;
};

const keyOf = (x: number, y: number) => `${x},${y}`;
const round3 = (v: number) => Math.round(v * 1000) / 1000 + 0;

/**
 * Höhe des Gleises je Feld unter dem Bogen: mit Einschnitt (Lichtung) die der Treppe am nächsten Punkt (`near`), in der
 * Grotte der Boden des Felds selbst (das Gleis liegt genau darauf)
 */
function heightsOf(path: readonly Point[], near: readonly number[], ground: RailGround): number[] {
  return path.map((p, i) => (ground.cut ? ground.z(near[i]!) : (ground.h(...p) ?? ground.z(near[i]!))));
}

/**
 * Darf eine Schwelle (oder Schiene) neben dem Bogen über das Feld (x, y) ragen, wenn das Gleis dort auf Höhe `z` liegt?
 * Es muss frei sein und gleich hoch; mit Einschnitt (Lichtung) darf es höher sein (es wird abgesenkt) oder eine Stufe
 * tiefer, wenn kein Nachbar noch tiefer liegt (es wird aufgeschüttet, so entsteht keine Kante über eine Stufe), oder
 * Wasser neben einem Damm auf Höhe 1 (es wird Teil des Damms)
 */
export function footOk(ground: RailGround, x: number, y: number, z: number): boolean {
  const h = ground.h(x, y);
  if (!ground.free(x, y)) return false;
  if (h === undefined) return ground.cut && z === 1; // Wasser neben einem Damm: wird Teil des Damms

  if (h === z || (ground.cut && h > z)) return true;
  if (!ground.cut) return Math.abs(h - z) <= 1; // in der Grotte folgt das Stück dem Boden, eine Stufe wie eine Rampe
  if (h !== z - 1) return false;
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].every(([dx, dy]) => (ground.h(x + dx!, y + dy!) ?? z - 1) >= z - 1);
}

/** Felder der Kette `path`, die ein Feld außer ihren Nachbarn in der Reihe berühren (vier Richtungen) oder doppelt sind */
function touching(path: readonly Point[]): number[] {
  const at = new Map<string, number>();
  const out: number[] = [];
  path.forEach((p, i) => {
    const k = keyOf(...p);
    if (at.has(k)) out.push(i, at.get(k)!);
    else at.set(k, i);
  });
  path.forEach(([x, y], i) => {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const j = at.get(keyOf(x + dx, y + dy));
      if (j !== undefined && Math.abs(j - i) > 1) out.push(i);
    }
  });
  return out;
}

/**
 * Wo das Gleis aus der Treppe `g` nicht passt (für `bendLine`, Index in `pts`): ein Feld unter dem Bogen, das nicht frei
 * ist, Höhen (mehr als eine Stufe, Rampen zu dicht, über dem Gelände, in der Grotte nicht genau darauf), ein Stück
 * Schiene oder Schwelle über einem Feld, das nicht frei ist oder eine andere Höhe hat (tiefer geht nur mit Einschnitt)
 */
function faultsOf(g: readonly Point[], ground: RailGround, seen: { z: number[] }) {
  const inG = new Set(g.map((p) => keyOf(...p)));
  return (pts: readonly Spot[], curve: Curve, path: readonly Point[]): number[] => {
    const bad: number[] = [];
    const near = path.map((p) => nearestOf(pts, p[0], p[1]));
    const z = heightsOf(path, near, ground);
    seen.z = z; // die Höhen der zuletzt geprüften Linie: Passt sie, ist es die gelegte
    let lastStep = -Infinity;
    if (ground.tidy) bad.push(...touching(path).map((i) => near[i]!));
    path.forEach((p, i) => {
      const own = inG.has(keyOf(...p));
      const h = ground.h(...p);
      if (!own && !ground.free(...p)) bad.push(near[i]!);
      if (h === undefined ? !ground.cut : h < z[i]!) bad.push(near[i]!);
      if (i && z[i] !== z[i - 1]) {
        if (Math.abs(z[i]! - z[i - 1]!) > 1 || i - lastStep < LINE.ramp) bad.push(near[i]!);
        lastStep = i;
      }
    });
    if (bad.length) return bad;
    // Schienen und Schwellen: jedes Feld unter ihnen ist ein Feld des Bogens oder frei und gleich hoch (mit Einschnitt
    // höher: es wird abgesenkt)
    // je Feld und Höhe einmal geprüft, je Achtel abgetastet: Die Linie wird beim Laden der Welt oft neu gelegt
    const line = along(curve, path, SPOT_STEP);
    const id = (x: number, y: number) => (x + 4096) * 8192 + (y + 4096);
    const own = new Set(path.map((p) => id(...p)));
    const done = new Map<number, boolean>();
    for (const m of railMarks(line, BAHN_GAUGE, 0, TEXEL)) {
      const [cx, cy] = [Math.round(m.x), Math.round(m.y)];
      const k = id(cx, cy);
      if (own.has(k)) continue;
      const q = line[m.owner]!;
      const zo = z[q.k]!;
      const kz = k * 64 + zo + 32;
      let ok = done.get(kz);
      if (ok === undefined) done.set(kz, (ok = footOk(ground, cx, cy, zo)));
      if (!ok) bad.push(nearestOf(pts, q.x, q.y));
    }
    return bad;
  };
}

/**
 * Das Gleis aus der Treppe `g` (Felder, je eins neben dem vorigen) auf dem Bogen (`bendLine` im gemeinsamen Bogen-Modul,
 * feste Stücke `ground.fixed` mit Fenster 0 und weich daneben, `capsOf`): Felder, Höhen, Punkte der Mittellinie je Feld,
 * Felder unter den Schwellen (mit der Höhe, die sie bekommen: die des Gleises); undefined, wenn es nicht passt
 */
export function bendRails(g: readonly Point[], ground: RailGround): RailLay | undefined {
  const seen = { z: [] as number[] };
  const faults = faultsOf(g, ground, seen);
  const laid = ground.core
    ? cornerLine(g, faults, ground.core, levelRoom(g.length, ground))
    : bendLine(
        g,
        faults,
        undefined,
        capsOf(g.length, (i) => ground.fixed(i)),
      );
  if (!laid) return undefined;
  const { curve, path } = laid;
  const z = seen.z; // so geprüft (je Feld zum nächsten Punkt der geglätteten Linie)
  const line = along(curve, path, SPOT_STEP);
  const spots: [number, number][][] = path.map(() => []);
  for (const q of line) spots[q.k]!.push([round3(q.x), round3(q.y)]);
  const onPath = new Set(path.map((p) => keyOf(...p)));
  const foot = new Map<string, { at: Point; z: number }>();
  for (const m of railMarks(line, BAHN_GAUGE)) {
    const [tx, ty] = texelOf(m.x, m.y);
    const at: Point = [Math.floor(tx / 8), Math.floor(ty / 8)];
    const k = keyOf(...at);
    const zo = z[line[m.owner]!.k]!;
    // mit Einschnitt bekommt das Feld die Höhe des Gleises, in der Grotte bleibt es, wie es ist
    const h = ground.cut ? zo : (ground.h(...at) ?? zo);
    if (!onPath.has(k)) foot.set(k, { at, z: Math.min(h, foot.get(k)?.z ?? Infinity) });
  }
  return { path, z, spots, foot: [...foot.values()], curve };
}

/**
 * Schienen und Schwellen der ganzen Linie `cells` (in Reihe von Bahnhof Bär an) mit der Spur der Höhlenbahn als glatte
 * Stücke, je Feld der Linie die, die es zeichnet (`railSheets` in src/lib/games/rail-fine.ts, #188 Aufgabe F2): an beiden
 * Enden ein halbes Feld gerade weiter (dort schneidet das Bild am Prellbock ab); `clip` wie dort (Schwellen enden über
 * einem Feld, auf dem nichts liegen darf)
 */
export function railSheets(
  cells: readonly Point[],
  spots: readonly (readonly (readonly [number, number])[])[],
  height: (x: number, y: number) => number,
  clip?: (x: number, y: number) => boolean,
): Fine[][] {
  return fineSheets(cells, spots, height, BAHN_GAUGE, false, clip);
}
