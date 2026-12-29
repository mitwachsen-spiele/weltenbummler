// Kamera drinnen Bild für Bild (#234 P6, aus mitwachsen-inside-3d.ts gelöst, #255 X5b) – rein, ohne Zeichner und ohne
// Three.js: über der Schulter geglättet (mitwachsen-inside-camera.ts), Drehen im Bild (`ShownTurn`), von oben fest über
// der Figur (`topView`, P8) und seit #255 X5b die gehobene Kamera, wenn ein Körper die Figur über eine Lücke trägt
// (`CamHint`, der Sprung im Wolkenschloss). Die Szene (mitwachsen-inside-3d.ts) ruft je Bild `InsideEye.frame`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Pyramiden-Ansicht (#234 P6)“, „Wolkenschloss: Tür und Zone 1
// (#255 X5b)“)

import type { Dir } from '../../lib/games/front';
import {
  CAM_REST,
  SHOULDER,
  boundsOf,
  follow,
  glideCam,
  liftedView,
  shoulderOf,
  standZ,
  type CamGlide,
  type CamHint,
  type InsidePose,
  type InsideView,
  type Shoulder,
} from './mitwachsen-inside-camera';
import type { LookGrid } from './mitwachsen-inside-look';
import { ShownTurn } from './mitwachsen-inside-steer';
import { STEP, turned } from './mitwachsen-inside-turn';

/**
 * Von oben drinnen (#234 P8; bei reduzierter Bewegung und „Kamera bewegen: aus“, der Rückfall „von oben“ aus P1): so hoch
 * über der Figur, etwa 65° steil: steiler als draußen von oben, damit eine Wand im Gang 2 Felder breit die Figur nicht
 * verdeckt, aber flach genug, dass Rücken und Gesicht zu sehen bleiben (nicht nur der Haarschopf, Spieltest P6); Blick
 * nach Norden, das Bild dreht nicht mit, die Pfeile gelten wie draußen
 */
export const INSIDE_TOP = { up: 9.5, south: 4.4, fov: 44 } as const;

/** Länger als so viele ms kein Bild, oder die Figur sprang weiter als ein Feld: Kamera und Blick sofort an Ort und Stelle */
export const GAP_MS = 400;
/** Kamera von oben über der Figur (`INSIDE_TOP`), Blick nach Norden auf sie */
export const topView = (pose: InsidePose): InsideView => {
  const [cx, cz] = [pose.x + 0.5, pose.y + 0.5];
  return {
    eye: [cx, pose.z + INSIDE_TOP.up, cz + INSIDE_TOP.south],
    look: [cx, pose.z + 0.4, cz],
    fov: INSIDE_TOP.fov,
  };
};

/**
 * Kamera drinnen Bild für Bild (rein, ohne Zeichner): Drehen im Bild (`ShownTurn`), über der Schulter geglättet, aber
 * auch dazwischen nie in einer Wand und nie zu steil (`boundsOf`), von oben (`kind` 'oben', P8) fest über der Figur
 * (`topView`), dort ohne Drehen im Bild. Sprang die Figur weiter als ein Feld oder kam länger kein Bild (`fresh`), steht
 * alles sofort an Ort und Stelle. Von oben läuft die Schulter-Kamera mit ihrem Ziel mit, so springt sie beim Wechsel
 * zurück („Kamera bewegen: an“) nicht von einem alten Ort her
 */
export class InsideEye {
  readonly turn = new ShownTurn();
  cam: Shoulder = { back: SHOULDER.back, up: SHOULDER.up };
  private aim: { key: string; cam: Shoulder } = { key: '', cam: { back: SHOULDER.back, up: SHOULDER.up } };
  private last = -Infinity;
  private at: { x: number; y: number } | null = null;
  /** #255 X5b: wie weit die Kamera gerade gehoben ist (der Sprung im Wolkenschloss) */
  glide: CamGlide = CAM_REST;

  /** Neues Gitter (eine neue Welt): das Ziel der Schulter-Kamera neu rechnen */
  regrid() {
    this.aim.key = '';
  }

