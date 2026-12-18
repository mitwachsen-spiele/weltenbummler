// Gleis der Höhlenbahn als Boden – rein und deterministisch: Derselbe Seed und Ausbau ergeben dasselbe Gleis. Das Paket
// der Bahn legt es in die fertig gebaute Karte (`WorldPack.lay`), erst ab Ausbau 1 (`packs.bahn.built`, vorher legt es
// nichts und die Lichtung bleibt, wie sie ist), nur auf Lichtung, Gang und Grotte, und rechnet es nur aus deren Feldern
// (es kennt kein anderes Paket). Die eine Linie:
// - Bahnhof Bär auf der Lichtung (mitwachsen-bear.ts): je Seed gesucht, Mitte 12 bis 16 Felder vom Bett, 8 bis 30°
//   neben dem Strahl vom Bett zum Höhlentor, so nah wie möglich am Portalstein der Höhle, 12 bis 16 Schritte vom Bett, Bahnsteig 2 × 7 mit dem Gleis daneben. Wo er
//   liegt, markiert `Cell.stop` (gebaut wird der Bahnsteig später). Der Fußweg vom Bett zur Torplatte weicht ihm aus.
// - Von dort die Trasse (mitwachsen-trace.ts) bis vor die Bucht, durch das Tunnelportal und den oben offenen Einschnitt
//   auf die Spur u −2 der Bucht, bis an den Prellbock vor der Tür (Ende des Ausbaus 1). Portal, Einschnitt, die Felder
//   davor und die, auf denen die Trasse in diese Spur einbiegt, liegen fest und werden eben gemacht (der Einschnitt geht
//   durch das Gelände). Auf der Lichtung darf die Trasse in Hügel einschneiden und Teiche auf einem Damm queren.
// - Ausbau 2: durch die Tür und den Gang auf derselben Spur, in der Grotte bis an das Gleis hinter dem Bahnhof Fledermaus
//   (dessen Platz die Grotte frei hält und markiert, `Cell.stop`), so lang wie der Bahnsteig.
// Die Trasse meidet Wiese, Tröge, Unterstand, Plattformen, Torplatten und Klangsteine samt einem Feld ringsum (in der
// Grotte auch den Platz des künftigen Klangsteins am Lokschuppen, `Cell.stone`) und den
// Fußweg vom Bett zur Torplatte; sie biegt rechtwinklig mit mindestens vier Feldern Gerade dazwischen, Rampen höchstens
// eine Stufe je drei Felder. Gesucht wird begrenzt (`LINE.tries`, `LINE.budget`). Das Gleis ist Boden (`Cell.ride`,
// begehbar wie die Rutschspur); was dort liegt, sagt `Cell.rail`. Gibt es keinen Platz (Teiche liegen im Bereich von
// Bahnhof Bär; offene Frage an den Vater, docs/todo.md), liegt kein Gleis. Teil des Pakets der Bahn (index.ts).
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Gleis als Boden)

import { fromKey } from '../../../../lib/games/chunks';
import type { Point } from '../../../../data/games/mitwachsen';
import { LINE } from '../../../../data/games/worlds/bahn/mitwachsen-bahn';
import type { RideId } from '../../../../data/games/mitwachsen-rides';
import type { Cell, Rail } from '../../mitwachsen-cell';
import type { Door, Laid } from '../../mitwachsen-pack-types';
import { aroundOf, bayAt, bearFits, bearSpots, level, snapshot, wallOf, type Station } from './mitwachsen-bear';
import { builtOf } from './mitwachsen-built';
import { clearWay, footpath, kept, key, near, settle, standable, stepsTo, walk } from './mitwachsen-ground';
import { LETTERS, STEPS, dirOf, trace, type Leg, type TraceRules } from './mitwachsen-trace';
import { gridAround, joined } from './mitwachsen-line-grid';
import { bendOnto, clean, entryWay } from './mitwachsen-rail-ground';
import { railSheets, type Fine } from './mitwachsen-rail-bend';
import { ROUND_NARROW } from '../../../../lib/games/bend';

export { clean } from './mitwachsen-rail-ground';
export { joined } from './mitwachsen-line-grid';

