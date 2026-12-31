// Drehrichtung der Räder, Schaufeln und Pedale aller Fahrzeuge (#353): Fährt ein Fahrzeug vorwärts, dreht ein Rad wie
// beim Rollen oder Paddeln, oben nach vorn, unten nach hinten. Geprüft aus der Geometrie der Modelle: Der unterste Punkt
// der Schaufeln rückt mit wachsendem Weg (oder wachsender Zeit, solange das Fahrzeug fährt) nach hinten, der oberste nach
// vorn. Bewegte Räder haben nur das Muschelboot (vier Schaufelräder, Stellung nach dem Weg, `turnAt`) und das Tretboot
// (ein Schaufelrad hinten, Stellung nach der Zeit, `tretWheelAt`). Alle anderen Räder stehen im Modell still und haben
// keine Stellung, also auch keine falsche Richtung (Stand 31.12.2026, aus den Modellen gesucht): Zug, Dattelbahn, Funkel
// (runde Räder mit Nabe), Sandsegler (Ballonräder), Traktor und Anhänger, Blattwägelchen (Pilzstiel-Scheiben), die
// Rollen der Gondel und des Seilzugs; das Topfboot, das Glasbodenboot und die Schneeraupe (Ketten mit festen Rollen) haben
// keine Räder, die sich drehen. Kommt ein bewegtes Rad dazu, gehört es hierher.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot und Tretboot)

import { describe, expect, it } from 'vitest';
import type { Part } from '../../lib/games/front';
import {
  MUSCHELBOOT_COLORS,
  WHEEL_STEPS,
  muschelbootParts,
} from '../../data/games/worlds/wasser/mitwachsen-muschelboot-model';
import { TRET_COLORS, TRET_WHEEL_STEPS, tretParts } from '../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import { PADDLE_STEP, turnAt } from './worlds/wasser/mitwachsen-muschelboot-look';
import { WHEEL_MS, tretWheelAt } from './worlds/wasser/mitwachsen-tretboot-look';

type Pt = readonly [f: number, z: number];

/** Mitte eines Quaders in (vorn, oben) */
const mid = (p: Part): Pt => [p[0] + p[3] / 2, p[2] + p[5] / 2];

/** Der unterste und der oberste Punkt einer Liste */
const lowest = (pts: readonly Pt[]) => pts.reduce((a, b) => (b[1] < a[1] ? b : a));
const highest = (pts: readonly Pt[]) => pts.reduce((a, b) => (b[1] > a[1] ? b : a));

/** Der Punkt aus `pts`, der `p` am nächsten liegt (dieselbe Schaufel eine Stellung weiter) */
const nearest = (pts: readonly Pt[], p: Pt) =>
  pts.reduce((a, b) => (Math.hypot(b[0] - p[0], b[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? b : a));

/** Spitzen der Schaufeln des Muschelboots am Rad vorn rechts in Stellung `turn`: die äußersten Holzstücke */
function muschelTips(turn: number): Pt[] {
  const blocks = muschelbootParts({ turn })
    .filter((p) => p[6] === MUSCHELBOOT_COLORS.paddle[0] && p[3] === 0.06 && p[5] === 0.06)
    .filter((p) => mid(p)[0] > 0 && p[1] > 0)
    .map(mid);
  const [cf, cz] = [0, 1].map((k) => blocks.reduce((s, b) => s + b[k]!, 0) / blocks.length) as [number, number];
  const far = Math.max(...blocks.map(([f, z]) => Math.hypot(f - cf, z - cz)));
  return blocks.filter(([f, z]) => Math.hypot(f - cf, z - cz) > far * 0.9);
}

/** Mitten der vier Schaufeln des Tretboots in Stellung `wheel`, in fester Reihenfolge (die erste ist die türkise) */
const tretBlades = (wheel: number): Pt[] =>
  tretParts({ wheel })
    .filter((p) => p[3] === 0.1 && p[4] === 0.28 && p[5] === 0.1)
    .filter((p) => p[6] === TRET_COLORS.paddle[0] || p[6] === TRET_COLORS.wheel[0])
    .map(mid);

describe('Räder drehen vorwärts: oben nach vorn, unten nach hinten (#353)', () => {
  it('Muschelboot: Mit wachsendem Weg rückt die unterste Schaufel nach hinten, die oberste nach vorn, auch über das Ende der Stellungen', () => {
    expect(muschelTips(0)).toHaveLength(6);
    const wrong: string[] = [];
    // sechs Stellungen weiter (zweimal herum durch alle `WHEEL_STEPS`), je eine `PADDLE_STEP` Weg
    for (let i = 0; i < 2 * WHEEL_STEPS; i++) {
      const [a, b] = [turnAt(i * PADDLE_STEP + 0.01), turnAt((i + 1) * PADDLE_STEP + 0.01)];
      if (b === a) wrong.push(`steht ${a}`);
      const [now, next] = [muschelTips(a), muschelTips(b)];
      const low = lowest(now);
      const top = highest(now);
      if (!(nearest(next, low)[0] < low[0] - 0.01)) wrong.push(`unten ${a}→${b}`);
      if (!(nearest(next, top)[0] > top[0] + 0.01)) wrong.push(`oben ${a}→${b}`);
    }
    expect(wrong).toEqual([]);
  });

  it('Tretboot: Mit der Zeit rückt die unterste Schaufel nach hinten, die oberste nach vorn; die türkise läuft einmal ganz herum', () => {
    expect(tretBlades(0)).toHaveLength(4);
    const wrong: string[] = [];
    const seen = new Set<number>();
    for (let i = 0; i < 2 * TRET_WHEEL_STEPS; i++) {
      const [a, b] = [tretWheelAt(i * WHEEL_MS + 1), tretWheelAt((i + 1) * WHEEL_MS + 1)];
      if (b !== (a + 1) % TRET_WHEEL_STEPS) wrong.push(`springt ${a}→${b}`);
      const [now, next] = [tretBlades(a), tretBlades(b)];
      const lo = now.indexOf(lowest(now));
      const hi = now.indexOf(highest(now));
      if (!(next[lo]![0] < now[lo]![0] - 0.01)) wrong.push(`unten ${a}→${b}`);
      if (!(next[hi]![0] > now[hi]![0] + 0.01)) wrong.push(`oben ${a}→${b}`);
      // die türkise Schaufel: Winkel um die Mitte des Rads, im Uhrzeigersinn von oben
      const [cf, cz] = [0, 1].map((k) => now.reduce((sum, p) => sum + p[k]!, 0) / now.length) as [number, number];
      const [f, z] = now[0]!;
      seen.add(Math.round(((Math.atan2(f - cf, z - cz) * 180) / Math.PI + 360) % 360));
    }
    expect(wrong).toEqual([]);
    expect([...seen].sort((x, y) => x - y)).toEqual([0, 45, 90, 135, 180, 225, 270, 315]);
  });
});
