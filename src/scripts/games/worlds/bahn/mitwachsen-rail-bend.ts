// Gleis der Höhlenbahn auf dem Bogen (#175 Aufgabe D2) – rein und deterministisch: Aus der Treppe der Felder, die die
// Trassen-Suche findet (mitwachsen-trace.ts, rechtwinklig), wird mit dem gemeinsamen Bogen-Modul (src/lib/games/bend.ts:
// zweimal gleitend gemittelt, Ecken als Kreisbögen, `bendLine`) ein geschwungenes Gleis, auch schräg; feste gerade
// Stücke (Gleis am Bahnsteig, Bucht mit Einschnitt und Tunnelportal, Tür) bleiben genau auf ihren Feldern (`capsOf`).
// Für die Regeln zählen die Felder unter dem Bogen (`bendRails`: Felder je ein Schritt in x oder y, Höhe je Feld mit
// Rampen höchstens einer Stufe je `LINE.ramp` Felder, auf der Lichtung mit Einschnitt), das Bild zeichnet Schienen und
// Schwellen als feines Modell genau auf dem Bogen, im Raster von einem Achtel Feld (`railTexels`: auch wo das dem Raster
// der Felder nicht folgt; Schwellen ragen dabei über den Rand ihres Felds, die Felder darunter müssen frei sein und
// gleich hoch werden). Der Zug setzt seinen Bogen aus den Punkten der Mittellinie (`Rail.spots`) wieder zusammen
// (mitwachsen-train-line.ts). Teil des Pakets der Bahn.
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Gleis als Boden; „Fahren auf dem Bogen“)

import { bendLine, capsOf, nearestOf } from '../../../../lib/games/bend';
import type { Curve, Spot } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { LINE } from '../../../../data/games/worlds/bahn/mitwachsen-bahn';

/** Raster des feinen Gleises (Felder): ein Achtel, ein Texel der Blöcke 8 × 8 */
export const TEXEL = 1 / 8;
/** So weit (Felder) liegt jede Schiene neben der Mittellinie (auf einer Geraden in Spalte 1 und 6 des Felds) */
export const GAUGE = 0.3125;
/**
 * Schwellen: halbe Länge quer zum Gleis, Tiefe längs, Abstand längs des Bogens, Stelle der ersten (Felder ab dem Anfang
 * der Linie; auf einer Geraden zwei je Feld, je ein Viertel vor und hinter der Mitte)
 */
export const SLEEPER = { half: 0.44, depth: 0.2, every: 0.5, first: 0.25 } as const;
/** So fein (Felder längs des Bogens) liegen die Punkte der Mittellinie (`Rail.spots`) */
export const SPOT_STEP = 1 / 8;
/** So fein tastet das Raster die Schienen ab (halbes Texel: ohne Lücke) */
const PROBE = TEXEL / 2;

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
 * Je Probe des Bogens (alle `step` Felder, Anfang und Ende genau) Lage, Kurs und das Feld der Treppe `path`, zu dem sie
 * gehört: das Feld unter ihr, wenn es das nächste der Reihe ist (auch über eine Ecke hinweg das übernächste), sonst das
 * zuletzt erreichte
 */
export function along(curve: Curve, path: readonly Point[], step: number) {
  const out: { x: number; y: number; yaw: number; s: number; k: number }[] = [];
  const n = Math.max(1, Math.ceil(curve.length / step));
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const s = (curve.length * i) / n;
    const p = curve.at(s);
    const [cx, cy] = [Math.round(p.x), Math.round(p.y)];
    for (const d of [1, 2]) {
      const q = path[k + d];
      if (q && q[0] === cx && q[1] === cy) {
        k += d;
        break;
      }
    }
    out.push({ x: p.x, y: p.y, yaw: p.yaw, s, k });
  }
  return out;
}

/** Punkte, an denen das feine Gleis liegt, je mit Schicht (0 Schwelle, 1 Schiene) und Index der Probe, zu der er gehört */
type Mark = { x: number; y: number; layer: 0 | 1; owner: number };

