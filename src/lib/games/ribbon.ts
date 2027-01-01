// Glatte Feinteile auf einem Bogen (#188 Aufgabe F2) – rein, generisch, läuft im Browser. Schienen, Spurränder, Rinnen,
// Kufenspuren, Pisten und Seile liegen als durchgehende glatte Bänder genau auf ihrem Bogen, Schwellen als gedrehte
// Rechtecke genau quer dazu: ohne das Raster von einem Achtel Feld, in dem sie bis #188 als Quader lagen (`railTexels`,
// `bandTexels`). Der Boden bleibt aus Blöcken; nur die Feinteile folgen dem Bogen.
// - `Ribbon`: ein Band aus Paaren von Ecken (links, rechts) mit Dicke, wie 2D (front.ts, `ribbon`) und 3D (`Geo.ribbon`)
//   es zeichnen; jedes Stück zwischen zwei Paaren ist ein Viereck, ein Paar mit zwei gleichen Ecken schließt spitz;
// - `curveProbes`: Proben eines Bogens (Lage, Kurs, Stelle längs des Bogens);
// - `stripSheets`: Streifen quer zur Mittellinie (`Strip`) als Bänder je Feld, das sie zeichnet (über den Rand eines Felds
//   nach `clip`, über einem Nachbarn anderer Höhe auf dessen Höhe, dort genau an der Kante des Felds geschnitten);
// - `rectSheets`: ein gedrehtes Rechteck (Schwelle) je Feld, über einem Feld, auf dem nichts liegen darf, gekürzt;
// - `simplify`: Paare weglassen, die auf der Geraden ihrer Nachbarn liegen (Geraden brauchen nur zwei Paare);
// - `clampSheet`: ein Band auf einer Achse beschneiden (Ende der Linie am Prellbock).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, „Glatte Feinteile“)

/** Ein Bogen, wie curve.ts ihn liefert (hier nur seine Form: Diese Datei kennt curve.ts nicht, sonst ein Kreis) */
type Curve = { length: number; at(s: number): { x: number; y: number; yaw: number } };

/**
 * Echte Enden eines Stücks: Ist die Kante zwischen den beiden Ecken seines ersten (letzten) Paars eine echte Kante, die
 * 2D zeigt, wenn sie zur Kamera zeigt (Schwelle, Ende der Linie am Prellbock, Stück, das an den Kanten der Felder
 * geschnitten ist)? Sonst grenzt dort das nächste Stück desselben Bands an (2D zeigte eine Fuge quer über das Band). 3D
 * schließt jedes Stück an beiden Enden
 */
export type Caps = readonly [boolean, boolean];

/**
 * Ein glattes Feinteil zum Zeichnen: Paare von Ecken längs eines Bands (je Paar links x, y, z, dann rechts x, y, z;
 * x, y in Feldern, z in Blöcken, relativ zu einem Ursprung), dazu seine Dicke nach oben (Blöcke) und seine echten Enden
 * (`Caps`, ohne: keine). Mindestens zwei Paare. `base` (#352 F4, der Keil unter einer Rutsche): ein ebener Boden auf
 * dieser Höhe (relativ wie z); die Seiten reichen dann von ihm bis zur Oberseite, statt überall `h` dick zu sein (oben
 * schräg, unten eben, ohne Stufe). Seine Oberseite liegt unter der Rinne: 3D lässt sie weg (man sähe sie nie)
 */
export type Ribbon = {
  readonly pts: readonly number[];
  readonly h: number;
  readonly caps?: Caps;
  readonly base?: number;
};

/** Ein Streifen quer zur Mittellinie: von `from` bis `to` Felder neben ihr (links negativ), Nummer des Streifens */
export type Strip = { readonly from: number; readonly to: number; readonly kind: number };

/** Eine Probe der Mittellinie: Lage (Mitte eines Felds bei ganzen Zahlen), Kurs, Stelle längs des Bogens (Felder) */
export type Probe = { readonly x: number; readonly y: number; readonly yaw: number; readonly s: number };