const RIDE: RideId = 'hoehle';
const RULES = { straight: LINE.straight, ramp: LINE.ramp, turn: LINE.turn };
/** Auf der Lichtung mit Einschnitten, in der Grotte liegt das Gleis auf dem Boden */
const CUT_RULES = { ...RULES, cut: LINE.dig };
/**
 * Runde Ecken (#197 H2): innen an jeder Ecke Platz für den Bogen (`TraceRules.round`); zuerst mit mindestens 5 Feldern
 * Gerade zwischen zwei Ecken (die Ecken 6 Felder auseinander: Zwei Bögen von 3 Feldern teilen sich die Gerade), passt das
 * nicht, mit 4 wie bisher (Bögen bis 2,5 Felder)
 */
const ROUND = [
  { ...RULES, straight: 5, round: true },
  { ...RULES, round: true },
] as const;
const ROUND_CUT = ROUND.map((r) => ({ ...r, cut: LINE.dig }));
/** So viele Felder zu beiden Seiten der Einfahrt in die Bucht weichen feste Dinge (`approachOf`, #197 H2) */
const APRON = 3;
/** Reihen vor der Tür bis zum äußeren Ende der festen Strecke: Bucht (3), Einschnitt, Portal, gerade Felder davor */
export const APPROACH = 3 + LINE.cut + 1 + LINE.lead;
/** t des Tunnelportals und des Einschnitts (Reihen vor der Tür, negativ) */
export const PORTAL_T = -(3 + LINE.cut + 1);

/**
 * Die Linie, wie sie gelegt wurde: alle Felder von Bahnhof Bär an, wo Ausbau 1 endet (`buffer`), die zwei Bahnhöfe und
 * je Feld die Punkte der Mittellinie des Bogens (`spots`, `Rail.spots`)
 */
export type Line = {
  cells: Point[];
  buffer: number;
  bear: { lane: Point[]; platform: Point[] };
  bat?: { lane: Point[]; platform: Point[] };
  spots: [number, number][][];
};

/**
 * Das Gleis als Felder schreiben: Richtungen in Reihe der Linie (zurück, vor), Ausbau, wie weit das Stück in seinem
 * Ausbau liegt (`along`, für die Gleiswelle beim Bau), was dort steht. Der Bahnsteig von Bahnhof Bär liegt eine Stufe
 * über dem Gleis (Holzplanken auf festgetretenem Boden, `path`); den
 * Platz von Bahnhof Fledermaus markiert vor Bau 2 nur `Cell.stop`, ab Ausbau 2 liegt sein Bahnsteig wie der von Bahnhof
 * Bär eine Stufe über dem Gleis (Stein); Toks Platz daneben (`shedOf`) bleibt freier Boden
 */
function write(map: Map<string, Cell>, line: Line, parts: ReadonlyMap<number, Rail['part']>, built: number) {
  const { cells, buffer, spots } = line;
  const h = (x: number, y: number) => map.get(key(x, y))?.h ?? 0;
  // Schwellen enden an einem festen Feld neben der Linie genau an der Kante (Lampe der Grotte, Fels; #188 F2)
  const fine: Fine[][] = railSheets(cells, spots, h, (x, y) => !map.get(key(x, y))?.solid);
  const rest = Math.max(1, cells.length - 1 - buffer);
  cells.forEach((p, i) => {
    const back = i > 0 ? LETTERS[dirOf(p, cells[i - 1]!)] : '';
    const on = i < cells.length - 1 ? LETTERS[dirOf(p, cells[i + 1]!)] : '';
    const part = parts.get(i);
    const along = i <= buffer ? i / Math.max(1, buffer) : (i - buffer) / rest;
    const rail: Rail = {
      to: `${back}${on}`,
      stage: i <= buffer ? 1 : 2,
      along,
      ...(part && { part }),
      spots: spots[i] ?? [],
      fine: fine[i] ?? [],
    };
    const c = map.get(key(...p))!;
    map.set(key(...p), { ...c, ride: RIDE, rail });
  });
  for (const p of line.bear.platform) {
    const c = map.get(key(...p));
    const lane = map.get(key(...line.bear.lane[0]!))!;
    if (c)
      map.set(key(...p), {
        ...c,
        h: lane.h + 1,
        ground: 'path',
        deco: null,
        tufts: undefined,
        solid: false,
        stop: RIDE,
      });
  }
  const bat = line.bat;
  const laneH = bat && map.get(key(...bat.lane[0]!))?.h;
  for (const p of bat?.platform ?? []) {
    const c = map.get(key(...p));
    if (c && built >= 2 && laneH !== undefined)
      map.set(key(...p), { ...c, h: laneH + 1, ground: 'stone', deco: null, solid: false, stop: RIDE });
    else if (c) map.set(key(...p), { ...c, stop: RIDE });
  }
}

