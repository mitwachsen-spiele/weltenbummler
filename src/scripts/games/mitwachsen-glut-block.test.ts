// Block-Lava (#125, Aufgabe 1): Kacheln 8 × 8, Bildwechsel alle 1 bis 1,5 s und nie alle zugleich, Ringe, Atmen,
// Glut-Nacht, seit #137 Aufgabe 3 Feuerfarben (außen Rot, im Herz Gelbweiß); bei reduzierter Bewegung steht alles.
import { describe, expect, it } from 'vitest';
import {
  BREATH_LEVELS,
  BREATH_MS,
  COOL_STEPS,
  FRAME_MS,
  GLUT_DAY,
  GLUT_FRAMES,
  GLUT_NIGHT,
  GLUT_RINGS,
  GLUT_SLOTS,
  breathOf,
  coolStep,
  frameOf,
  glutPixels,
  ringColors,
  ringOf,
  slotOf,
} from './mitwachsen-glut-block';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/** Rot: viel Rot und Grün unter der Hälfte davon (Honig-Orange #f7942c ist es nicht, Rost #b8380a schon) */
const reddish = ([r, g]: readonly number[]) => r! > 150 && g! < 0.5 * r!;
/** Feuer: warm (Rot ≥ Grün ≥ Blau, also nie Rosa oder Lila) und hell genug (Rot über 190, nie Schwarz) */
const fiery = ([r, g, b]: readonly number[]) => r! > 190 && r! >= g! && g! >= b!;

/** Welt aus einer Karte: `#` ist Lava, alles andere Boden */
function worldOf(rows: readonly string[]) {
  return {
    cell: (x: number, y: number) => ({ ground: rows[y]?.[x] === '#' ? ('lava' as const) : ('basalt' as const) }),
  };
}

