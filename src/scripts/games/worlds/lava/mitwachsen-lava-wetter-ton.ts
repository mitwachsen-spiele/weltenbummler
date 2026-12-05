// Töne von Wetter und Licht der Lava-Welt (Aufgabe 9 des Plans docs/games/lavawelt.md, #96) – rein, ohne DOM: leise,
// C-Pentatonik, nur nah und an Erkundetem. „fuuuh“ je Geysir (eins, zwei, drei aufwärts C, E, G), wenn er in der
// Dampfzeit pustet oder angestoßen wird; „blobb“, wenn eine Blase im Glutsee platzt; „blubb, plopp“ im Blubberschlamm.
// Kein Takt (#122, „piept immer irgendwas in regelmäßigen abständen“): Von selbst klingt nur jede zweite bis vierte Runde
// (`voiced`, fest aus Runde und Stelle), Blasen und Schlamm dazu um bis zu 0,4 s versetzt (`lag`); das Bild bleibt.
// Der Kochtopfberg pustet still. Bei reduzierter Bewegung und „Kamera bewegen: aus“ (`still`) gibt es keine Blasen und
// keine Wolken im Takt, also auch nicht ihre Töne; der angestoßene Geysir klingt weiter (über `score`, er pustet auch
// dann sichtbar). Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Wetter und Licht)

import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { State } from '../../mitwachsen-state';
import { weatherLook } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { BUMP_DELAY, bubbleStage, fieldsOf, geyserPuff, inLava, lakeBeat, lakeBubbles } from './mitwachsen-lava-wetter';
import { MUD, mudBeat } from './mitwachsen-lava-wetter-look';

/** „fuuuh“ des Geysirs `n` (1 … 3): ein weicher, sinkender Hauch, die drei aufwärts C, E, G; beginnt nach `delay` s */
export const geyserScore = (n: number, delay = 0): Scored[] => {
  const f = [261.63, 329.63, 392][Math.min(2, Math.max(0, n - 1))]!;
  return [
    [f, 0.9, 'sine', 0.03, 0.75, delay],
    [f * 2, 0.5, 'triangle', 0.012, 0.8, delay + 0.05],
  ];
};

/**
 * Ton zum Ereignis `geysir`: angestoßen (`bumped`) erst nach `BUMP_DELAY`, zugleich mit der Wolke; Glitzis Ruf zu den
 * Steinen sofort
 */
export const geyserEventScore = (e: { n: number; bumped?: true }): Scored[] =>
  geyserScore(e.n, e.bumped ? BUMP_DELAY / 1000 : 0);
/** „blobb“ einer Blase im Glutsee: ein tiefer Ton der C-Pentatonik je Blase */
export const blobScore = (i: number): Scored[] => [[[196, 220, 261.63, 293.66][i % 4]!, 0.22, 'sine', 0.02, 1.4, 0]];
/** „blubb, plopp“ im Blubberschlamm */
export const MUD_SCORE: readonly Scored[] = [
  [174.61, 0.16, 'sine', 0.02, 1.3, 0],
  [349.23, 0.1, 'sine', 0.015, 1.6, 0.18],
];

/**
 * Klingt die Runde `round` an der Stelle `spot` von selbst? Je drei Runden genau eine, die erste oder die zweite, fest
 * aus Runde und Stelle, ohne `Math.random` (#122): So liegen 2 bis 4 Runden dazwischen, nie zwei hintereinander. Je
 * zwei Dreiergruppen nehmen verschiedene Runden (die eine die erste, die andere die zweite, welche, entscheidet der
 * Hash): So kommt derselbe Abstand nie zweimal hintereinander, auch nicht dreimal 3 Runden (ein Takt von 7,8 s)
 */
export const voiced = (round: number, spot: number) => {
  const group = Math.floor(round / 3);
  return ((round % 3) + 3) % 3 === (((hash(Math.floor(group / 2), spot, 122) + group) % 2) + 2) % 2;
};
/** Versatz (s) des Tons dieser Runde, bis 0,4 s: Auch die klingenden Runden kommen nicht genau im Takt */
export const lag = (round: number, spot: number) => (hash(round, spot, 123) % 400) / 1000;
/** Stellen für `voiced`: die Geysire als Gruppe (ihr C, E, G bleibt beisammen), der Schlamm; Blasen im See je Nummer */
export const SPOT = { geysers: 100, mud: 200 } as const;
const later = (tones: readonly Scored[], by: number): Scored[] =>
  tones.map(([f, len, wave, gain, slide, delay]): Scored => [f, len, wave, gain, slide, delay + by]);

/** So nah (Felder) muss die Figur sein, damit sie Geysire, Blasen im See und den Schlamm hört */
export const HEAR = { geyser: 12, lake: 8, mud: 6 } as const;

const near = (s: State, [x, y]: Point, d: number) => Math.max(Math.abs(x - s.player.x), Math.abs(y - s.player.y)) <= d;

/**
 * Töne von Wetter und Licht, je Bild gefragt (`View2D.ambient`, nicht im Menü, nicht im Schlaf): Pustet in der
 * Dampfzeit ein Geysir, sein „fuuuh“; platzt eine Blase im See oder im Schlamm, ihr „blobb“ bzw. „blubb, plopp“; nur nah
 * genug und an Erkundetem, je Wolke bzw. Blase einmal und nur in klingenden Runden (`voiced`). `still` (reduzierte Bewegung, „Kamera bewegen: aus“): still, denn
 * dann steigen weder Blasen noch Wolken im Takt
 */
export class WetterSound {
  private last = new Map<string, number>();

  private once(id: string, round: number): boolean {
    if (this.last.get(id) === round) return false;
    this.last.set(id, round);
    return true;
  }

  take(world: World, state: State, now: number, explored: (x: number, y: number) => boolean, still = false): Scored[] {
    if (still || !inLava(world, state)) return [];
    const out: Scored[] = [];
    const steam = weatherLook(world.seed, state.day, state.tick - state.dayStart, 'lava').steam ?? 0;
    if (steam > 0.2)
      fieldsOf(world, LAVA.geysers).forEach((p, k) => {
        const round = Math.floor((now - k * T.step) / T.geyser);
        if (geyserPuff(k, now) === null || !this.once(`g${k}`, round) || !voiced(round, SPOT.geysers)) return;
        if (near(state, p, HEAR.geyser) && explored(...p)) out.push(...geyserScore(k + 1));
      });
    lakeBubbles(world).forEach((p, i) => {
      const { period, shift } = lakeBeat(i);
      const { stage, round } = bubbleStage(now, period, shift);
      if (stage === 4 && this.once(`b${i}`, round) && voiced(round, i) && near(state, p, HEAR.lake) && explored(...p))
        out.push(...later(blobScore(i), lag(round, i)));
    });
    const mud = fieldsOf(world, MUD)[0];
    if (mud) {
      const { period, shift } = mudBeat(0);
      const { stage, round } = bubbleStage(now, period, shift);
      const heard = near(state, mud, HEAR.mud) && explored(...mud);
      if (stage === 4 && this.once('m', round) && voiced(round, SPOT.mud) && heard)
        out.push(...later(MUD_SCORE, lag(round, SPOT.mud)));
    }
    return out;
  }
}