/**
 * Toks Platz neben Bahnhof Fledermaus, aus dem Platz, den die Grotte frei hält (`Cell.shed`). Bis Issue 25 stand hier
 * der Lokschuppen, daher die Namen; heute steht dort kein Bau mehr
 */
export type Shed = { cells: Point[]; wall: Point[]; home?: Point; dir: Point };

/**
 * Toks Platz: die Felder des Platzes (`Cell.shed`, gleich neben dem Gleis von Bahnhof Fledermaus), die Reihe fern vom
 * Gleis (`wall`, begehbar wie die anderen), Toks Feld (`home`: das Feld in der Mitte, nicht in der vorderen Reihe, dort
 * schläft der Siebenschläfer) und vom Gleis weg
 * (`dir`). Leer ohne Platz
 */
export function shedOf(cells: { get(k: string): Cell | undefined }, bat: Pick<Station, 'lane'>): Shed {
  const lane = bat.lane;
  const out: Point[] = [];
  for (const [x, y] of lane)
    for (let dy = -6; dy <= 6; dy++)
      for (let dx = -6; dx <= 6; dx++) if (cells.get(key(x + dx, y + dy))?.shed === RIDE) out.push([x + dx, y + dy]);
  const all = [...new Map(out.map((p) => [key(...p), p])).values()];
  const mid = lane[Math.floor(lane.length / 2)]!;
  if (!all.length) return { cells: [], wall: [], dir: [0, 0] };
  const cx = all.reduce((a, p) => a + p[0], 0) / all.length,
    cy = all.reduce((a, p) => a + p[1], 0) / all.length;
  const [ax, ay] = [lane.at(-1)![0] - lane[0]![0], lane.at(-1)![1] - lane[0]![1]];
  const dir: Point = Math.abs(ax) > Math.abs(ay) ? [0, Math.sign(cy - mid[1]) || 1] : [Math.sign(cx - mid[0]) || 1, 0];
  const depth = (p: Point) => p[0] * dir[0] + p[1] * dir[1];
  const back = Math.max(...all.map(depth));
  const wall = all.filter((p) => depth(p) === back);
  const free = all.filter((p) => depth(p) !== back);
  const far = (p: Point) => Math.hypot(p[0] - cx, p[1] - cy);
  const home = free.filter((p) => depth(p) !== Math.min(...free.map(depth))).sort((a, b) => far(a) - far(b))[0];
  return { cells: all, wall, dir, ...(home && { home }) };
}

/**
 * Feste Strecke vor der Tür des Höhlentors: Bucht, Einschnitt, Portal, gerade Felder davor (`approach`, zur Tür hin);
 * dahinter die Felder, auf denen das Gleis in diese Spur einbiegt (`lead`). Alles eben und frei gemacht (der Einschnitt
 * geht durch das Gelände), dazu wenn nötig ein freier Gang vor der Bucht (`clearWay`). `reserved`: alle diese Felder
 */
function approachOf(map: Map<string, Cell>, g: Door, wake: readonly Point[]) {
  const at = bayAt(g);
  const approach = Array.from({ length: APPROACH }, (_, i) => at(LINE.lane, -APPROACH + i));
  const lead = Array.from({ length: LINE.straight + 2 }, (_, i) => at(LINE.lane, -APPROACH - 1 - i));
  for (const p of [...lead, ...approach]) {
    const c = map.get(key(...p));
    const keep = c && c.region === 'lichtung' && c.ground !== 'water' && c.ground !== 'stone';
    map.set(key(...p), { h: 1, ground: keep ? c.ground : 'grass', deco: null, region: 'lichtung', solid: false });
  }
  settle(map, [...lead, ...approach]);
  // rund (#197 H2): Neben den Feldern, auf denen das Gleis in die Spur der Bucht einbiegt, weichen Bäume, Büsche und
  // Felsen (`APRON` Felder zu beiden Seiten), dort hat der Bogen der letzten Ecke Platz
  for (let i = 0; i < lead.length; i++)
    for (let s = -APRON; s <= APRON; s++) {
      const p = at(LINE.lane + s, -APPROACH - 1 - i);
      const c = map.get(key(...p));
      if (s && c?.solid && c.region === 'lichtung' && !c.rim && !c.gate && !c.portal && !c.sign && !kept(c))
        map.set(key(...p), { h: c.h, ground: c.ground, deco: null, region: 'lichtung', solid: false });
    }
  const reserved = new Set([...approach, ...lead].map((p) => key(...p)));
  clearWay(map, at, wake, reserved);
  return { approach, fixed: new Set(approach.map((p) => key(...p))), reserved };
}