/**
 * Ein glattes Stück eines Felds: Nummer des Streifens (bei Schwellen und Schienen die Schicht), die Paare der Ecken
 * wie `Ribbon.pts`, relativ zur linken oberen Ecke des Felds (x, y) und zu seinem Boden (z), und seine echten Enden
 * (`Caps`, ohne: keine)
 */
export type Sheet = { readonly kind: number; readonly pts: readonly number[]; readonly caps?: Caps };

/** Beide Enden echt: ein Stück für sich (Schwelle, an den Kanten der Felder geschnittenes Stück) */
const CLOSED: Caps = [true, true];

/** Ein Feld (x, y) */
type Cell = readonly [number, number];
/** Ein Punkt in Feld-Koordinaten (Mitte eines Felds bei ganzen Zahlen) mit seiner Stelle längs des Bogens */
type V = { x: number; y: number; s: number };

const keyOf = (x: number, y: number) => `${x},${y}`;
/** So weit (Felder, Schachbrett) sucht ein Stück außerhalb der Felder der Linie das Feld, das es zeichnet */
export const REACH = 3;
/** So weit (Felder) darf ein weggelassenes Paar von der Geraden seiner Nachbarn abweichen (unter einem Bildpunkt) */
export const FLAT = 0.003;
const EPS = 1e-9;

/** Proben des Bogens alle `step` Felder (Anfang und Ende genau) */
export function curveProbes(curve: Curve, step: number): Probe[] {
  const n = Math.max(1, Math.ceil(curve.length / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = (curve.length * i) / n;
    const p = curve.at(s);
    return { x: p.x, y: p.y, yaw: p.yaw, s };
  });
}

/**
 * Proben einer Linie aus Punkten (Feld-Koordinaten, in Reihe), Kurs je Punkt aus seinen Nachbarn; `loop`: Der letzte
 * Punkt ist wieder der erste (die Nachbarn reichen über den Anfang)
 */
export function pointProbes(pts: readonly (readonly [number, number])[], loop = false): Probe[] {
  let s = 0;
  return pts.map(([x, y], i) => {
    if (i) s += Math.hypot(x - pts[i - 1]![0], y - pts[i - 1]![1]);
    const [a, b] = loop
      ? [pts[i ? i - 1 : pts.length - 2] ?? pts[i]!, pts[i < pts.length - 1 ? i + 1 : 1] ?? pts[i]!]
      : [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
    return { x, y, yaw: Math.atan2(b[1] - a[1], b[0] - a[0]), s };
  });
}

/** Ein Vieleck (konvex) an einer Geraden beschneiden: übrig bleibt, wo `f` ≥ 0 (f linear in x, y), `s` mitgeführt */
function cut(poly: readonly V[], f: (p: V) => number): V[] {
  const out: V[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
    const [fa, fb] = [f(a), f(b)];
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const t = fa / (fa - fb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s + (b.s - a.s) * t });
    }
  }
  return out;
}

