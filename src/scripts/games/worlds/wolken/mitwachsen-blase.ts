// Die Glitzerblase, die Rundfahrt der Wolkenwelt (#27, Lieferung 7 des Plans docs/games/wolkenwelt.md, Teil D) – rein,
// ohne DOM: was der Bau setzt (`placeBlase`: Blasenring und Zahlensteine, vor der Suche, was man erreicht), was die
// Fahr-Engine über sie wissen muss (`blase`, `WorldRules.more`) und die Regeln zu Fuß (`blaseBump`). Eine große
// schillernde Seifenblase mit rundem Sitz steht am Blasenring auf dem Rand der Bettwolke; wer hineinläuft oder sie
// antippt, schwebt über Wulst und Himmel auf die Schleife (`WOLKEN.lane`, Felder bleiben Himmel mit `Cell.lane`), einmal
// um die Himmelsmitte und zurück an den Ring (`RideRoute.loop`, fliegt: `air`, Höhe nur im Bild). Sie erscheint ab dem
// zweiten Besuch der Wolkenwelt wie die Schneeraupe im Eis: Der erste Besuch und das Verlassen werden in
// `packs.wolken.gast` gemerkt (1, 2), beim nächsten Schritt hinein steht sie da (Stufe `bereit`). Wer schon vor #27 in
// der Wolkenwelt war (eine Brücke an, ein Wolkenhaufen gewachsen oder Glitzis Bett dort), zählt gleich als Gast. Davor
// der kleine Pfad der Zahlensteine 1–4 (Wolkenbällchen, begehbar): Betreten wählt so viele Runden (`Rider.laps`, nicht
// gespeichert, wie bei Funkel). Glitzi, der Begleiter, fliegt nebenher (kein Tunnel). Bild und Ton: mitwachsen-blase-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzerblase)

import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { ridden, stageOf, withRidden, withRide } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { seatsNear, wolkenField } from './mitwachsen-ferry';
import { bettOf, heapsOf, litOf } from './mitwachsen-wolken-save';

const key = (x: number, y: number) => `${x},${y}`;
/** Kennung der Glitzerblase in `RIDES` */
export const BLASE = 'blase';
/** Ihr Eintrag in `RIDES` */
export const BLASE_SPEC = RIDES.find((r) => r.id === BLASE)!;

/**
 * Schleife der Glitzerblase (`WOLKEN.lane`): Felder einer Ellipse um die Himmelsmitte, je eines neben dem vorigen,
 * geschlossen, ab dem Feld am nächsten bei `start` (dem Blasenring gegenüber) als [quer, vom Tor weg]
 */
export function lanePath(): Point[] {
  const { at, rx, ry, start } = WOLKEN.lane;
  const steps = 48;
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    points.push([Math.round(at[0] + rx * Math.cos(a)), Math.round(at[1] + ry * Math.sin(a))]);
  }
  const loop = flightPath(points).slice(0, -1); // das letzte Feld ist wieder das erste
  const near = (p: Point) => Math.hypot(p[0] - start[0], p[1] - start[1]);
  const first = loop.reduce((best, p, i) => (near(p) < near(loop[best]!) ? i : best), 0);
  return [...loop.slice(first), ...loop.slice(0, first)];
}

/** Freier Wolkenboden: nichts darauf, nicht fest, kein Garten, keine Plattform, keine Schleife */
const free = (c: Cell | undefined): c is Cell =>
  !!c && c.ground === 'cloud' && c.region === 'wolken' && !c.deco && !c.solid && !c.garden && !c.portal && !c.lane;

/**
 * Blasenring und Zahlensteine setzen (aus `buildWolken`, vor Laternen und Suche, was man erreicht: Dort wohnt niemand);
 * nur, wenn alle fünf Felder frei sind (sonst gibt es hier keine Glitzerblase; die Tests prüfen jede Lage)
 */
export function placeBlase(
  at: (u: number, o: number) => Point,
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const { halt, stones } = WOLKEN.blase;
  const spots = [halt, ...stones].map(([u, o]) => at(u, o));
  if (!spots.every((p) => free(map.get(key(...p))))) return;
  spots.forEach((p, i) =>
    put(p, { ...map.get(key(...p))!, ...(i ? { deco: 'cloudstone', note: i } : { deco: 'bubblering' }) }),
  );
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Glitzerblase (je Welt einmal): vom Blasenring auf die Schleife, einmal herum und zurück an den Ring; die
 * Tiere warten neben dem Ring (nicht auf den Zahlensteinen). Undefined ohne Wolkenwelt oder ohne Ring
 */
export function blaseRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const at = wolkenField(world);
    const halt = at?.(...WOLKEN.blase.halt);
    const lane = at ? lanePath().map((p) => at(...p)) : [];
    const ok = !!halt && world.cell(...halt).deco === 'bubblering' && lane.every((p) => world.cell(...p).lane);
    if (ok) {
      const path = [...flightPath([halt, lane[0]!]), ...lane.slice(1), ...flightPath([lane[0]!, halt])];
      const on = new Set(path.map((p) => key(...p)));
      const seats = seatsNear(world, halt, new Set([...on, ...stonesIn(world).map((p) => key(...p))]));
      routes.set(world, {
        path,
        stops: { home: halt, out: halt },
        shed: [],
        seats: { home: seats, out: seats },
        on,
        solo: true,
        air: true,
        loop: true,
      });
    } else routes.set(world, null);
  }
  return routes.get(world) ?? undefined;
}

