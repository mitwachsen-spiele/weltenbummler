import { describe, expect, it } from 'vitest';
import { HOLD_MS, STEP_MS } from '../input-pace';
import { parsePlan } from './gang-plan';
import { GangMeter } from './gang-meter';
import {
  FACE_MS,
  GangWalker,
  HALF_MS,
  HALF_RAMP,
  MAX_TURN_DEG,
  QUARTER_MS,
  QUARTER_RAMP,
  peakTurnSpeed,
  pilot,
  tap,
  turnProgress,
  type GangPose,
} from './gang-walk';

const plan = parsePlan();
const FRAME = 16;

/** Bilder abspielen bis `until` (ms), je Bild die Lage; liefert alle Lagen */
function run(w: GangWalker, from: number, until: number): GangPose[] {
  const out: GangPose[] = [];
  for (let t = from; t <= until; t += FRAME) out.push(w.frame(t, FRAME / 1000));
  return out;
}

describe('Test-Gang: Drehen', () => {
  it('Drehung läuft sanft an und aus, ohne Sprung, und endet genau', () => {
    for (const ramp of [QUARTER_RAMP, HALF_RAMP]) {
      expect(turnProgress(0, ramp)).toBe(0);
      expect(turnProgress(1, ramp)).toBeCloseTo(1, 12);
      expect(turnProgress(-1, ramp)).toBe(0);
      expect(turnProgress(2, ramp)).toBeCloseTo(1, 12);
      let last = 0;
      for (let t = 0; t <= 1; t += 0.001) {
        const p = turnProgress(t, ramp);
        expect(p).toBeGreaterThanOrEqual(last - 1e-12);
        // Tempo nie über das Trapez hinaus
        expect(p - last).toBeLessThanOrEqual((0.001 / (1 - ramp)) * 1.0001);
        last = p;
      }
    }
  });

  it('nie schneller als 200° je Sekunde: Viertel in gut 0,5 s, halbe Drehung in gut 1 s', () => {
    expect(peakTurnSpeed(90, QUARTER_MS, QUARTER_RAMP)).toBeLessThanOrEqual(MAX_TURN_DEG);
    expect(peakTurnSpeed(180, HALF_MS, HALF_RAMP)).toBeLessThanOrEqual(MAX_TURN_DEG);
    expect(QUARTER_MS).toBeGreaterThanOrEqual(450);
    expect(QUARTER_MS).toBeLessThanOrEqual(650);
    // gemessen im Bild: größter Winkel je Bild
    const w = new GangWalker(plan);
    w.press('rechts', 0);
    const poses = run(w, 0, QUARTER_MS + 100);
    let peak = 0;
    for (let i = 1; i < poses.length; i++)
      peak = Math.max(peak, ((poses[i]!.quarter - poses[i - 1]!.quarter) * 90) / (FRAME / 1000));
    expect(peak).toBeLessThanOrEqual(MAX_TURN_DEG + 1);
    expect(peak).toBeGreaterThan(150);
  });

  it('Viertel links und rechts, umdrehen halb; in Ruhe immer ganze Viertel, nie dazwischen', () => {
    const w = new GangWalker(plan);
    expect(w.dir).toBe('n');
    w.press('rechts', 0);
    w.release('rechts');
    let p = run(w, 0, QUARTER_MS + 50).at(-1)!;
    expect(w.dir).toBe('e');
    expect(p.quarter).toBe(1);
    expect(p.turning).toBe(false);
    w.press('links', 1000);
    p = run(w, 1000, 1000 + QUARTER_MS + 50).at(-1)!;
    expect(w.dir).toBe('n');
    expect(p.quarter).toBe(0);
    w.press('um', 2000);
    const mid = run(w, 2000, 2000 + HALF_MS / 2);
    expect(mid.at(-1)!.quarter).toBeGreaterThan(0.5);
    expect(mid.at(-1)!.quarter).toBeLessThan(1.5);
    expect(w.dir).toBe('s'); // die Regeln kennen nur die Richtung, das Bild dreht noch
    p = run(w, 2000 + HALF_MS / 2, 2000 + HALF_MS + 50).at(-1)!;
    expect(p.quarter).toBe(2);
    expect(w.turns).toBe(3);
    w.press('links', 4000);
    w.press('links', 4001); // während der Drehung gemerkt
    run(w, 4000, 4000 + 2 * QUARTER_MS + 100);
    expect(w.turns).toBe(5);
    expect(w.dir).toBe('n'); // von Süden zweimal links: Osten, dann Norden
    expect(w.quarter).toBe(0);
  });

  it('kein freies Umschauen: Drehen nur auf Druck, gehalten dreht es nicht weiter', () => {
    const w = new GangWalker(plan);
    w.press('rechts', 0);
    run(w, 0, HOLD_MS + 3 * QUARTER_MS);
    expect(w.turns).toBe(1);
    expect(Number.isInteger(w.quarter)).toBe(true);
  });
});

