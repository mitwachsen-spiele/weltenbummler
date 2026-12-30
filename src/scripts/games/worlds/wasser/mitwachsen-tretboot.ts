// Das Tretboot „Plitsch“ der Wasserwelt, Teil 1 (#336 R3a; Hub-Seite „Rückmeldung 28.12.“, Punkt 4, entschieden am
// 29.12.2026) – rein, ohne DOM. Die erste Ausnahme von „gelenkt wird nie“: nur dieses Boot und nur auf dem Wasser, und
// scheitern kann man damit nicht. Kein Eintrag in `RIDES` und nicht die Fahr-Engine: Die fährt jede Fahrt auf einer
// festen Strecke; dieses Boot lenkt das Kind selbst. Seine Regeln hängen als Haken des Boten am Paket der Wasserwelt
// (`tretMeet` vor dem Schritt, `tretStep` nach jedem Takt), sein Zustand steht im Spielstand des Pakets
// (`packs.wasser.tretboot`, ersetzt, nie verändert; nach dem Laden gilt er nicht mehr, wie der Hüpfer im Wolkenschloss).
// - Ort: ein kleiner Steg am Weststrand links am Brückenkopf (`WASSER.tretboot.steg`), das Boot liegt vor seinem
//   Ende (`home`). Gefahren wird im Westteil des Sees (`tretGebiet`): an der Brücke entlang, unter ihrem Bogen hindurch,
//   um die Westseite der Insel bis an die Klippe. Eine Kette heller Bojen hält es überall von der Runde des
//   Glasbodenboots fern (kein Feld des Gebiets liegt auf ihr; Test in allen vier Lagen).
// - Einsteigen: vom Steg in das Boot laufen oder es antippen (bis `TAP_REACH` Felder). Folgende Tiere warten auf dem
//   Steg (`bench`, wie an jedem Halt).
// - Lenken: mit denselben Pfeilen wie zu Fuß, im Bild (oben ist oben). Festhalten heißt fahren, loslassen heißt sanft
//   auslaufen; kein Gas, kein Ruder. Der Bug dreht weich in die neue Richtung (höchstens `TURN_TICK` je Takt, wie der
//   Bogen der anderen Fahrzeuge je Bild), und so rundet das Boot jede Ecke. Höchsttempo wie Glasbodenboot und Zug
//   (`BOOT_SPEC.pace`), sanft an wie das Glasbodenboot (`ACCEL`), vor Ufer und Bojen bremst es von selbst gleichmäßig
//   (`BRAKE`), es stößt nie hart an. Ein kurzer Tipp schiebt es ein Stück (`TAP_PUSH`).
// - Anstoßen an Ufer, Brücke, Felsen, Bojen und Tieren im Wasser: Es schaukelt nur sacht (`rock`, nur Bild), kein Ton.
// - Aussteigen: Boot antippen, es gleitet allein mit dem Kind zum Steg, dort steigt es auf die Planken aus. Fährt das
//   Kind gegen Strand oder Wiese, steigt es dort aus (`ashore`), das leere Boot gleitet langsam zurück an den Steg. Wird es
//   Bettzeit (`late`), gleitet das Boot mit dem Kind von selbst zum Steg. Nie ins Wasser.
// - Geschmeidig: Die Regeln fahren je Takt (Lage, Kurs, Tempo); das Bild gleitet nach der glatten Uhr auf einem Bogen
//   durch die letzten drei Stände (`was`, `before`, wie `shownPos` der Fahrzeuge). Allein zum Steg fährt es mit
//   denselben Grenzen (Drehung, Anfahren, Bremsen) einen Weg durch das Gebiet ab (`autoPath`).
// Bild: mitwachsen-tretboot-look.ts (Platzhalter, ein rundes Boot; der Pelikan kommt mit R3b).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { dirTo, occupied } from '../../mitwachsen-free';
import type { HeraldEvents, Heralded } from '../../mitwachsen-herald';
import type { WasserortEvent } from '../../mitwachsen-pack-types';
import { TAP_REACH } from '../../mitwachsen-ride-kit';
import type { MoveCmd } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { swimPaddle } from './mitwachsen-wasser-schwimmer';
import {
  ACCEL,
  BRAKE,
  GLIDE,
  HALF,
  TURN_TICK,
  V_MAX,
  ashoreAt,
  autoPath,
  cellAt,
  clear,
  fits,
  freeAhead,
  tretGebiet,
  underBoat,
  wrap,
  yawOf,
  type Gebiet,
} from './mitwachsen-tretboot-gebiet';
import { docked, ownOf, paddleOf, tretRidden, written, type Paddle } from './mitwachsen-tretboot-stand';
import { closeRoses, seeStep } from './mitwachsen-tretboot-see';