/** Die Zahlensteine einer Welt in der Reihe 1 bis 4 (leer ohne Wolkenwelt oder ohne Glitzerblase) */
export function stonesIn(world: World): Point[] {
  const at = wolkenField(world);
  return at ? WOLKEN.blase.stones.map(([u, o]) => at(u, o)).filter((p) => world.cell(...p).deco === 'cloudstone') : [];
}

/** Die Glitzerblase für die Fahr-Engine: Eintrag, Schleife, aussteigen neben dem Ring, Runden der Zahlensteine */
export const blase: Vehicle = {
  spec: BLASE_SPEC,
  route: blaseRoute,
  exit: (_, world) => blaseRoute(world)?.seats.home ?? [],
  landed(s) {
    s.packs = withRidden(s.packs, BLASE);
  },
  laps: (s) => s.laps?.[BLASE] ?? 1,
};

/** Besuche der Wolkenwelt (`packs.wolken.gast`): 0 nie, 1 gerade zum ersten Mal drin, 2 danach wieder draußen gewesen */
export function visitsOf(packs: Readonly<Record<string, unknown>>): number {
  const n = (packs.wolken as { gast?: unknown } | null | undefined)?.gast;
  return n === 1 || n === 2 ? n : 0;
}

/** War die Figur schon vor #27 in der Wolkenwelt (eine Brücke an, ein Wolkenhaufen gewachsen, Glitzis Bett dort)? */
const known = (packs: Readonly<Record<string, unknown>>) =>
  !!litOf(packs).size || heapsOf(packs).some((n) => n > 0) || bettOf(packs) === 'wolken';

/**
 * Bei jedem Schritt (`WorldRules.bump`, nie ein Halt): Besuche zählen wie bei der Schneeraupe (der erste Schritt in die
 * Wolkenwelt ist der erste Besuch, wer schon dort war, ist gleich Gast; ein Schritt hinaus, dann zählt der nächste
 * hinein als zweiter, ebenso ein Schritt von draußen hinein, und die Glitzerblase steht am Ring); auf einem Zahlenstein: so viele Runden (Ereignis
 * `cloudstone`, nicht gespeichert). Gespeichert mit dem nächsten Speichern; ein kaputter Eintrag `packs.wolken` wird
 * ersetzt, andere Felder darin bleiben
 */
export const blaseBump: WorldRules['bump'] = (s, c, x, y, events, { walks, here }) => {
  if (!walks) return false;
  const inside = c.region === 'wolken';
  const was = visitsOf(s.packs);
  // hinaus, oder von draußen wieder hinein (falls das Paket draußen nicht geladen war und den Schritt hinaus nicht sah)
  const back = was === 1 && (!inside || here.region !== 'wolken');
  const n = inside && !was ? (known(s.packs) ? 2 : 1) : back ? 2 : was;
  if (n !== was) {
    const w = s.packs.wolken;
    s.packs = { ...s.packs, wolken: { ...(typeof w === 'object' && w && !Array.isArray(w) ? w : {}), gast: n } };
  }
  if (inside && n === 2 && !stageOf(s.packs, BLASE)) s.packs = withRide(s.packs, BLASE, 'bereit');
  if (c.deco === 'cloudstone' && c.note) {
    s.laps = { ...s.laps, [BLASE]: c.note };
    events.push({ type: 'cloudstone', x, y, n: c.note });
  }
  return false;
};

/**
 * Sehenswürdigkeit Zahlensteine: Sie locken, sobald das Kind einmal mit der Glitzerblase geflogen ist, bis es auf einen
 * getreten ist (der Ruf sind seine Töne). Ihr Halt lockt über `haltSight` (index.ts); kein `first`, kein Gold
 */
export const STONES_SIGHT: Sight = {
  id: 'wolken:zahlensteine',
  cells: stonesIn,
  ready: (s) => ridden(s.packs, BLASE),
  call: (world, [x, y]) => ({ type: 'cloudstone', x, y, n: world.cell(x, y).note ?? 1 }),
  color: BLASE_SPEC.color,
};
