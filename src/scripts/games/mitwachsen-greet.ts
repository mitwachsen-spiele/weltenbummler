// Kleine Tricks beim ersten Treffen (Lava-Welt, #96 Aufgabe 3, Entwurf Teil C) – rein, ohne DOM: Haltung eines Tiers
// je Zeit seit dem ersten Treffen, je Art (`Species.greet`). Die Ansicht legt sie auf das gleitende Wesen (Versatz,
// Höhe, Hüpfer, Größe), in 2D und 3D gleich. Kurz (`GREET_MS`), weich, endet in der Ruhehaltung; bei reduzierter
// Bewegung keiner (dann bleibt nur der Ton). Nie auf das Kind zu: Nichts kommt ihm näher als `BOW` Felder (eine
// Handbreit Abstand), das Dampfpuffchen sinkt sanft, nie im Sturzflug. Seit #125 Aufgabe 5 mit den vier Lava-Wesen
// (Glutklecks, Dampfpuffchen, Bernsteinkäfer, Bimsschäfchen); Kuckuck, Flattern, Picken und Verbeugen gingen mit Panda,
// Glutküken, Kiwi und Dino. Jeder Trick beginnt und endet in der Haltung davor (Wasserschwein und Badeäffchen im
// warmen Becken: Sie steigen beim Treffen heraus und folgen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { Greet } from '../../data/games/mitwachsen-species';
import { DIRS, type Dir } from '../../lib/games/front';

/** So lange dauert ein Trick (ms) */
export const GREET_MS = 1800;
/** So weit kommt ein Trick höchstens auf die Figur zu (Felder; sie steht ein Feld weit weg) */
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
  // winkt und klatscht zweimal (zwei kleine Hüpfer)
  clap: (t) => ({ hop: (arc(t, 0.1, 0.3) + arc(t, 0.35, 0.55)) * 0.1 }),
  // der Glutklecks duckt sich flach wie ein Tropfen und hüpft hoch, als käme er aus der Glutpfütze, dann noch ein
  // kleiner Hopser
  plopp: (t) => ({ puff: 1 - 0.22 * arc(t, 0, 0.3), hop: arc(t, 0.3, 0.65) * 0.3 + arc(t, 0.7, 0.9) * 0.08 }),
  // das Dampfpuffchen steigt wie aus dem Dampfloch, wird dabei ein wenig größer, wiegt sich und sinkt sanft zurück
  drift: (t) => ({
    dz: arc(t, 0, 1) * 0.3,
    q: Math.sin(t * Math.PI * 4) * 0.05 * arc(t, 0.1, 0.9),
    puff: 1 + arc(t, 0, 1) * 0.12,
  }),
  // der Bernsteinkäfer klappt die Flügel auf (er wird breiter), hebt ein Stückchen ab und landet wieder
  wings: (t) => ({ puff: 1 + arc(t, 0, 0.8) * 0.1, dz: arc(t, 0.2, 0.8) * 0.15, q: Math.sin(t * Math.PI * 20) * 0.01 }),
  // das Bimsschäfchen hüpft zweimal, ganz leicht, und plustert die Wolle auf
  fluff: (t) => ({ hop: (arc(t, 0.05, 0.3) + arc(t, 0.35, 0.6)) * 0.14, puff: 1 + arc(t, 0.6, 1) * 0.12 }),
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