export { aboard, boatOf, docked, paddleOf, tretRidden, type Paddle, type Pose } from './mitwachsen-tretboot-stand';
export {
  ACCEL,
  BRAKE,
  GLIDE,
  GLIDE_LEN,
  HALF,
  TURN_TICK,
  V_MAX,
  ashoreAt,
  autoPath,
  cellAt,
  fits,
  freeAhead,
  tretGebiet,
  underBoat,
  westOf,
  wrap,
  yawOf,
  type Gebiet,
} from './mitwachsen-tretboot-gebiet';

/** Kennung des Tretboots (Körper `ride:tretboot`, so trifft ihn das Antippen; kein Eintrag in `RIDES`) */
export const TRETBOOT = 'tretboot';
/** So viele Takte schiebt ein kurzer Tipp das Boot an (gehalten fährt es, solange der Pfeil unten ist) */
export const TAP_PUSH = 3;
/** Tempo allein zum Steg: mit dem Kind (`home`) und leer (`back`, langsam) */
export const HOME_SPEED = 0.5;
export const BACK_SPEED = 0.3;
/** So lange schaukelt das Boot nach dem Anstoßen (Takte, nur Bild) */
export const ROCK_TICKS = 12;
/** Frühestens nach so vielen Takten schaukelt es beim nächsten Anstoßen wieder */
export const ROCK_GAP = 15;
/** Gilt als angekommen, so nah am Ziel (Felder) */
const ARRIVE = 0.04;
/** So weit (Felder) vor dem Boot wird beim Anstoßen geschaut, ob dort Land zum Aussteigen ist */
const SHORE_PROBE = 0.35;
const ev = (x: number, y: number, n: number): WasserortEvent => ({
  type: 'wasserort',
  x: Math.round(x),
  y: Math.round(y),
  ort: 'tretboot',
  n,
});

/**
 * Einsteigen: Die Figur sitzt im Boot (in den Regeln auf dem Wasser darunter), folgende Tiere warten auf dem Steg
 * (`bench`, wie an jedem Halt; ein Begleiter in der Luft auch). Das erste Mal merkt der Spielstand (`tretbootOffen`)
 */
function board(s: Heralded, world: World, g: Gebiet, p: Paddle, cmd: MoveCmd, events: HeraldEvents) {
  const seats = g.planks.filter(([x, y]) => !occupied(s, x, y));
  for (const id of s.followers) {
    const a = s.animals.find((t) => t.id === id);
    if (!a) continue;
    a.mode = 'wait';
    a.bench = true; // reiht sich erst wieder ein, wenn die Figur nah ist (`BENCH` in mitwachsen-border.ts)
    const spot = seats.find(([x, y]) => !s.animals.some((b) => b !== a && !b.aloft && b.x === x && b.y === y));
    if (spot && !a.aloft) [a.x, a.y] = spot;
    a.dir = dirTo(Math.round(p.x) - a.x, Math.round(p.y) - a.y);
  }
  s.followers = [];
  const walked = !cmd.tap;
  const next: Paddle = {
    ...p,
    mode: 'steer',
    rider: true,
    v: 0,
    at: s.tick,
    ...(walked && { want: cmd.dir, push: s.tick + TAP_PUSH }),
  };
  delete next.path;
  delete next.i;
  delete next.near; // jede Stelle antwortet bei der ersten Ankunft dieser Fahrt (#336 R3b)
  if (!walked) delete next.want;
  seat(s, world, next);
  s.perch = true; // Glitzi sitzt auf dem Kopf des Pelikans (#336 R3b)
  written(s, next, { tretbootOffen: true });
  events.push(ev(p.x, p.y, 0));
}