/** Fläche eines Vielecks (Betrag) */
function area(poly: readonly V[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [p, q] = [poly[i]!, poly[(i + 1) % poly.length]!];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

/** Ein konvexes Vieleck je Feld, über dem ein Teil von ihm liegt (genau an den Kanten der Felder geschnitten) */
function perCell(poly: readonly V[]): { cell: Cell; poly: V[] }[] {
  const cells = poly.map((p) => [Math.round(p.x), Math.round(p.y)] as const);
  const [c0] = cells;
  if (c0 && cells.every((c) => c[0] === c0[0] && c[1] === c0[1])) return [{ cell: c0, poly: [...poly] }];
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  const out: { cell: Cell; poly: V[] }[] = [];
  for (let cy = Math.round(Math.min(...ys)); cy <= Math.round(Math.max(...ys)); cy++)
    for (let cx = Math.round(Math.min(...xs)); cx <= Math.round(Math.max(...xs)); cx++) {
      let q: V[] = [...poly];
      q = cut(q, (p) => p.x - (cx - 0.5));
      q = cut(q, (p) => cx + 0.5 - p.x);
      q = cut(q, (p) => p.y - (cy - 0.5));
      q = cut(q, (p) => cy + 0.5 - p.y);
      if (q.length >= 3 && area(q) > 1e-7) out.push({ cell: [cx, cy], poly: q });
    }
  return out;
}

/** Paare eines konvexen Vielecks (spitz am ersten Punkt, dann von beiden Seiten aufeinander zu) */
function pairsOf(poly: readonly V[]): [V, V][] {
  const out: [V, V][] = [[poly[0]!, poly[0]!]];
  let [i, j] = [1, poly.length - 1];
  while (i < j) out.push([poly[i++]!, poly[j--]!]);
  if (i === j) out.push([poly[i]!, poly[i]!]);
  return out;
}

/** Mitte zweier Punkte */
const mid = (a: V, b: V): V => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, s: (a.s + b.s) / 2 });
/** Punkt bei t zwischen a und b */
const lerp = (a: V, b: V, t: number): V => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  s: a.s + (b.s - a.s) * t,
});
/** Wo (Anteil 0 … 1, echt dazwischen) die Strecke a–b zuerst die Kante eines Felds quert (bei k + 0,5); undefined: nie */
function crossing(a: V, b: V): number | undefined {
  let best: number | undefined;
  for (const [p, q] of [
    [a.x, b.x],
    [a.y, b.y],
  ] as const) {
    if (Math.round(p) === Math.round(q) || Math.abs(q - p) < EPS) continue;
    const edge = Math.min(Math.round(p), Math.round(q)) + 0.5;
    const t = (edge - p) / (q - p);
    if (t > 1e-6 && t < 1 - 1e-6 && (best === undefined || t < best)) best = t;
  }
  return best;
}

/** Mitte eines Vielecks (Mittel der Ecken) */
const centre = (poly: readonly V[]) => ({
  x: poly.reduce((a, p) => a + p.x, 0) / poly.length,
  y: poly.reduce((a, p) => a + p.y, 0) / poly.length,
});

/**
 * Paare (x, y, z je Seite, flach) weglassen, die höchstens `FLAT` neben der Geraden zwischen dem letzten behaltenen und
 * einem späteren Paar liegen (auf beiden Seiten und in der Höhe): Auf einer Geraden bleiben zwei Paare, im Bogen so viele,
 * dass er glatt bleibt
 */
export function simplify(pts: readonly number[], tol = FLAT): number[] {
  const n = pts.length / 6;
  if (n <= 2) return [...pts];
  const keep = [0];
  const off = (i: number, a: number, b: number) => {
    // größte Abweichung von Paar i zur Strecke a–b (je Seite, x, y, z), bei gleichem Anteil längs der Strecke
    let worst = 0;
    for (const side of [0, 3]) {
      const [ax, ay, az] = [pts[a * 6 + side]!, pts[a * 6 + side + 1]!, pts[a * 6 + side + 2]!];
      const [bx, by, bz] = [pts[b * 6 + side]!, pts[b * 6 + side + 1]!, pts[b * 6 + side + 2]!];
      const [px, py, pz] = [pts[i * 6 + side]!, pts[i * 6 + side + 1]!, pts[i * 6 + side + 2]!];
      const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
      const l2 = dx * dx + dy * dy + dz * dz;
      const t = l2 > EPS ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2)) : 0;
      worst = Math.max(worst, Math.hypot(ax + dx * t - px, ay + dy * t - py, az + dz * t - pz));
    }
    return worst;
  };
  let a = 0;
  for (let b = 2; b < n; b++) {
    let ok = true;
    for (let i = a + 1; i < b && ok; i++) ok = off(i, a, b) <= tol;
    if (!ok) {
      keep.push(b - 1);
      a = b - 1;
    }
  }
  keep.push(n - 1);
  return keep.flatMap((i) => pts.slice(i * 6, i * 6 + 6));
}

