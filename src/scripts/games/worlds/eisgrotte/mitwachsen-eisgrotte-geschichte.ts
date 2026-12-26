// Die Eisgrotte von innen – die Geschichte (#255 X3, Schritt d „Zone 4 mit der Geschichte“; Hub-Seite „Die Eisgrotte“,
// Die Geschichte: „Die Eiskrümel-Familie wartet auf ihre große Flocke. Sie leuchtet erst, wenn alle Fenster im Berg frei
// sind. In jeder Zone sitzen zwei beschlagene Fenster, acht im ganzen Berg. Hinter jedem steckt ein Stück Geschichte:
// der Schal des Pinguins, ein alter Schlitten, ein schlafender Silberfisch, Eisblumen. Sind alle frei, leuchtet die
// Flocke, und über dem Saal zieht ein Polarlicht.“). Rein, ohne DOM; Bild und Ton in mitwachsen-eisgrotte-geschichte-look.ts.
// - Freipusten: Läuft Jonas in ein beschlagenes Fenster (von dem Boden davor), pustet er es frei: Der Beschlag weicht in
//   1,5 s von der Mitte nach außen (`PUST`), ein paar Reifkörnchen wirbeln davon, dahinter erscheint sein Stück
//   Geschichte (Ereignis `innenwesen` 'pusten'). Es bleibt frei, für immer. Danach glänzt es nur noch leise, einmal je
//   Annäherung ('fensterglanz').
// - Was hinter den Fenstern steckt (`FENSTER_PLAN`): im Eisgang zweimal Eisblumen, in der Klingenden Halle der Schal des
//   Pinguins (Schal-Nische) und der Silberfisch (Silberfisch-Becken, danach sieht man ihn deutlich), am Eissee der alte
//   Schlitten (Schlitten-Höhle) und Eisblumen (Südwand), im Flockensaal zweimal Eisblumen.
// - Die große Flocke: An ihrem Fuß sitzen acht kleine Eiskristalle, einer je Fenster; jeder leuchtet, sobald sein
//   Fenster frei ist. So sieht Jonas, wie weit er ist. Sind alle frei, leuchtet die Flocke, sobald Jonas im Flockensaal
//   ist (Ereignis 'flocke', `LEUCHT`), und über dem Saal zieht ein Polarlicht, von da an immer. Im selben Takt merkt der
//   Spielstand das Andenken (neutral `markKeepsake`, Hub-Seite: „Ruhiges Ende: Andenken draußen: Der Eisfall schimmert
//   von da an türkis“). Läuft Jonas in die Flocke, glitzert sie leise ('flockenglanz'), einmal je Annäherung.
// - Geheimweg (G, Hub-Seite: „Eine Milchglas-Wand im Flockensaal schmilzt, wenn Jonas hineinläuft. Dahinter führt ein
//   kurzer Gang zurück zur Bettkammer am Spalt“): die neutrale Geheimwand (mitwachsen-inside-geheim.ts, wie die
//   Käferwand der Pyramide) über zwei Zonen (`SCHMELZWAND.toFloor`): Hineinlaufen, die Milchglas-Wand schmilzt
//   ('schmelzwand'), danach hindurch mit kurzem Abblenden, und Jonas steht in der Iglu-Bettkammer vor ihrem Bild.
//   Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (`wayBackSign`, hinter `WEGWEISER_LIVE`).
// Nichts davon ist nötig, nichts eilt, nichts geht verloren, nichts kommt auf Jonas zu. Gespeichert in
// `packs.eisgrotte.geschichte` (die Schmelzwand in `packs.eisgrotte.geheim`, die Wesen in `packs.eisgrotte.wesen`); die
// Takte darin stammen aus `State.tick`, der nach jedem Laden bei 0 beginnt. Darum räumt jeder Takt auf
// (`eisgrotteSettle`, wie der Garten oben): Was fertig ist oder aus einem früheren Laden stammt, steht danach als `DONE`
// da, sonst holte der neue Takt den alten Wert ein, und ein Fenster beschlüge sich und würde noch einmal frei.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { geheimWalls, settledTick, type Geheim } from '../../mitwachsen-inside-geheim';
import { dirOf } from '../../mitwachsen-inside-look';
import { placeMap, planCells, zoneOf } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { markKeepsake } from '../../mitwachsen-stage-door';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { EISGROTTE_PLACE, FLOCKE, FLOCKENSAAL, SCHMELZWAND, WALK } from './mitwachsen-eisgrotte';

/** Takte (100 ms): Ein Fenster wird in 1,5 s frei, die große Flocke leuchtet in 3 s auf */
export const PUST = 15;
export const LEUCHT = 30;
/**
 * Der Takt, der im Spielstand „längst fertig“ heißt (frei gepustet, leuchtet): weit vor jedem Takt eines Ladens, so gilt
 * er immer als fertig
 */
