// Orte der Wald-Welt „Der Baumwald“, die antworten (#147 Aufgabe 5, Plan docs/games/waldwelt.md; Entwurf Abschnitt E
// „Orte, die antworten“: jeder Platz tut etwas, alles durch Hineinlaufen) – rein, ohne DOM. Alles vom ersten Besuch an:
// - Wurzelbogen: Läuft die Figur unter ihm hindurch, rieseln goldene Blätter aus der Krone, und aus dem Spechtloch, das
//   dem Bogen am nächsten ist, schaut kurz ein junger Specht (wenn dort gerade keiner sitzt). Stumm.
// - Rindenschiffchen: An der Quelle liegt ein Stapel (fest, immer voll, ohne Zähler). Läuft die Figur hinein, löst sich
//   ein Schiffchen, gleitet ins Wasser und schwimmt den Bach hinunter, über Trittsteine und Biberdamm (es hüpft darüber)
//   bis in den Biberteich, mit `BOAT_SPEED` (2 Felder je Sekunde, langsamer als die Figur): Das Kind läuft nebenher. Am
//   Teich wartet es vor dem Landeplatz, bis das Kind dort ist (höchstens `LAND_NEAR` Felder), dann stupst der Biber es
//   ans Ufer, „plopp“ (einmal je Schiffchen). Höchstens `BOATS_MAX` schwimmen zugleich; ist der Bach voll, wackelt nur
//   der Stapel.
// - Laubhaufen am Rand der Blätterlichtung (begehbar): Springt die Figur hinein, wirbeln Blätter hoch und sinken langsam,
//   kurzes Rascheln; danach liegt der Haufen wieder da.
// - Klanghölzer am Waldbett (begehbar unter fünf hängenden Hölzern zwischen zwei Pfosten): Jedes Holz, unter dem die
//   Figur hindurchläuft, schwingt und klingt mit seinem Ton (C4 D4 E4 G4 A4, `note` 0 … 4).
// - Landeplatz am Biberteich (begehbar): Tritt die Figur darauf, laufen Ringe übers Wasser davor (stumm).
// - Zahlenpfad 1–5 auf dem Westbogen des Ringwegs: Baumscheiben mit großer Ziffer, daneben so viele Eicheln (`note`:
//   die Zahl). Tritt die Figur darauf, schwebt die Ziffer groß über ihr, die Eicheln leuchten nacheinander auf, ein Ton
//   der Zahl.
// Beerenhecken im Eichenhain und der Biberteich antworten nach den gebauten Regeln (Beeren pflücken, Eimer schöpfen,
// mitwachsen-chores.ts). Solange ein Ort antwortet, antwortet er nicht noch einmal (kein Dauerfeuer). Nur Bild und Ton,
// nichts wird gespeichert. Glitzi führt zu jedem Ort, bis er einmal gefunden ist (`ORTE_SIGHTS`). Bild und Ton:
// mitwachsen-wald-orte-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldRules } from '../../mitwachsen-pack-types';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';

const key = (x: number, y: number) => `${x},${y}`;

/** Ein Ort der Wald-Welt, der gerade antwortet */
export type WaldOrt = 'bogen' | 'laub' | 'stapel' | 'anleger' | 'klang' | 'zahl';

/** So lange (Takte zu 0,1 s) antwortet ein Ort; so lange antwortet er nicht noch einmal */
export const ANSWER_TICKS: Readonly<Record<WaldOrt, number>> = {
  bogen: 30,
  laub: 26,
  stapel: 10,
  anleger: 10,
  klang: 14,
  zahl: 18,
};

/** Welcher Ort zuletzt wann geantwortet hat, je Feld "x,y" (nur Bild und Ton, nicht gespeichert) */
const told = new Map<string, { what: WaldOrt; tick: number }>();

/**
 * Ein Rindenschiffchen auf dem Bach: Stapel `at`, Strecke `lane` (Mitten der Felder vom Stapel bis vor den Landeplatz,
 * geglättet, mit Höhe), ihre Länge `len` in Feldern, Landeplatz `landing`, losgeschwommen bei Takt `from`, gelandet bei
 * `landed`
 */