/** Was `stripSheets` und `rectSheets` über die Felder wissen müssen */
export type SheetGround = {
  /**
   * Darf ein Stück über dem Feld (x, y) liegen, wenn es von Feld `own` aus gezeichnet wird (zu anders hoch, etwas
   * darauf)? Darf es das von keinem, fehlt es dort: Der Streifen endet genau an der Kante des Felds
   */
  clip?: (x: number, y: number, own: Cell) => boolean;
  /** Höhe eines Felds; über einem Nachbarn anderer Höhe liegt das Stück dann auf ihm */
  height?: (x: number, y: number) => number;
  /** Höhe an der Stelle s längs des Bogens (eine Spur, die in die Höhe läuft: die Rinne der Baumrutsche) */
  rise?: (s: number) => number;
  /**
   * Die Linie hat echte Enden (ein offenes Gleis, keine Runde): Das Band an ihrem Anfang und Ende trägt dort eine Kappe
   * (`Caps`), die 2D zeigt, wenn sie zur Kamera zeigt
   */
  ends?: boolean;
};

/** Das Feld aus `cells`, das ein Stück über dem Feld `at` (Mitte c) zeichnet: sein eigenes, sonst das nächste erlaubte */
function ownerFinder(cells: readonly Cell[], clip: SheetGround['clip']) {
  const index = new Map(cells.map((p, i) => [keyOf(...p), i]));
  return (at: Cell, c: { x: number; y: number }): number | undefined => {
    const here = index.get(keyOf(...at));
    if (here !== undefined) return here;
    let best: { i: number; d: number } | undefined;
    for (let dy = -REACH; dy <= REACH; dy++)
      for (let dx = -REACH; dx <= REACH; dx++) {
        const i = index.get(keyOf(at[0] + dx, at[1] + dy));
        if (i === undefined || (clip && !clip(at[0], at[1], cells[i]!))) continue;
        const d = Math.hypot(at[0] + dx - c.x, at[1] + dy - c.y);
        if (!best || d < best.d - EPS) best = { i, d };
      }
    return best?.i;
  };
}

/** Ein laufendes Band: Zeichner, Höhe und seine Paare */
type Run = { own: number; dz: number; pairs: [V, V][] };

/**
 * Laufende Bänder eines Streifens, je Schlüssel (Zeichner, Höhe, Feld darunter) eines: `extend` verlängert das Band um ein
 * Paar, wenn es dort endet (sonst endet es und ein neues beginnt), `flush` beendet alle, die seit dem letzten Mal nicht
 * weiterliefen (`done` bekommt jedes fertige Band)
 */
function runBook(done: (r: Run) => void) {
  const runs = new Map<string, Run>();
  const touched = new Set<string>();
  const same = (p: readonly [V, V], q: readonly [V, V]) =>
    Math.hypot(p[0].x - q[0].x, p[0].y - q[0].y) + Math.hypot(p[1].x - q[1].x, p[1].y - q[1].y) < 1e-7;
  const extend = (key: string, own: number, dz: number, a: [V, V], b: [V, V]) => {
    const r = runs.get(key);
    touched.add(key);
    if (r && same(r.pairs.at(-1)!, a)) return void r.pairs.push(b);
    if (r) done(r);
    runs.set(key, { own, dz, pairs: [a, b] });
  };
  const flush = () => {
    for (const [key, r] of runs)
      if (!touched.has(key)) {
        done(r);
        runs.delete(key);
      }
    touched.clear();
  };
  return { extend, flush };
}

/** Ecken des Vielecks auf der Geraden a–b, nach ihrer Lage von a nach b */
function onLine(poly: readonly V[], a: V, b: V): V[] {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const l = Math.hypot(dx, dy) || 1;
  return poly
    .filter((v) => Math.abs(((v.x - a.x) * dy - (v.y - a.y) * dx) / l) < 1e-7)
    .sort((p, q) => (p.x - a.x) * dx + (p.y - a.y) * dy - ((q.x - a.x) * dx + (q.y - a.y) * dy));
}

