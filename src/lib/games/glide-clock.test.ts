import { describe, expect, it } from 'vitest';
import { BEHIND, LAG, glide, glideFrac, ridePos, shownPos, type Glide } from './glide-clock';

const TICK = 100;

/**
 * Spielt Takte zu den Zeiten `tickTimes` (ms) und Bilder je `frame` ms bis `end`, wie die Seite (ein Takt, der in ein
 * Bild fällt, läuft vor ihm). Liefert je Bild die Uhr im Bild (Takte) und den alten Bruchteil (Zeit seit dem Takt)
 */
function play(tickTimes: readonly number[], frame: number, end: number) {
  let [count, tickAt, g, i] = [0, 0, undefined as Glide | undefined, 0];
  const out: { shown: number; raw: number }[] = [];
  for (let t = frame; t <= end; t += frame) {
    while (i < tickTimes.length && tickTimes[i]! <= t) [tickAt, count, i] = [tickTimes[i]!, count + 1, i + 1];
    if (!count) continue;
    g = glide(g, t, count, tickAt, TICK);
    const f = glideFrac(g, count);
    expect(f).toBeGreaterThanOrEqual(-LAG - 1e-9);
    expect(f).toBeLessThanOrEqual(1 + 1e-9);
    out.push({ shown: count - 1 + f, raw: count - 1 + Math.min(1, (t - tickAt) / TICK) });
  }
  return out;
}
/** Schritte der Uhr je Bild (Takte), ab dem zweiten Bild */
const steps = (xs: readonly number[]) => xs.slice(1).map((x, i) => x - xs[i]!);

// gemessen in Chromium, wenn jedes Bild 35 ms dauert: Der Takt wartet auf das Bild (Abstände 70 bis 141 ms)
const JITTER = [106, 105, 105, 70, 105, 105, 105, 105, 105, 105, 70, 105, 141, 70, 105, 106, 70, 106, 105, 141, 70];
const times = JITTER.reduce<number[]>((acc, d) => [...acc, (acc.at(-1) ?? 0) + d], [0]);

