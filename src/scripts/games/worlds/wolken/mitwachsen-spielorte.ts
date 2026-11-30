// Spielorte der Wolkenwelt (#26, Lieferung 6 des Plans docs/games/wolkenwelt.md, Teil D) – rein, ohne DOM. Das
// Wolken-Trampolin (3 × 3, `'trampoline'`, begehbar) in der Mitte der Hüpfwolke: Jeder Schritt darauf federt die Figur
// hoch (`bounce`, der wievielte Sprung in Folge: die Töne steigen C–D–E–G–A), die Tiere ringsum hüpfen mit, Punkte gibt
// es keine. Die Regenbogenrutsche am Regenbogenberg (`rutsche`, `RideSpec.slide` wie der Rodelreifen): ein Wolkenpolster
// steht immer neben dem Gipfel, wer hineinläuft oder es antippt, gleitet in einer Dreiviertel-Spirale um den Gipfel zum
// Südfuß nahe Brücke D; ihre Bahn ist Regenbogenboden (`rainbow`, ohne Brücke in `note`: still und nie blass), so trägt
// der Berg seine Regenbogenfarben. Auf der Sternwolke der Glitzerbrunnen (`'fountain'`, fest: Hineinlaufen spielt
// seine Melodie aus fünf Tönen) und der Sternenteich (`'starpond'`, 2 × 2, fest: Hineinlaufen klingt, je Feld ein Ton
// der Pentatonik); auf der Blütenwolke Pusteblumen (`'dandelion'`, begehbar: Betreten lässt die Schirmchen fliegen).
// Alles ohne Spielstand (die Rutsche merkt nur ihre erste Fahrt, `offen`, wie der Rodelreifen), alles Sehenswürdigkeiten
// (Brunnen und Teich locken erst auf der Sternwolke, dorthin führen die Halte der Trage-Wölkchen; die erste Brücke bleibt das
// erste Ziel). Gesetzt vor der Suche, was man erreicht (dort wohnt kein Tier). Seit #71 schlägt der Pfau am Trampolin sein
// Rad auf, wenn die Figur dort gehüpft hat und aufhört (`fanning`, ohne Spielstand). Bild und Ton: mitwachsen-spielorte-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Spielorte)

import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN, WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { bare, seatsNear, wolkenField } from './mitwachsen-ferry';
import { onStarCloud } from './mitwachsen-schafe';
import { key } from '../../mitwachsen-ride-kit';

/** Abbildung [quer, vom Tor weg] → Feld der Wolkenwelt */
type At = (across: number, out: number) => Point;

/** Kennung der Rutsche in `RIDES` */
export const SLIDE = 'rutsche';
/** So viele Sprünge zählt das Trampolin in Folge (C–D–E–G–A), dann beginnt es von vorn */
export const BOUNCES = 5;
/** Liegt zwischen zwei Sprüngen mehr als so viele Takte, beginnt die Folge von vorn */
const AGAIN = 15;

/**
 * Die Bahn der Rutsche [quer, vom Tor weg] durch die Wegpunkte `WOLKEN.slide` (relativ zum Gipfel des Regenbogenbergs),
 * je Feld neben dem vorigen
 */
export function slidePath(): Point[] {
  const [pu, po] = WOLKEN.isles.berg.peak.at;
  return flightPath(WOLKEN.slide.map(([du, dv]): Point => [pu + du, po + dv]));
}

/** Die Plätze des Trampolins [quer, vom Tor weg], zeilenweise (`note` 0 … 8, 4 ist die Mitte) */
export function trampolineSpots(): Point[] {
  const { huepf } = WOLKEN.isles;
  const [u, o] = [huepf.at[0] + WOLKEN.trampoline[0], huepf.at[1] + WOLKEN.trampoline[1]];
  const out: Point[] = [];
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) out.push([u + du, o + dv]);
  return out;
}

/** Ein Platz relativ zur Mitte der Insel `isle` */
const on = (isle: keyof typeof WOLKEN.isles, [du, dv]: readonly [number, number]): Point => [
  WOLKEN.isles[isle].at[0] + du,
  WOLKEN.isles[isle].at[1] + dv,
];