export type Boat = {
  at: Point;
  lane: readonly (readonly [number, number, number])[];
  len: number;
  landing: Point;
  from: number;
  landed?: number;
};
const boats: Boat[] = [];

/** So schnell schwimmt ein Schiffchen (Felder je Takt): 2 Felder je Sekunde, langsamer als die Figur */
export const BOAT_SPEED = 0.2;
/** So viele schwimmen höchstens zugleich (gelandete zählen nicht mehr) */
export const BOATS_MAX = 3;
/** So nah (Felder, Schachbrett) muss die Figur am Landeplatz sein, damit der Biber das wartende Schiffchen anstupst */
export const LAND_NEAR = 2;
/** So lange (Takte) gleitet das Schiffchen ans Ufer; so lange liegt es danach dort, dann ist es fort */
export const LAND_TICKS = 8;
export const BEACHED_TICKS = 60;
/** Wasserspiegel (wie `WATER_TOP` im Kern) und Oberkante eines Trittsteins oder des Damms, über die es hüpft */
const WATER_Z = 0.8;
const STEP_Z = 1.05;

/** Vergessen, was geantwortet hat und welche Schiffchen schwimmen (für Tests) */
export function forgetOrte() {
  told.clear();
  boats.length = 0;
}

/**
 * Antworten und Schiffchen aus einem früheren Spiel vergessen: Eine neue oder gewechselte Welt beginnt wieder bei Takt
 * 0, alte Einträge lägen dann in der Zukunft
 */
function forgetLater(tick: number) {
  for (const [k, a] of told) if (a.tick > tick) told.delete(k);
  for (let i = boats.length - 1; i >= 0; i--) if (boats[i]!.from > tick) boats.splice(i, 1);
}

/** Ein Ort, der gerade antwortet: Feld, Art und wie weit (0 … 1) */
export type Answer = { x: number; y: number; what: WaldOrt; p: number };

/** Die Orte, die zur Zeit `tick` (plus `frac` eines Takts) gerade antworten */
export function answering(tick: number, frac = 0): Answer[] {
  forgetLater(tick);
  const out: Answer[] = [];
  for (const [k, a] of told) {
    const p = (tick - a.tick + frac) / ANSWER_TICKS[a.what];
    if (p < 0 || p >= 1) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    out.push({ x, y, what: a.what, p });
  }
  return out;
}

/** Antwortet ein Ort der Art `what` (auf dem Feld `k` oder, ohne Feld, irgendwo) gerade? */
const busy = (tick: number, what: WaldOrt, k?: string) => {
  forgetLater(tick);
  for (const [at, a] of told)
    if (a.what === what && (!k || at === k) && tick >= a.tick && tick - a.tick < ANSWER_TICKS[what]) return true;
  return false;
};

/** Takte, die ein Schiffchen vom Stapel bis vor den Landeplatz braucht */
export const travelOf = (b: Pick<Boat, 'len'>) => Math.ceil(b.len / BOAT_SPEED);

/** Die Schiffchen, die zur Zeit `tick` schwimmen, warten oder noch am Ufer liegen */
export function boatsAt(tick: number): readonly Boat[] {
  forgetLater(tick);
  for (let i = boats.length - 1; i >= 0; i--) {
    const b = boats[i]!;
    if (b.landed !== undefined && tick - b.landed >= LAND_TICKS + BEACHED_TICKS) boats.splice(i, 1);
  }
  return boats;
}

/** Trägt ein Feld ein Schiffchen: Wasser, Trittstein oder Biberdamm */
const afloat = (c: Cell) => (c.ground === 'water' && !c.solid) || c.deco === 'trittstein' || c.deco === 'biberdamm';

const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Eine Strecke mit Punkten (x, y, Höhe) glätten (zweimal Ecken abschneiden, Enden bleiben) */
function smooth(pts: readonly (readonly [number, number, number])[]): (readonly [number, number, number])[] {
  let out = [...pts];
  for (let k = 0; k < 2; k++) {
    const next: (readonly [number, number, number])[] = [out[0]!];
    for (let i = 0; i + 1 < out.length; i++) {
      const [a, b] = [out[i]!, out[i + 1]!];
      const mix = (t: number) => [0, 1, 2].map((j) => a[j]! + (b[j]! - a[j]!) * t) as [number, number, number];
      if (i > 0) next.push(mix(0.25));
      if (i + 2 < out.length) next.push(mix(0.75));
    }
    next.push(out.at(-1)!);
    out = next;
  }
  return out;
}