/**
 * Glatte Streifen `strips` quer zur Mittellinie der Proben `line` (in Reihe, je Probe Lage, Kurs, Stelle), je Feld von
 * `cells` (die Felder, die die Spur tragen) die Bänder, die es zeichnet. Zwischen zwei Proben liegt je Streifen ein
 * Viereck; liegt es über einem Feld aus `cells`, zeichnet das Feld es, sonst das nächste Feld bis `REACH` weit, von dem
 * aus es dort liegen darf (`clip`; darf es das von keinem, fehlt das Stück, genau an der Kante des Felds geschnitten).
 * Liegt ein Viereck über mehreren Feldern einer Reihe mit demselben Zeichner und derselben Höhe, bleibt es ganz und das
 * Band läuft weiter (über zwei Reihen nie: 2D zeichnet je Reihe); sonst wird es an den Kanten der Felder geteilt (über einem Nachbarn anderer Höhe auf dessen Höhe, `height`).
 * Jedes Band ist vereinfacht (`simplify`); je Feld nach Streifen geordnet (höhere Nummer zuletzt, sie liegt obenauf)
 */
export function stripSheets(
  line: readonly Probe[],
  strips: readonly Strip[],
  cells: readonly Cell[],
  ground: SheetGround = {},
): Sheet[][] {
  const { clip, height, rise, ends } = ground;
  const out: Sheet[][] = cells.map(() => []);
  if (line.length < 2) return out;
  const ownerOf = ownerFinder(cells, clip);
  const dzOf = (at: Cell, own: number) => (height ? height(...at) - height(...cells[own]!) : 0);
  const zOf = (s: number) => (rise ? rise(s) : 0);
  const [s0, s1] = [line[0]!.s, line.at(-1)!.s];
  /** Liegt das Paar genau am Anfang (Ende) der Linie, quer über sie? */
  const atS = (p: readonly [V, V] | undefined, s: number) =>
    !!ends && !!p && Math.abs(p[0].s - s) < 1e-7 && Math.abs(p[1].s - s) < 1e-7;
  /**
   * Paare (Feld-Koordinaten mit Höhe über dem Boden des Felds `own`) als Stück des Felds `own`; `closed`: ein Stück für
   * sich (an den Kanten der Felder geschnitten, alle Kanten echt), sonst echte Enden nur am Anfang und Ende der Linie
   */
  const emit = (own: number, kind: number, pairs: readonly [V, V][], dz: number, closed = false) => {
    const [cx, cy] = cells[own]!;
    const pts = pairs.flatMap(([l, r]) => [
      l.x + 0.5 - cx,
      l.y + 0.5 - cy,
      dz + zOf(l.s),
      r.x + 0.5 - cx,
      r.y + 0.5 - cy,
      dz + zOf(r.s),
    ]);
    const caps: Caps = closed ? CLOSED : [atS(pairs[0], s0), atS(pairs.at(-1), s1)];
    out[own]!.push({ kind, pts: simplify(pts), ...((caps[0] || caps[1]) && { caps }) });
  };
  for (const strip of strips) {
    const side = (p: Probe, u: number): V => ({ x: p.x - Math.sin(p.yaw) * u, y: p.y + Math.cos(p.yaw) * u, s: p.s });
    const { extend, flush } = runBook((r) => emit(r.own, strip.kind, r.pairs, r.dz));
    /**
     * Ein Viereck la–lb–rb–ra: ganz zu einem laufenden Band, wenn es über Feldern desselben Zeichners auf derselben Höhe
     * liegt; sonst dort geteilt, wo die Mitte des Streifens die Kante eines Felds quert (`depth`: so oft noch), und
     * zuletzt an den Kanten der Felder: Jedes Stück, das quer von Kante zu Kante reicht, läuft als Band seines Felds
     * weiter (ein breiter Streifen über zwei Feldern wird zu zwei Bändern nebeneinander), die übrigen bleiben einzeln
     */
    const segment = (la: V, ra: V, lb: V, rb: V, depth: number) => {
      const pieces = perCell([la, lb, rb, ra]).map((q) => {
        const own = ownerOf(q.cell, centre(q.poly));
        return { ...q, own, dz: own === undefined ? 0 : dzOf(q.cell, own) };
      });
      const [first] = pieces;
      // ganz nur in einer Reihe der Felder: 2D zeichnet jedes Stück in der Reihe seiner Vorderkante, ein Stück über zwei
      // Reihen deckte dort, was in der hinteren steht (ein Fahrzeug auf der Spur)
      const whole =
        first?.own !== undefined &&
        pieces.every((q) => q.own === first.own && Math.abs(q.dz - first.dz) < EPS && q.cell[1] === first.cell[1]);
      if (whole && first?.own !== undefined) {
        extend(`${first.own}|${first.dz}|w`, first.own, first.dz, [la, ra], [lb, rb]);
        return flush();
      }
      const t = depth > 0 ? crossing(mid(la, ra), mid(lb, rb)) : undefined;
      if (t !== undefined) {
        const [lm, rm] = [lerp(la, lb, t), lerp(ra, rb, t)];
        segment(la, ra, lm, rm, depth - 1);
        segment(lm, rm, lb, rb, depth - 1);
        return;
      }
      for (const q of pieces) {
        if (q.own === undefined) continue;
        const [a, b] = [onLine(q.poly, la, ra), onLine(q.poly, lb, rb)];
        if (q.poly.length === 4 && a.length === 2 && b.length === 2)
          extend(`${q.own}|${q.dz}|${q.cell[0]},${q.cell[1]}`, q.own, q.dz, [a[0]!, a[1]!], [b[0]!, b[1]!]);
        else emit(q.own, strip.kind, pairsOf(q.poly), q.dz, true);
      }
      flush();
    };
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      if (Math.hypot(b.x - a.x, b.y - a.y) < EPS) continue;
      segment(side(a, strip.from), side(a, strip.to), side(b, strip.from), side(b, strip.to), 2);
    }
    flush();
  }
  for (const list of out) list.sort((p, q) => p.kind - q.kind);
  return out;
}

