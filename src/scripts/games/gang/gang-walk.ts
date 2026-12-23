// Test-Gang der Pyramide (#234 P0) – Gehen und Drehen, rein, ohne DOM und ohne Timer, damit testbar.
// Die Regeln bleiben Felder mit vier Richtungen: Die Figur steht immer auf einem Feld und schaut in eine der vier
// Richtungen, nie dazwischen. Nur das Bild gleitet: Ein Schritt gleitet mit dem Tempo des Spiels (`STEP_MS`, wie draußen
// etwas schneller als der Takt, also weich und ohne Wackeln), eine Drehung läuft sanft an und aus. Es gibt kein freies
// Umschauen: Gedreht wird nur in Vierteln (links, rechts) oder halb (umdrehen), nie schneller als `MAX_TURN_DEG` je Sekunde.
// „Vor“ geht einen Schritt; gehalten läuft die Figur nach der Wartezeit des Spiels (`HOLD_MS`) im Takt weiter. Ein Tipp
// während einer Bewegung wird gemerkt (nur einer), Drehen beginnt erst, wenn die Figur auf ihrem Feld steht.
// Von oben (`absolute`) gelten die Pfeile wie draußen: Die Figur dreht sich zur Richtung und geht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import type { Dir } from '../../../lib/games/front';
import { HOLD_MS, STEP_MS } from '../input-pace';
import { CLOCK, STEP, canStep, cellAt, floorAt, type GangPlan } from './gang-plan';

/** Was die Pfeile drinnen bedeuten: vor, Viertel nach links, Viertel nach rechts, umdrehen; von oben eine Richtung */
export type GangCmd = 'vor' | 'links' | 'rechts' | 'um' | Dir;

/** Dauer einer Vierteldrehung und einer halben Drehung (ms) */
export const QUARTER_MS = 550;
export const HALF_MS = 1050;
/** Anteil der Drehzeit, in dem sie anläuft (und ebenso lange ausläuft) */
export const QUARTER_RAMP = 0.18;
export const HALF_RAMP = 0.12;
/** Von oben: Die Figur wendet sich nur kurz zur neuen Richtung, die Kamera dreht nicht mit */
export const FACE_MS = 150;
/** Nie schneller drehen als so viele Grad je Sekunde (Entwurf „Schutz vor Übelkeit“) */
export const MAX_TURN_DEG = 200;
/** Felder je Sekunde beim Gleiten: wie draußen etwas schneller als der Takt (`SPEED` in larmic-mitwachsen.ts) */
export const GLIDE = (1000 / STEP_MS) * 1.1;

/**
 * Fortschritt 0 … 1 einer Drehung zur Zeit `t` (0 … 1): Tempo steigt in `ramp` gleichmäßig an, bleibt, fällt in `ramp`
 * wieder ab (Trapez). So ist das größte Tempo `1 / (1 − ramp)` mal das mittlere, und keine Stelle springt
 */
export function turnProgress(t: number, ramp: number): number {
  const u = Math.max(0, Math.min(1, t));
  const peak = 1 / (1 - ramp);
  if (u < ramp) return (peak * u * u) / (2 * ramp);
  if (u > 1 - ramp) return 1 - (peak * (1 - u) * (1 - u)) / (2 * ramp);
  return peak * (u - ramp / 2);
}

/** Größtes Drehtempo (Grad je Sekunde) einer Drehung um `deg` Grad in `ms` mit Anlauf `ramp` */
export const peakTurnSpeed = (deg: number, ms: number, ramp: number) => (deg / (ms / 1000)) * (1 / (1 - ramp));

/** Was das Bild von der Figur braucht: Lage in Feldern (Mitte ganzzahlig), Höhe, Blick in Vierteln (0 = Norden) */
export type GangPose = {
  x: number;
  y: number;
  z: number;
  /** Blickrichtung in Vierteldrehungen im Uhrzeigersinn ab Norden; in Ruhe ganzzahlig */
  quarter: number;
  /** Wohin die Figur selbst schaut (von oben dreht sie sich, die Kamera nicht); sonst wie `quarter` */
  facing: number;
  moving: boolean;
  turning: boolean;
};

type Turn = { from: number; to: number; t0: number; ms: number; ramp: number };

/**
 * Was ein Druck bewirkt hat: `started` (die Figur geht oder dreht jetzt), `queued` (gemerkt, die Figur ist noch
 * unterwegs) oder `refused` (nichts: „vor“ gegen eine Wand). Nur `started` misst die Verzögerung der Eingabe (`tap`)
 */
