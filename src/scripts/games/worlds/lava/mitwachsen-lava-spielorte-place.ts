// Spielorte der Lava-Welt in den Bau setzen (#96, Aufgabe 10; die Regeln: mitwachsen-lava-spielorte.ts) – rein, eigene
// Datei, damit der Bau (mitwachsen-lava.ts) die Regeln nicht importiert (wie mitwachsen-topf-place.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Spielorte)

import { downhillStair } from '../../../../lib/games/bend-stair';
import type { Laid } from '../../../../lib/games/bend';
import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, type Spot } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import { key } from '../../mitwachsen-ride-kit';

const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** Freier Boden der Lava-Welt für einen Spielort: nichts darauf, nicht Wiese, Ring, Brücke oder Lava, kein Lava daneben */
export function free(map: ReadonlyMap<string, Cell>, [x, y]: Point): boolean {
  const c = map.get(key(x, y));
  return (
    !!c &&
    c.region === 'lava' &&
    !c.deco &&
    !c.solid &&
    !c.garden &&
    !c.lane &&
    c.note === undefined &&
    c.ground !== 'lava' &&
    AROUND.every(([dx, dy]) => map.get(key(x + dx, y + dy))?.ground !== 'lava')
  );
}

/**
 * Die Felder der Säulenorgel [quer, vom Tor weg]: die Treppe (`up` Stufen über dem Sand, Ton `n` 0 … 4) und die Pfeifen
 * davor und dahinter (`n`: neben welcher Säule)
 */
export function organSpots(): { steps: { at: Spot; up: number; n: number }[]; pipes: { at: Spot; n: number }[] } {
  const { at, steps } = LAVA.play.organ;
  return {
    steps: steps.map((up, n) => ({ at: [at[0] + n, at[1]] as Spot, up, n })),
    pipes: steps.flatMap((_, n) => [
      { at: [at[0] + n, at[1] - 1] as Spot, n },
      { at: [at[0] + n, at[1] + 1] as Spot, n },
    ]),
  };
}

/** Die Treppe der Obsidianrutsche [quer, vom Tor weg] durch ihre Wegpunkte, je Feld neben dem vorigen */
export const slidePath = (): Point[] => flightPath(LAVA.play.slide);

/**
 * Die Bahn der Obsidianrutsche auf dem Bogen (#175 Aufgabe D5): ihre Treppe (`slidePath`) in Feldern der Welt
 * (`at`), geschwungen, nur bergab und neben der Treppe auf Boden höchstens eine Stufe anders hoch (`downhillStair`, seit
 * #188 F1; vorher nur gleich hoch). Hängt nur an den
 * Höhen `h`: Der Bau legt sie auf dieselben Felder, auf denen später die Strecke fährt (`Laid.path`)
 */
export const slideLaid = (at: (u: number, o: number) => Point, h: (x: number, y: number) => number): Laid | undefined =>
  downhillStair(
    slidePath().map((p) => at(...p)),
    h,
  );

/**
 * Die Spielorte in die Karte setzen (aus `buildLava`, vor der Suche, was man erreicht): Zahlensteine, Säulenorgel samt
 * Pfeifen, Bahn der Rutsche, Kullerglut, Steinmännchen. Ein Spielort mit mehreren Feldern kommt nur ganz oder gar nicht
 * (die Orgel, die Rutsche); die Tests prüfen je Seed, dass alles liegt
 */
export function placePlay(
  at: (u: number, o: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const set = (spot: Spot, f: (c: Cell) => Cell) => {
    const p = at(...spot);
    if (free(map, p)) put(p, f(map.get(key(...p))!));
  };
  LAVA.play.numpath.forEach((p, i) => set(p, (c) => ({ ...c, deco: 'lavanum', note: i + 1 })));
  const organ = organSpots();
  const base = map.get(key(...at(...LAVA.play.organ.at)))?.h;
  const flat = (s: Spot) => free(map, at(...s)) && map.get(key(...at(...s)))!.h === base;
  // auch die Felder vor der ersten und hinter der letzten Säule: eben und frei in Höhe des Sands, sonst läge die erste
  // Stufe zwei über einem begehbaren Nachbarn (die Pfeifen sind fest, schräg geht die Figur nie)
  const { at: o, steps } = LAVA.play.organ;
  const ends: Spot[] = [
    [o[0] - 1, o[1]],
    [o[0] + steps.length, o[1]],
  ];
  if (base !== undefined && [...organ.steps, ...organ.pipes].every((s) => flat(s.at)) && ends.every(flat)) {
    for (const s of organ.steps)
      set(s.at, (c) => ({ ...c, h: base + s.up, ground: 'basalt', deco: 'lavaorgan', note: s.n }));
    for (const s of organ.pipes) set(s.at, (c) => ({ ...c, deco: 'lavapipe', solid: true, note: s.n }));
  }
  // die Bahn der Rutsche: die Felder unter ihrem Bogen (#175 D5), nur ganz
  const slide = slideLaid(at, (x, y) => map.get(key(x, y))?.h ?? -1)?.path ?? [];
  if (slide.length && slide.every((p) => free(map, p)))
    for (const p of slide) put(p, { ...map.get(key(...p))!, deco: 'obsidian' });
  for (const p of LAVA.play.kuller) set(p, (c) => ({ ...c, deco: 'kullerglut' }));
  LAVA.play.cairns.forEach((p, i) => set(p, (c) => ({ ...c, deco: 'cairn', solid: true, note: i })));
}