/**
 * Liegt Bahnhof Bär mit dem Bahnsteig eine Stufe über dem Gleis (wie `write` ihn legt) `LINE.bear.steps` Schritte vom
 * Bett? Die Karte bleibt, wie sie ist
 */
function raisedSteps(map: Map<string, Cell>, station: Station, wake: readonly Point[]): boolean {
  const undo = snapshot(map, station.platform, 0);
  const h = map.get(key(...station.lane[0]!))!.h + 1;
  for (const p of station.platform) map.set(key(...p), { ...map.get(key(...p))!, h, ground: 'path', deco: null });
  const steps = stepsTo(map, wake, new Set(station.platform.map((p) => key(...p))));
  undo();
  const [lo, hi] = LINE.bear.steps;
  return steps >= lo && steps <= hi;
}

/** Bahnhof Bär, eben gemacht: Liegt er `LINE.bear.steps` Schritte vom Bett, alle Felder zu Fuß erreichbar? */
function bearSteps(map: Map<string, Cell>, station: Station, wake: readonly Point[], walked: ReadonlySet<string>) {
  const [lo, hi] = LINE.bear.steps;
  if (![...station.lane, ...station.platform].every((p) => walked.has(key(...p)))) return false;
  const steps = stepsTo(map, wake, new Set(station.platform.map((p) => key(...p))));
  return steps >= lo && steps <= hi;
}

/** Was die Suche der Trasse auf der Lichtung kennt: feste Strecke, Ziel, Bett und wer wohin kommt */
type Ground = {
  map: Map<string, Cell>;
  g: Door;
  home: { bed: Point; wake: readonly Point[] };
  fixed: ReadonlySet<string>;
  reserved: ReadonlySet<string>;
  goal: Point;
};

/**
 * Ausfahrt aus Bahnhof Bär (#197 H2): die Felder vor dem Ende des Gleises am Bahnsteig (`start`, Richtung `dir`),
 * `EXIT.long` weit geradeaus und `EXIT.half` zu beiden Seiten. Dort hat der erste Bogen Platz, gleich in welche Richtung
 * er abbiegt; der Fußweg vom Bett zur Torplatte meidet sie (als Schlüssel)
 */
function exitOf(start: Point, dir: number): string[] {
  const [dx, dy] = STEPS[dir]!;
  const out: string[] = [];
  for (let k = 1; k <= EXIT.long; k++)
    for (let s = -EXIT.half; s <= EXIT.half; s++) out.push(key(start[0] + dx * k - dy * s, start[1] + dy * k + dx * s));
  return out;
}
/** Größe der Ausfahrt (`exitOf`): bis zur ersten Ecke für einen Bogen von 3 Feldern, zu beiden Seiten sein Anfang */
const EXIT = { long: 4, half: 2 } as const;

/**
 * Trasse von Bahnhof Bär (eben gemacht) bis vor die Bucht: Der Fußweg vom Bett zur Torplatte weicht dem Bahnhof aus,
 * zuerst innen zwischen Bahnhof und Strahl, sonst außen um ihn herum (`wallOf`); die Trasse meidet ihn. Gesucht wird nur,
 * wo Bahnhof und Ziel überhaupt zusammenhängen (`joined`), höchstens `budget.left` Mal. null, wenn nichts passt
 */