export type Press = 'started' | 'queued' | 'refused';

export class GangWalker {
  /** Feld, auf dem die Figur steht (Regeln) */
  x: number;
  y: number;
  /** Blick in Vierteln (ganzzahlig, wächst mit jeder Rechtsdrehung; Richtung `CLOCK[mod 4]`) */
  quarter: number;
  /** Bild: gleitende Lage und Drehung */
  private bx: number;
  private by: number;
  private turn: Turn | null = null;
  private shown: number; // gezeigte Drehung in Vierteln
  private pending: GangCmd | null = null;
  private held: GangCmd | null = null;
  private since = -Infinity;
  private lastStep = -Infinity;
  /** Im Gang selbst mitdrehen (nur im Test als Schalter, aus): Geht es nur nach einer Seite weiter, dreht die Figur */
  autoTurn = false;
  /** Von oben: Pfeile wie draußen, die Kamera dreht nicht */
  absolute = false;
  /** Schritte und Drehungen seit dem Start (für Messung und Tests) */
  steps = 0;
  turns = 0;

  constructor(private readonly plan: GangPlan) {
    this.x = this.bx = plan.start.x;
    this.y = this.by = plan.start.y;
    this.quarter = this.shown = CLOCK.indexOf(plan.start.dir);
  }

  /** Richtung, in die die Figur schaut */
  get dir(): Dir {
    return CLOCK[((this.quarter % 4) + 4) % 4]!;
  }

  /** Pfeil gedrückt: sofort, wenn die Figur frei ist, sonst gemerkt (nur einer) */
  press(cmd: GangCmd, now: number): Press {
    this.held = cmd;
    this.since = now;
    const done = this.act(cmd, now);
    if (done === null) this.pending = cmd;
    return done === null ? 'queued' : done ? 'started' : 'refused';
  }

  /** Pfeil losgelassen */
  release(cmd: GangCmd) {
    if (this.held === cmd) this.held = null;
  }

  /** Alles vergessen (Fokus weg, Ansicht gewechselt): Die Figur bleibt stehen, bis neu gedrückt wird */
  clear() {
    this.held = null;
    this.pending = null;
  }

  /** Ist die Figur frei für den nächsten Schritt oder eine Drehung? */
  private ready(now: number, turning: boolean): boolean {
    if (this.turn) return false;
    if (turning) return Math.hypot(this.bx - this.x, this.by - this.y) < 1e-3; // Drehen nur auf dem Feld
    return now - this.lastStep >= STEP_MS;
  }

  /** Befehl ausführen, wenn die Figur frei ist: true bewegt, false nichts zu tun (Wand), null noch nicht (wird gemerkt) */
  private act(cmd: GangCmd, now: number): boolean | null {
    const turning = cmd === 'links' || cmd === 'rechts' || cmd === 'um';
    if (!this.ready(now, turning)) return null;
    if (cmd === 'links') this.startTurn(-1, now);
    else if (cmd === 'rechts') this.startTurn(1, now);
    else if (cmd === 'um') this.startTurn(2, now);
    else if (cmd === 'vor') return this.step(now);
    else return this.go(cmd, now);
    return true;
  }

  private startTurn(by: number, now: number) {
    const [ms, ramp] = Math.abs(by) === 2 ? [HALF_MS, HALF_RAMP] : [QUARTER_MS, QUARTER_RAMP];
    this.turn = { from: this.quarter, to: this.quarter + by, t0: now, ms, ramp };
    this.quarter += by;
    this.turns++;
  }

  /** Ein Feld vor; false: vorn ist Wand, nichts passiert */
  private step(now: number): boolean {
    if (!canStep(this.plan, this.x, this.y, this.dir)) return false;
    const [dx, dy] = STEP[this.dir];
    this.x += dx;
    this.y += dy;
    this.lastStep = now;
    this.steps++;
    return true;
  }

  /** Von oben: zur Richtung wenden (kurz, nur die Figur) und gehen; false: weder gewendet noch gegangen */
  private go(d: Dir, now: number): boolean {
    const want = CLOCK.indexOf(d);
    const by = (((want - this.quarter) % 4) + 4) % 4;
    if (by) {
      const delta = by === 3 ? -1 : by;
      this.turn = { from: this.quarter, to: this.quarter + delta, t0: now, ms: FACE_MS, ramp: 0.5 };
      this.quarter += delta;
    }
    return this.step(now) || by !== 0;
  }