  /**
   * Ein Bild: Lage der Figur `body`, ihre Richtung `dir`, Zeit `now` (ms); `hint` (#255 X5b, `RideBody.cam`): Ein Körper
   * trägt die Figur über eine Lücke, die Kamera rechnet von seinem Boden aus, hebt sich und zieht zurück (`glideCam`)
   */
  frame(
    cell: LookGrid['cell'],
    body: { x: number; y: number; z: number },
    dir: Dir,
    now: number,
    reduced: boolean,
    kind: 'schulter' | 'oben',
    hint?: CamHint,
  ): { pose: InsidePose; view: InsideView; fresh: boolean; dt: number } {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    const jumped = !this.at || Math.hypot(body.x - this.at.x, body.y - this.at.y) > 1.5;
    const fresh = jumped || now - this.last > GAP_MS;
    this.last = now;
    this.at = { x: body.x, y: body.y };
    const top = kind === 'oben';
    // von oben dreht das Bild nicht: die Figur schaut gleich in ihre Richtung
    const quarter = this.turn.at(dir, now, fresh || reduced || top);
    // vom Boden aus, auch im Sitzen; über einer Lücke vom geraden Weg aus (`hint`), nicht vom Bogen
    const pose = { x: body.x, y: body.y, z: hint && !top ? hint.floor : standZ(cell, body), quarter };
    const key = `${pose.x},${pose.y},${pose.z},${pose.quarter}`;
    if (key !== this.aim.key) this.aim = { key, cam: shoulderOf(cell, pose) };
    const aim = this.aim.cam;
    this.cam = fresh || top ? aim : follow(this.cam, aim, dt, boundsOf(cell, pose));
    this.glide = glideCam(this.glide, top ? undefined : hint, now, reduced || fresh);
    const view = top ? topView(pose) : liftedView(cell, pose, this.cam, this.glide);
    return { pose, view, fresh, dt };
  }
}

/** So nah (Felder) muss der Körper am Feld der Regeln sein, dann gilt er als angekommen */
export const ARRIVED = 0.01;

/**
 * „Ecke mitnehmen“ im Bild (#336 R1): Die Regeln gehen den Schritt und drehen in einem Zug (`cornered` im Kern). Das Bild
 * zeigt erst das Gleiten, dann die Drehung: Ging die Figur genau ein Feld in ihre bisherige Blickrichtung und schaut
 * zugleich eine Viertel weiter, bleibt der Blick im Bild beim alten, bis der Körper auf dem neuen Feld angekommen ist;
 * erst dann dreht `ShownTurn` wie bei jeder Drehung (nie schneller als `MAX_TURN_DEG`). Geht die Figur dabei schon weiter
 * oder springt, gilt sofort die Richtung der Regeln
 */
export class CornerHold {
  private last: { x: number; y: number; dir: Dir } | null = null;
  private hold: { x: number; y: number; dir: Dir } | null = null;

  /** Die Richtung fürs Bild: die der Regeln (`rules`), solange eine Ecke gleitet die alte; `body` der Körper im Bild */
  dir(rules: { x: number; y: number; dir: Dir }, body: { x: number; y: number }): Dir {
    const was = this.last;
    this.last = { x: rules.x, y: rules.y, dir: rules.dir };
    if (
      was &&
      rules.x === was.x + STEP[was.dir][0] &&
      rules.y === was.y + STEP[was.dir][1] &&
      (rules.dir === turned(was.dir, 1) || rules.dir === turned(was.dir, -1))
    )
      this.hold = { x: rules.x, y: rules.y, dir: was.dir };
    const h = this.hold;
    if (h && (h.x !== rules.x || h.y !== rules.y || Math.hypot(body.x - h.x, body.y - h.y) < ARRIVED)) this.hold = null;
    return this.hold ? this.hold.dir : rules.dir;
  }

  /** Gleitet gerade eine Ecke (dann nimmt der Pfeil keine neue Drehung an, wie während einer Drehung)? */
  get holding(): boolean {
    return this.hold !== null;
  }

  /** Von vorn (neue Welt, Schlaf, von oben): keine Ecke offen */
  reset() {
    this.last = this.hold = null;
  }
}