function traceFrom(
  at: Ground,
  station: Station,
  walked: ReadonlySet<string>,
  budget: { left: number },
  strict = false,
  round?: TraceRules,
) {
  const { map, g, home, fixed, reserved, goal } = at;
  const out = dirOf([0, 0], g.out);
  const all = [...station.lane, ...station.platform];
  const taken = new Set(all.map((p) => key(...p)));
  const start = station.lane.at(-1)!;
  const dir = station.dir ?? out;
  const first: Point = [start[0] + STEPS[dir]![0], start[1] + STEPS[dir]![1]];
  // rund (#197 H2): Der Fußweg macht auch um die Ausfahrt einen Bogen (`exitOf`), sonst führt er oft dicht um das Ende
  // des Bahnsteigs, und das Gleis müsste gleich dort rechtwinklig abbiegen
  const exit = round ? exitOf(start, dir) : [];
  for (const inner of [true, false]) {
    const blocked = new Set([...reserved, ...aroundOf(station), ...wallOf(station, g, home.bed, inner), ...exit]);
    const path = new Set(footpath(map, home.wake, bayAt(g)(0, -2), blocked).map((p) => key(...p)));
    if (!path.size) continue;
    const ok = (c: Cell, x: number, y: number) =>
      !c.solid &&
      !c.gate &&
      c.region === 'lichtung' &&
      (walked.has(key(x, y)) || c.ground === 'water') &&
      !taken.has(key(x, y)) &&
      (!fixed.has(key(x, y)) || (x === goal[0] && y === goal[1])) &&
      !path.has(key(x, y)) &&
      !near(map, [x, y], 1, kept);
    const grid = gridAround(map, [start, goal], ok);
    if (!joined(grid, first, goal) || budget.left <= 0) continue;
    budget.left--;
    const z = map.get(key(...start))!.h;
    // vom Bahnsteig wenn möglich erst ein Stück gerade (#175 D2: dort löst sich der Bogen weich vom festen Gleis am
    // Bahnsteig), sonst wenigstens zwei Felder, zuletzt gleich abbiegen wie zuvor
    // rund (#197 H2): bis zur ersten Ecke mindestens so viele Felder gerade wie der Halbmesser, so hat ihr Bogen Platz
    // bis zum Bahnsteig
    const rules = round ?? CUT_RULES;
    const runs = round ? [1, rules.straight + 1 - 3] : strict ? [1] : [1, LINE.straight - 1, LINE.bear.long];
    for (const run of runs) {
      const leg: Leg = { from: start, z, dir, run, flat: LINE.ramp, to: goal, toDir: out, ...(round && { arrive: 3 }) };
      const found = trace(grid, leg, rules, LINE.budget);
      if (found) return { ...found, ok };
    }
  }
  return null;
}

/**
 * Plätze für Bahnhof Bär in der Reihe, in der sie versucht werden: zuerst die, deren Bahnsteig am nächsten am
 * Portalstein der Höhle beginnt (`bearSpots`; der Stein aus der Karte, sonst auf dem Strahl zum Tor); Plätze, die auf
 * dem Weltpfad zur Höhle lägen (`Cell.way`), kommen nach allen anderen: Der Pfad bleibt neben dem Bahnhof zu sehen
 */
function spotsBy(map: Map<string, Cell>, g: Door, bed: Point): Station[] {
  let stone: Point | undefined;
  for (let y = bed[1] - 12; y <= bed[1] + 12 && !stone; y++)
    for (let x = bed[0] - 12; x <= bed[0] + 12 && !stone; x++) {
      const p = map.get(key(x, y))?.portal;
      if (p?.id === 'hoehle' && p.side === 'home' && p.at === 'centre') stone = [x, y];
    }
  const spots = bearSpots(g, bed, stone);
  const onPath = (s: Station) => [...s.lane, ...s.platform].some((p) => map.get(key(...p))?.way === 'hoehle');
  return [...spots.filter((s) => !onPath(s)), ...spots.filter(onPath)];
}

/**
 * Das Gleis auf der Lichtung: Bahnhof Bär (der erste Platz im Bereich des Konzepts, `LINE.bear.steps` Schritte vom Bett,
 * von dem aus eine Trasse bis vor die Bucht passt; höchstens `LINE.tries` Trassen-Suchen) und die Felder von seinem
 * Prellbock bis an den Prellbock vor der Tür; null, wenn nichts passt. Einschnitte und Dämme der Trasse werden ins
 * Gelände gelegt
 */
function lichtungLine(map: Map<string, Cell>, g: Door, home: { bed: Point; wake: readonly Point[] }) {
  const { approach, fixed, reserved } = approachOf(map, g, home.wake);
  const reach = walk(map, home.wake);
  const at: Ground = { map, g, home, fixed, reserved, goal: approach[0]! };
  // zuerst nur Plätze, deren Gleis überall in weitem Bogen läuft (`LINE.bend`, vom Bahnsteig erst ein Stück gerade);
  // passt keiner, wie zuvor der erste, auf dem überhaupt ein Gleis liegt (dann mit engerem Bogen); zuletzt, wenn eine
  // Trasse da war, deren Bogen sich aber selbst berührt (Seed 589), wird er dort schmaler bis auf die Treppe (`tidy`):
  // Keine Welt verliert ihr Gleis, die es vor dem Bogen hatte
  const traced = { any: false };
  for (const [round, strict, tidy] of [
    [ROUND_CUT[0], false, false],
    [ROUND_CUT[1], false, false],
    [undefined, true, false],
    [undefined, false, false],
    [undefined, false, true],
  ] as const) {
    if (tidy && !traced.any) break;
    const found = lichtungTry(map, g, home, at, reach, reserved, approach, { round, strict, tidy }, traced);
    if (found) return found;
  }
  return null;
}