describe('Test-Gang: Gehen', () => {
  it('„vor“ geht genau ein Feld, das Bild gleitet hinterher und steht dann auf dem Feld', () => {
    const w = new GangWalker(plan);
    w.press('vor', 0);
    w.release('vor');
    expect([w.x, w.y]).toEqual([2, 15]);
    const poses = run(w, 0, 600);
    expect(poses.some((p) => p.moving && p.y > 15 && p.y < 16)).toBe(true);
    expect(poses.at(-1)).toMatchObject({ x: 2, y: 15, moving: false });
    // gleichmäßig, ohne Wackeln: nur y ändert sich, die Höhe bleibt
    expect(new Set(poses.map((p) => p.x))).toEqual(new Set([2]));
    expect(new Set(poses.map((p) => p.z))).toEqual(new Set([0]));
    expect(w.steps).toBe(1);
  });

  it('gehalten läuft sie nach der Wartezeit im Takt weiter, nie schneller', () => {
    const w = new GangWalker(plan);
    w.press('vor', 0);
    run(w, 0, HOLD_MS + 4 * STEP_MS);
    expect(w.steps).toBeGreaterThanOrEqual(4);
    expect(w.steps).toBeLessThanOrEqual(1 + Math.ceil((4 * STEP_MS + HOLD_MS) / STEP_MS));
    w.release('vor');
    const at = w.steps;
    run(w, 2000, 3000);
    expect(w.steps).toBe(at);
  });

  it('nie in eine Wand: vor der Wand bleibt die Figur stehen', () => {
    const w = new GangWalker(plan);
    w.press('links', 0); // Blick nach Westen, dort ist Wand
    run(w, 0, 700);
    w.press('vor', 800);
    w.release('vor');
    run(w, 800, 1200);
    expect([w.x, w.y]).toEqual([2, 16]);
    expect(w.steps).toBe(0);
  });

  it('Drehen beginnt erst, wenn die Figur auf ihrem Feld steht; ein Tipp wird gemerkt, nur einer', () => {
    const w = new GangWalker(plan);
    w.press('vor', 0);
    w.release('vor');
    w.press('rechts', 10);
    w.release('rechts');
    w.press('links', 20); // ersetzt den gemerkten
    w.release('links');
    const first = w.frame(30, 0.016);
    expect(first.turning).toBe(false);
    run(w, 30, 2000);
    expect(w.turns).toBe(1);
    expect(w.dir).toBe('w');
  });

  it('Rampe: die Figur steigt sanft, ohne Sprung', () => {
    const w = new GangWalker(plan);
    // vom Start zum oberen Gang und nach Osten bis vor die Rampe
    let t = 0;
    const go = (cmd: 'vor' | 'rechts' | 'links', n = 1) => {
      for (let i = 0; i < n; i++) {
        w.press(cmd, t);
        w.release(cmd);
        run(w, t, t + 1200);
        t += 1300;
      }
    };
    go('vor', 13);
    expect([w.x, w.y]).toEqual([2, 3]);
    go('rechts');
    go('vor', 7);
    expect([w.x, w.y]).toEqual([9, 3]);
    w.press('vor', t);
    w.release('vor');
    expect(w.onRamp).toBe(true);
    const up = run(w, t, t + 400);
    t += 500;
    w.press('vor', t);
    w.release('vor');
    up.push(...run(w, t, t + 400));
    expect(w.onRamp).toBe(false);
    expect(up.at(-1)!.z).toBe(1);
    for (let i = 1; i < up.length; i++) expect(Math.abs(up[i]!.z - up[i - 1]!.z)).toBeLessThan(0.1);
  });

  it('von oben: Pfeile wie draußen, die Figur dreht sich kurz, die Kamera nicht', () => {
    const w = new GangWalker(plan);
    w.absolute = true;
    w.press('e', 0);
    w.release('e');
    expect([w.x, w.y]).toEqual([3, 16]);
    expect(w.dir).toBe('e');
    const p = run(w, 0, FACE_MS + 300).at(-1)!;
    expect(p.quarter).toBe(0);
    expect(p.facing).toBe(1);
    w.press('w', 1000);
    w.release('w');
    expect(w.dir).toBe('w');
    expect([w.x, w.y]).toEqual([2, 16]);
    w.press('n', 2000); // Norden: von Westen eine Vierteldrehung rechts herum
    run(w, 2000, 2400);
    expect(w.quarter).toBe(4);
    expect(w.dir).toBe('n');
    // gehalten läuft sie weiter
    run(w, 2400, 2000 + HOLD_MS + 3 * STEP_MS);
    expect(w.y).toBeLessThan(14);
  });

  it('Mitdrehen im Gang (Schalter): an der Ecke dreht die Figur selbst zur einzigen offenen Seite', () => {
    const w = new GangWalker(plan);
    w.autoTurn = true;
    let t = 0;
    for (let i = 0; i < 14; i++) {
      w.press('vor', t);
      w.release('vor');
      run(w, t, t + 900);
      t += 1000;
    }
    // oben links in der Ecke (2, 2): vorn Wand, links Wand, rechts offen → von selbst nach Osten
    expect([w.x, w.y]).toEqual([2, 2]);
    expect(w.dir).toBe('e');
    expect(w.turns).toBe(1);
  });

  it('ohne Mitdrehen bleibt die Figur an der Ecke stehen und schaut weiter nach vorn', () => {
    const w = new GangWalker(plan);
    let t = 0;
    for (let i = 0; i < 14; i++) {
      w.press('vor', t);
      w.release('vor');
      run(w, t, t + 900);
      t += 1000;
    }
    expect([w.x, w.y]).toEqual([2, 2]);
    expect(w.dir).toBe('n');
    expect(w.turns).toBe(0);
  });

  it('Mitdrehen nicht, wenn beide Seiten offen sind oder gerade ein Tipp wartet', () => {
    const open = parsePlan(['#####', '#...#', '#...#', '#####'], []);
    const w = new GangWalker({ ...open, start: { x: 2, y: 2, dir: 'n' } });
    w.autoTurn = true;
    w.press('vor', 0);
    w.release('vor');
    run(w, 0, 800);
    expect(w.turns).toBe(0);
  });

  it('clear vergisst Gehaltenes und Gemerktes', () => {
    const w = new GangWalker(plan);
    w.press('vor', 0);
    w.press('vor', 10);
    w.clear();
    run(w, 10, 2000);
    expect(w.steps).toBe(1);
  });
});