/**
 * Die Punkte des feinen Gleises längs der Mittellinie `line` (Punkte mit Kurs und Feld, `along`): je Probe zwei Punkte
 * der Schienen (`GAUGE` links und rechts), je `SLEEPER.every` Felder eine Schwelle als Fläche quer zum Gleis. `start`:
 * Stelle des ersten Punkts auf der ganzen Linie (für die Lage der Schwellen); `probe`: so fein (Felder) abgetastet
 */
function marks(
  line: readonly { x: number; y: number; yaw: number; s: number; k: number }[],
  start = 0,
  probe = PROBE,
): Mark[] {
  const out: Mark[] = [];
  if (line.length < 2) return out;
  // fein nachtasten: je Stück zwischen zwei Punkten so viele Proben, dass keine Lücke bleibt
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(len / probe));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
      const dx = Math.cos(a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t);
      const dy = Math.sin(a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * t);
      const owner = t < 0.5 ? i : i + 1;
      for (const side of [-1, 1]) out.push({ x: x - dy * GAUGE * side, y: y + dx * GAUGE * side, layer: 1, owner });
    }
  }
  const last = line.at(-1)!;
  for (const side of [-1, 1])
    out.push({
      x: last.x - Math.sin(last.yaw) * GAUGE * side,
      y: last.y + Math.cos(last.yaw) * GAUGE * side,
      layer: 1,
      owner: line.length - 1,
    });
  // Schwellen an festen Stellen der ganzen Linie
  const end = start + (line.at(-1)!.s - line[0]!.s);
  const k0 = Math.ceil((start - SLEEPER.first) / SLEEPER.every - 1e-9);
  let i = 0;
  for (let k = Math.max(0, k0); SLEEPER.first + k * SLEEPER.every <= end + 1e-9; k++) {
    const s = SLEEPER.first + k * SLEEPER.every - start + line[0]!.s;
    while (i + 1 < line.length - 1 && line[i + 1]!.s <= s) i++;
    const [a, b] = [line[i]!, line[Math.min(line.length - 1, i + 1)]!];
    const t = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0;
    const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
    const yaw = Math.atan2(b.y - a.y, b.x - a.x) || a.yaw;
    const [dx, dy] = [Math.cos(yaw), Math.sin(yaw)];
    const owner = t < 0.5 ? i : i + 1;
    for (let u = -SLEEPER.half; u <= SLEEPER.half + 1e-9; u += probe)
      for (let v = -SLEEPER.depth / 2; v <= SLEEPER.depth / 2 + 1e-9; v += probe)
        out.push({ x: x + dx * v - dy * u, y: y + dy * v + dx * u, layer: 0, owner });
  }
  return out;
}