/**
 * Ein Durchgang von `lichtungLine`: streng nur mit weitem Bogen, sonst jeder Platz, auf dem ein Gleis liegt; `tidy`:
 * berührt sich der Bogen, wird er dort schmaler; `traced.any`: gab es eine saubere Trasse?
 */
function lichtungTry(
  map: Map<string, Cell>,
  g: Door,
  home: { bed: Point; wake: readonly Point[] },
  at: Ground,
  reach: ReadonlySet<string>,
  reserved: ReadonlySet<string>,
  approach: readonly Point[],
  { round, strict, tidy }: { round: TraceRules | undefined; strict: boolean; tidy: boolean },
  traced: { any: boolean },
) {
  const budget = { left: LINE.tries };
  for (const station of spotsBy(map, g, home.bed)) {
    if (budget.left <= 0) break;
    if (!bearFits(station, g, home.bed, map, reach, reserved)) continue;
    const undo = snapshot(map, [...station.lane, ...station.platform]);
    level(map, station);
    const walked = walk(map, home.wake);
    const found = bearSteps(map, station, home.wake, walked) && traceFrom(at, station, walked, budget, strict, round);
    const cells = found ? [...station.lane, ...found.cells.slice(1), ...approach.slice(1)] : [];
    // auf den Bogen (#175 D2): Einschnitte (das Gleis tiefer als das Gelände, die Felder ringsum rücken mit herunter),
    // Dämme durch Teiche; Gleis am Bahnsteig und die Bucht samt Tunnelportal bleiben gerade
    const height = (p: Point) => map.get(key(...p))!.h;
    const z = found ? [...station.lane.map(height), ...found.z.slice(1), ...approach.slice(1).map(height)] : [];
    // je ein Feld weiter fest als Bahnsteig und Bucht: Ein Bogen aus `roundPath` reicht bis ein Feld vor seine Ecke
    const [lane, rest] = [station.lane.length + 1, cells.length - approach.length - 1];
    if (found && clean(cells)) traced.any = true;
    // rund (#197 H2): genau fest das Gleis am Bahnsteig und die feste Strecke vor der Tür; der Bogen der ersten Ecke
    // beginnt in der Mitte des letzten Felds am Bahnsteig, der der letzten endet in der Mitte des ersten Felds der
    // festen Strecke (die Trasse kommt mindestens drei Felder gerade darauf zu, `Leg.arrive`)
    const core = (i: number) => i < station.lane.length || i >= cells.length - approach.length;
    const bend = round ? ROUND_NARROW : strict ? LINE.bend : 0;
    // rund (#197 H2): Einschnitte und ihr Rand rücken oft dicht an den Bahnhof; bleibt er danach (mit dem Bahnsteig eine
    // Stufe über dem Gleis) nicht `LINE.bear.steps` Schritte vom Bett, zählt der Platz nicht (alles zurück)
    const back = round && found ? snapshot(map, cells, 4) : undefined;
    const lay =
      found && clean(cells)
        ? bendOnto(map, cells, z, (i) => i < lane || i >= rest, found.ok, true, bend, tidy, round ? core : undefined)
        : undefined;
    if (lay && (!round || raisedSteps(map, station, home.wake))) return { station, cells: lay.path, spots: lay.spots };
    back?.();
    undo();
  }
  return null;
}

/**
 * Das Gleis der Höhlenbahn in die Karte legen (`WorldPack.lay`): Lichtung bis zum Prellbock, mit der Grotte (ihre
 * Felder sind da) weiter bis zum Bahnhof Fledermaus. Liefert die Linie, null, wenn auf der Lichtung keine passt
 */
