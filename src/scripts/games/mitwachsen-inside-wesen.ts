// Wesen drinnen – rein, nur für Welt-Pakete (#234 P9, neben mitwachsen-inside-rules.ts, Architektur-Regel
// `inside-is-for-packs`): die Regeln, nach denen Wesen in einem Innenraum leben, neutral für die Pyramide (Mumien,
// Skarabäen, der müde Pharao, der Krug) und später den Unterwasser-Teil der Wasserwelt (#235). Welche Wesen es gibt, wo
// sie stehen, wie sie aussehen und klingen, bringt das Paket (`Beings`); in den Typen kommt kein bestimmter Ort vor.
// Konzeptseite „Die Pyramide von innen“, Abschnitt „Die Wesen und wie viel Gruseln“:
// - „Jonas bestimmt jede Begegnung. Wesen kommen nie auf ihn zu, folgen nie und stehen nie hinter ihm. Sie antworten,
//   wenn er in sie hineinläuft.“ Ein Wesen bewegt sich nur auf seiner eigenen kurzen Bahn (`BeingPlan.lane`), in der
//   Nähe der Figur nie auf sie zu (nur weg), nie hinter sie, und gar nicht, solange sie nah ist (`CALM`).
// - Antworten nur auf Hineinlaufen, einmal je Annäherung: Wer gegen ein Wesen drückt, hört die Antwort einmal; erst
//   wenn die Figur wieder von ihm weg war, antwortet es neu (sonst klänge ein gehaltener Pfeil im Takt).
// - Von selbst klingt nur, was das Paket mit `near` bestellt (Pyramide: Vor einer Mumie rieselt leise Sand), und das
//   höchstens einmal je Wesen und Besuch; ein Besuch endet, wenn die Figur draußen ist.
// Der Zustand liegt im Spielstand der Pakete unter der Kennung des Pakets (`packs[pack].wesen`), ersetzt, nie verändert.
// Er merkt sich Takte (`State.tick`); der Takt steht nicht im Spielstand und beginnt nach jedem Laden bei 0. Was aus
// einem früheren Laden stammt (ein Takt später als der jetzige), gilt deshalb als vorbei (`freshened`): So rollt kein
// Skarabäus nach dem Laden eine halbe Stunde lang nicht, Bild und Regeln stehen auf demselben Feld, und der Sand rieselt
// beim ersten Besuch wieder.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wesen und Töne drinnen (#234 P9)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../lib/games/front';
import type { PackEvent } from './mitwachsen-pack-types';
import type { MoveCmd } from './mitwachsen-rider';
import type { GameEvent, InsideRules, State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/**
 * Ein Wesen auf der Karte: Kennung, Art (vom Paket, etwa 'mumie'), die Felder, die es einnimmt (eine Mumie in ihrer
 * Nische zwei), wohin es schaut, und, wenn es rollt, seine Bahn (es steht dann auf einem Feld der Bahn, zu Beginn dem
 * ersten)
 */
export type BeingPlan = {
  readonly id: string;
  readonly kind: string;
  readonly cells: readonly Point[];
  readonly dir: Dir;
  readonly lane?: readonly Point[];
};

/**
 * Was eine Art tut: `answer` so viele Takte dauert ihre Antwort im Bild (dann ruht sie wieder); `near` so viele Schritte
 * weit (zu Fuß gezählt) meldet sie sich einmal je Besuch von selbst (Pyramide: Sand rieselt vor der Mumie); `roll` alle
 * `every` Takte plus bis zu `spread` (fest je Wesen und Schritt, nie im Takt) rollt sie ein Feld auf ihrer Bahn weiter
 */
export type BeingKind = {
  readonly answer: number;
  readonly near?: number;
  readonly roll?: { readonly every: number; readonly spread: number };
  /**
   * #255 X3c: Die Figur geht über oder unter dem Wesen hindurch, statt hineinzulaufen (Eisgrotte: die Fische unter dem
   * Eis des Sees, die Eiszapfen über der Halle). Es hält kein Feld; es antwortet, wenn die Figur auf sein Feld tritt,
   * einmal je Annäherung (still, bis sie das Feld wieder verlassen hat). Auf seiner Bahn rollt es nach denselben Regeln
   * wie jedes Wesen (nie näher, nie dahinter, nie, solange die Figur nah ist), also nie unter sie
   */
  readonly steppedOn?: true;
  /**
   * #255 X7b: Das Wesen geht voraus (Lichternetz, Glimmer: „hüpft auf den Fäden voraus und wartet. Jonas folgt ihm, nie
   * umgekehrt“). Es wartet auf einem Halt seiner Bahn (`BeingPlan.lane`, die Halte der Reihe nach); kommt die Figur zu
   * Fuß auf `near` Schritte an sein Feld heran, springt es zum nächsten Halt, nie zurück, nie näher an die Figur, nie auf
   * ihre Rückseite, nicht, während es antwortet. Am letzten Halt wartet es. Verlässt die Figur den Ort, beginnt es beim
   * nächsten Besuch wieder am ersten Halt (wie `near`, je Besuch). Mit `steppedOn` hält es kein Feld (es schwebt)
   */
  readonly lead?: { readonly near: number };
  /**
   * #255 X2b: Das Wesen antwortet, wenn die Figur bei ihm stillsteht (Riff, die Lichterfische: „leuchten heller, wenn
   * Jonas stillsteht, kommen nicht zu ihm“). Steht sie genau `ticks` Takte auf demselben Feld (`State.still`, jeder Schritt
   * setzt es auf 0) und erreicht sie ein Feld des Wesens oder eins daneben in höchstens `near` Schritten zu Fuß, antwortet
   * es einmal (nicht, solange es noch antwortet); erst nach dem nächsten Schritt und neuem Stehen wieder. Es bewegt sich
   * dabei nicht. Dasselbe Muster wie die Pusteln des Wolkenschlosses, dort nur die nächste am Sims
   */
  readonly still?: { readonly near: number; readonly ticks: number };
};

/** Die Wesen eines Innenraums aus seinem Paket */
export type Beings = {
  /** Kennung des Pakets: Der Zustand liegt unter `packs[pack].wesen` */
  readonly pack: string;
  readonly realm: RegionId;
  readonly kinds: Readonly<Record<string, BeingKind>>;
  /** Die Wesen der gebauten Welt (ohne Innenraum keine; je Welt fest) */
  of(world: World): readonly BeingPlan[];
};

/** Rollen auf der Bahn: Feld `i`, vorher `p`, Richtung `d`, seit Takt `at` */
export type Roll = { readonly i: number; readonly p: number; readonly d: 1 | -1; readonly at: number };

/**
 * Zustand der Wesen (`packs[pack].wesen`): wo die rollenden stehen (`roll`), wann jedes zuletzt geantwortet hat
 * (`said`, Takt), wer gerade still ist, weil die Figur noch gegen ihn drückt (`quiet`), und wer sich in diesem Besuch
 * schon von selbst gemeldet hat (`near`, Takt)
 */
export type BeingsState = {
  readonly roll: Readonly<Record<string, Roll>>;
  readonly said: Readonly<Record<string, number>>;
  readonly quiet: readonly string[];
  readonly near: Readonly<Record<string, number>>;
};

/** Ereignis eines Wesens drinnen (`PackEvent` 'innenwesen'): es antwortet (`antwort`) oder meldet sich (`nah`) */
export type BeingEvent = Extract<PackEvent, { type: 'innenwesen' }>;

/**
 * Ruhe um die Figur: So nah (Schachbrett-Abstand) rollt kein Wesen (es wartet, bis sie weitergeht); näher als `far`
 * Felder (Luftlinie) rollt keins auf sie zu, in dieser Nähe nur von ihr weg (weiter weg rollt es frei auf seiner Bahn,
 * sonst stünde jedes am Ende seiner Bahn still); so weit hinter ihr (Schachbrett, auf ihrer Rückseite) rollt keins hin
 */
export const CALM = { still: 2, far: 7, behind: 4 } as const;

/**
 * So viele Takte gleitet ein rollendes Wesen im Bild von seinem alten Feld auf das neue (1 s); so lange hält es in den
 * Regeln beide Felder (`cellsHeld`), damit die Figur nie durch ein sichtbares Wesen läuft
 */
export const ROLL_SLIDE = 10;

const EMPTY: BeingsState = { roll: {}, said: {}, quiet: [], near: {} };

/**
 * Der Zustand der Wesen eines Pakets aus dem Spielstand (fehlt oder kaputt: leer). Mit `tick` (dem Takt jetzt) ohne
 * das, was aus einem früheren Laden stammt (`freshened`)
 */
export function beingsOf(packs: Readonly<Record<string, unknown>>, pack: string, tick?: number): BeingsState {
  const own = packs[pack];
  const w = own && typeof own === 'object' ? (own as { wesen?: unknown }).wesen : undefined;
  if (!w || typeof w !== 'object') return EMPTY;
  const v = w as Partial<BeingsState>;
  const st = {
    roll: v.roll && typeof v.roll === 'object' ? v.roll : {},
    said: v.said && typeof v.said === 'object' ? v.said : {},
    quiet: Array.isArray(v.quiet) ? v.quiet : [],
    near: v.near && typeof v.near === 'object' ? v.near : {},
  };
  return tick === undefined ? st : freshened(st, tick);
}

/**
 * Der Zustand ohne Takte aus einem früheren Laden (`State.tick` beginnt nach dem Laden bei 0, der Zustand der Wesen
 * liegt im Spielstand): Ein Takt später als `tick` (oder keine Zahl) gilt als vorbei. Ein rollendes Wesen bleibt auf
 * seinem Feld, ohne zu gleiten, und wartet von Takt 0 an seine Zeit; eine Antwort ist vorbei; der Besuch auch (der Sand
 * rieselt wieder). Nichts veraltet: derselbe Zustand (gleiches Objekt)
 */
export function freshened(st: BeingsState, tick: number): BeingsState {
  const stale = (t: unknown) => typeof t !== 'number' || !(t <= tick);
  let changed = false;
  const roll: Record<string, Roll> = {};
  for (const [id, r] of Object.entries(st.roll)) {
    if (stale(r.at)) changed = true;
    roll[id] = stale(r.at) ? { ...r, p: r.i, at: 0 } : r;
  }
  const kept = (m: Readonly<Record<string, number>>) => {
    const out: Record<string, number> = {};
    for (const [id, t] of Object.entries(m)) {
      if (stale(t)) changed = true;
      else out[id] = t;
    }
    return out;
  };
  const said = kept(st.said);
  const near = kept(st.near);
  return changed ? { roll, said, quiet: st.quiet, near } : st;
}

/** Den Zustand der Wesen ersetzen (der übrige Spielstand des Pakets bleibt) */
function written(s: State, pack: string, next: BeingsState) {
  const own = s.packs[pack];
  s.packs = { ...s.packs, [pack]: { ...(own && typeof own === 'object' ? own : {}), wesen: next } };
}

/** Wo ein Wesen gerade steht: auf seiner Bahn das Feld aus `roll`, sonst seine Felder */
export function cellsNow(b: BeingPlan, st: BeingsState): readonly Point[] {
  if (!b.lane?.length) return b.cells;
  const i = st.roll[b.id]?.i ?? 0;
  return [b.lane[Math.max(0, Math.min(b.lane.length - 1, i))]!];
}

/**
 * Die Felder, die ein Wesen in den Regeln hält: wo es steht, und während es noch dorthin gleitet (`ROLL_SLIDE` Takte
 * nach dem Rollen) auch sein altes Feld auf der Bahn, auf dem es im Bild noch zu sehen ist
 */
export function cellsHeld(b: BeingPlan, st: BeingsState, tick: number): readonly Point[] {
  const now = cellsNow(b, st);
  const r = st.roll[b.id];
  const was = r && r.p !== r.i && tick - r.at < ROLL_SLIDE ? b.lane?.[r.p] : undefined;
  return was ? [...now, was] : now;
}

const dist = (a: Point, p: Point) => Math.hypot(a[0] - p[0], a[1] - p[1]);
const cheb = (a: Point, p: Point) => Math.max(Math.abs(a[0] - p[0]), Math.abs(a[1] - p[1]));

/** Liegt das Feld `a` hinter der Figur (auf ihrer Rückseite, höchstens `CALM.behind` weit)? */
export function behind(a: Point, me: { x: number; y: number; dir: Dir }): boolean {
  const [fx, fy] = DIRS[me.dir];
  return (a[0] - me.x) * fx + (a[1] - me.y) * fy < 0 && cheb(a, [me.x, me.y]) <= CALM.behind;
}

/**
 * Darf ein Wesen von `from` nach `to` rollen? Nie näher an die Figur als `CALM.far` (Abstand in Feldern, auch schräg
 * gemessen; in dieser Nähe nur weg von ihr), nie auf ihre Rückseite, nie, solange sie nah ist (`CALM.still`)
 */
export function mayRoll(from: Point, to: Point, me: { x: number; y: number; dir: Dir }): boolean {
  const p: Point = [me.x, me.y];
  if (cheb(from, p) <= CALM.still) return false;
  if (dist(to, p) < dist(from, p) - 1e-9 && dist(to, p) < CALM.far) return false;
  return !behind(to, me);
}

/** Fester Wert 0 … 1 aus Wesen und Schritt (keine Uhr, kein `Math.random`): so rollt keins im Takt */
const spreadOf = (id: string, n: number) => {
  let h = Math.imul(n | 0, 2654435761);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** Das Wesen, das gerade auf (x, y) steht (oder im Bild noch von dort weggleitet) */
const beingAt = (all: readonly BeingPlan[], st: BeingsState, tick: number, x: number, y: number) =>
  all.find((b) => cellsHeld(b, st, tick).some(([a, c]) => a === x && c === y));

/** Geht die Figur über oder unter diesem Wesen hindurch (`BeingKind.steppedOn`, #255 X3c)? */
const passable = (b: Beings, being: BeingPlan) => !!b.kinds[being.kind]?.steppedOn;

/** Ist die Figur in der Gegend des Innenraums? */
const inside = (b: Beings, s: State, world: World) => world.realm(s.player.x, s.player.y) === b.realm;

/**
 * Vor dem Schritt der Figur: Läuft sie in ein Wesen, antwortet es (einmal je Annäherung, dann still, bis sie weg war),
 * und sie bleibt stehen, das Gesicht zu ihm. true, wenn der Zug damit erledigt ist
 */
export function beingsMeet(b: Beings, s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || cmd.tap || !inside(b, s, world)) return false;
  const [dx, dy] = DIRS[cmd.dir];
  const [tx, ty] = [s.player.x + dx, s.player.y + dy];
  const st = beingsOf(s.packs, b.pack, s.tick);
  const hit = beingAt(
    b.of(world).filter((x) => !passable(b, x)),
    st,
    s.tick,
    tx,
    ty,
  );
  if (!hit) return false;
  s.player.dir = cmd.dir;
  if (st.quiet.includes(hit.id)) return true; // drückt noch dagegen: still
  written(s, b.pack, { ...st, said: { ...st.said, [hit.id]: s.tick }, quiet: [...st.quiet, hit.id] });
  events.push({ type: 'innenwesen', x: tx, y: ty, who: hit.kind, act: 'antwort' });
  return true;
}

/**
 * Ein Wesen antwortet, weil etwas um es herum geschieht, nicht weil die Figur hineinläuft (#255 X1d: Holt Jonas am Teich
 * Wasser, hüpft ein Tropfi; geht eine Knospi auf, gähnt sie): wie eine Antwort beim Hineinlaufen, nur ohne Stillsein
 * danach. Nicht, solange es noch antwortet (so klingt nichts doppelt). true: Es antwortet jetzt
 */
export function beingSays(b: Beings, s: State, world: World, id: string, events: GameEvent[]): boolean {
  const being = b.of(world).find((x) => x.id === id);
  const kind = being && b.kinds[being.kind];
  if (!being || !kind) return false;
  const st = beingsOf(s.packs, b.pack, s.tick);
  if (s.tick - (st.said[id] ?? -Infinity) < kind.answer) return false;
  written(s, b.pack, { ...st, said: { ...st.said, [id]: s.tick } });
  const [x, y] = cellsNow(being, st)[0]!;
  events.push({ type: 'innenwesen', x, y, who: being.kind, act: 'antwort' });
  return true;
}

/** Felder, die die Figur in höchstens `r` Schritten erreicht (zu Fuß in der Gegend, nie durch Wände) */
function reach(world: World, realm: RegionId, from: Point, r: number): Set<string> {
  const seen = new Set([`${from[0]},${from[1]}`]);
  let ring: Point[] = [from];
  for (let k = 0; k < r && ring.length; k++) {
    const next: Point[] = [];
    for (const [x, y] of ring)
      for (const [dx, dy] of Object.values(DIRS)) {
        const [u, v] = [x + dx, y + dy];
        const key = `${u},${v}`;
        const c = world.cell(u, v);
        if (seen.has(key) || world.realm(u, v) !== realm || c.solid) continue;
        seen.add(key);
        next.push([u, v]);
      }
    ring = next;
  }
  return seen;
}

/**
 * #255 X5c: Wie viele Schritte die Figur zu Fuß bis zum Feld `to` braucht (nie durch Wände, wie `reach`), höchstens
 * `r`; weiter: undefined. Für Antworten, die ein Paket selbst auslöst (die Pusteln des Wolkenschlosses), mit derselben
 * Nähe wie `near`
 */
export function stepsOnFoot(world: World, realm: RegionId, from: Point, to: Point, r: number): number | undefined {
  for (let k = 0; k <= r; k++) if (reach(world, realm, from, k).has(`${to[0]},${to[1]}`)) return k;
  return undefined;
}

/** Steht die Figur Kante an Kante neben einem der Felder? */
const touching = (cells: readonly Point[], me: Point) =>
  cells.some((c) => Math.abs(c[0] - me[0]) + Math.abs(c[1] - me[1]) === 1);
/** Steht die Figur auf einem der Felder? */
const standing = (cells: readonly Point[], me: Point) => cells.some((c) => c[0] === me[0] && c[1] === me[1]);

/**
 * Rollt ein Wesen auf seiner Bahn jetzt ein Feld weiter? Nicht, solange es antwortet oder seine Zeit (`every` plus
 * Streuung) nicht um ist; vorwärts, sonst zurück, wenn es ruhig erlaubt ist (`mayRoll`) und dort niemand steht. Der neue
 * Stand, sonst undefined
 */
function rolled(
  being: BeingPlan,
  kind: BeingKind,
  s: State,
  st: BeingsState,
  all: readonly BeingPlan[],
  roll: Readonly<Record<string, Roll>>,
): Roll | undefined {
  const lane = being.lane;
  if (!kind.roll || !lane || lane.length < 2) return undefined;
  const r = roll[being.id] ?? { i: 0, p: 0, d: 1, at: 0 };
  const answering = s.tick - (st.said[being.id] ?? -Infinity) < kind.answer;
  const wait = kind.roll.every + Math.floor(spreadOf(being.id, r.at) * (kind.roll.spread + 1));
  if (answering || s.tick - r.at < wait) return undefined;
  const from = lane[r.i]!;
  const now = { ...st, roll };
  const taken = (p: Point) =>
    all.some((o) => o.id !== being.id && cellsHeld(o, now, s.tick).some(([x, y]) => x === p[0] && y === p[1]));
  for (const d of [r.d, r.d === 1 ? -1 : 1] as const) {
    const to = lane[r.i + d];
    if (to && !taken(to) && mayRoll(from, to, s.player)) return { i: r.i + d, p: r.i, d, at: s.tick };
  }
  return undefined;
}

/**
 * #255 X7b: Springt ein Wesen, das vorausgeht (`BeingKind.lead`), jetzt zum nächsten Halt? Nur, wenn die Figur zu Fuß
 * nah an seinem Feld ist (`walk`: Felder in `lead.near` Schritten), es nicht antwortet, es einen nächsten Halt gibt und
 * der weiter von der Figur weg und nicht hinter ihr liegt. Der neue Stand, sonst undefined
 */
function led(
  being: BeingPlan,
  kind: BeingKind,
  s: State,
  st: BeingsState,
  walk: ReadonlySet<string>,
): Roll | undefined {
  const lane = being.lane;
  if (!kind.lead || !lane) return undefined;
  const r = st.roll[being.id] ?? { i: 0, p: 0, d: 1, at: 0 };
  const [from, to] = [lane[r.i], lane[r.i + 1]];
  if (!from || !to) return undefined;
  if (s.tick - (st.said[being.id] ?? -Infinity) < kind.answer) return undefined;
  if (!walk.has(`${from[0]},${from[1]}`)) return undefined;
  const me: Point = [s.player.x, s.player.y];
  if (dist(to, me) <= dist(from, me) || behind(to, s.player)) return undefined;
  return { i: r.i + 1, p: r.i, d: 1, at: s.tick };
}

/** Wesen, die vorausgehen (`BeingKind.lead`): Nach einem Besuch beginnen sie wieder am ersten Halt */
function leadsReset(b: Beings, world: World, roll: Readonly<Record<string, Roll>>): Readonly<Record<string, Roll>> {
  const leads = b.of(world).filter((x) => b.kinds[x.kind]?.lead && roll[x.id]);
  if (!leads.length) return roll;
  const out = { ...roll };
  for (const x of leads) delete out[x.id];
  return out;
}

/**
 * #255 X2b: Antwort auf das Stillstehen (`BeingKind.still`): steht die Figur genau `still.ticks` Takte und erreicht sie ein
 * Feld des Wesens oder eins daneben in höchstens `still.near` Schritten zu Fuß, antwortet es (nicht, solange es noch
 * antwortet). Trägt die Zeit in `said` ein
 */
function stillAnswer(
  being: BeingPlan,
  still: NonNullable<BeingKind['still']>,
  answer: number,
  s: State,
  st: BeingsState,
  said: Record<string, number>,
  walkOf: (far: number) => Set<string>,
  events: GameEvent[],
): void {
  if (s.still !== still.ticks || s.tick - (said[being.id] ?? -Infinity) < answer) return;
  const walk = walkOf(still.near);
  const cells = cellsNow(being, st);
  const at = (x: number, y: number) => walk.has(`${x},${y}`);
  if (!cells.some(([x, y]) => at(x, y) || Object.values(DIRS).some(([dx, dy]) => at(x + dx, y + dy)))) return;
  said[being.id] = s.tick;
  events.push({ type: 'innenwesen', x: cells[0]![0], y: cells[0]![1], who: being.kind, act: 'antwort' });
}

/**
 * #255 X3c: Wer unter oder über der Figur ist (`steppedOn`), antwortet, sobald sie auf sein Feld tritt, einmal (dann
 * still in `quiet`, das hier ergänzt wird). Die Zeiten der Antworten danach
 */
function steppedOnAnswers(
  b: Beings,
  s: State,
  st: BeingsState,
  all: readonly BeingPlan[],
  quiet: string[],
  events: GameEvent[],
): Record<string, number> {
  const me: Point = [s.player.x, s.player.y];
  const said = { ...st.said };
  for (const being of all) {
    if (!passable(b, being) || quiet.includes(being.id) || !standing(cellsNow(being, st), me)) continue;
    said[being.id] = s.tick;
    quiet.push(being.id);
    events.push({ type: 'innenwesen', x: me[0], y: me[1], who: being.kind, act: 'antwort' });
  }
  return said;
}

/**
 * Ein Takt (wach, nicht im Fahrzeug): Draußen endet der Besuch (wer sich gemeldet hat, darf es beim nächsten Besuch
 * wieder). Drinnen wird still, wer nicht mehr berührt wird; wer zum ersten Mal in diesem Besuch nah genug ist und eine
 * Art mit `near` hat, meldet sich; rollende Wesen rollen ein Feld weiter, wenn es ruhig erlaubt ist (`mayRoll`), sonst
 * zurück, sonst warten sie
 */
export function beingsTick(b: Beings, s: State, world: World, events: GameEvent[]) {
  const raw = beingsOf(s.packs, b.pack);
  const st = freshened(raw, s.tick);
  if (!inside(b, s, world)) {
    const roll = leadsReset(b, world, st.roll); // wer vorausgeht, wartet beim nächsten Besuch wieder am ersten Halt
    if (st !== raw || st.quiet.length || Object.keys(st.near).length || roll !== st.roll)
      written(s, b.pack, { ...st, quiet: [], near: {}, roll });
    return;
  }
  if (s.sleeping) return;
  const all = b.of(world);
  const me: Point = [s.player.x, s.player.y];
  const quiet = st.quiet.filter((id) => {
    const being = all.find((x) => x.id === id);
    if (!being) return false;
    return (passable(b, being) ? standing : touching)(cellsNow(being, st), me);
  });
  const said = steppedOnAnswers(b, s, st, all, quiet, events);
  const near = { ...st.near };
  const roll = { ...st.roll };
  const walks = new Map<number, Set<string>>(); // Felder in Reichweite zu Fuß, je Weite einmal
  const walkOf = (far: number) => {
    let walk = walks.get(far);
    if (!walk) walks.set(far, (walk = reach(world, b.realm, me, far)));
    return walk;
  };
  for (const being of all) {
    const kind = b.kinds[being.kind];
    if (!kind) continue;
    if (kind.near !== undefined && near[being.id] === undefined) {
      const walk = walkOf(kind.near);
      const cells = cellsNow(being, st);
      if (cells.some(([x, y]) => Object.values(DIRS).some(([dx, dy]) => walk.has(`${x + dx},${y + dy}`)))) {
        near[being.id] = s.tick;
        events.push({ type: 'innenwesen', x: cells[0]![0], y: cells[0]![1], who: being.kind, act: 'nah' });
      }
    }
    if (kind.still) stillAnswer(being, kind.still, kind.answer, s, st, said, walkOf, events); // #255 X2b
    const next = kind.lead
      ? led(being, kind, s, { ...st, said, roll }, walkOf(kind.lead.near)) // geht voraus (#255 X7b)
      : rolled(being, kind, s, { ...st, said }, all, roll);
    if (next) roll[being.id] = next;
  }
  const changed =
    st !== raw ||
    quiet.length !== st.quiet.length ||
    Object.keys(said).some((id) => said[id] !== st.said[id]) ||
    Object.keys(near).length !== Object.keys(st.near).length ||
    Object.keys(roll).some((id) => roll[id] !== st.roll[id]);
  if (changed) written(s, b.pack, { ...st, said, quiet, near, roll });
}

/**
 * Die Regeln drinnen samt Wesen (`WorldRules.inside` eines Pakets mit Wesen): Tür, Treppen, Raus und Mond-Knopf wie
 * immer (`rules`), dazu Hineinlaufen in ein Wesen und der Takt der Wesen. „Ecke mitnehmen“ (#336 R1, `corner`) nie,
 * wenn voraus ein Wesen steht, auch keins, über oder unter dem die Figur hindurchgeht: dann nur drehen
 */
export function withBeings(rules: InsideRules, b: Beings): InsideRules {
  const corner = rules.corner;
  return {
    ...(corner && {
      corner: (s: State, world: World, cmd: MoveCmd) => {
        const at = corner(s, world, cmd);
        return at && !beingAt(b.of(world), beingsOf(s.packs, b.pack, s.tick), s.tick, ...at) ? at : null;
      },
    }),
    meet: (s, world, cmd, events) => rules.meet(s, world, cmd, events) || beingsMeet(b, s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      beingsTick(b, s, world, events);
    },
  };
}

/**
 * Ein Wesen im Bild: wo es steht (Mitte seiner Felder), von wo es zuletzt rollte und seit wann (`from`, `at`; ohne Bahn
 * wie `x`, `y`), seit wann es antwortet (`said`) und seit wann es sich in diesem Besuch gemeldet hat (`near`)
 */
export type BeingShown = {
  readonly plan: BeingPlan;
  readonly x: number;
  readonly y: number;
  readonly from: Point;
  readonly at: number;
  readonly said?: number;
  readonly near?: number;
};

/** Die Wesen fürs Bild, aus Plan und Spielstand zum Takt `tick` (wie in den Regeln, `freshened`) */
export function beingsShown(
  b: Beings,
  world: World,
  packs: Readonly<Record<string, unknown>>,
  tick: number,
): BeingShown[] {
  const st = beingsOf(packs, b.pack, tick);
  return b.of(world).map((plan) => {
    const cells = cellsNow(plan, st);
    const x = cells.reduce((a, c) => a + c[0], 0) / cells.length;
    const y = cells.reduce((a, c) => a + c[1], 0) / cells.length;
    const r = st.roll[plan.id];
    const from = r && plan.lane?.[r.p];
    return {
      plan,
      x,
      y,
      from: from ?? [x, y],
      at: r?.at ?? -Infinity,
      ...(st.said[plan.id] !== undefined ? { said: st.said[plan.id] } : {}),
      ...(st.near[plan.id] !== undefined ? { near: st.near[plan.id] } : {}),
    };
  });
}