describe('Test-Gang: Probelauf', () => {
  it('vor, sonst rechts, sonst links, sonst umdrehen', () => {
    expect(pilot(plan, 2, 16, 0)).toBe('vor');
    expect(pilot(plan, 2, 2, 0)).toBe('rechts');
    expect(pilot(plan, 15, 2, 1)).toBe('rechts');
    expect(pilot(plan, 3, 18, 1)).toBe('links'); // unten rechts im ersten Gang, Blick nach Osten
    const end = parsePlan(['###', '#.#', '#.#', '###'], []);
    expect(pilot(end, 1, 1, 0)).toBe('um');
  });

  it('kommt ohne Hand durch den ganzen Gang bis in die Kammer', () => {
    const w = new GangWalker(plan);
    const cells = new Set<string>();
    let t = 0;
    for (let i = 0; i < 400; i++) {
      const cmd = pilot(plan, w.x, w.y, w.quarter);
      w.press(cmd, t);
      w.release(cmd);
      run(w, t, t + 600);
      t += 1300;
      cells.add(`${w.x},${w.y}`);
    }
    expect(cells.has('14,12')).toBe(true); // in der Kammer
  });
});

describe('Test-Gang: Druck und Messung der Eingabe', () => {
  it('press meldet, was ein Druck bewirkt: losgegangen, gemerkt oder nichts (vor gegen die Wand)', () => {
    const w = new GangWalker(plan);
    expect(w.press('vor', 0)).toBe('started');
    w.release('vor');
    expect(w.press('rechts', 10)).toBe('queued'); // noch unterwegs
    w.release('rechts');
    run(w, 10, 1500);
    expect(w.dir).toBe('e');
    const v = new GangWalker(plan);
    expect(v.press('links', 0)).toBe('started'); // Blick nach Westen, dort ist Wand
    v.release('links');
    run(v, 0, 700);
    expect(v.press('vor', 800)).toBe('refused');
    v.release('vor');
    run(v, 800, 1000);
    expect(v.steps).toBe(0);
  });

  it('vor gegen die Wand misst nichts: Zwei Sekunden später zählt nur die Verzögerung der Drehung', () => {
    const w = new GangWalker(plan);
    const m = new GangMeter();
    w.press('links', 0); // Blick nach Westen, dort ist Wand
    w.release('links');
    let last = '';
    let still = true;
    /** Bilder wie im Spiel: Bild beginnt, Figur bewegt sich, Bild gezeichnet (2 ms später) */
    const frames = (from: number, until: number) => {
      for (let t = from; t <= until; t += FRAME) {
        m.begin(t);
        const p = w.frame(t, FRAME / 1000);
        const key = [p.x, p.y, p.quarter].join();
        m.frame(t + 2, key !== last);
        still = key === last;
        last = key;
      }
    };
    frames(0, 784);
    expect(still).toBe(true);
    expect(tap(w, m, 'vor', 800, 800, still)).toBe('refused');
    w.release('vor');
    frames(800, 2784);
    expect(m.stats().input).toBeNull(); // die Wand hat keine Messung offen gelassen
    expect(tap(w, m, 'rechts', 2800, 2800, still)).toBe('started');
    w.release('rechts');
    frames(2800, 3500);
    const input = m.stats().input;
    expect(input?.n).toBe(1);
    expect(input!.max).toBeLessThanOrEqual(2 * FRAME + 2); // ein, zwei Bilder, nicht zwei Sekunden
  });

  it('ein gemerkter Druck misst nicht (die Figur war noch unterwegs)', () => {
    const w = new GangWalker(plan);
    const m = new GangMeter();
    w.press('vor', 0);
    w.release('vor');
    expect(tap(w, m, 'rechts', 10, 10, true)).toBe('queued');
    m.begin(26);
    m.frame(28, true);
    m.begin(42);
    expect(m.stats().input).toBeNull();
  });
});