/**
 * Die Spielorte in die Karte setzen (aus `buildWolken`, vor der Suche, was man erreicht): Trampolin, Bahn der Rutsche
 * (Regenbogenboden, Band je Feld der Reihe nach), Glitzerbrunnen, Sternenteich und Pusteblumen; jedes nur auf freiem
 * Wolkenboden (sonst fehlt es dort, die Tests prüfen je Seed, dass alles liegt)
 */
export function placePlay(at: At, map: Map<string, Cell>, put: (p: Point, c: Cell) => void) {
  const set = (p: Point, f: (c: Cell) => Cell) => {
    const q = at(...p);
    const c = map.get(key(...q));
    if (bare(c)) put(q, f(c));
  };
  trampolineSpots().forEach((p, i) => set(p, (c) => ({ ...c, deco: 'trampoline', note: i })));
  slidePath().forEach((p, i) =>
    set(p, (c) => ({ ...c, ground: 'rainbow', color: RAINBOW_SOFT[i % RAINBOW_SOFT.length] })),
  );
  set(on('stern', WOLKEN.fountain), (c) => ({ ...c, deco: 'fountain', solid: true }));
  WOLKEN.pond.forEach((p, i) => set(on('stern', p), (c) => ({ ...c, deco: 'starpond', solid: true, note: i })));
  for (const p of WOLKEN.dandelions) set(on('blueten', p), (c) => ({ ...c, deco: 'dandelion' }));
}

/** Der letzte Sprung auf dem Trampolin (Takt, Zahl in Folge, die Pfauen ringsum, die zuschauen) */
let last = { tick: -Infinity, n: -1, fans: [] as readonly string[] };

/** Das Rad des Pfaus (#71): so viele Takte nach dem letzten Sprung schlägt er es auf, so lange bleibt es offen */
export const FAN = { after: 5, show: 30, near: 4 } as const;

/**
 * Pfauen, die gerade ihr Rad zeigen, und seit wie vielen Takten: Hat die Figur auf dem Trampolin gehüpft und hört auf,
 * schlägt jeder Pfau, der bis `FAN.near` Felder nah zugesehen hat, `FAN.after` Takte nach dem letzten Sprung sein Rad auf
 * und hält es `FAN.show` Takte (ein neuer Sprung klappt es zu: Dann hüpft er mit). Nur wer nicht folgt und nicht fliegt
 */
export function fanning(
  s: Pick<State, 'tick' | 'animals'>,
): { ids: readonly string[]; since: number; at: object } | undefined {
  const since = s.tick - last.tick - FAN.after;
  if (since < 0 || since >= FAN.show) return undefined;
  const ids = last.fans.filter((id) => s.animals.some((a) => a.id === id && a.mode !== 'follow' && !a.aloft));
  return ids.length ? { ids, since, at: last } : undefined;
}

/**
 * Die Figur betritt das Trampolin: Es federt sie hoch (`bounce`, die Zahl in Folge), sie läuft weiter; sie läuft in den
 * Glitzerbrunnen (`fountain`) oder in den Sternenteich (`pond`): Es klingt, sie bleibt stehen; sie betritt eine
 * Pusteblume: Die Schirmchen fliegen (`dandelion`)
 */
export const playBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.deco === 'fountain') return (events.push({ type: 'fountain', x, y }), true);
  if (c.deco === 'starpond') return (events.push({ type: 'pond', x, y, n: c.note ?? 0 }), true);
  if (!walks) return false;
  if (c.deco === 'trampoline') {
    const again = s.tick >= last.tick && s.tick - last.tick <= AGAIN;
    // Pfauen ringsum bleiben stehen, bis sie ihr Rad gezeigt haben
    const fans = s.animals.filter(
      (a) =>
        a.species === 'pfau' &&
        a.mode !== 'follow' &&
        !a.aloft &&
        Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) <= FAN.near,
    );
    for (const a of fans) {
      a.dir = 's'; // zur Kamera: So sieht man das Rad von vorn, in 2D und 3D
      a.rest = Math.max(a.rest, FAN.after + FAN.show + 2);
    }
    last = { tick: s.tick, n: again ? (last.n + 1) % BOUNCES : 0, fans: fans.map((a) => a.id) };
    events.push({ type: 'bounce', x, y, n: last.n });
  }
  if (c.deco === 'dandelion') events.push({ type: 'dandelion', x, y });
  return false;
};

