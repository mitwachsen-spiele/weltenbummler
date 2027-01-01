// Der Schirmchenflug im Pilzwald (#352 F6, Rückmeldung vom 31.12.2026, Entscheidung des Vaters: „Jonas schwebt an einem
// Schirmchen von einem großen Pustepilz über die Hüte zum Weltenpilz und zurück. Er lenkt nicht. Ein- und Aussteigen
// klar, Flug glatt, Kamera ruhig. Bei ‚weniger Bewegung‘ wird der Flug kurz überblendet.“) – rein, ohne DOM: was die
// Fahr-Engine über ihn wissen muss (`schirmchen`, `WorldRules.more`). Vom ersten Besuch an da: Am großen Pustepilz neben
// dem Ringweg (`PILZE.schirmchen.pilz`) schwebt ein Schirmchen wie von einer Pusteblume über dem Moos, bis zum ersten
// Flug mit goldenem Ring darunter. Wer hineinläuft oder es antippt, hängt sich an sein Samenkorn; nach 2 s hebt es ab und
// schwebt in einem flachen Bogen über die Hüte auf den Hut des Weltenpilzes (`PILZE.schirmchen.hut`), dort steigt das
// Kind auf den Hut. Vom Hut geht es mit ihm zurück, über die Rampe oder mit der Hutrutsche hinab. Gelenkt wird nie.
// Ein Spielgerät zwischen zwei Halten (`RideSpec.ferry`, wie Trage-Wölkchen, Hebekran und Seilzug): Es steht an dem
// Halt, an dem es zuletzt ankam; steht das Kind am anderen, schwebt es leer herbei, im Bild genau so wie mit dem Kind, und
// bis es da ist, steigt niemand ein (`RideRoute.fetch`, wie der Korb des Seilzugs). Auf dem gemeinsamen Bogen-Modul
// (`flyLine`, wie Glitzis Flüge und die Trage-Wölkchen): gerade, sanft an und ab (`EASE`), im Tempo von Schlitten und Zug
// längs dessen, was man sieht, samt Höhe (`RideRoute.seen` aus `liftOf`, wie Hebekran und Hutrutsche). Die Höhe kennt nur
// das Bild: über den ersten `vorn` Teil des Bogens steigt es sanft vom Moos über die Hüte (`PILZE.schirmchen.ueber` über
// dem Hut des Weltenpilzes), schwebt eben und sinkt über den letzten `hinten` Teil sanft auf den Hut, beide Stücke mit der
// geschwungenen Höhe der Rutschen (`easeSlope` in src/lib/games/slide-slope.ts: an beiden Enden flach). Die Regeln sehen
// nur die Felder darunter (`RideRoute.air`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schirmchenflug)

import { SLOW_WIDTH, flyLine, rememberBend } from '../../../../lib/games/bend';
import { flightPath } from '../../../../lib/games/flight';
import { easeSlope } from '../../../../lib/games/slide-slope';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { key } from '../../mitwachsen-ride-kit';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { pilzField } from './mitwachsen-pilze-orte';

/** Kennung des Schirmchenflugs in `RIDES` */
export const SCHIRMCHEN = 'schirmchen';
/** Sein Eintrag in `RIDES` */
export const SCHIRMCHEN_SPEC = RIDES.find((r) => r.id === SCHIRMCHEN)!;
/** Über so viele Felder hebt es sanft ab und setzt sanft auf (`RideRoute.ease`): wie Glitzis Flüge */
export const EASE = 8;
/** So weit (Felder je Bild) schwebt es bei vollem Tempo (`RideSpec.pace` je Takt, zwei Bilder je Takt), für `paced` */
const STEP = (SCHIRMCHEN_SPEC.pace ?? 0.8) / 2;
/** So fein (Felder längs des Bogens) zählt `liftOf` den Weg samt Höhe */
const PROBE = 1 / 32;

/**
 * Die Höhe des Flugs (Blöcke, unter den Füßen des Kinds) längs seines Bogens, gezählt vom Halt unten (`home`) an: `from`
 * auf dem Moos, `top` über den Hüten, `to` auf dem Hut des Weltenpilzes; `length` die Länge des Bogens (Felder, ohne
 * Höhe); `at(s)` die Höhe an der Stelle `s`; `way(s)` der Weg bis dorthin samt Höhe (so viel sieht man fliegen);
 * `base(s)` der Boden, von dem aus die Kamera in 2D den Hub misst (`RideBody.base`): Er gleitet über den ganzen Bogen
 * sanft vom Boden am Start auf den am Ziel (`easeSlope`, an beiden Enden flach), statt wie das Feld darunter über Rampe,
 * Moos und Hut zu springen. Über den ganzen Bogen verteilt bleibt der Ruck der Kamera wie ohne Wechsel des Bodens
 * (gemessen: nur über das Sinken verteilt dreimal so groß)
 */
export type Lift = {
  readonly length: number;
  readonly from: number;
  readonly top: number;
  readonly to: number;
  at(s: number): number;
  way(s: number): number;
  base(s: number): number;
};

/**
 * Höhe eines Flugs über einen Bogen der Länge `length` vom Boden `from` auf die Höhe `to`: über den ersten Teil `vorn`
 * sanft hinauf auf `top`, eben, über den letzten Teil `hinten` sanft hinab (je die geschwungene Höhe der Rutschen, an
 * beiden Enden flach, `easeSlope`); dazu der Weg samt Höhe, genau genug für das Tempo (je `PROBE` Felder gezählt)
 */