/**
 * Strecke eines Schiffchens vom Stapel auf (x, y): die kürzeste Folge von Feldern, die es tragen, vom Wasser neben dem
 * Stapel bis an ein Feld neben dem Landeplatz (`anleger`), geglättet; vorn der Stapel selbst (dort gleitet es ins
 * Wasser). Über Trittsteine und Damm hüpft es (Höhe). Undefined, wenn kein Wasser zum Landeplatz führt
 */
export function laneOf(
  cell: (x: number, y: number) => Cell,
  [sx, sy]: Point,
): { lane: (readonly [number, number, number])[]; len: number; landing: Point } | undefined {
  const start = FOUR.map(([dx, dy]): Point => [sx + dx, sy + dy]).filter((p) => afloat(cell(...p)));
  const prev = new Map<string, string | null>(start.map((p) => [key(...p), null]));
  const queue = [...start];
  let goal: { at: Point; landing: Point } | undefined;
  for (let i = 0; i < queue.length && i < 600 && !goal; i++) {
    const [x, y] = queue[i]!;
    const land = FOUR.map(([dx, dy]): Point => [x + dx, y + dy]).find((p) => cell(...p).deco === 'anleger');
    if (land) {
      goal = { at: [x, y], landing: land };
      break;
    }
    for (const [dx, dy] of FOUR) {
      const n: Point = [x + dx, y + dy];
      if (prev.has(key(...n)) || !afloat(cell(...n))) continue;
      prev.set(key(...n), key(x, y));
      queue.push(n);
    }
  }
  if (!goal) return undefined;
  const cells: Point[] = [];
  for (let k: string | null | undefined = key(...goal.at); k; k = prev.get(k))
    cells.unshift(k.split(',').map(Number) as unknown as Point);
  const z = ([x, y]: Point) => (cell(x, y).ground === 'water' ? WATER_Z : STEP_Z);
  const lane = smooth([
    [sx + 0.5, sy + 0.5, cell(sx, sy).h + 0.3],
    ...cells.map(([x, y]) => [x + 0.5, y + 0.5, z([x, y])] as const),
  ]);
  let len = 0;
  for (let i = 1; i < lane.length; i++) len += Math.hypot(lane[i]![0] - lane[i - 1]![0], lane[i]![1] - lane[i - 1]![1]);
  return { lane, len, landing: goal.landing };
}

/** Lage eines Schiffchens auf seiner Strecke nach `s` Feldern: Punkt und Richtung (dx, dy) */
export function along(
  b: Pick<Boat, 'lane'>,
  s: number,
): { at: readonly [number, number, number]; dx: number; dy: number } {
  const { lane } = b;
  let rest = Math.max(0, s);
  for (let i = 1; i < lane.length; i++) {
    const [a, c] = [lane[i - 1]!, lane[i]!];
    const d = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (rest <= d || i === lane.length - 1) {
      const t = d ? Math.min(1, rest / d) : 1;
      return {
        at: [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t],
        dx: c[0] - a[0],
        dy: c[1] - a[1],
      };
    }
    rest -= d;
  }
  const last = lane.at(-1)!;
  return { at: last, dx: 0, dy: 1 };
}

/** Welcher Ort antwortet, wenn die Figur in das Feld (x, y) läuft (begehbar); null: keiner */
function placeOf(c: Cell): WaldOrt | null {
  if (c.deco === 'wurzelbogen') return 'bogen';
  if (c.deco === 'laubhaufen') return 'laub';
  if (c.deco === 'klangholz') return 'klang';
  if (c.deco === 'anleger') return 'anleger';
  return c.deco === 'waldzahl' ? 'zahl' : null;
}