/** Der Eintrag der Rutsche in `RIDES` */
export const SLIDE_SPEC = RIDES.find((r) => r.id === SLIDE)!;

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Rutsche (je Welt einmal): ihre Bahn vom Gipfel zum Südfuß; die Tiere warten unten. Undefined ohne
 * Wolkenwelt oder wenn ein Feld der Bahn kein Regenbogenboden ist
 */
export function slideRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const at = wolkenField(world);
    const path = at ? slidePath().map((p) => at(...p)) : [];
    const ok =
      path.length > 1 && path.every((p) => world.realm(...p) === 'wolken' && world.cell(...p).ground === 'rainbow');
    const cells = new Set(path.map((p) => key(...p)));
    const foot = ok ? seatsNear(world, path.at(-1)!, cells) : [];
    routes.set(
      world,
      ok
        ? {
            path,
            stops: { home: path[0]!, out: path.at(-1)! },
            shed: [],
            seats: { home: foot, out: foot },
            on: cells,
            solo: true,
          }
        : null,
    );
  }
  return routes.get(world) ?? undefined;
}

/** Die Rutsche für die Fahr-Engine (`pack.rules.more`): Eintrag, Strecke; nach der ersten Fahrt gemerkt (gespeichert) */
export const slide: Vehicle = {
  spec: SLIDE_SPEC,
  route: slideRoute,
  landed(s) {
    if (!stageOf(s.packs, SLIDE)) s.packs = withRide(s.packs, SLIDE, 'offen');
  },
};

/** Felder auf der Sternwolke (direkt aus der Lage: Ihren Boden umschließt der Wulst, die Suche vom Bett käme nie hin) */
const starCells = (world: World, spots: readonly (readonly [number, number])[], deco: Cell['deco']): Point[] => {
  const at = wolkenField(world);
  return at ? spots.map((p) => at(...on('stern', p))).filter((p) => world.cell(...p).deco === deco) : [];
};

/**
 * Sehenswürdigkeiten: das Trampolin (gefunden mit dem ersten Sprung), Glitzerbrunnen und Sternenteich (gelockt wird
 * erst auf der Sternwolke), die Pusteblumen (gefunden mit den ersten Schirmchen). Die Rutsche lockt über ihren Halt
 * (`haltSight`, index.ts). Kein `first`: die erste Brücke (seit U5 B) bleibt das erste Ziel. Kein Gold beim Hinführen
 */
export const PLAY_SIGHTS: readonly Sight[] = [
  {
    id: 'wolken:trampolin',
    cells: (world) => cellsOf(world, 'wolken', 'trampolin', (c) => c.deco === 'trampoline' && c.note === 4),
    call: (_, [x, y]) => ({ type: 'bounce', x, y, n: 0 }),
    color: WOLKEN_COLORS.canvas[0],
  },
  {
    id: 'wolken:brunnen',
    cells: (world) => starCells(world, [WOLKEN.fountain], 'fountain'),
    ready: (s, world) => onStarCloud(world, s.player.x, s.player.y),
    call: (_, [x, y]) => ({ type: 'fountain', x, y }),
    color: WOLKEN_COLORS.star[0],
  },
  {
    id: 'wolken:teich',
    cells: (world) => starCells(world, WOLKEN.pond, 'starpond'),
    ready: (s, world) => onStarCloud(world, s.player.x, s.player.y),
    call: (world, [x, y]) => ({ type: 'pond', x, y, n: world.cell(x, y).note ?? 0 }),
    color: WOLKEN_COLORS.pond[0],
  },
  {
    id: 'wolken:pusteblumen',
    cells: (world) => cellsOf(world, 'wolken', 'pusteblumen', (c) => c.deco === 'dandelion'),
    call: (_, [x, y]) => ({ type: 'dandelion', x, y }),
    color: WOLKEN_COLORS.stem[0],
  },
];