export const DONE = -1_000_000;

/** Was hinter einem Fenster steckt (Hub-Seite: „der Schal des Pinguins, ein alter Schlitten, ein schlafender Silberfisch, Eisblumen“) */
export type FensterBild = 'eisblumen' | 'schal' | 'schlitten' | 'silberfisch';

/** Ein Fenster im Plan: Kennung, Zone, seine 2 Felder in der Wand und was dahinter steckt */
export type FensterPlan = {
  readonly id: string;
  readonly floor: string;
  readonly cells: readonly (readonly [number, number])[];
  readonly bild: FensterBild;
};

/**
 * Die acht beschlagenen Fenster, zwei je Zone, in der Reihe des Hauptwegs (Plan docs/games/eisgrotte.md, „Acht
 * Fenster“). Die Nebenräume, deren Name ein Stück Geschichte nennt, zeigen es hinter ihrem Fenster (Schal, Silberfisch,
 * Schlitten); hinter den übrigen fünf Fenstern wachsen Eisblumen, jedes Mal anders
 */
export const FENSTER_PLAN: readonly FensterPlan[] = [
  {
    id: 'eisgang-gang',
    floor: 'eisgang',
    cells: [
      [13, 16],
      [13, 17],
    ],
    bild: 'eisblumen',
  },
  {
    id: 'eisgang-kammer',
    floor: 'eisgang',
    cells: [
      [25, 6],
      [25, 7],
    ],
    bild: 'eisblumen',
  },
  {
    id: 'schal',
    floor: 'klanghalle',
    cells: [
      [12, 25],
      [12, 26],
    ],
    bild: 'schal',
  },
  {
    id: 'silberfisch',
    floor: 'klanghalle',
    cells: [
      [29, 26],
      [29, 27],
    ],
    bild: 'silberfisch',
  },
  {
    id: 'eissee-sued',
    floor: 'eissee',
    cells: [
      [14, 21],
      [15, 21],
    ],
    bild: 'eisblumen',
  },
  {
    id: 'schlitten',
    floor: 'eissee',
    cells: [
      [11, 24],
      [11, 25],
    ],
    bild: 'schlitten',
  },
  {
    id: 'saal-links',
    floor: 'flockensaal',
    cells: [
      [12, 1],
      [13, 1],
    ],
    bild: 'eisblumen',
  },
  {
    id: 'saal-rechts',
    floor: 'flockensaal',
    cells: [
      [22, 1],
      [23, 1],
    ],
    bild: 'eisblumen',
  },
];

/**
 * Der Stand der Geschichte (`packs.eisgrotte.geschichte`): die frei gepusteten Fenster (`frei`: Kennung → Takt des
 * Pustens, für immer), seit wann die große Flocke leuchtet (`flocke`), und von welchem Feld ein Fenster oder die Flocke
 * zuletzt geglänzt hat (`still`: Solange die Figur dort weiter hineindrückt, bleibt es still)
 */