/** Texel (Spalte, Zeile im Raster `TEXEL`, Ursprung an der linken oberen Ecke von Feld 0, 0) eines Punkts */
const texelOf = (x: number, y: number): [number, number] => [
  Math.floor((x + 0.5) / TEXEL + 1e-9),
  Math.floor((y + 0.5) / TEXEL + 1e-9),
];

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
    for (const m of marks(line, 0, TEXEL)) {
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
  const laid = bendLine(
    g,
    faultsOf(g, ground, seen),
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
  for (const m of marks(line)) {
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
 * Ein Quader des feinen Gleises eines Felds (wie `Rail.fine`): Spalte, Zeile relativ zum Feld, Breite, Tiefe, Schicht,
 * dazu wie viel höher als das Feld er liegt (über einem Nachbarn mit anderer Höhe, in der Grotte; sonst fehlt es)
 */
export type Fine = readonly [number, number, number, number, 0 | 1, number?];

/**
 * Schienen und Schwellen der ganzen Linie `cells` (in Reihe von Bahnhof Bär an) im Raster `TEXEL`, je Feld der Linie
 * die Quader, die es zeichnet: aus den Punkten der Mittellinie `spots` je Feld, an beiden Enden ein halbes Feld gerade
 * weiter (dort schneidet das Bild am Prellbock ab). Jedes Texel zeichnet das Feld, in dem es liegt, wenn das zur Linie
 * gehört, sonst das Feld der Linie, über dem die Mittellinie dort liegt (Schwellen über den Rand); Texel einer Zeile
 * werden zu Streifen, gleiche Streifen untereinander (in derselben Reihe der Felder) zu einem Quader
 */
export function railTexels(
  cells: readonly Point[],
  spots: readonly (readonly (readonly [number, number])[])[],
  height: (x: number, y: number) => number,
): Fine[][] {
  const pts: { x: number; y: number; k: number }[] = [];
  spots.forEach((list, k) =>
    list.forEach(([x, y]) => {
      const last = pts.at(-1);
      if (!last || Math.hypot(last.x - x, last.y - y) > 1e-6) pts.push({ x, y, k });
    }),
  );
  if (pts.length < 2) return cells.map(() => []);
  const ext = (a: { x: number; y: number; k: number }, b: { x: number; y: number }) => {
    const l = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    return { x: a.x + ((a.x - b.x) / l) * 0.5, y: a.y + ((a.y - b.y) / l) * 0.5, k: a.k };
  };
  const all = [ext(pts[0]!, pts[1]!), ...pts, ext(pts.at(-1)!, pts.at(-2)!)];
  let s = -0.5;
  const line = all.map((p, i) => {
    if (i) s += Math.hypot(p.x - all[i - 1]!.x, p.y - all[i - 1]!.y);
    const [a, b] = [all[Math.max(0, i - 1)]!, all[Math.min(all.length - 1, i + 1)]!];
    return { x: p.x, y: p.y, yaw: Math.atan2(b.y - a.y, b.x - a.x), s, k: p.k };
  });
  const index = new Map(cells.map((p, i) => [keyOf(...p), i]));
  // je Feld der Linie, Schicht und Höhe über dem Feld die Texel
  const texels = cells.map(() => new Map<string, Set<string>>());
  for (const m of marks(line, -0.5)) {
    const [tx, ty] = texelOf(m.x, m.y);
    const [cx, cy] = [Math.floor(tx / 8), Math.floor(ty / 8)];
    const own = index.get(keyOf(cx, cy)) ?? line[m.owner]!.k;
    const dz = height(cx, cy) - height(...cells[own]!);
    const group = `${m.layer},${dz}`;
    const map = texels[own]!;
    if (!map.has(group)) map.set(group, new Set());
    map.get(group)!.add(`${tx},${ty}`);
  }
  return texels.map((groups, i) => {
    const [cx, cy] = cells[i]!;
    return [...groups.keys()].sort().flatMap((group) => {
      const [layer, dz] = group.split(',').map(Number) as [0 | 1, number];
      return boxesOf([...groups.get(group)!], cx, cy, layer, dz);
    });
  });
}

/** Texel (als „tx,ty“) zu Quadern: Streifen je Zeile, gleiche Streifen in Folgezeilen derselben Reihe der Felder vereint */
function boxesOf(texels: readonly string[], cx: number, cy: number, layer: 0 | 1, dz: number): Fine[] {
  const rows = new Map<number, number[]>();
  for (const t of texels) {
    const [x, y] = t.split(',').map(Number) as [number, number];
    rows.set(y, [...(rows.get(y) ?? []), x]);
  }
  const runs: { x: number; y: number; w: number; d: number }[] = [];
  const open = new Map<string, { x: number; y: number; w: number; d: number }>();
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const xs = rows.get(y)!.sort((a, b) => a - b);
    const here: { x: number; w: number }[] = [];
    for (const x of xs) {
      const last = here.at(-1);
      if (last && last.x + last.w === x) last.w++;
      else here.push({ x, w: 1 });
    }
    for (const r of here) {
      const above = open.get(`${r.x},${r.w}`);
      if (above && above.y + above.d === y && Math.floor(above.y / 8) === Math.floor(y / 8)) above.d++;
      else {
        const run = { x: r.x, y, w: r.w, d: 1 };
        runs.push(run);
        open.set(`${r.x},${r.w}`, run);
      }
    }
  }
  return runs.map((r): Fine =>
    dz ? [r.x - cx * 8, r.y - cy * 8, r.w, r.d, layer, dz] : [r.x - cx * 8, r.y - cy * 8, r.w, r.d, layer],
  );
}