/**
 * Ein gedrehtes Rechteck (Mitte x, y in Feld-Koordinaten, Kurs `yaw`, halbe Länge längs `along`, halbe Breite quer
 * `across`) als Stücke je Feld von `cells`: Liegt es über einem Feld aus `cells`, zeichnet das Feld sein Stück; über
 * einem anderen Feld zeichnet es `own` (Index in `cells`), wenn es dort liegen darf (`clip`), sonst endet es dort genau
 * an der Kante. Liegen alle Stücke in einer Reihe beim selben Feld auf derselben Höhe, bleibt es ganz. `kind`: Nummer des Stücks
 */
export function rectSheets(
  rect: { x: number; y: number; yaw: number; along: number; across: number },
  kind: number,
  own: number,
  cells: readonly Cell[],
  ground: Pick<SheetGround, 'height'> & { clip?: (x: number, y: number) => boolean },
  index = new Map(cells.map((p, i) => [keyOf(...p), i])),
): { own: number; sheet: Sheet }[] {
  const { x, y, yaw, along, across } = rect;
  const [dx, dy] = [Math.cos(yaw), Math.sin(yaw)];
  const corner = (u: number, v: number): V => ({ x: x + dx * u - dy * v, y: y + dy * u + dx * v, s: 0 });
  const poly = [corner(-along, -across), corner(along, -across), corner(along, across), corner(-along, across)];
  const pieces = perCell(poly).flatMap((q) => {
    const mine = index.get(keyOf(...q.cell));
    if (mine === undefined && ground.clip && !ground.clip(...q.cell)) return [];
    const by = mine ?? own;
    const dz = ground.height ? ground.height(...q.cell) - ground.height(...cells[by]!) : 0;
    return [{ ...q, by, dz }];
  });
  // jedes Stück einer Schwelle steht für sich: alle Kanten echt (auch die lange Kante vorn quer zum Gleis)
  const sheetOf = (by: number, list: readonly [V, V][], dz: number) => {
    const [cx, cy] = cells[by]!;
    return {
      own: by,
      sheet: {
        kind,
        pts: list.flatMap(([l, r]) => [l.x + 0.5 - cx, l.y + 0.5 - cy, dz, r.x + 0.5 - cx, r.y + 0.5 - cy, dz]),
        caps: CLOSED,
      },
    };
  };
  const [first] = pieces;
  const full = pieces.reduce((a, q) => a + area(q.poly), 0) > area(poly) - 1e-6;
  // ganz nur in einer Reihe der Felder (wie bei `stripSheets`: 2D zeichnet je Reihe)
  if (
    first &&
    full &&
    pieces.every((q) => q.by === first.by && Math.abs(q.dz - first.dz) < EPS && q.cell[1] === first.cell[1])
  )
    return [
      sheetOf(
        first.by,
        [
          [poly[0]!, poly[3]!],
          [poly[1]!, poly[2]!],
        ],
        first.dz,
      ),
    ];
  return pieces.map((q) => sheetOf(q.by, pairsOf(q.poly), q.dz));
}