/**
 * Die Figur sitzt im Boot: in den Regeln auf dem Feld unter seiner Mitte, solange das Wasser ist (unter dem Bogen der
 * Brücke bleibt sie auf dem letzten Feld Wasser davor), mit Blick in Fahrtrichtung
 */
function seat(s: Heralded, world: World, p: Paddle) {
  const [x, y] = [cellAt(p.x), cellAt(p.y)];
  if (world.cell(x, y).ground === 'water') [s.player.x, s.player.y] = [x, y];
  s.player.dir = dirTo(Math.cos(p.yaw), Math.sin(p.yaw));
}

/** Aussteigen auf das Feld `to` (Land), das Boot gleitet danach leer zurück an den Steg */
function alight(s: Heralded, g: Gebiet, p: Paddle, to: Point, dir: Dir, events: HeraldEvents) {
  [s.player.x, s.player.y] = to;
  delete s.perch;
  s.player.dir = dir;
  const next: Paddle = { ...p };
  delete next.rider;
  delete next.want;
  delete next.push;
  delete next.touch;
  written(s, toHome(next, g, 'back'));
  events.push(ev(to[0], to[1], 1));
}

/**
 * Vor dem Schritt der Figur (Haken `meet` des Pakets): Im Boot gehört jeder Pfeil dem Boot (lenken), ein Antippen des
 * Boots schickt es mit dem Kind zum Steg; allein unterwegs wartet jeder Druck. Am Steg steigt ein Pfeil vom Steg in das
 * Boot oder ein Antippen (bis `TAP_REACH` Felder) ein. true, wenn der Zug damit erledigt ist
 */
export function tretMeet(s: Heralded, world: World, cmd: MoveCmd, events: HeraldEvents): boolean {
  if (s.sleeping || s.ride || cmd.turn) return false;
  const g = tretGebiet(world);
  if (!g) return false;
  const p = paddleOf(s) ?? docked(g, s.tick);
  const mine = !!cmd.tap && (cmd.ride as string | undefined) === TRETBOOT;
  if (p.rider) {
    if (p.mode === 'steer' && mine) written(s, toHome({ ...p, at: s.tick }, g, 'home'));
    else if (p.mode === 'steer' && !cmd.tap)
      written(s, { ...p, want: cmd.dir, ...(cmd.fresh && { push: s.tick + TAP_PUSH }) });
    return true; // im Boot läuft niemand
  }
  if (p.mode !== 'dock') return mine; // leer unterwegs: Antippen wartet, bis es am Steg liegt
  const cheb = Math.max(Math.abs(s.player.x - cellAt(p.x)), Math.abs(s.player.y - cellAt(p.y)));
  if (mine && cheb <= TAP_REACH && world.realm(s.player.x, s.player.y) === 'wasser' && !s.deck) {
    board(s, world, g, p, cmd, events);
    return true;
  }
  if (cmd.tap) return false; // zu weit: wie jedes Antippen
  const [tx, ty] = [s.player.x + DIRS[cmd.dir][0], s.player.y + DIRS[cmd.dir][1]];
  if (!underBoat(p.x, p.y).some(([x, y]) => x === tx && y === ty)) return false;
  board(s, world, g, p, cmd, events);
  return true;
}

/**
 * Allein zum Steg: der Weg vom Boot zum Platz am Steg (`autoPath`), mit dem Kind (`home`) oder leer (`back`); liegt es
 * schon dort, nichts zu fahren
 */
function toHome(p: Paddle, g: Gebiet, mode: 'home' | 'back'): Paddle {
  const next: Paddle = { ...p, mode, path: autoPath(g, p.x, p.y), i: 0, stall: 0 };
  delete next.want;
  delete next.push;
  delete next.touch;
  return next;
}

