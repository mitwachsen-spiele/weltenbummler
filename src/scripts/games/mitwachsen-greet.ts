// Kleine Tricks beim ersten Treffen (Lava-Welt, #96 Aufgabe 3, Entwurf Teil C) – rein, ohne DOM: Haltung eines Tiers
// je Zeit seit dem ersten Treffen, je Art (`Species.greet`). Die Ansicht legt sie auf das gleitende Wesen (Versatz,
// Höhe, Hüpfer, Größe), in 2D und 3D gleich. Kurz (`GREET_MS`), weich, endet in der Ruhehaltung; bei reduzierter
// Bewegung keiner (dann bleibt nur der Ton). Nie auf das Kind zu: Der Dino beugt sich höchstens `BOW` Felder vor
// (eine Handbreit Abstand), das Küken sinkt sanft und landet vor dem Kind, nie im Sturzflug. Die Ruhehaltungen vor
// dem Treffen (im Becken, im Baum, als Kugel) gibt es nicht: Jeder Trick beginnt und endet im Stehen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { Greet } from '../../data/games/mitwachsen-species';
import { DIRS, type Dir } from '../../lib/games/front';

/** So lange dauert ein Trick (ms) */
export const GREET_MS = 1800;
/** So weit beugt sich der Dino höchstens zur Figur (Felder; sie steht ein Feld weit weg) */
export const BOW = 0.3;
/** Haltung obenauf: Versatz zur Figur hin bzw. quer (`dx`, `dy`), Höhe (`dz`), Hüpfer, Größe (`puff`, 1: wie immer) */
export type GreetPose = { dx: number; dy: number; dz: number; hop: number; puff: number };
/** Ruhehaltung: kein Trick */
export const STILL: GreetPose = { dx: 0, dy: 0, dz: 0, hop: 0, puff: 1 };

/** ein Bogen 0 → 1 → 0 zwischen `a` und `b` */
const arc = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

/**
 * Haltung je Trick zur Zeit t (0 … 1); `f`: Richtung zur Figur, `q`: quer dazu. Jeder beginnt und endet in der
 * Ruhehaltung, damit nichts springt
 */
const POSES: Record<Greet, (t: number) => { f?: number; q?: number; dz?: number; hop?: number; puff?: number }> = {
  // steigt aus dem warmen Becken (ein Schritt hinauf) und schüttelt sich (quer, schnell, klingt ab)
  shake: (t) => ({ hop: arc(t, 0, 0.25) * 0.08, q: Math.sin(t * Math.PI * 14) * 0.05 * arc(t, 0.25, 0.9) }),
  // rollt sich zur Steinkugel (klein, rund), rollt sich wieder auf und lacht (ein Hüpfer)
  unroll: (t) => ({ puff: 1 - 0.28 * arc(t, 0, 0.5), hop: arc(t, 0.5, 0.8) * 0.14 }),
  // das Haus leuchtet einmal hell (die Ansicht glitzert dazu), die Schnecke plustert sich ein wenig
  glow: (t) => ({ puff: 1 + arc(t, 0, 1) * 0.08 }),
  // duckt sich (Pfoten vors Gesicht) und taucht wieder auf: Kuckuck
  peek: (t) => ({ dz: -arc(t, 0.1, 0.5) * 0.08, puff: 1 - arc(t, 0.1, 0.5) * 0.12, hop: arc(t, 0.5, 0.75) * 0.16 }),
  // flattert auf und sinkt sanft vor dem Kind herunter, dann plustert es sich auf
  flutter: (t) => ({
    dz: arc(t, 0, 0.6) * 0.35,
    hop: Math.abs(Math.sin(t * Math.PI * 10)) * 0.03 * arc(t, 0, 0.6),
    puff: 1 + arc(t, 0.6, 1) * 0.15,
  }),
  // winkt und klatscht zweimal (zwei kleine Hüpfer)
  clap: (t) => ({ hop: (arc(t, 0.1, 0.3) + arc(t, 0.35, 0.55)) * 0.1 }),
  // steckt den Schnabel in den Boden (vorgebeugt), hebt den Kopf und ruft
  peck: (t) => ({ f: arc(t, 0, 0.4) * 0.12, dz: -arc(t, 0, 0.4) * 0.06, hop: arc(t, 0.5, 0.7) * 0.08 }),
  // beugt den Hals bis kurz vor die Figur, singt und richtet sich wieder auf
  bow: (t) => ({ f: BOW * arc(t, 0, 1), dz: -0.05 * arc(t, 0, 1) }),
};

/**
 * Haltung eines Tiers `ms` nach seinem ersten Treffen: null ohne Trick, außerhalb der Zeit oder bei reduzierter
 * Bewegung. `dir`: wohin es schaut (beim Treffen zur Figur)
 */
export function greetPose(greet: Greet | undefined, ms: number, dir: Dir, reduced: boolean): GreetPose | null {
  if (!greet || reduced || !(ms >= 0 && ms < GREET_MS)) return null;
  const p = POSES[greet](ms / GREET_MS);
  const [fx, fy] = DIRS[dir];
  const [f, q] = [p.f ?? 0, p.q ?? 0];
  return { dx: fx * f - fy * q, dy: fy * f + fx * q, dz: p.dz ?? 0, hop: p.hop ?? 0, puff: p.puff ?? 1 };
}