/**
 * Ein Stück auf der Achse `axis` (0: x, 1: y) auf [lo, hi] beschneiden (relativ wie seine Ecken): jede Ecke dorthin
 * gezogen. Genau für Stücke, die längs dieser Achse liegen (das gerade Ende der Linie am Prellbock); undefined, wenn
 * nichts bleibt
 */
export function clampSheet(s: Sheet, axis: 0 | 1, lo: number, hi: number): Sheet | undefined {
  const pts = s.pts.map((v, i) => (i % 3 === axis ? Math.max(lo, Math.min(hi, v)) : v));
  const vals = pts.filter((_, i) => i % 3 === axis);
  if (Math.max(...vals) - Math.min(...vals) < 1e-6) return undefined;
  return { kind: s.kind, pts, ...(s.caps && { caps: s.caps }) };
}

/**
 * Umschließender Quader der Ecken `pts` (je x, y, z): kleinste und größte Werte je Achse und die Ecken relativ zur
 * kleinsten (so liegt ein Band mit seinem Quader an derselben Stelle)
 */
export function bounds(pts: readonly number[]): {
  lo: [number, number, number];
  size: [number, number, number];
  rel: number[];
} {
  const lo: [number, number, number] = [Infinity, Infinity, Infinity];
  const hi: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  pts.forEach((v, i) => {
    const k = i % 3;
    lo[k] = Math.min(lo[k]!, v);
    hi[k] = Math.max(hi[k]!, v);
  });
  return { lo, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], rel: pts.map((v, i) => v - lo[i % 3]!) };
}

/**
 * Liegt der Punkt (x, y) auf dem Stück mit den Ecken `pts` (je Stück zwischen zwei Paaren zwei Dreiecke)? Dann seine
 * Höhe dort (zwischen den Ecken geteilt), sonst undefined. Für Prüfungen: Was liegt unter einem Punkt des Bogens?
 */
export function heightOn(pts: readonly number[], x: number, y: number): number | undefined {
  const tri = (a: number, b: number, c: number): number | undefined => {
    const [ax, ay, bx, by, cx, cy] = [pts[a]!, pts[a + 1]!, pts[b]!, pts[b + 1]!, pts[c]!, pts[c + 1]!];
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-12) return undefined;
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det;
    const v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
    const w = 1 - u - v;
    if (u < -1e-9 || v < -1e-9 || w < -1e-9) return undefined;
    return u * pts[a + 2]! + v * pts[b + 2]! + w * pts[c + 2]!;
  };
  for (let i = 0; i + 1 < pairCount(pts); i++) {
    const [l0, r0, l1, r1] = [i * 6, i * 6 + 3, (i + 1) * 6, (i + 1) * 6 + 3];
    const z = tri(l0, l1, r1) ?? tri(l0, r1, r0);
    if (z !== undefined) return z;
  }
  return undefined;
}

/** Wie viele Paare ein Stück hat */
export const pairCount = (pts: readonly number[]) => Math.floor(pts.length / 6);