export type EisgrotteGeschichte = {
  readonly frei: Readonly<Record<string, number>>;
  readonly flocke?: number;
  readonly still?: string;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const KNOWN = new Set(FENSTER_PLAN.map((f) => f.id));

/** Der Stand aus dem Spielstand (fehlt oder kaputt: nichts geschafft; unbekannte Fenster fallen weg) */
export function geschichteOf(packs: Readonly<Record<string, unknown>>): EisgrotteGeschichte {
  const own = packs.eisgrotte;
  const v = isRecord(own) ? own.geschichte : undefined;
  if (!isRecord(v)) return { frei: {} };
  const frei = isRecord(v.frei)
    ? Object.fromEntries(
        Object.entries(v.frei).filter((e): e is [string, number] => KNOWN.has(e[0]) && typeof e[1] === 'number'),
      )
    : {};
  return {
    frei,
    ...(typeof v.flocke === 'number' && { flocke: v.flocke }),
    ...(typeof v.still === 'string' && { still: v.still }),
  };
}

/** Den Stand ersetzen (der übrige Spielstand des Pakets, Wesen und Schmelzwand, bleibt) */
function written(s: State, next: EisgrotteGeschichte) {
  const own = s.packs.eisgrotte;
  s.packs = { ...s.packs, eisgrotte: { ...(isRecord(own) ? own : {}), geschichte: next } };
}

/**
 * Wie weit etwas ist, das zum Takt `at` begann (0 … 1); `DONE` oder ein Takt aus einem früheren Laden (später als jetzt,
 * noch nicht aufgeräumt): fertig
 */
export const progressOf = (at: number | undefined, tick: number, span: number): number =>
  at === undefined ? 0 : at === DONE || at > tick ? 1 : Math.max(0, Math.min(1, (tick - at) / span));

/**
 * Je Takt, vor allem anderen: Was fertig ist oder aus einem früheren Laden stammt, auf `DONE` setzen (frei gepustete
 * Fenster, die Flocke), wie im Garten oben. Ändert nichts, wenn alles schon so steht
 */
export function eisgrotteSettle(s: State) {
  const own = s.packs.eisgrotte;
  if (!isRecord(own) || !isRecord(own.geschichte)) return;
  const st = geschichteOf(s.packs);
  const stale = Object.entries(st.frei).filter(([, at]) => settledTick(at, s.tick, PUST, DONE) !== at);
  const flocke = st.flocke === undefined ? undefined : settledTick(st.flocke, s.tick, LEUCHT, DONE);
  if (!stale.length && flocke === st.flocke) return;
  const frei = stale.length ? { ...st.frei, ...Object.fromEntries(stale.map(([id]) => [id, DONE])) } : st.frei;
  written(s, { ...st, frei, ...(flocke !== undefined && { flocke }) });
}

/** Ein Fenster auf der Karte: seine Felder in der Wand, die Felder davor (Boden) und was dahinter steckt */
export type Fenster = {
  readonly id: string;
  readonly floor: string;
  readonly bild: FensterBild;
  readonly cells: readonly Point[];
  /** je Feld des Fensters der Boden davor und die Richtung von dort ins Fenster */
  readonly front: readonly { readonly at: Point; readonly to: Dir }[];
};

/** Wo die Geschichte auf der Karte spielt */
export type EisgrotteStory = {
  readonly fenster: readonly Fenster[];
  /** die vier Felder der großen Flocke, ihre Mitte (zwischen den Feldern) und wohin sie schaut (im Plan nach unten, zur Ankunft) */
  readonly flocke: readonly Point[];
  readonly mitte: readonly [number, number] | null;
  readonly blick: Dir;
};

const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const MEMO = new WeakMap<World, EisgrotteStory>();
const NONE: EisgrotteStory = { fenster: [], flocke: [], mitte: null, blick: 's' };

/** Die Orte der Geschichte in der gebauten Eisgrotte (ohne Innenraum keine; je Welt einmal gerechnet) */
export function eisgrotteStory(world: World): EisgrotteStory {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'eisgrotte', EISGROTTE_PLACE);
  if (!map) return NONE;
  const fenster = FENSTER_PLAN.map((f): Fenster => {
    const plan = EISGROTTE_PLACE.floors.find((p) => p.id === f.floor);
    const walk = (c: number, r: number) => WALK.has(plan?.rows[r]?.[c] ?? '#');
    const front = f.cells.flatMap(([c, r]) =>
      (['n', 'e', 's', 'w'] as const)
        .map((d) => [c - DIRS[d][0], r - DIRS[d][1]] as const)
        .filter(([fc, fr]) => walk(fc, fr))
        .map(([fc, fr]) => {
          const at = map(f.floor, fc, fr);
          return { at, to: dirOf(at, map(f.floor, c, r))! };
        }),
    );
    return { id: f.id, floor: f.floor, bild: f.bild, cells: f.cells.map(([c, r]) => map(f.floor, c, r)), front };
  });
  const flocke = planCells(EISGROTTE_PLACE, FLOCKENSAAL.id, FLOCKE).map(([c, r]) => map(FLOCKENSAAL.id, c, r));
  const mitte: [number, number] | null = flocke.length
    ? [flocke.reduce((a, p) => a + p[0], 0) / flocke.length, flocke.reduce((a, p) => a + p[1], 0) / flocke.length]
    : null;
  const blick = dirOf(map(FLOCKENSAAL.id, 0, 0), map(FLOCKENSAAL.id, 0, 1)) ?? 's';
  const out: EisgrotteStory = { fenster, flocke, mitte, blick };
  MEMO.set(world, out);
  return out;
}

/** Sind alle acht Fenster frei? */
export const allFree = (st: EisgrotteGeschichte): boolean => FENSTER_PLAN.every((f) => st.frei[f.id] !== undefined);

/** Ist das Fenster `id` frei (gepustet, auch wenn der Beschlag noch weicht)? */
export const isFree = (st: EisgrotteGeschichte, id: string): boolean => st.frei[id] !== undefined;

/** Die Schmelzwand: die neutrale Geheimwand mit dem Plan der Eisgrotte, gespeichert in `packs.eisgrotte.geheim` */
const SCHMELZ_WALLS = geheimWalls({
  region: 'eisgrotte',
  pack: 'eisgrotte',
  place: EISGROTTE_PLACE,
  plans: [SCHMELZWAND],
  who: 'schmelzwand',
});