describe('Block-Lava', () => {
  it('jedes Bild ist ein Raster aus 8 × 8 Bildpunkten mit Grund, dunklen und hellen Flecken', () => {
    expect(GLUT_FRAMES).toHaveLength(4);
    for (const f of GLUT_FRAMES) {
      expect(f).toHaveLength(8);
      for (const row of f) expect(row).toMatch(/^[.de]{8}$/);
    }
    expect(new Set(GLUT_FRAMES.map((f) => f.join('|'))).size).toBe(4); // vier verschiedene Bilder
    // eine eckige Blase aus 2 × 2 hellen Bildpunkten wächst in einem Bild und ist im nächsten weg
    const bubble = (f: readonly string[]) => f.some((row, j) => row.includes('ee') && f[j + 1]?.includes('ee'));
    expect(GLUT_FRAMES.filter(bubble)).toHaveLength(1);
  });

  it('jeder Takt wechselt sein Bild alle 1 bis 1,5 s, die Takte nie alle zugleich', () => {
    const changes = new Map<number, number>(); // Zeitpunkt → wie viele Takte da wechseln
    for (let s = 0; s < GLUT_SLOTS; s++) {
      let last = frameOf(s, 0, false);
      let since = 0;
      const gaps: number[] = [];
      for (let t = 1; t <= 60_000; t++) {
        const f = frameOf(s, t, false);
        if (f === last) continue;
        expect(f).toBe((last + 1) % GLUT_FRAMES.length); // ein Bild weiter, nie ein Sprung
        if (since) gaps.push(t - since);
        since = t;
        last = f;
        changes.set(t, (changes.get(t) ?? 0) + 1);
      }
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(FRAME_MS[0]);
      expect(Math.max(...gaps)).toBeLessThanOrEqual(FRAME_MS[1]);
    }
    expect(Math.max(...changes.values())).toBeLessThanOrEqual(3); // nie alle zugleich, höchstens drei Takte
  });

  it('die Felder verteilen sich auf alle Takte; bei reduzierter Bewegung steht jedes Bild', () => {
    const slots = new Set<number>();
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) slots.add(slotOf(x, y));
    expect(slots.size).toBe(GLUT_SLOTS);
    for (let s = 0; s < GLUT_SLOTS; s++) {
      const still = frameOf(s, 0, true);
      for (const t of [500, 1700, 9000, 123_456]) expect(frameOf(s, t, true)).toBe(still);
    }
    for (let r = 0; r < GLUT_RINGS; r++) for (const t of [0, 1000, 5000, 11_000]) expect(breathOf(r, t, true)).toBe(0);
  });

  it('der See atmet langsam vom Herz nach außen: jeder Ring einmal je Atemzug heller, weich in kleinen Stufen', () => {
    const on = (r: number) => {
      const at: number[] = [];
      for (let t = 0; t < BREATH_MS; t += 50) if (breathOf(r, t, false)) at.push(t);
      return at;
    };
    const [outer, middle, heart] = [on(0), on(1), on(2)];
    for (const a of [outer, middle, heart]) {
      expect(a.length * 50).toBeGreaterThanOrEqual(2000); // heller für zwei bis drei Sekunden …
      expect(a.length * 50).toBeLessThanOrEqual(3000); // … und dann lange ruhig
    }
    // kein Blinken: von Bild zu Bild (60 je Sekunde) höchstens eine Stufe, jede Stufe gut 0,4 s lang, alle Stufen genutzt
    for (let r = 0; r < GLUT_RINGS; r++) {
      const seen = new Set<number>();
      let [last, since] = [breathOf(r, 0, false), 0];
      const runs: number[] = [];
      for (let t = 0; t < 2 * BREATH_MS; t += 1000 / 60) {
        const b = breathOf(r, t, false);
        seen.add(b);
        expect(Math.abs(b - last)).toBeLessThanOrEqual(1);
        if (b !== last) {
          if (since > 0) runs.push(t - since);
          since = t;
        }
        last = b;
      }
      expect([...seen].sort()).toEqual(Array.from({ length: BREATH_LEVELS + 1 }, (_, i) => i));
      expect(Math.min(...runs)).toBeGreaterThanOrEqual(400);
    }
    expect(heart[0]!).toBeLessThan(middle[0]!); // erst das Herz, …
    expect(middle[0]!).toBeLessThan(outer[0]!); // … dann nach außen
    expect(BREATH_MS).toBeGreaterThanOrEqual(10_000); // sehr langsam
  });

  it('Ringe nach dem Abstand zum Ufer: außen tiefes Orange, dann Honig, in der Mitte das Herz in Vanille', () => {
    const w = worldOf(['.........', '.#######.', '.#######.', '.#######.', '.#######.', '.#######.', '.........']);
    expect([1, 2, 3, 4].map((x) => ringOf(w, x, 3))).toEqual([0, 1, 2, 2]);
    expect(ringOf(w, 1, 1)).toBe(0);
    expect(ringOf(w, 2, 2)).toBe(1); // schräg zählt mit
    // ein schmaler Fluss hat nur den äußeren Ring
    const river = worldOf(['....', '.##.', '.##.', '....']);
    expect([ringOf(river, 1, 1), ringOf(river, 2, 2)]).toEqual([0, 0]);
    // gemerkt je Welt: eine neue Welt rechnet neu (hier liegt (1, 1) mitten in Lava, das Ufer zwei Felder weiter)
    const other = worldOf(['###', '###', '###']);
    expect(ringOf(other, 1, 1)).toBe(1);
    const lum = (hex: string) => rgb(hex).reduce((a, b) => a + b, 0);
    expect(lum(GLUT_DAY[0]!.base)).toBeLessThan(lum(GLUT_DAY[1]!.base));
    expect(lum(GLUT_DAY[1]!.base)).toBeLessThan(lum(GLUT_DAY[2]!.base));
  });

  it('Feuerfarben: außen Rot, im Herz Gelbweiß, jede Farbe warm in jedem Ring, Atemzug und jeder Stufe der Glut-Nacht', () => {
    expect(reddish(rgb('#b8380a'))).toBe(true); // die Prüfung erkennt Rot
    expect(fiery(rgb('#f6c1d1'))).toBe(false); // und Rosa ist kein Feuer
    expect(reddish(rgb(GLUT_DAY[0]!.base))).toBe(true); // der Rand am Ufer ist Rot …
    expect(reddish(rgb(GLUT_NIGHT[0]!.base))).toBe(true); // … auch nachts
    const [hr, hg, hb] = rgb(GLUT_DAY[2]!.base); // … das Herz Gelbweiß: hell, viel Grün, etwas Blau
    expect(hr).toBe(255);
    expect(hg).toBeGreaterThan(200);
    expect(hb).toBeGreaterThan(90);
    for (const pal of [...GLUT_DAY, ...GLUT_NIGHT])
      for (const c of Object.values(pal)) expect(fiery(rgb(c)), c).toBe(true);
    const kinds = Array.from({ length: GLUT_RINGS * 2 * (COOL_STEPS + 1) * GLUT_FRAMES.length }, (_, i) => {
      const [f, rest] = [i % GLUT_FRAMES.length, Math.floor(i / GLUT_FRAMES.length)];
      return [f, rest % GLUT_RINGS, Math.floor(rest / GLUT_RINGS) % 2, Math.floor(rest / GLUT_RINGS / 2)] as const;
    });
    for (const [f, r, b, step] of kinds) {
      const px = glutPixels(f, r, b * BREATH_LEVELS, step); // ruhig und auf der hellsten Stufe
      expect(px).toHaveLength(8 * 8 * 4);
      for (let i = 0; i < px.length; i += 4) {
        expect(fiery([px[i]!, px[i + 1]!, px[i + 2]!]), `${r} ${b} ${step}`).toBe(true);
        expect(px[i + 3]).toBe(255);
      }
    }
  });

  it('abgekühlt zu ruhigerer Glut (das Herz wird Orange), beim Atmen einen Ton heller', () => {
    expect(coolStep(0)).toBe(0);
    expect(coolStep(1)).toBe(COOL_STEPS);
    expect(coolStep(2)).toBe(COOL_STEPS);
    expect(ringColors(1, 0, 0)).toEqual(GLUT_DAY[1]);
    expect(ringColors(1, 0, COOL_STEPS)).toEqual(GLUT_NIGHT[1]);
    const sum = (hex: string) => rgb(hex).reduce((a, b) => a + b, 0);
    // beim Atmen Stufe für Stufe heller, jede Stufe nur ein kleiner Schritt (kein Blinken)
    for (let b = 1; b <= BREATH_LEVELS; b++) {
      const [lo, hi] = [sum(ringColors(0, b - 1, 0).base), sum(ringColors(0, b, 0).base)];
      expect(hi).toBeGreaterThan(lo);
      expect(hi - lo).toBeLessThanOrEqual(40);
    }
    expect(sum(ringColors(2, 0, COOL_STEPS).base)).toBeLessThan(sum(ringColors(2, 0, 0).base));
    // die Kachel zeigt ihre Flecken: drei Farben, Grund am häufigsten
    const px = glutPixels(0, 1, 0, 0);
    const count = new Map<string, number>();
    for (let i = 0; i < px.length; i += 4) {
      const k = `${px[i]},${px[i + 1]},${px[i + 2]}`;
      count.set(k, (count.get(k) ?? 0) + 1);
    }
    expect(count.size).toBe(3);
    expect(count.get(rgb(GLUT_DAY[1]!.base).join(','))).toBeGreaterThan(48);
    expect(glutPixels(0, 1, 0, 0)).toBe(px); // einmal gebaut
  });
});