export function liftOf(length: number, from: number, to: number, top: number): Lift {
  const { vorn, hinten } = PILZE.schirmchen;
  const [up, down] = [length * vorn, length * hinten];
  const at = (s: number) => {
    const q = Math.max(0, Math.min(length, s));
    if (q < up) return easeSlope(top, from, up, up - q);
    if (q > length - down) return easeSlope(top, to, down, q - (length - down));
    return top;
  };
  const n = Math.max(1, Math.ceil(length / PROBE));
  const sum = [0];
  for (let i = 1; i <= n; i++) {
    const [a, b] = [((i - 1) * length) / n, (i * length) / n];
    sum.push(sum[i - 1]! + Math.hypot(b - a, at(b) - at(a)));
  }
  const way = (s: number) => {
    const t = (Math.max(0, Math.min(length, s)) / length) * n;
    const i = Math.min(n - 1, Math.floor(t));
    return sum[i]! + (sum[i + 1]! - sum[i]!) * (t - i);
  };
  const base = (s: number) => easeSlope(from, to, length, Math.max(0, Math.min(length, s)));
  return { length, from, to, top, at, way, base };
}

const cache = new WeakMap<World, RideRoute | null>();
const lifts = new WeakMap<RideRoute, Lift>();

/** Das Feld [quer, nach Norden] des Pilzwalds dieser Welt; undefined ohne */
const fieldsOf = (world: World) => {
  const at = pilzField(world);
  if (!at) return undefined;
  const s = PILZE.schirmchen;
  return { pilz: at(...s.pilz), home: at(...s.halt), out: at(...s.hut), at };
};

/**
 * Strecke des Schirmchenflugs (je Welt einmal): vom Halt am großen Pustepilz (`home`) gerade über die Hüte auf den Hut
 * des Weltenpilzes (`out`), auf dem gemeinsamen Bogen-Modul (`flyLine` über die Treppe der Felder, `flightPath`; über
 * nichts darunter stolpert ein Flug, darum ohne Fehlerstellen). Undefined ohne Pilzwald, ohne den großen Pustepilz, wenn
 * am Halt unten kein Moos ist oder oben kein freies Feld des Huts (kein Fleck, nicht die Kuppe)
 */
export function schirmchenRoute(world: World): RideRoute | undefined {
  if (cache.has(world)) return cache.get(world) ?? undefined;
  const r = build(world);
  cache.set(world, r);
  return r ?? undefined;
}

function build(world: World): RideRoute | null {
  const f = fieldsOf(world);
  if (!f) return null;
  const { hut } = PILZE.weltenpilz;
  const [p, o] = [world.cell(...f.pilz), world.cell(...f.out)];
  if (p.deco !== 'schirmchenpilz' || world.realm(...f.home) !== 'pilze') return null;
  const ground = standHeight(world, [], ...f.home);
  if (ground === null || world.cell(...f.home).deco) return null;
  if (o.deco !== 'weltenpilz' || o.h !== hut.top || o.note !== undefined) return null;
  const line = flyLine(flightPath([f.home, f.out]), () => [], { step: STEP, ease: EASE });
  if (!line) return null;
  const lift = liftOf(line.curve.length, ground, o.h, hut.top + PILZE.schirmchen.ueber);
  const { path } = line;
  const r: RideRoute = {
    path,
    stops: { home: f.home, out: f.out },
    shed: [],
    seats: { home: [], out: [] }, // folgende Tiere warten, wo sie sind: Das Schirmchen trägt nur das Kind
    on: new Set(path.map((q) => key(...q))),
    solo: true, // ohne Zugtier: Am Halt belegt es nur sein Feld
    air: true,
    ease: EASE,
    // Tempo längs des Bogens samt Höhe: Was man sieht, schwebt gleichmäßig, auch beim Steigen und Sinken
    seen: line.seen.map((s) => lift.way(s)),
    ...(line.slow.length && { slow: { at: line.slow, width: SLOW_WIDTH, low: line.low } }),
    both: true, // ein Pendel: Tempo je Feld hin wie zurück am selben Ort
    fetch: true, // leer herbei wie mit dem Kind; so lange steigt niemand ein
  };
  lifts.set(r, lift);
  return rememberBend(r, { curve: line.curve, arcs: line.arcs });
}

/** Die Höhe des Flugs auf dieser Strecke (undefined, wenn sie nicht von `schirmchenRoute` kommt) */
export const liftFor = (r: RideRoute): Lift | undefined => lifts.get(r);

/** Wo das Kind am Halt `end` aussteigt, die besten zuerst (`PILZE.schirmchen.exit`) */
export function schirmchenExit(world: World, end: 'home' | 'out'): readonly Point[] {
  const at = pilzField(world);
  return at ? PILZE.schirmchen.exit[end].map((s) => at(...s)) : [];
}

/** Der Schirmchenflug für die Fahr-Engine (`pack.rules.more`): vom ersten Besuch an da, der erste Flug gemerkt (`offen`) */
export const schirmchen: Vehicle = {
  spec: SCHIRMCHEN_SPEC,
  route: (world) => schirmchenRoute(world),
  exit: (_, world, end) => schirmchenExit(world, end),
  landed(s) {
    if (!stageOf(s.packs, SCHIRMCHEN)) s.packs = withRide(s.packs, SCHIRMCHEN, 'offen');
  },
};