/** Den Kurs `yaw` höchstens um `TURN_TICK` zu `goal` drehen */
const steerTo = (yaw: number, goal: number) => {
  const d = wrap(goal - yaw);
  return wrap(yaw + Math.max(-TURN_TICK, Math.min(TURN_TICK, d)));
};

/**
 * Der Bug dreht zu `goal` nur so weit, wie das Boot im neuen Kurs noch gleichmäßig bremsen kann: Zeigte er auf ein nahes
 * Ufer oder eine Boje, stünde es sonst mit einem Ruck (#336 R3a Review: Pfeil umgedreht in voller Fahrt nah am Rand des
 * Gebiets). Dann bremst es erst geradeaus und dreht, sobald es langsam genug ist
 */
function turnable(p: Paddle, g: Gebiet, goal: number): number {
  const full = steerTo(p.yaw, goal);
  const need = p.v - BRAKE;
  if (need <= 0) return full;
  const d = wrap(full - p.yaw);
  for (const f of [1, 0.5, 0.25]) {
    const yaw = wrap(p.yaw + d * f);
    if (Math.sqrt(2 * BRAKE * Math.max(0, freeAhead(g, p.x, p.y, yaw) - 0.02)) >= need) return yaw;
  }
  return p.yaw;
}

/**
 * Ein Takt Fahrt: der Bug dreht weich zu `goal` (fehlt: geradeaus), das Tempo geht sanft zu `top` (mit dem Winkel zum
 * Ziel kleiner, quer und rückwärts null: erst drehen; `ACCEL`), vor einem Hindernis gleichmäßig auf null (`BRAKE`, so dass
 * es genau davor steht), losgelassen sanft aus (`GLIDE`). Es fährt nie weiter, als frei ist. Liefert, ob es danach
 * anliegt (vorn kein Platz mehr)
 */
function drive(p: Paddle, g: Gebiet, goal: number | undefined, top: number): boolean {
  const yaw = goal === undefined ? p.yaw : turnable(p, g, goal);
  const lined = goal === undefined ? 0 : Math.max(0, Math.cos(wrap(goal - yaw)));
  const free = freeAhead(g, p.x, p.y, yaw);
  const cap = Math.sqrt(2 * BRAKE * Math.max(0, free - 0.02));
  const want = Math.min(top * lined, cap);
  let v = p.v;
  if (v < want) v = Math.min(want, v + ACCEL);
  else {
    v = Math.max(want, v - (goal === undefined ? GLIDE : BRAKE));
    if (v > cap) v = Math.max(cap, v - BRAKE); // ein Hindernis kam näher (gedreht): fester bremsen, nie hart
  }
  let step = Math.min(v, free);
  // zwischen den Proben von `freeAhead` kann eine Ecke ein Feld streifen: dann nur so weit, wie das Boot ganz passt
  if (step > 0 && !fits(g, p.x + Math.cos(yaw) * step, p.y + Math.sin(yaw) * step)) {
    let [lo, hi] = [0, step];
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) / 2;
      if (fits(g, p.x + Math.cos(yaw) * mid, p.y + Math.sin(yaw) * mid)) lo = mid;
      else hi = mid;
    }
    step = lo;
  }
  p.x += Math.cos(yaw) * step;
  p.y += Math.sin(yaw) * step;
  p.yaw = yaw;
  p.v = step;
  return free - step < 0.03;
}

/**
 * Nach jedem Befehl (Haken `step` des Pakets), nur im Takt: Das Boot fährt einen Takt (lenken, allein zum Steg, am Steg
 * liegen), die Figur darin sitzt in den Regeln auf dem Wasser darunter. Aus einem früheren Laden liegt es am Steg
 */