/**
 * Die Figur läuft in einen Ort: in den Stapel Rindenschiffchen (fest, sie bleibt stehen; ein Schiffchen schwimmt los,
 * wenn noch Platz auf dem Bach ist), unter den Wurzelbogen, in einen Laubhaufen, unter ein Klangholz oder auf eine
 * Baumscheibe des Zahlenpfads (sie läuft weiter). Antwortet der Ort noch, geschieht nichts Neues
 */
export const orteBump: WorldRules['bump'] = (s, c, x, y, events, { walks, cell }) => {
  if (c.region !== 'wald') return false;
  const k = key(x, y);
  if (c.deco === 'rindenstapel') {
    if (busy(s.tick, 'stapel', k)) return true;
    told.set(k, { what: 'stapel', tick: s.tick });
    const afloatNow = boatsAt(s.tick).filter((b) => b.landed === undefined).length;
    const lane = afloatNow < BOATS_MAX ? laneOf(cell, [x, y]) : undefined;
    if (lane) boats.push({ at: [x, y], ...lane, from: s.tick });
    events.push({ type: 'schiffchen', x, y, boat: lane ? 'ab' : 'voll' });
    return true;
  }
  if (!walks) return false;
  const what = placeOf(c);
  if (!what) return false;
  if (busy(s.tick, what, what === 'bogen' ? undefined : k)) return false; // der Bogen antwortet als Ganzes
  told.set(k, { what, tick: s.tick });
  if (what === 'bogen') events.push({ type: 'wurzelbogen', x, y });
  if (what === 'laub') events.push({ type: 'laubhaufen', x, y });
  if (what === 'klang') events.push({ type: 'klangholz', x, y, n: c.note ?? 0 });
  if (what === 'zahl') events.push({ type: 'waldzahl', x, y, n: c.note ?? 1 });
  // der Landeplatz: Ringe im Wasser davor (stumm, ohne Ereignis); wartet dort ein Schiffchen, landet es (`boatStep`)
  return false;
};

/**
 * Nach jedem Schritt und Takt: Wartet ein Schiffchen vor dem Landeplatz und ist die Figur dort (höchstens `LAND_NEAR`
 * Felder), stupst der Biber es ans Ufer, „plopp“ (Ereignis `schiffchen` mit `an` am Landeplatz). Je Takt eins
 */
export const boatStep: HeraldRules['step'] = (s, _world, _cmd, events) => {
  const { x, y } = s.player;
  const waiting = boatsAt(s.tick).find(
    (b) =>
      b.landed === undefined &&
      s.tick - b.from >= travelOf(b) &&
      Math.max(Math.abs(b.landing[0] - x), Math.abs(b.landing[1] - y)) <= LAND_NEAR,
  );
  if (!waiting) return;
  waiting.landed = s.tick;
  events.push({ type: 'schiffchen', x: waiting.landing[0], y: waiting.landing[1], boat: 'an' });
};

/**
 * Nach jedem Schritt: Hat die Figur in der Wald-Welt Beeren gepflückt oder Wasser geschöpft (Handgriffe des Kerns,
 * mitwachsen-chores.ts), meldet das die Beerenhecken bzw. den Biberteich als gefunden (`waldbeeren`, `waldteich`); auf
 * der Lichtung zählt es nicht, die Äpfel oben auf der Krone (`apple`, #161 Aufgabe B4) auch nicht
 */
export const fundStep: HeraldRules['step'] = (_s, world, _cmd, events) => {
  for (const e of [...events]) {
    if ((e.type !== 'pick' && e.type !== 'fill') || ('apple' in e && e.apple)) continue;
    const { x, y } = e as unknown as { x: number; y: number };
    if (world.cell(x, y).region !== 'wald') continue;
    events.push({ type: e.type === 'pick' ? 'waldbeeren' : 'waldteich', x, y });
  }
};

/**
 * Die Orte für die Regeln eines Boten (`rules.herald`): der Schritt der Schiffchen und was die Handgriffe finden,
 * treffen kann man sie nicht
 */
export const ORTE_RULES: HeraldRules = {
  step: (...a) => {
    boatStep(...a);
    fundStep(...a);
  },
  meet: () => false,
};