/** Der Geheimweg der gebauten Eisgrotte auf der Karte (ohne Innenraum keiner; je Welt einmal gerechnet) */
export const schmelzOf: (world: World) => readonly Geheim[] = SCHMELZ_WALLS.of;
/** Offene Schmelzwände aus dem Spielstand: Kennung und Takt des Schmelzens */
export const schmelzOpen = SCHMELZ_WALLS.open;

/** Ohne das Feld, von dem zuletzt etwas glänzte */
function withoutStill(st: EisgrotteGeschichte): EisgrotteGeschichte {
  const out = { ...st };
  delete out.still;
  return out;
}

/**
 * Glänzen, einmal je Annäherung: Drückt die Figur weiter vom selben Feld hinein, bleibt es still. true: erledigt
 */
function glance(s: State, st: EisgrotteGeschichte, who: string, target: Point, here: string, events: GameEvent[]) {
  if (st.still === here) return true;
  written(s, { ...st, still: here });
  events.push({ type: 'innenwesen', x: target[0], y: target[1], who, act: 'antwort' });
  return true;
}

/**
 * Vor dem Schritt der Figur in der Eisgrotte: in die Schmelzwand (schmilzt, danach hindurch), in ein beschlagenes
 * Fenster (freipusten, danach glänzt es), in die große Flocke (glitzert). true: Der Zug ist erledigt. Alles andere (Wesen,
 * Tür, Treppen) wie immer
 */
export function eisgrotteMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || world.realm(s.player.x, s.player.y) !== 'eisgrotte') return false;
  if (SCHMELZ_WALLS.meet(s, world, cmd, events)) return true;
  const [dx, dy] = DIRS[cmd.dir];
  const me: Point = [s.player.x, s.player.y];
  const target: Point = [me[0] + dx, me[1] + dy];
  const story = eisgrotteStory(world);
  const st = geschichteOf(s.packs);
  const here = key(me);
  const k = key(target);
  const f = story.fenster.find((w) => w.cells.some((p) => key(p) === k));
  if (f && f.front.some((v) => key(v.at) === here && v.to === cmd.dir)) {
    s.player.dir = cmd.dir;
    if (isFree(st, f.id)) return glance(s, st, 'fensterglanz', target, here, events);
    written(s, { ...st, frei: { ...st.frei, [f.id]: s.tick }, still: here });
    const [cx, cy] = [
      f.cells.reduce((a, p) => a + p[0], 0) / f.cells.length,
      f.cells.reduce((a, p) => a + p[1], 0) / f.cells.length,
    ];
    events.push({ type: 'innenwesen', x: cx, y: cy, who: 'pusten', act: 'antwort' });
    return true;
  }
  if (story.flocke.some((p) => key(p) === k)) {
    s.player.dir = cmd.dir;
    return glance(s, st, 'flockenglanz', target, here, events);
  }
  // weg vom Fenster oder der Flocke: beim nächsten Hineinlaufen glänzt es wieder
  if (st.still !== undefined) written(s, withoutStill(st));
  return false;
}

/** Ist die Figur im Flockensaal (Zone 4)? */
export const inSaal = (world: World, p: Point): boolean =>
  zoneOf(world, 'eisgrotte', EISGROTTE_PLACE, p) === FLOCKENSAAL.id;

/**
 * Je Takt (wach): erst aufräumen (`eisgrotteSettle`, auch die Schmelzwand); dann: Sind alle Fenster frei und ist die
 * Figur im Flockensaal, leuchtet die große Flocke auf, und draußen bleibt das Andenken
 */
export function eisgrotteTick(s: State, world: World, events: GameEvent[]) {
  eisgrotteSettle(s);
  SCHMELZ_WALLS.settle(s);
  if (world.realm(s.player.x, s.player.y) !== 'eisgrotte') return;
  const st = geschichteOf(s.packs);
  if (st.flocke !== undefined || !allFree(st) || !inSaal(world, [s.player.x, s.player.y])) return;
  written(s, { ...st, flocke: s.tick });
  s.packs = markKeepsake(s.packs, 'eisgrotte');
  const m = eisgrotteStory(world).flocke[0];
  const [x, y] = m ?? [s.player.x, s.player.y];
  events.push({ type: 'innenwesen', x, y, who: 'flocke', act: 'antwort' });
}

/**
 * Die Regeln drinnen samt Geschichte (`WorldRules.inside` der Eisgrotte): zuerst Schmelzwand, Fenster und Flocke, dann
 * wie immer (Tür, Treppen, Wesen; `rules`); im Takt erst die Wesen, dann die Geschichte. Raus und Mond-Knopf bleiben,
 * wie sie sind
 */
export function withEisgrotteGeschichte(rules: InsideRules): InsideRules {
  return {
    meet: (s, world, cmd, events) => eisgrotteMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      if (!s.sleeping) eisgrotteTick(s, world, events);
    },
  };
}
