// Orte statt Streu in der Lava-Welt (#125 Aufgabe 4 „Lava-Leben“, Variante B mit den Regeln aus A; Plan
// docs/games/lavawelt.md) – rein und deterministisch, unabhängig vom Seed. Bis dahin lag hier die gewürfelte Fülle am
// Boden aus Aufgabe 18 (150 feste und 650 flache Dinge, je Seed gestreut, überall gleich): Sie fällt weg. Statt ihrer hat
// die Welt feste Orte mit eigenem Gesicht, auch hinten: den Dampfgarten (sechs Dampflöcher im Kreis, die nacheinander
// pusten), den Säulenwald (Basaltsäulen verschieden hoch), das Obsidianfeld (dunkle Splitter, die glitzern), den
// Glutriss-Platz (dunkle Kruste, in der Mitte der Glutstern) und Farne nur im Farnhain; am Rundweg stehen Glutblumen.
// Dazwischen ist der Boden ruhig. Was leuchtet, ist fest (Glutblumen, Glutstern); was begehbar ist (Farn, Kruste des
// Platzes), leuchtet nie (Regel „nichts Begehbares glüht“). Ein festes Ding kommt nur auf freien Boden, dessen acht
// Nachbarn begehbar sind: So stellt es nie einen Durchgang zu. Alles stumm, nichts davon ruft (keine Sehenswürdigkeit).
// Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Orte statt Streu“)

import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell, Deco } from '../../mitwachsen-cell';

type At = (u: number, o: number) => Point;
/** Ein Feld des Grundrisses, so weit die Orte es brauchen (`PlanCell` in mitwachsen-lava.ts, hereingereicht: ohne Kreis der Importe) */
export type Planned = { u: number; o: number; kind: string; keep?: true; lane?: number; trail?: true };
const key = (x: number, y: number) => `${x},${y}`;
const RING = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const O = LAVA.orte;

/** Die Dinge der Orte: fest (`SOLID_ORTE`) oder flach und begehbar (Farn) */
export const SOLID_ORTE = [
  'glutblume',
  'dampfloch',
  'saeule',
  'splitter',
  'glutstern',
] as const satisfies readonly Deco[];
const ORTE: ReadonlySet<Deco | null> = new Set<Deco | null>([...SOLID_ORTE, 'lavafarn']);
/** Ist das Ding auf dem Feld eins der Orte (nur Bild)? */
export const isOrt = (c: Pick<Cell, 'deco'>) => ORTE.has(c.deco);

/** Kann man auf dem Feld stehen? */
const stand = (c: Cell | undefined): c is Cell =>
  !!c && !c.solid && !c.gate && c.ground !== 'water' && c.ground !== 'lava';

/** Freier Boden der Lava-Welt: nichts darauf, kein Saum, kein Rundweg, kein Ring, kein Garten, kein Halt */
export const bare = (c: Cell | undefined): c is Cell =>
  stand(c) &&
  c.region === 'lava' &&
  !c.deco &&
  !c.crust &&
  !c.trail &&
  !c.color && // Moospolster im Ockergras (Nachtrag „Lücken aus der Abnahme“) bleiben frei
  !c.garden &&
  !c.roof &&
  !c.lane &&
  !c.portal &&
  !c.stop &&
  c.note === undefined;

/** Ringsum frei: alle acht Nachbarn begehbarer Boden der Lava-Welt, nichts Festes, kein Saum, keine Plattform */
const roomy = (map: ReadonlyMap<string, Cell>, [x, y]: Point) =>
  RING.every(([dx, dy]) => {
    const n = map.get(key(x + dx, y + dy));
    return stand(n) && n.region === 'lava' && !n.crust && !n.portal;
  });

/**
 * Die Plätze der festen Dinge [quer, vom Tor weg] mit Art und `note`, in dieser Reihenfolge gesetzt: Glutstern,
 * Dampfgarten (im Kreis, `note` die Stelle: so pusten sie nacheinander), Säulenwald (`note` die Höhe), Obsidianfeld
 * (`note` die Form)
 */