export function layLine({ seed, map, gates, beds, packs }: Laid): Line | null {
  if (!builtOf(packs)) {
    remember(seed, map, gates, beds); // vor Ausbau 1 bleibt die Lichtung, wie sie ist (Tok rechnet nur den Platz)
    return null;
  }
  const g = gates.get('hoehle');
  const home = beds.get('lichtung');
  const lichtung = g && home && lichtungLine(map, g, home);
  if (!g || !home || !lichtung) return null;
  const line: Line = {
    cells: lichtung.cells,
    buffer: lichtung.cells.length - 1,
    bear: lichtung.station,
    spots: lichtung.spots,
  };
  const bat = grotto(map, g, beds.get('hoehle')?.bed, line.cells);
  if (bat) {
    // der Bogen durch die Tür beginnt in der Mitte des Prellbocks: dessen Punkte gehen dort weiter
    const [first, ...more] = bat.spots;
    const buffer = line.spots.at(-1)!;
    line.cells = [...line.cells, ...bat.cells];
    line.spots = [...line.spots.slice(0, -1), [...buffer, ...(first ?? []).slice(1)], ...more];
    line.bat = bat.station;
  }
  const portal = line.buffer - (2 + LINE.cut + 1); // Prellbock in Reihe −1, Portal in Reihe −(3 + cut + 1)
  const parts = new Map<number, Rail['part']>([
    [0, 'end'],
    [portal, 'portal'],
    ...Array.from({ length: LINE.cut }, (_, i): [number, Rail['part']] => [portal + 1 + i, 'cut']),
    [line.buffer, line.bat ? 'buffer' : 'end'],
  ]);
  if (line.bat) parts.set(line.cells.length - 1, 'end');
  write(map, line, parts, builtOf(packs));
  return line;
}

/** Gleis an Bahnhof Fledermaus: die Reihe längs neben dem Bahnsteig `platform` auf der Seite fern vom Höhlenbett */
function batLane(platform: readonly Point[], bed: Point): Point[] {
  const xs = platform.map((p) => p[0]),
    ys = platform.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const alongY = y1 - y0 > x1 - x0;
  const lanes: Point[][] = alongY
    ? [x0 - 1, x1 + 1].map((x) => Array.from({ length: y1 - y0 + 1 }, (_, i): Point => [x, y0 + i]))
    : [y0 - 1, y1 + 1].map((y) => Array.from({ length: x1 - x0 + 1 }, (_, i): Point => [x0 + i, y]));
  const far = (l: Point[]) => Math.hypot(l[0]![0] - bed[0], l[0]![1] - bed[1]);
  return lanes.sort((a, b) => far(b) - far(a))[0]!;
}

/**
 * Ausbau 2: vom Prellbock (letztes Feld von `before`) durch Tür und Gang in die Grotte, bis an das Ende des Gleises
 * hinter dem Bahnsteig von Bahnhof Fledermaus (Platz aus `Cell.stop` der Grotte, das Gleis auf der Seite fern vom
 * Höhlenbett); null ohne Grotte oder ohne Weg
 */