  /** Im Gang mitdrehen: vorn Wand, genau eine Seite offen (nicht beide, nicht zurück) */
  private autoDir(): number {
    if (canStep(this.plan, this.x, this.y, this.dir)) return 0;
    const side = (by: number) => canStep(this.plan, this.x, this.y, CLOCK[(((this.quarter + by) % 4) + 4) % 4]!);
    const [l, r] = [side(-1), side(1)];
    return l === r ? 0 : l ? -1 : 1;
  }

  /** In jedem Bild: gemerkten Tipp oder gehaltenen Pfeil ausführen, Bild gleiten lassen; liefert die Lage im Bild */
  frame(now: number, dt: number): GangPose {
    const wasTurning = !!this.turn;
    if (this.turn && now - this.turn.t0 >= this.turn.ms) this.turn = null;
    const glide = GLIDE * Math.max(0, Math.min(0.05, dt));
    const [ex, ey] = [this.x - this.bx, this.y - this.by];
    const dist = Math.hypot(ex, ey);
    if (dist <= glide) [this.bx, this.by] = [this.x, this.y];
    else [this.bx, this.by] = [this.bx + (ex / dist) * glide, this.by + (ey / dist) * glide];
    const arrived = dist > 0 && this.bx === this.x && this.by === this.y;
    if (this.pending && this.act(this.pending, now) !== null) this.pending = null;
    else if (this.held && !this.pending && now - this.since >= HOLD_MS && this.repeats(this.held)) {
      this.act(this.held, now);
    }
    // nach einem Schritt vor eine Wand: im Gang mitdrehen (nur mit Schalter, nicht von oben, nicht gegen einen Tipp)
    if (arrived && this.autoTurn && !this.absolute && !this.turn && !this.pending) {
      const by = this.autoDir();
      if (by) this.startTurn(by, now);
    }
    return this.pose(now, wasTurning);
  }

  /** Gehalten wiederholt nur „vor“ (und von oben die Richtung); Drehen braucht jedes Mal einen neuen Druck */
  private repeats(cmd: GangCmd): boolean {
    return cmd === 'vor' || (this.absolute && cmd !== 'links' && cmd !== 'rechts' && cmd !== 'um');
  }

  private pose(now: number, wasTurning: boolean): GangPose {
    const t = this.turn;
    this.shown = t ? t.from + (t.to - t.from) * turnProgress((now - t.t0) / t.ms, t.ramp) : this.quarter;
    const moving = this.bx !== this.x || this.by !== this.y;
    const facing = this.shown;
    const quarter = this.absolute ? 0 : this.shown;
    return {
      x: this.bx,
      y: this.by,
      z: floorAt(this.plan, this.bx, this.by),
      quarter,
      facing,
      moving,
      turning: !!t || wasTurning,
    };
  }

  /** Steht die Figur auf einer Rampe? (für Tests und die Anzeige) */
  get onRamp(): boolean {
    return cellAt(this.plan, this.x, this.y).ramp !== null;
  }
}

/**
 * Probelauf für die Messung („Alle messen“): vor, wo es geht, sonst eine Vierteldrehung nach rechts, sonst nach links,
 * sonst umdrehen. So läuft die Figur ohne Hand durch den Gang, und jede Einstellung wird beim Gehen und Drehen gemessen
 */
export function pilot(plan: GangPlan, x: number, y: number, quarter: number): GangCmd {
  const d = (by: number) => CLOCK[(((quarter + by) % 4) + 4) % 4]!;
  if (canStep(plan, x, y, d(0))) return 'vor';
  if (canStep(plan, x, y, d(1))) return 'rechts';
  if (canStep(plan, x, y, d(-1))) return 'links';
  return 'um';
}

/**
 * Ein Druck mit Messung: Nur wenn er die Figur jetzt bewegt (`started`) und Figur und Kamera vorher standen (`still`),
 * zählt er für die Verzögerung der Eingabe (`at`: Zeitstempel des Ereignisses). Ein Druck gegen die Wand oder ein
 * gemerkter zählt nicht, sonst würde der nächste echte Schritt Sekunden später als Verzögerung gemessen
 */
export function tap(
  walker: GangWalker,
  meter: { input(at: number): void },
  cmd: GangCmd,
  at: number,
  now: number,
  still: boolean,
): Press {
  const done = walker.press(cmd, now);
  if (done === 'started' && still) meter.input(at);
  return done;
}