export function tretStep(s: Heralded, world: World, kind: 'move' | 'action' | 'tick', events: HeraldEvents) {
  if (kind !== 'tick') return;
  const g = tretGebiet(world);
  if (!g) return;
  closeRoses(s); // am Abend gehen die Seerosen wieder zu (#336 R3b)
  const had = paddleOf(s);
  if (had?.rider && !s.sleeping)
    s.perch = true; // Glitzi sitzt im Boot (#336 R3b); nach dem Laden nicht mehr
  else delete s.perch;
  if (!had) {
    if ('tretboot' in ownOf(s.packs)) written(s, undefined); // aus einem früheren Laden: weg damit, es liegt am Steg
    return;
  }
  const p: Paddle = { ...had, before: had.was, was: [had.x, had.y, had.yaw], at: s.tick };
  if (p.mode === 'dock') return settle(s, p, g, had);
  if (p.mode === 'steer') {
    if (s.late) return written(s, toHome(p, g, 'home')); // Bettzeit: von selbst zum Steg
    return steer(s, world, g, p, events);
  }
  autopilot(s, world, g, p, events);
}

/** Am Steg: Es dreht den Bug weich zurück auf den See und liegt dann still (dann schreibt es nichts mehr) */
function settle(s: Heralded, p: Paddle, g: Gebiet, had: Paddle) {
  const still = had.was[0] === had.x && had.was[1] === had.y && had.was[2] === had.yaw;
  if (still && had.before[2] === had.yaw && Math.abs(wrap(had.yaw - g.home.yaw)) < 1e-9 && had.rock === undefined)
    return written(s, undefined); // liegt still am Steg: ohne Eintrag (wie ohne Spielstand)
  p.yaw = steerTo(p.yaw, g.home.yaw);
  if (p.rock !== undefined && s.tick - p.rock > ROCK_TICKS) delete p.rock;
  written(s, p);
}

/** Das Kind lenkt: gehaltener Pfeil oder kurzer Tipp fährt, losgelassen läuft es aus; gegen Land steigt es aus */
function steer(s: Heralded, world: World, g: Gebiet, p: Paddle, events: HeraldEvents) {
  const pushing = !!p.want && (s.still === 0 || (p.push ?? -1) > s.tick);
  if (!pushing) delete p.want;
  if (p.push !== undefined && p.push <= s.tick) delete p.push;
  const touch = drive(p, g, p.want ? yawOf(p.want) : undefined, V_MAX);
  if (p.want && pressed(s, world, g, p, p.want, events)) return; // ausgestiegen
  if (touch && p.want) p.touch = true;
  else delete p.touch;
  if (p.rock !== undefined && s.tick - p.rock > ROCK_GAP + ROCK_TICKS) delete p.rock;
  seat(s, world, p);
  swimPaddle(s, world, cellAt(p.x), cellAt(p.y), events); // Seekuh und Delfin trifft man auch vom Boot
  seeStep(s, world, p); // Seerosen, Klippe, Seekühe und Delfine aus der Nähe (#336 R3b)
  written(s, p);
}

/**
 * Der Pfeil drückt das Boot in Richtung `want`: Geht es dorthin nicht weiter und liegt dort Land, steigt das Kind aus
 * (true); sonst schaukelt es beim ersten Anliegen sacht
 */
function pressed(s: Heralded, world: World, g: Gebiet, p: Paddle, want: Dir, events: HeraldEvents): boolean {
  const [dx, dy] = DIRS[want];
  if (freeAhead(g, p.x, p.y, yawOf(want), 0.2) >= 0.05) return false;
  const land: Point = [cellAt(p.x + dx * (HALF + SHORE_PROBE)), cellAt(p.y + dy * (HALF + SHORE_PROBE))];
  if (ashoreAt(s, world, g, ...land)) {
    alight(s, g, p, land, want, events);
    return true;
  }
  if (!p.touch && (p.rock === undefined || s.tick - p.rock >= ROCK_GAP)) p.rock = s.tick; // sacht schaukeln
  return false;
}

/** So viele Takte ohne Fortschritt allein unterwegs, dann rechnet es den Weg von hier neu */
const STALL = 15;