function grotto(
  map: Map<string, Cell>,
  g: Door,
  bed: Point | undefined,
  before: readonly Point[],
): { station: Station; cells: Point[]; spots: [number, number][][] } | null {
  const platform: Point[] = [];
  for (const [k, c] of map) if (c.stop === RIDE && c.region === 'hoehle') platform.push(fromKey(k));
  if (!bed || !platform.length) return null;
  const lane = batLane(platform, bed);
  const taken = new Set(platform.map((p) => key(...p)));
  const used = new Set(before.map((p) => key(...p)));
  const start = before.at(-1)!;
  const door = bayAt(g)(LINE.lane, 0);
  const ok = (c: Cell, x: number, y: number) => {
    if (x === door[0] && y === door[1]) return c.gate === 'hoehle';
    return (
      (c.region === 'hoehle' || c.region === 'wild') &&
      standable(c) &&
      !taken.has(key(x, y)) &&
      !used.has(key(x, y)) &&
      !near(map, [x, y], 1, (n) => !!n.portal || !!n.garden || !!n.stone) // nicht am Platz des Klangsteins am Lokschuppen
    );
  };
  const grid = gridAround(map, [start, ...lane], ok);
  const out = dirOf([0, 0], g.out);
  const z = map.get(key(...start))!.h;
  /** Trassen bis an das Gleis am Bahnsteig, von beiden Enden her, die günstigste zuerst */
  const waysOf = (rules: TraceRules, run: number) => {
    const found: { cells: Point[]; z: number[]; cost: number }[] = [];
    for (const platformLane of [lane, [...lane].reverse()]) {
      const way = entryWay(map, grid, platformLane, before, used, rules, (to, toDir) => ({
        from: start,
        z,
        dir: out,
        run,
        flat: LINE.ramp,
        to,
        toDir,
      }));
      if (way) found.push(way);
    }
    return found.sort((a, b) => a.cost - b.cost);
  };
  // zuerst rund (#197 H2: jede Ecke ein Kreisbogen, mindestens `ROUND_NARROW`; der Gang ist länger als jede Gerade, die
  // Suche darf hinter ihm abbiegen); sonst die günstigste Trasse, die auf den Bogen passt (#175 D2), zuletzt (wie auf der
  // Lichtung) mit Bögen, die dort schmaler werden, wo sie sich selbst berühren (`tidy`). Prellbock und Tür bleiben gerade,
  // ebenso das Gleis am Bahnsteig von Bahnhof Fledermaus; das Gleis liegt genau auf dem Boden der Grotte
  function* tries() {
    for (const w of ROUND.flatMap((r) => waysOf(r, 1))) yield [w, ROUND_NARROW, false, true] as const;
    const ways = waysOf(RULES, RULES.straight + 1);
    for (const [bend, tidy] of [
      [LINE.bend, false],
      [0, false],
      [0, true],
    ] as const)
      for (const w of ways) yield [w, bend, tidy, false] as const;
  }
  for (const [best, bend, tidy, isRound] of tries()) {
    const cells = [start, ...best.cells];
    // gerade bleiben: Prellbock, Tür und der Gang auf der Spur bis zu seiner ersten Ecke, das Gleis am Bahnsteig, je ein
    // Feld weiter (dort beginnt der Bogen erst; ein Bogen aus `roundPath` reicht bis ein Feld vor seine Ecke)
    let gang = 1;
    const [ox, oy] = g.out;
    while (
      gang + 1 < cells.length &&
      cells[gang + 1]![0] === start[0] + ox * (gang + 1) &&
      cells[gang + 1]![1] === start[1] + oy * (gang + 1) &&
      map.get(key(...cells[gang + 1]!))?.region === 'wild'
    )
      gang++;
    const fixed = (i: number) => i <= gang + 1 || i >= cells.length - lane.length - 1;
    const core = (i: number) => i <= gang || i >= cells.length - lane.length - 1;
    const lay = bendOnto(map, cells, [z, ...best.z], fixed, ok, false, bend, tidy, isRound ? core : undefined);
    if (!lay || !clean([...before.slice(0, -1), ...lay.path])) continue;
    const path = lay.path.slice(1);
    return { station: { lane: path.slice(-lane.length), platform }, cells: path, spots: lay.spots };
  }
  return null;
}

/** Vor Ausbau 1: Kopie der Karte je Seed, aus der `futureBear` den künftigen Bahnhof Bär rechnet (höchstens `KEEP` Seeds) */
const before = new Map<number, Pick<Laid, 'map' | 'gates' | 'beds'>>();
/** Gerechnete künftige Bahnhöfe Bär je Seed (null: Auf der Lichtung passt keine Linie) */
const bears = new Map<number, Station | null>();
const KEEP = 4;

function remember(seed: number, map: Map<string, Cell>, gates: Laid['gates'], beds: Laid['beds']) {
  before.delete(seed);
  bears.delete(seed);
  before.set(seed, { map: new Map(map), gates, beds }); // die Karte wie bei Ausbau 1, bevor die Lichtung sich schließt
  for (const k of before.keys()) if (before.size > KEEP) before.delete(k);
}

/**
 * Wo Bahnhof Bär liegen wird, solange noch nichts gebaut ist (Ausbau 0; Tok wartet dort): derselbe Platz, den Ausbau 1
 * legt, gerechnet auf einer Kopie der Karte, ohne die Welt zu ändern, erst wenn Tok ihn braucht, und je Seed einmal
 * (die Suche dauert im Mittel gut 40 ms). null, wenn auf der Lichtung keine Linie passt; undefined, wenn das Paket die
 * Welt dieses Seeds nicht vor Ausbau 1 gesehen hat
 */
export function futureBear(seed: number): Station | null | undefined {
  if (bears.has(seed)) return bears.get(seed);
  const laid = before.get(seed);
  if (!laid) return undefined;
  const g = laid.gates.get('hoehle');
  const home = laid.beds.get('lichtung');
  const found = (g && home && lichtungLine(laid.map, g, home)?.station) || null;
  bears.set(seed, found);
  before.delete(seed); // gerechnet: Die Kopie braucht es nicht mehr
  for (const k of bears.keys()) if (bears.size > KEEP) bears.delete(k);
  return found;
}