export function orteSpots(): { at: Point; deco: Deco; note: number }[] {
  const { at: g, r } = O.dampfgarten;
  const vents = Array.from({ length: 6 }, (_, i): Point => {
    const a = (i / 6) * 2 * Math.PI;
    return [Math.round(g[0] + r * Math.cos(a)), Math.round(g[1] + r * Math.sin(a))];
  });
  return [
    { at: [...O.glutriss] as Point, deco: 'glutstern', note: 0 },
    ...vents.map((at, note) => ({ at, deco: 'dampfloch' as const, note })),
    ...O.saeulen.map(([u, o, h]) => ({ at: [u, o] as Point, deco: 'saeule' as const, note: h })),
    ...O.obsidian.map(([u, o], i) => ({ at: [u, o] as Point, deco: 'splitter' as const, note: i % 3 })),
  ];
}

/**
 * Glutblumen am Rundweg [quer, vom Tor weg]: je `blumen.every` Felder des Rings eine, `blumen.out` (sonst ein Feld
 * mehr) Felder weiter nach außen (von der Mitte des Sees weg), so steht sie gleich hinter den Platten; nur auf freiem
 * Boden des Grundrisses
 */
export function blumenSpots(plan: readonly Planned[]): Point[] {
  const ring = plan.filter((c) => c.lane !== undefined).sort((a, b) => a.lane! - b.lane!); // nur Felder mit `lane`
  const [cx, cy] = LAVA.lane.at;
  const byKey = new Map(plan.map((c) => [key(c.u, c.o), c]));
  const out: Point[] = [];
  ring.forEach((c, i) => {
    if (i % O.blumen.every) return;
    const d = Math.hypot(c.u - cx, c.o - cy) || 1;
    for (const r of [O.blumen.out, O.blumen.out + 1]) {
      const p: Point = [Math.round(c.u + ((c.u - cx) / d) * r), Math.round(c.o + ((c.o - cy) / d) * r)];
      const q = byKey.get(key(...p));
      if (q?.kind === 'floor' && !q.keep && !q.trail && q.lane === undefined) return void out.push(p);
    }
  });
  return out;
}

/**
 * Oberkante der Platte des Glutsterns über seinem Feld: Dort liegt der Feuersalamander eingerollt (`Cell.perch`, #137
 * Aufgabe 5), bis das Kind ihn trifft; das Bild der Platte (mitwachsen-lava-orte-look.ts) hat dieselbe Höhe
 */
export const STAR_TOP = 0.2;

/**
 * Die festen Dinge der Orte setzen (aus `buildLava`, nach Zuhause, Fahrzeugen und Spielorten, vor der Suche, was man
 * erreicht): Glutstern samt Platz aus dunkler Kruste ringsum, Dampfgarten, Säulenwald, Obsidianfeld und die Glutblumen
 * am Rundweg; jedes nur auf freiem Boden mit allen acht Nachbarn begehbar. Liefert, wie viele es wurden
 */
export function placeOrte(plan: readonly Planned[], at: At, map: Map<string, Cell>): number {
  let n = 0;
  const put = ([u, o]: Point, deco: Deco, note: number) => {
    const p = at(u, o);
    const c = map.get(key(...p));
    if (!bare(c) || !roomy(map, p)) return false;
    // auf dem Glutstern ein Sitzplatz: der Feuersalamander liegt dort eingerollt (#137 Aufgabe 5)
    map.set(key(...p), { ...c, deco, note, solid: true, ...(deco === 'glutstern' && { perch: STAR_TOP }) });
    n++;
    return true;
  };
  for (const s of orteSpots())
    if (put(s.at, s.deco, s.note) && s.deco === 'glutstern')
      for (const [dx, dy] of RING) {
        // der Platz: dunkle Kruste rings um den Glutstern, begehbar, sie leuchtet nie
        const p = at(s.at[0] + dx, s.at[1] + dy);
        const c = map.get(key(...p));
        if (bare(c)) map.set(key(...p), { ...c, crust: true, ground: 'basalt' });
      }
  blumenSpots(plan).forEach((p, i) => put(p, 'glutblume', i % 3));
  return n;
}

/**
 * Farne im Farnhain setzen (ganz zuletzt in `buildLava`, nach den Wohnplätzen und Wohnorten der Tiere: Sie sind flach
 * und begehbar und würfeln nichts neu): je an `orte.farn` auf freiem Boden. Liefert, wie viele es wurden
 */
export function placeFarn(at: At, map: Map<string, Cell>): number {
  let n = 0;
  O.farn.forEach(([u, o], i) => {
    const p = at(u, o);
    const c = map.get(key(...p));
    if (!bare(c)) return;
    map.set(key(...p), { ...c, deco: 'lavafarn', note: i % 2 });
    n++;
  });
  return n;
}