const found = new WeakMap<World, Map<Deco, Point[]>>();
/** Alle Dinge der Wald-Welt je Art, vom Bett aus nach Nähe (im Umkreis der ganzen Wald-Welt um ihr Bett) */
function decosOf(world: World, [bx, by]: Point): Map<Deco, Point[]> {
  const all = new Map<Deco, Point[]>();
  const reach = 2 * (WALD.shape.ry + WALD.margin);
  for (let y = by - reach; y <= by + reach; y++)
    for (let x = bx - reach; x <= bx + reach; x++) {
      const d = world.cell(x, y).deco;
      if (d && world.realm(x, y) === 'wald') all.set(d, [...(all.get(d) ?? []), [x, y]]);
    }
  for (const list of all.values())
    list.sort((p, q) => Math.hypot(p[0] - bx, p[1] - by) - Math.hypot(q[0] - bx, q[1] - by));
  return all;
}

/** Felder der Wald-Welt mit dem Ding `deco` (je Welt einmal gesucht), vom Bett aus nach Nähe; ohne Wald-Welt keine */
export function decoCells(world: World, deco: Deco): readonly Point[] {
  let all = found.get(world);
  if (!all) {
    const home = world.homes.wald;
    all = home ? decosOf(world, home.bed) : new Map<Deco, Point[]>();
    found.set(world, all);
  }
  return all.get(deco) ?? [];
}

/** Farbe der Zeichen der Orte auf der Karte, sobald gefunden (Gold nur der Riesenkrone, darum Laub, Holz, Moos) */
const MARK = {
  bogen: '#7d5836',
  schiffchen: '#b08a5a',
  laub: '#d9a441',
  klang: '#9a7448',
  zahl: '#c99a62',
  beeren: '#6f8f4e',
  teich: '#6a9bb0',
} as const;

/**
 * Sehenswürdigkeiten der Orte (Entwurf E: „Glitzi führt zu jedem Ort“): Wurzelbogen, Stapel der Rindenschiffchen,
 * Laubhaufen, Klanghölzer (das erste Holz), Zahlenpfad (die Scheibe 1), Beerenhecken (der Busch, der dem Bett am
 * nächsten ist) und Biberteich (der Landeplatz am Ufer); gefunden mit ihrem ersten Ereignis (`SIGHT_OF`): Hecke und
 * Teich, sobald dort gepflückt bzw. geschöpft ist (`fundStep`). Ihr Ruf ist stumm wie der des Bogens: Den Ton dazu
 * spielt der Handgriff des Kerns
 */
export const ORTE_SIGHTS: readonly Sight[] = [
  {
    id: 'wald:wurzelbogen',
    cells: (world) => decoCells(world, 'wurzelbogen').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'wurzelbogen', x, y }),
    color: MARK.bogen,
  },
  {
    id: 'wald:schiffchen',
    cells: (world) => decoCells(world, 'rindenstapel').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'schiffchen', x, y, boat: 'an' }), // lockt mit dem „plopp“
    color: MARK.schiffchen,
  },
  {
    id: 'wald:laubhaufen',
    cells: (world) => decoCells(world, 'laubhaufen').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'laubhaufen', x, y }),
    color: MARK.laub,
  },
  {
    id: 'wald:klanghoelzer',
    cells: (world) => decoCells(world, 'klangholz').filter((p) => world.cell(...p).note === 0),
    call: (_, [x, y]) => ({ type: 'klangholz', x, y, n: 0 }),
    color: MARK.klang,
  },
  {
    id: 'wald:zahlenpfad',
    cells: (world) => decoCells(world, 'waldzahl').filter((p) => world.cell(...p).note === 1),
    call: (_, [x, y]) => ({ type: 'waldzahl', x, y, n: 1 }),
    color: MARK.zahl,
  },
  {
    id: 'wald:beeren',
    cells: (world) => decoCells(world, 'bush').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'waldbeeren', x, y }),
    color: MARK.beeren,
  },
  {
    id: 'wald:biberteich',
    cells: (world) => decoCells(world, 'anleger').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'waldteich', x, y }),
    color: MARK.teich,
  },
];