describe('glide: die glatte Uhr der Fahrzeuge', () => {
  it('regelmäßige Takte: gleichmäßige Schritte, ein halber Takt hinter dem Stand', () => {
    const ticks = Array.from({ length: 30 }, (_, k) => k * TICK);
    const run = play(ticks, 16, 2900);
    const late = steps(run.slice(10).map((r) => r.shown));
    for (const s of late) expect(s).toBeCloseTo(0.16, 3);
    for (const r of run.slice(10)) expect(r.raw - r.shown).toBeCloseTo(BEHIND, 2);
  });

  it('Takte, die auf lange Bilder warten: die alte Uhr steht und springt, die glatte läuft gleichmäßig weiter', () => {
    const run = play(times, 35, times.at(-1)!);
    const old = steps(run.map((r) => r.raw)).slice(4);
    const shown = steps(run.map((r) => r.shown)).slice(4);
    // alt: mal kein Schritt (der Takt kommt zu spät), mal ein doppelter
    expect(Math.min(...old)).toBeLessThan(0.05);
    expect(Math.max(...old)).toBeGreaterThan(0.6);
    // glatt: jedes Bild etwa gleich weit (0,35 Takte), nie rückwärts
    expect(Math.min(...shown)).toBeGreaterThan(0.25);
    expect(Math.max(...shown)).toBeLessThan(0.45);
    // und sie bleibt beim Takt: nie davor, höchstens einen Takt dahinter
    for (const r of run) expect(r.raw - r.shown).toBeGreaterThanOrEqual(-1e-9);
    for (const r of run.slice(4)) expect(r.raw - r.shown).toBeLessThan(1);
  });

  it('nie über den letzten Takt hinaus: steht der Takt (Menü), hält sie dort an', () => {
    let g = glide(undefined, 1000, 5, 1000, TICK);
    for (let t = 1016; t < 3000; t += 16) g = glide(g, t, 5, 1000, TICK);
    expect(glideFrac(g, 5)).toBe(1);
  });

  it('weit daneben (neue Welt, lange Pause): springt aufs Ziel; ohne vorigen Stand ebenso', () => {
    expect(glide(undefined, 1050, 3, 1000, TICK).c).toBeCloseTo(2.5 - BEHIND);
    const g = glide({ c: 2, t: 1000 }, 1050, 40, 1000, TICK);
    expect(g.c).toBeCloseTo(39.5 - BEHIND);
    expect(g.t).toBe(1050);
  });

  it('shownPos: vom Stand des letzten Takts um den Bruchteil zurück, nach der glatten Uhr, sonst `frac`; nie unter `from`', () => {
    const ride = { pos: 10, speed: 0.5 };
    expect(shownPos(ride, { frac: 1 })).toBe(10);
    expect(shownPos(ride, { frac: 0 })).toBe(9.5);
    expect(shownPos(ride, { frac: 1, glide: -1 })).toBe(9);
    expect(shownPos({ pos: 0.2, speed: 0.5 }, { frac: 0 })).toBe(0);
    expect(shownPos({ pos: 3, speed: 0.5 }, { frac: 0 }, 2.8)).toBe(2.8);
  });

  it('shownPos mit den Ständen der letzten Takte: auf der Linie, die die Regeln fuhren, um die Mitte des Takts geglättet', () => {
    // sanft anfahren: Schritte 0,1, dann 0,3 (wie `ramp`/`gait`): before 1, was 1,1, pos 1,4
    const ride = { pos: 1.4, speed: 0.5, was: 1.1, before: 1 };
    expect(shownPos(ride, { frac: 0, glide: 1 })).toBeCloseTo(1.4);
    expect(shownPos(ride, { frac: 0, glide: 0.5 })).toBeCloseTo(1.25); // Mitte zwischen `was` und `pos`
    // in der Mitte des Takts auf dem B-Spline (#210 J1): 1/8 · 1 + 6/8 · 1,1 + 1/8 · 1,4, nicht der Knick bei 1,1
    expect(shownPos(ride, { frac: 0, glide: 0 })).toBeCloseTo(1.125);
    expect(shownPos(ride, { frac: 0 })).toBeCloseTo(1.1); // nur mit `frac` (ohne glatte Uhr) geradlinig wie bisher
    expect(shownPos(ride, { frac: 0, glide: -0.5 })).toBeCloseTo(1.05); // im Schritt davor, nicht 1,1 − 0,15
    expect(shownPos(ride, { frac: 0, glide: -1 })).toBeCloseTo(1);
    // ohne Stand davor, oder eine neue Runde fing an (der Stand davor liegt vorn): derselbe Schritt zurück
    expect(shownPos({ pos: 1.4, speed: 0.5, was: 1.1 }, { frac: 0, glide: -0.5 })).toBeCloseTo(0.95);
    expect(shownPos({ pos: 0.4, speed: 0.5, was: 0.1, before: 9.8 }, { frac: 0, glide: -0.2 })).toBeCloseTo(0.04);
    // `was` vorn (darf nicht sein): nie zurück über `pos` hinaus
    expect(shownPos({ pos: 1, speed: 0.5, was: 2 }, { frac: 0.5 })).toBe(1);
  });

  it('Bild für Bild mit unruhigem Takt und wechselndem Tempo: der Fortschritt im Bild steigt gleichmäßig', () => {
    // die Regeln: je Takt ein Schritt, sanft wachsend (0,1 … 0,4); `before`/`was` wie die Fahr-Engine sie setzt
    const pos = [0];
    for (let k = 1; k < 25; k++) pos.push(pos[k - 1]! + 0.1 + 0.3 * Math.min(1, k / 12));
    let [count, tickAt, g, i] = [0, 0, undefined as Glide | undefined, 0];
    const shown: number[] = [];
    for (let t = 35; t <= times.at(-1)!; t += 35) {
      while (i < times.length && times[i]! <= t) [tickAt, count, i] = [times[i]!, count + 1, i + 1];
      if (!count) continue;
      g = glide(g, t, count, tickAt, TICK);
      const k = Math.min(count, pos.length - 1);
      const ride = { pos: pos[k]!, speed: 0.4, was: pos[k - 1], before: pos[k - 2] };
      shown.push(shownPos(ride, { frac: Math.min(1, (t - tickAt) / TICK), glide: glideFrac(g, count) }));
    }
    const d = steps(shown).slice(4, 40);
    expect(Math.min(...d)).toBeGreaterThan(0);
    // je Bild ändert sich die Weite nur sacht (das Tempo wächst um höchstens 0,025 je Takt)
    expect(Math.max(...d.slice(1).map((x, j) => Math.abs(x - d[j]!)))).toBeLessThan(0.03);
  });
  it('Halten vor einem Tier und Ankommen: das Bild holt den halben Takt ohne Sprung auf (Stände rücken auch ohne Fahrt nach)', () => {
    // die Regeln: 0,3 je Takt bis 3, hält vier Takte vor einem Tier (`stop`), fährt weiter, kommt mit einem kürzeren
    // Schritt bei 7,1 an (`arrive`) und steht dort; `before`/`was` rücken jeden Takt nach (`go` und `still` in der
    // Fahr-Engine), so wie die Fahr-Engine sie setzt
    const len = 7.1;
    const pos = [0];
    const phase: string[] = ['go'];
    for (let k = 1; k < 2 * times.length; k++) {
      const p = pos[k - 1]!;
      const halt = k > 10 && k <= 14;
      pos.push(halt ? p : Math.min(len, p + 0.3));
      phase.push(halt ? 'stop' : pos[k]! >= len ? 'arrive' : 'go');
    }
    const ticks = [...times, ...times.slice(1).map((t) => t + times.at(-1)!)];
    let [count, tickAt, g, i] = [0, 0, undefined as Glide | undefined, 0];
    const [shown, old]: [number[], number[]] = [[], []];
    for (let t = 35; t <= ticks.at(-1)! + 300; t += 35) {
      while (i < ticks.length && ticks[i]! <= t) [tickAt, count, i] = [ticks[i]!, count + 1, i + 1];
      if (!count) continue;
      g = glide(g, t, count, tickAt, TICK);
      const k = Math.min(count, pos.length - 1);
      const ride = { pos: pos[k]!, speed: 0.3, was: pos[k - 1], before: pos[k - 2] };
      const p = shownPos(ride, { frac: Math.min(1, (t - tickAt) / TICK), glide: glideFrac(g, count) });
      shown.push(p);
      old.push(phase[k] === 'go' ? p : ride.pos); // bisher: nur unterwegs geglitten, sonst gleich aufs Feld der Regeln
    }
    expect(phase).toContain('stop');
    expect(phase.at(-1)).toBe('arrive');
    expect(shown.at(-1)).toBe(len);
    const d = steps(shown).slice(2);
    expect(Math.min(...d)).toBeGreaterThanOrEqual(-1e-9); // nie zurück, auch nicht beim Halten
    // je Bild höchstens wenig mehr als der gleichmäßige Schritt (0,3 × 35/100 ≈ 0,1): kein Sprung beim Halten und Ankommen
    expect(Math.max(...d)).toBeLessThan(0.16);
    // ohne Gleiten in `stop`/`arrive` springt das Bild dort um einen halben Takt und mehr
    expect(Math.max(...steps(old).slice(2))).toBeGreaterThan(0.2);
  });
  it('#210 J1: das Tempo im Bild ändert sich gleichmäßig, nicht mit einem Ruck je Takt; nie zurück, bei gleichem Tempo geradlinig', () => {
    // sanft ankommen wie der Zug: je Takt ein Schritt, je Takt gut ein Fünftel kürzer
    const pos = [0];
    for (let k = 1; k < 30; k++) pos.push(pos[k - 1]! + 0.8 * Math.max(0.15, 1 - k / 20));
    // Zeit `t` in Takten: `floor(t) + 1` Takte liefen, die Uhr steht einen halben Takt dahinter (`BEHIND`)
    const stand = (t: number) => {
      const k = Math.floor(t) + 1;
      return { ride: { pos: pos[k]!, speed: 0.8, was: pos[k - 1], before: pos[k - 2] }, g: t - BEHIND - Math.floor(t) };
    };
    // 60 Bilder je s: Weg je Bild und seine Änderung je Bild
    const frames = Array.from({ length: 6 * 25 }, (_, f) => 2 + f / 6);
    const shown = frames.map((t) => shownPos(stand(t).ride, { frac: 0, glide: stand(t).g }));
    const d = steps(shown);
    expect(Math.min(...d)).toBeGreaterThan(0);
    const jerk = Math.max(...d.slice(1).map((x, j) => Math.abs(x - d[j]!)));
    // geradlinig (bis #210 J1): je Takt ein festes Tempo, an jedem Takt ein Sprung um die ganze Änderung (0,04 je Takt: 0,0067 je Bild)
    const plain = frames.map((t) => {
      const { ride, g } = stand(t);
      return g >= 0 ? ride.was! + (ride.pos - ride.was!) * g : ride.was! + (ride.was! - ride.before!) * g;
    });
    const dp = steps(plain);
    const jerkPlain = Math.max(...dp.slice(1).map((x, j) => Math.abs(x - dp[j]!)));
    expect(jerkPlain).toBeGreaterThan(0.006);
    expect(jerk).toBeLessThan(jerkPlain / 4);
    // bei gleichem Tempo ist der B-Spline die gerade Linie
    const even = { pos: 3, speed: 0.3, was: 2.7, before: 2.4 };
    for (const g of [-0.5, -0.2, 0, 0.3, 0.5]) expect(shownPos(even, { frac: 0, glide: g })).toBeCloseTo(2.7 + 0.3 * g);
  });

  it('ridePos: vor dem Losfahren der Stand der Regeln, sonst in jeder Phase nach der glatten Uhr', () => {
    const at = { frac: 0, glide: -0.5 };
    const base = { pos: 3, speed: 0.3, was: 2.7, before: 2.4 };
    expect(ridePos({ ...base, phase: 'seated' }, at)).toBe(3);
    for (const phase of ['go', 'stop', 'arrive']) expect(ridePos({ ...base, phase }, at)).toBeCloseTo(2.55);
    // nachgestellt ohne Stände: unterwegs wie bisher einen Schritt zurück, gehalten oder angekommen auf dem Feld
    expect(ridePos({ pos: 3, speed: 0.3, phase: 'go' }, { frac: 0 })).toBeCloseTo(2.7);
    expect(ridePos({ pos: 3, speed: 0.3, phase: 'arrive' }, { frac: 0 })).toBe(3);
    expect(ridePos({ pos: 3, speed: 0.3, phase: 'go' }, { frac: 0 }, 2.9)).toBe(2.9);
  });
});