/**
 * Allein zum Steg (`home` mit dem Kind, `back` leer): den Weg entlang, mit denselben Grenzen wie beim Lenken (an einer
 * scharfen Ecke langsam, erst drehen), am Ende gleichmäßig gebremst, nie über das Ziel hinaus; angekommen liegt es am
 * Steg, und das Kind steigt auf die Planken aus (die nächste freie). Kommt es nicht weiter, rechnet es den Weg neu
 */
function autopilot(s: Heralded, world: World, g: Gebiet, p: Paddle, events: HeraldEvents) {
  let path = p.path?.length ? p.path : [[g.home.x, g.home.y] as const];
  let i = Math.min(p.i ?? 0, path.length - 1);
  if ((p.stall ?? 0) >= STALL) [path, i, p.stall] = [autoPath(g, p.x, p.y), 0, 0];
  // auf den fernsten Punkt zu, den es geradeaus erreicht (das Boot fährt Bögen und weicht so etwas vom Weg ab)
  while (i < path.length - 1 && clear(g, [p.x, p.y], path[i + 1]!)) i++;
  const [tx, ty] = path[i]!;
  const near = Math.hypot(tx - p.x, ty - p.y);
  let rest = near;
  for (let k = i; k < path.length - 1; k++)
    rest += Math.hypot(path[k + 1]![0] - path[k]![0], path[k + 1]![1] - path[k]![1]);
  const last = i === path.length - 1;
  const speed = p.mode === 'home' ? HOME_SPEED : BACK_SPEED;
  const top = Math.min(speed, Math.sqrt(2 * BRAKE * rest) + 0.02, last ? near : Infinity);
  const before = rest;
  if (last && near < 0.3 && p.v < 0.03) {
    // die letzten Hundertstel: geradewegs hinein, so langsam wie zuletzt
    const d = Math.min(near, 0.03);
    if (near > 1e-9) [p.x, p.y] = [p.x + ((tx - p.x) * d) / near, p.y + ((ty - p.y) * d) / near];
    p.v = d;
  } else drive(p, g, Math.atan2(ty - p.y, tx - p.x), top);
  const left = Math.hypot(tx - p.x, ty - p.y) + (rest - near);
  p.stall = left < before - 0.005 ? 0 : (p.stall ?? 0) + 1;
  if (last && Math.hypot(tx - p.x, ty - p.y) < ARRIVE) {
    [p.x, p.y] = [g.home.x, g.home.y];
    p.v = 0;
    return arrived(s, g, p, events);
  }
  [p.path, p.i] = [path, i];
  if (p.rider) {
    seat(s, world, p);
    seeStep(s, world, p);
  }
  written(s, p);
}

/** Am Steg angekommen: mit dem Kind steigt es auf die nächste freie Planke aus, Blick zum Land; dann liegt es still */
function arrived(s: Heralded, g: Gebiet, p: Paddle, events: HeraldEvents) {
  const next: Paddle = { ...p, mode: 'dock' };
  delete next.path;
  delete next.i;
  delete next.stall;
  if (p.rider) {
    delete next.rider;
    delete next.near;
    delete s.perch;
    const spot = g.planks.find(([x, y]) => !s.animals.some((a) => !a.aloft && a.x === x && a.y === y)) ?? g.planks[0];
    if (spot) {
      [s.player.x, s.player.y] = spot;
      s.player.dir = dirTo(spot[0] - g.home.x, spot[1] - g.home.y);
      events.push(ev(spot[0], spot[1], 1));
    }
  }
  written(s, next);
}

/**
 * Glitzi führt zum Tretboot am Steg, bis es einmal gefahren ist (`tretRidden`); gerufen wird still (das Boot wippt nur
 * im Bild, kein Ton)
 */
export const TRET_SIGHT: Sight = {
  id: 'wasser:tretboot',
  cells: (world, s) => {
    const g = tretGebiet(world);
    const p = g && (paddleOf(s) ?? docked(g, s.tick));
    return g && p?.mode === 'dock' ? [[cellAt(g.home.x), cellAt(g.home.y)]] : [];
  },
  done: (s) => tretRidden(s.packs),
  call: (_, [x, y]) => ev(x, y, 2),
  color: '#3fb8b0',
};
