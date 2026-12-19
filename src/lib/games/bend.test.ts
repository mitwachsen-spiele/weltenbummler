// Das gemeinsame Bogen-Modul (#175 Aufgabe D1, aus dem Traktor der Wald-Welt): Wegsuche über acht Nachbarn, die Treppe
// zweimal gemittelt und an engen Stellen schmaler, Ecken als Bögen, langsamer in engen Kurven, Anhänger an der Deichsel,
// der Bogen je Strecke und die Messung, ob eine Fahrt natürlich ist.
import { describe, expect, it } from 'vitest';
import {
  AROUND,
  BEND,
  FRAMES,
  KINK,
  LAST_BEND,
  LOWEST,
  SLOW_WIDTH,
  SPAN,
  TURN,
  WIDE,
  WINDOW,
  ARRIVE_SLOW,
  ARRIVE_TURN,
  arcOfBend,
  bendFor,
  bendLine,
  boxOf,
  flyLine,
  capsOf,
  hitchAt,
  leadAt,
  liftBend,
  lowsAt,
  motionOf,
  heightOfBend,
  nearestOf,
  paced,
  pointAt,
  rememberBend,
  sharpAt,
  smoothLine,
  tightest,
  treeFrom,
  turnAt,
  type Bend,
  type Grid,
  type Square,
} from './bend';
import { settleBoth, settleSlow } from './bend-settle';
import { arcAt, cellsAlong, isRound, roundPath, type Curve } from './curve';
import { CRAWL, brake, dip, ramp } from './ramp';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Offenes Feld ohne Hindernis, jedes Feld kostet 10 */
const open: Grid = { step: () => true, cost: () => 10 };
/** Eine Mauer bei x = 5 von y = -10 bis 3: Der Weg muss unten herum */
const wall: Grid = {
  step: (_, [x, y]) => !(x === 5 && y >= -10 && y <= 3),
  cost: () => 10,
};

/** Eine Treppe aus Feldern: `n` nach Osten, dann `m` nach Süden (ein rechter Winkel) */
const corner = (n: number, m: number): Square[] => [
  ...Array.from({ length: n + 1 }, (_, i): Square => [i, 0]),
  ...Array.from({ length: m }, (_, i): Square => [n, i + 1]),
];

describe('treeFrom: Wegsuche über acht Nachbarn', () => {
  it('kennt die acht Nachbarn', () => {
    expect(AROUND).toHaveLength(8);
    expect(new Set(AROUND.map(([x, y]) => `${x},${y}`)).size).toBe(8);
  });

  it('geht schräg über freies Feld: Kosten 10 je Schritt, √2-mal schräg', () => {
    const t = treeFrom([0, 0], boxOf([[0, 0]], 6), open);
    expect(t.cost([3, 0])).toBe(30);
    expect(t.cost([3, 3])).toBe(3 * Math.round(10 * Math.SQRT2));
    expect(t.to([3, 3])).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it('außerhalb des Rechtecks und ohne Weg: unendlich und leer', () => {
    const t = treeFrom([0, 0], [0, 4, 0, 4], open);
    expect(t.cost([9, 9])).toBe(Infinity);
    expect(t.to([9, 9])).toEqual([]);
  });

  it('um eine Mauer herum, ohne eine Ecke zu schneiden; mit Ziel nur bis dorthin', () => {
    const t = treeFrom([0, 0], [-2, 12, -12, 8], wall, [10, 0]);
    const way = t.to([10, 0]);
    expect(way[0]).toEqual([0, 0]);
    expect(way.at(-1)).toEqual([10, 0]);
    expect(way.some(([x, y]) => x === 5 && y >= -10 && y <= 3)).toBe(false);
    // je Schritt ein Nachbar, schräg nur, wo beide Felder daneben gehen
    way.slice(1).forEach(([x, y], i) => {
      const [px, py] = way[i]!;
      expect(Math.max(Math.abs(x - px), Math.abs(y - py))).toBe(1);
      if (x !== px && y !== py) expect(wall.step([px, py], [x, py]) && wall.step([px, py], [px, y])).toBe(true);
    });
    expect(way.some(([, y]) => y >= 4)).toBe(true);
  });

  it('boxOf: Rechteck um die Felder, weiter um pad', () => {
    expect(
      boxOf(
        [
          [1, 5],
          [-2, 3],
        ],
        2,
      ),
    ).toEqual([-4, 3, 1, 7]);
  });
});

describe('smoothLine und bendLine: die Treppe als Bogen', () => {
  it('smoothLine lässt Anfang und Ende, wo sie sind, und glättet die Ecke', () => {
    const g = corner(10, 10);
    const s = smoothLine(g, 4);
    expect(s[0]).toEqual([0, 0]);
    expect(s.at(-1)![0]).toBeCloseTo(10);
    expect(s.at(-1)![1]).toBeCloseTo(10);
    expect(Math.hypot(s[10]![0] - 10, s[10]![1])).toBeGreaterThan(1); // die Ecke ist abgeschnitten
    expect(smoothLine(g, 0)).toEqual(g.map(([x, y]) => [x, y]));
  });

  it('bendLine auf freiem Feld: weiter Bogen, Felder Schritt für Schritt, Enden genau', () => {
    const g = corner(20, 20);
    const laid = bendLine(g, () => [])!;
    expect(isRound(laid.curve)).toBe(true);
    expect(laid.path[0]).toEqual([0, 0]);
    expect(laid.path.at(-1)).toEqual([20, 20]);
    laid.path.slice(1).forEach(([x, y], i) => {
      const [px, py] = laid.path[i]!;
      expect(Math.abs(x - px) + Math.abs(y - py)).toBe(1);
    });
    expect(tightest(laid.curve)).toBeGreaterThan(WIDE);
    expect(laid.arcs[0]).toBe(0);
    expect(laid.arcs.at(-1)).toBeCloseTo(laid.curve.length);
  });

  it('wo eine Stelle nicht passt, wird das Fenster dort schmaler und die Linie folgt der Treppe enger', () => {
    const g = corner(20, 20);
    // Kein Punkt der Linie darf mehr als 1,2 Felder neben der Treppe liegen (wie eine enge Gasse)
    const near = (x: number, y: number) => Math.min(Math.abs(y), Math.abs(x - 20)) <= 1.2 || x > 20 || y < 0;
    let calls = 0;
    const laid = bendLine(g, (pts, curve) => {
      calls++;
      const bad: number[] = [];
      for (let s = 0; s <= curve.length; s += 0.25) {
        const p = curve.at(s);
        if (!near(p.x, p.y)) bad.push(nearestOf(pts, p.x, p.y));
      }
      return bad;
    })!;
    expect(calls).toBeGreaterThan(1);
    for (let s = 0; s <= laid.curve.length; s += 0.25) {
      const p = laid.curve.at(s);
      expect(near(p.x, p.y)).toBe(true);
    }
    expect(tightest(laid.curve)).toBeLessThan(tightest(bendLine(g, () => [])!.curve));
  });

  it('pin hält die Linie um einen Punkt auf der Treppe', () => {
    const g = corner(20, 20);
    const free = bendLine(g, () => [])!;
    const pinned = bendLine(g, () => [], 20)!;
    const gap = (c: Curve) => {
      let d = Infinity;
      for (let s = 0; s <= c.length; s += 0.05) d = Math.min(d, Math.hypot(c.at(s).x - 20, c.at(s).y));
      return d;
    };
    expect(gap(pinned.curve)).toBeLessThan(gap(free.curve));
    expect(gap(pinned.curve)).toBeLessThan(0.6);
  });

  it('capsOf: Fenster 0 auf festen Punkten, daneben je zwei Punkte eins mehr, höchstens WINDOW', () => {
    const caps = capsOf(30, (i) => i < 5 || i >= 28);
    expect(caps.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
    expect(caps.slice(5, 9)).toEqual([0.5, 1, 1.5, 2]);
    expect(caps.slice(26)).toEqual([1, 0.5, 0, 0]);
    expect(Math.max(...caps)).toBeLessThanOrEqual(WINDOW);
    expect(capsOf(40, () => false).every((c) => c === WINDOW)).toBe(true);
    expect(capsOf(10, () => true, 1)).toEqual(Array.from({ length: 10 }, () => 0));
  });

  it('cap: Auf festen geraden Stücken bleibt die Linie genau auf der Treppe (dort beginnt der Bogen erst danach)', () => {
    // Ecke bei (20, 0); die ersten 10 und die letzten 6 Punkte fest
    const g = corner(20, 20);
    const laid = bendLine(
      g,
      () => [],
      undefined,
      capsOf(g.length, (i) => i < 10 || i >= g.length - 6),
    )!;
    for (let s = 0; s <= 9; s += 0.25) expect(Math.abs(laid.curve.at(s).y)).toBeLessThan(1e-9);
    const end = laid.curve.at(laid.curve.length - 2);
    expect(Math.abs(end.x - 20)).toBeLessThan(1e-9);
    // ohne die festen Stücke löst sich die Linie schon früher von der Treppe
    const free = bendLine(g, () => [])!;
    expect(Math.abs(free.curve.at(9).y)).toBeGreaterThan(1e-3);
    expect(laid.path.slice(0, 10)).toEqual(g.slice(0, 10));
  });

  it('geht es nirgends, undefined; erst danach werden die Ecken enger', () => {
    let last = 0;
    expect(
      bendLine(corner(6, 6), (_, curve) => {
        last = tightest(curve);
        return [0];
      }),
    ).toBeUndefined();
    expect(last).toBeLessThanOrEqual(LAST_BEND + 0.05);
    expect(BEND).toBeGreaterThan(LAST_BEND);
    expect(WINDOW).toBe(8);
  });

  it('kein Haken: Auch eine Kehre wird ein Bogen, nirgends enger als KINK', () => {
    // nach Osten, eine Reihe tiefer zurück nach Westen: gemittelt drängen sich die Punkte in der Kehre
    const g: Square[] = [
      ...Array.from({ length: 9 }, (_, i): Square => [i, 0]),
      ...Array.from({ length: 9 }, (_, i): Square => [8 - i, 1]),
    ];
    const laid = bendLine(g, () => [])!;
    expect(laid.path[0]).toEqual([0, 0]);
    expect(laid.path.at(-1)).toEqual([0, 1]);
    let kink = 0;
    for (let s = 0.05; s <= laid.curve.length; s += 0.05)
      kink = Math.max(kink, Math.abs(wrap(laid.curve.at(s).yaw - laid.curve.at(s - 0.05).yaw)));
    expect(0.05 / kink).toBeGreaterThanOrEqual(KINK);
  });

  it('nearestOf: der nächste Punkt', () => {
    expect(
      nearestOf(
        [
          [0, 0],
          [5, 0],
          [9, 9],
        ],
        6,
        1,
      ),
    ).toBe(1);
  });
});

describe('Tempo in Kurven: turnAt, tightest, sharpAt, paced', () => {
  const g = corner(20, 20);
  const tight = roundPath(
    [
      [0, 0],
      [20, 0],
      [20, 20],
    ],
    1.5,
  );
  const wide = roundPath(
    [
      [0, 0],
      [20, 0],
      [20, 20],
    ],
    8,
  );
  const straight = roundPath(
    [
      [0, 0],
      [30, 0],
    ],
    4,
  );

  it('turnAt und tightest messen den Halbmesser', () => {
    expect(tightest(tight)).toBeCloseTo(1.5, 1);
    expect(tightest(wide)).toBeCloseTo(8, 0);
    expect(tightest(straight)).toBe(Infinity);
    expect(turnAt(straight, 10)).toBeCloseTo(0);
    expect(turnAt(tight, 20 - 1.5 + (Math.PI * 1.5) / 4)).toBeCloseTo(SPAN / 1.5, 2);
  });

  it('sharpAt: enge Kurven als Fortschritt, je zwei Felder eine Stelle, mit Deichsel länger', () => {
    const { arcs } = cellsAlong(tight);
    const at = sharpAt(tight, arcs);
    expect(at.length).toBeGreaterThan(0);
    at.slice(1).forEach((v, i) => expect(v - at[i]!).toBeGreaterThanOrEqual(2));
    expect(at.every((i) => Math.abs(i - 20) < 5)).toBe(true);
    expect(sharpAt(wide, cellsAlong(wide).arcs)).toEqual([]);
    expect(sharpAt(tight, arcs, 1.05).length).toBeGreaterThanOrEqual(at.length);
    // eigene Grenze statt `WIDE`: nur noch Bögen enger als 1 Feld (die Höhlenbahn nimmt 2)
    expect(sharpAt(tight, arcs, 0, 1)).toEqual([]);
    expect(sharpAt(tight, arcs, 0, 2).length).toBeGreaterThan(0);
    expect(sharpAt(tight, arcs, 0, 2).length).toBeLessThanOrEqual(at.length);
  });

  it('paced: gerade gleich der Länge, in engen Kurven gestreckt, so dreht es je Bild höchstens um TURN', () => {
    const s = cellsAlong(straight);
    const flat = paced(straight, s.arcs, []);
    flat.forEach((v, i) => expect(v).toBeCloseTo(s.arcs[i]!));
    const t = cellsAlong(tight);
    const slow = sharpAt(tight, t.arcs);
    const seen = paced(tight, t.arcs, slow);
    expect(seen.at(-1)!).toBeGreaterThan(t.arcs.at(-1)!);
    seen.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(seen[i]!));
    // mitten in der Kurve ist ein Feld im Bild länger als auf der Geraden (dort langsamer)
    const k = 20;
    expect(seen[k + 1]! - seen[k]!).toBeGreaterThan(t.arcs[k + 1]! - t.arcs[k]!);
    expect(paced(tight, t.arcs, slow, 1.05).at(-1)!).toBeGreaterThanOrEqual(seen.at(-1)! - 1e-9);
    expect(TURN).toBeLessThan(0.1);
    expect(SLOW_WIDTH).toBe(5);
    void g;
  });

  it('paced mit ease: nach einer engen Kurve kurz vor dem Ziel nicht bis an den Halt gestreckt (#187 E1)', () => {
    // eine enge Kurve 6 Felder vor dem Ende, dann gerade: wie die letzte Kurve vor dem Bahnsteig
    const end = roundPath(
      [
        [0, 0],
        [30, 0],
        [30, 6],
      ],
      1,
    );
    const { arcs } = cellsAlong(end);
    const n = arcs.length - 1;
    const slow = sharpAt(end, arcs);
    const plain = paced(end, arcs, slow);
    const eased = paced(end, arcs, slow, 0, undefined, 5);
    const d = (s: number[], i: number) => (s[i + 1]! - s[i]!) / (arcs[i + 1]! - arcs[i]!);
    // ohne ease reicht die Streckung bis ans Ende, mit ease nimmt sie dort ab (die Engine bremst ohnehin, `ramp`)
    expect(d(plain, n - 1)).toBeGreaterThan(1.2);
    expect(d(eased, n - 1)).toBeLessThan(d(plain, n - 1));
    // nie weniger gestreckt als gerade, nie mehr als ohne ease; weit vom Ziel gleich
    for (let i = 0; i < n; i++) {
      expect(d(eased, i)).toBeGreaterThanOrEqual(1 - 1e-9);
      expect(d(eased, i)).toBeLessThanOrEqual(d(plain, i) + 1e-9);
    }
    expect(d(eased, 5)).toBeCloseTo(d(plain, 5));
    // je Feld so langsam, wie die Kurve mit der Engine zusammen verlangt: im Bild höchstens das Tempo, das sie erlaubt
    for (let i = n - 8; i < n; i++) {
      let turn = 0;
      for (let s = Math.max(SPAN, arcs[i]! - SPAN); s <= Math.min(end.length, arcs[i + 1]! + SPAN); s += 0.1)
        turn = Math.max(turn, turnAt(end, s));
      const need = turn > 0 ? Math.min(1, TURN / ((turn / SPAN) * 0.4)) : 1;
      const engine = brake(ramp(i + 0.5, n, 5), dip(i + 0.5, slow, SLOW_WIDTH));
      expect(engine / d(eased, i)).toBeLessThanOrEqual(Math.max(need, 1 / 2) + 1e-9);
    }
    // ohne ease wie bisher
    expect(paced(end, arcs, slow, 0, undefined, undefined)).toEqual(plain);
    // `lead`: so viele Felder liegen vor dem Bogen, das sanfte Anfahren ist dann schon vorbei
    expect(paced(end, arcs, slow, 0, undefined, 5, 40).slice(0, 4)).toEqual(plain.slice(0, 4));
    expect(CRAWL).toBeLessThan(ARRIVE_SLOW);
  });
});

describe('Flüge auf dem Bogen: flyLine, lowsAt (#175 D6)', () => {
  /** Treppe über die Felder von (0, 0) nach (n, 0), dann nach (n, n) (je Feld eins neben dem vorigen) */
  const stair = (n: number): Square[] => [
    ...Array.from({ length: n + 1 }, (_, i): Square => [i, 0]),
    ...Array.from({ length: n }, (_, i): Square => [n, i + 1]),
  ];

  it('geschwungen wie bendLine, Enden genau, Tempo je Feld aus paced, enge Kurven mit Langsamer', () => {
    const g = stair(20);
    const f = flyLine(g, () => [])!;
    const laid = bendLine(g, () => [])!;
    expect(f.path).toEqual(laid.path);
    expect(f.arcs).toEqual(laid.arcs);
    expect(isRound(f.curve)).toBe(true);
    expect(f.path[0]).toEqual([0, 0]);
    expect(f.path.at(-1)).toEqual([20, 20]);
    expect(f.seen).toEqual(paced(f.curve, f.arcs, f.slow));
    expect(f.seen).toHaveLength(f.path.length);
    expect(f.low).toHaveLength(f.slow.length);
    // gerade ohne Langsamer: seen ist der Bogen
    const line = flyLine(stair(0).concat(Array.from({ length: 20 }, (_, i): Square => [0, i + 1])), () => [])!;
    expect(line.slow).toEqual([]);
    line.seen.forEach((v, i) => expect(v).toBeCloseTo(line.arcs[i]!));
  });

  it('enge Kurve: nur bei hohem Tempo langsamer (Grenze step / TURN, höchstens WIDE)', () => {
    // ungeglättet (`cap` 0) mit kurzen Schenkeln: ein Bogen mit Halbmesser 3
    const g = stair(3);
    const cap = g.map(() => 0);
    const fast = flyLine(g, () => [], { step: 0.5, cap })!;
    const slow = flyLine(g, () => [], { step: 0.1, cap })!;
    expect(fast.slow.length).toBeGreaterThan(0);
    expect(slow.slow.length).toBeLessThan(fast.slow.length);
  });

  it('hover: das erste Feld so oft mehr, die Stelle auf dem Bogen bleibt 0, im Tempo je ein Feld', () => {
    const g = stair(12);
    const plain = flyLine(g, () => [])!;
    const up = flyLine(g, () => [], { hover: 4 })!;
    expect(up.path.slice(0, 5)).toEqual(Array.from({ length: 5 }, () => [0, 0]));
    expect(up.path.slice(4)).toEqual(plain.path);
    expect(up.arcs.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
    expect(up.arcs.slice(4)).toEqual(plain.arcs);
    expect(up.seen.slice(0, 5)).toEqual([0, 1, 2, 3, 4]);
    up.seen.slice(4).forEach((v, i) => expect(v).toBeCloseTo(plain.seen[i]! + 4));
    expect(up.slow).toEqual(plain.slow.map((i) => i + 4));
  });

  it('Faults wie bendLine: kein Weg, wenn nichts passt', () => {
    expect(flyLine(stair(10), (pts) => [Math.floor(pts.length / 2)])).toBeUndefined();
  });

  it('lowsAt: an einer Kehre tief, nie unter LOWEST, an einer weiten Kurve SLOW', () => {
    const kehre = roundPath(
      [
        [0, 0],
        [10, 0],
        [10, 0.8],
        [0, 0.8],
      ],
      0.4,
    );
    const k = cellsAlong(kehre);
    const at = sharpAt(kehre, k.arcs);
    const low = lowsAt(kehre, k.arcs, at, 0.5);
    expect(low.length).toBe(at.length);
    expect(Math.min(...low)).toBeLessThan(0.2);
    expect(Math.min(...low)).toBeGreaterThanOrEqual(LOWEST);
    const soft = roundPath(
      [
        [0, 0],
        [20, 0],
        [20, 20],
      ],
      3,
    );
    const s = cellsAlong(soft);
    expect(lowsAt(soft, s.arcs, sharpAt(soft, s.arcs), 0.2).every((v) => v === 0.4)).toBe(true);
  });
});

describe('Tempo an den engsten Bögen: settleSlow (#175 D7)', () => {
  /** Größte Drehung je Bild, Bild für Bild wie die Fahr-Engine (`dip` mit `slow`), ohne `seen` und ohne An- und Abfahren */
  function maxTurn(c: ReturnType<typeof roundPath>, arcs: readonly number[], at: number[], low: number[], v: number) {
    const len = arcs.length - 1;
    let [pos, turn, last] = [0, 0, c.at(0)];
    while (pos < len) {
      const next = Math.min(len, pos + v * dip(pos, at, SLOW_WIDTH, low));
      for (let f = 1; f <= FRAMES; f++) {
        const q = c.at(arcAt(arcs, pos + ((next - pos) * f) / FRAMES));
        turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(q.yaw - last.yaw), Math.cos(q.yaw - last.yaw))));
        last = q;
      }
      pos = next;
    }
    return turn;
  }
  // eine Kehre mit Halbmesser ein halbes Feld: mit dem gewöhnlichen Langsamer (`SLOW`) dreht es je Bild zu stark (beim
  // engsten Halbmesser `LAST_BEND` reichte bei vollem Tempo selbst `LOWEST` nicht, dort fährt es so langsam wie erlaubt)
  const kehre = roundPath(
    [
      [0, 0],
      [12, 0],
      [12, 1],
      [0, 1],
    ],
    0.5,
  );
  const k = cellsAlong(kehre);
  const slow = sharpAt(kehre, k.arcs);

  it('nur so langsam wie nötig: danach dreht es je Bild höchstens um TURN, vorher mehr', () => {
    expect(
      maxTurn(
        kehre,
        k.arcs,
        slow,
        slow.map(() => 0.4),
        0.8,
      ),
    ).toBeGreaterThan(TURN);
    const { at, low } = settleSlow(kehre, k.arcs, slow, { speed: 0.8 });
    expect(maxTurn(kehre, k.arcs, at, low, 0.8)).toBeLessThanOrEqual(TURN + 1e-9);
    expect(Math.min(...low)).toBeGreaterThanOrEqual(LOWEST);
    expect(Math.max(...low)).toBeLessThanOrEqual(0.4);
    // jede enge Stelle bleibt, dazwischen eine in der Mitte
    expect(slow.every((i) => at.includes(i))).toBe(true);
    expect(at.length).toBeGreaterThan(slow.length);
  });

  it('zu starke Drehung mehr als ein Feld von jeder engen Stelle: dort kommt eine neue dazu, nichts wird übergangen', () => {
    // die enge Stelle liegt weit vor der Kehre (Feld 2, die Kehre ab Feld 11): Nur eine neue Stelle an der Kehre hilft
    const far = [2];
    expect(far.every((i) => slow.every((j) => Math.abs(i - j) > 1))).toBe(true);
    expect(maxTurn(kehre, k.arcs, far, [0.4], 0.8)).toBeGreaterThan(TURN);
    const { at, low } = settleSlow(kehre, k.arcs, far, { speed: 0.8 });
    expect(at.length).toBeGreaterThan(far.length);
    expect(at.some((p) => slow.some((j) => Math.abs(p - j) <= 1))).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(maxTurn(kehre, k.arcs, at, low, 0.8)).toBeLessThanOrEqual(TURN + 1e-9);
    // ganz ohne enge Stellen ebenso
    const none = settleSlow(kehre, k.arcs, [], { speed: 0.8 });
    expect(none.at.length).toBeGreaterThan(0);
    expect(maxTurn(kehre, k.arcs, none.at, none.low, 0.8)).toBeLessThanOrEqual(TURN + 1e-9);
  });

  it('eine weite Kurve bleibt beim gewöhnlichen Langsamer', () => {
    const soft = roundPath(
      [
        [0, 0],
        [20, 0],
        [20, 20],
      ],
      3,
    );
    const s = cellsAlong(soft);
    expect(settleSlow(soft, s.arcs, sharpAt(soft, s.arcs), { speed: 0.8 }).low.every((v) => v === 0.4)).toBe(true);
  });
});

describe('Tempo an den engsten Bögen hin und heim: settleBoth (#199 I1, das Pendel des Traktors)', () => {
  /** Größte Drehung je Bild wie oben (`maxTurn` dort), mit `seen` (`gait`) und sanftem An- und Abfahren über `ease` */
  function turnOf(c: Curve, arcs: readonly number[], at: number[], low: number[], v: number, ease: number) {
    const len = arcs.length - 1;
    let [pos, turn, last] = [0, 0, c.at(0)];
    while (pos < len) {
      const next = Math.min(len, pos + v * brake(ramp(pos, len, ease), dip(pos, at, SLOW_WIDTH, low)));
      for (let f = 1; f <= FRAMES; f++) {
        const q = c.at(arcAt(arcs, pos + ((next - pos) * f) / FRAMES));
        turn = Math.max(turn, Math.abs(wrap(q.yaw - last.yaw)));
        last = q;
      }
      pos = next;
    }
    return turn;
  }
  /** Dieselbe Strecke heim: rückwärts, die engen Stellen vom anderen Ende gezählt */
  function homeOf(c: Curve, arcs: readonly number[], at: number[], low: number[]) {
    const len = arcs.length - 1;
    const back: Curve = { length: c.length, at: (s) => c.at(c.length - s) };
    return {
      c: back,
      arcs: arcs.map((a) => c.length - a).reverse(),
      at: at.map((p) => len - p).reverse(),
      low: [...low].reverse(),
    };
  }
  // eine Kehre kurz vor dem Ende, heim also kurz nach dem Start: Die Messung gilt für beide Richtungen
  const late = roundPath(
    [
      [0, 0],
      [16, 0],
      [16, 1],
      [13, 1],
    ],
    0.5,
  );
  const l = cellsAlong(late);
  const slow = sharpAt(late, l.arcs);
  const EASE = 4;

  it('hin und heim danach je Bild höchstens TURN, vorher heim mehr', () => {
    const home0 = homeOf(
      late,
      l.arcs,
      slow,
      slow.map(() => 0.4),
    );
    expect(turnOf(home0.c, home0.arcs, home0.at, home0.low, 0.8, EASE)).toBeGreaterThan(TURN);
    const both = settleBoth(late, l.arcs, slow, { speed: 0.8, ease: EASE });
    expect(both).toBeDefined();
    const { at, low } = both!;
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(Math.min(...low)).toBeGreaterThanOrEqual(LOWEST);
    expect(turnOf(late, l.arcs, at, low, 0.8, EASE)).toBeLessThanOrEqual(TURN + 1e-9);
    const home = homeOf(late, l.arcs, at, low);
    expect(turnOf(home.c, home.arcs, home.at, home.low, 0.8, EASE)).toBeLessThanOrEqual(TURN + 1e-9);
  });

  it('heim ohne enge Stelle in der Nähe: dort kommt eine neue dazu (vom anderen Ende gezählt)', () => {
    const both = settleBoth(late, l.arcs, [1], { speed: 0.8, ease: EASE, seen: l.arcs })!;
    expect(both.at.some((p) => slow.some((j) => Math.abs(p - j) <= 1))).toBe(true);
    const home = homeOf(late, l.arcs, both.at, both.low);
    expect(turnOf(home.c, home.arcs, home.at, home.low, 0.8, EASE)).toBeLessThanOrEqual(TURN + 1e-9);
  });

  it('dreht es in keiner Richtung zu stark, bleibt alles, wie es war (undefined)', () => {
    const soft = roundPath(
      [
        [0, 0],
        [20, 0],
        [20, 20],
      ],
      3,
    );
    const s = cellsAlong(soft);
    expect(settleBoth(soft, s.arcs, sharpAt(soft, s.arcs), { speed: 0.8, ease: EASE })).toBeUndefined();
  });
});

describe('Anhänger an der Deichsel: pointAt, leadAt, hitchAt', () => {
  const c = roundPath(
    [
      [0, 0],
      [10, 0],
      [10, 10],
    ],
    3,
  );

  it('pointAt: jenseits der Enden geradeaus weiter', () => {
    expect(pointAt(c, -2)).toEqual({ x: -2, y: 0, yaw: 0 });
    const end = pointAt(c, c.length + 1);
    expect(end.x).toBeCloseTo(10);
    expect(end.y).toBeCloseTo(11);
  });

  it('die Deichsel bleibt gleich lang, auch in der Kurve; der Anhänger schaut zum Zugfahrzeug', () => {
    for (const back of [false, true])
      for (let s = 0; s <= c.length; s += 0.5) {
        const h = hitchAt(c, s, 1.05, back);
        expect(Math.hypot(h.front.x - h.trailer.x, h.front.y - h.trailer.y)).toBeCloseTo(1.05, 3);
        expect(h.trailerYaw).toBeCloseTo(Math.atan2(h.front.y - h.trailer.y, h.front.x - h.trailer.x));
        expect(h.lead).toBeGreaterThanOrEqual(1.05 - 1e-6);
      }
    // rückwärts schaut das Zugfahrzeug zum Anfang
    expect(Math.abs(wrap(hitchAt(c, 5, 1.05, true).front.yaw - Math.PI))).toBeLessThan(1e-6);
    expect(leadAt(c, 3, 0, false)).toBe(0);
  });
});

describe('Der Bogen je Strecke: rememberBend, bendFor, arcOfBend, liftBend', () => {
  const curve = roundPath(
    [
      [0, 0],
      [8, 0],
    ],
    4,
  );
  const { arcs } = cellsAlong(curve);

  it('trägt nur Bögen aus roundPath ein und findet sie wieder', () => {
    const owner = {};
    expect(bendFor(owner)).toBeUndefined();
    expect(rememberBend(owner, { curve, arcs })).toBe(owner);
    expect(bendFor(owner)!.curve).toBe(curve);
    const fake: Curve = { length: 1, at: () => ({ x: 0, y: 0, yaw: 0 }) };
    expect(() => rememberBend({}, { curve: fake, arcs: [0, 1] })).toThrow(/roundPath/);
  });

  it('arcOfBend: vorwärts und rückwärts längs arcs, oder nach arcOf', () => {
    const b: Bend = { curve, arcs };
    expect(arcOfBend(b, 2)).toBeCloseTo(arcs[2]!);
    expect(arcOfBend(b, 2, true)).toBeCloseTo(arcs[arcs.length - 3]!);
    expect(arcOfBend({ ...b, arcOf: (p, back) => (back ? -p : p * 2) }, 3)).toBe(6);
    expect(arcOfBend({ ...b, arcOf: (p, back) => (back ? -p : p * 2) }, 3, true)).toBe(-3);
  });

  it('liftBend: ein stiller Punkt aus roundPath, nur die Höhe', () => {
    const b = liftBend([4, 5], 8, 3.6);
    expect(isRound(b.curve)).toBe(true);
    expect(b.curve.length).toBe(0);
    expect(b.curve.at(0)).toMatchObject({ x: 4, y: 5 });
    expect(b.arcs).toHaveLength(9);
    expect(b.lift).toBe(3.6);
    expect(motionOf(b, [0, 1, 2, 8])).toMatchObject({ kink: 0, turn: 0, jump: 0, back: 0, radius: Infinity });
  });

  it('heightOfBend und motionOf messen den Weg in die Höhe: je Feld gleichmäßig, Höhe je Bild, sanft an und ab', () => {
    const b = liftBend([4, 5], 8, 3.6);
    expect(heightOfBend(b, 0)).toBe(0);
    expect(heightOfBend(b, 4)).toBeCloseTo(1.8);
    expect(heightOfBend(b, 8)).toBeCloseTo(3.6);
    expect(heightOfBend(b, 2, true)).toBeCloseTo(2.7);
    expect(heightOfBend(b, 12)).toBeCloseTo(3.6);
    expect(heightOfBend({ curve: b.curve, arcs: b.arcs }, 4)).toBe(0);
    // sanft: kleine Schritte an den Enden, größere in der Mitte
    const m = motionOf(b, [0, 0.1, 0.5, 1.5, 3, 4.5, 6, 7, 7.6, 7.9, 8]);
    expect(m.climb).toBeCloseTo(0.675);
    expect(m.start).toBeCloseTo(0.045);
    expect(m.end).toBeCloseTo(0.045);
    // ein Sprung im letzten Bild wird gemessen
    expect(motionOf(b, [0, 0.1, 4, 8], true).end).toBeCloseTo(1.8);
    // ohne Weg in die Höhe keine Höhe
    expect(motionOf({ curve: b.curve, arcs: b.arcs }, [0, 4, 8])).toMatchObject({ climb: 0, start: 0, end: 0 });
  });
});

describe('motionOf: fährt es natürlich?', () => {
  const round = roundPath(
    [
      [0, 0],
      [10, 0],
      [10, 10],
    ],
    4,
  );
  const b: Bend = { curve: round, arcs: cellsAlong(round).arcs };
  const frames = (n: number, step: number) => Array.from({ length: n }, (_, i) => i * step);

  it('ein runder Bogen: kein Knick, Halbmesser wie gerundet, Drehung je Bild klein', () => {
    const m = motionOf(b, frames(200, 0.1));
    expect(m.kink).toBeLessThan(0.05 / 4 + 1e-3);
    expect(m.radius).toBeGreaterThan(3.9);
    expect(m.turn).toBeLessThan(0.05);
    expect(m.jump).toBeLessThan(0.2);
    expect(m.back).toBe(0);
  });

  it('ein rechter Winkel ohne Bogen ist ein Knick; zurück und Sprung werden gemessen', () => {
    const sharp: Curve = {
      length: 20,
      at: (s) => (s <= 10 ? { x: s, y: 0, yaw: 0 } : { x: 10, y: s - 10, yaw: Math.PI / 2 }),
    };
    const k: Bend = { curve: sharp, arcs: Array.from({ length: 21 }, (_, i) => i) };
    const m = motionOf(k, [0, 9.95, 10.05, 9, 15]);
    expect(m.kink).toBeCloseTo(Math.PI / 2);
    expect(m.radius).toBeLessThan(0.05);
    expect(m.turn).toBeCloseTo(Math.PI / 2);
    expect(m.back).toBeCloseTo(1.05);
    expect(m.jump).toBeGreaterThan(5);
    // rückwärts gefahren: Schritte zum Anfang hin sind vorwärts
    expect(motionOf(k, [20, 15, 10], false).back).toBeCloseTo(5);
    expect(motionOf(k, [0, 5, 10], true).back).toBe(0);
  });

  it('Einfahrt (#187 E1): wie viele Bilder es am Ende ohne Kurve langsamer als halb so schnell wie gewöhnlich kriecht', () => {
    const line = roundPath(
      [
        [0, 0],
        [40, 0],
      ],
      4,
    );
    const l: Bend = { curve: line, arcs: cellsAlong(line).arcs };
    const run = Array.from({ length: 80 }, (_, i) => i * 0.4); // 0 … 31,6 mit 0,4 je Bild
    // gleichmäßig bis zum Ende: keine Einfahrt
    expect(motionOf(l, run).arrive).toBe(0);
    // danach 20 Bilder mit 0,05 je Bild: 20 Bilder Einfahrt
    const crawl = [...run, ...Array.from({ length: 20 }, (_, i) => 31.6 + (i + 1) * 0.05)];
    expect(motionOf(l, crawl)).toMatchObject({ arrive: 20, settle: 20 });
    // an einem Halt unterwegs (`upto`): die Einfahrt bis zu diesem Bild, danach fährt es gewöhnlich weiter
    const resumed = [...crawl, ...Array.from({ length: 10 }, (_, i) => 32.6 + (i + 1) * 0.4)];
    expect(motionOf(l, resumed)).toMatchObject({ arrive: 0, settle: 0 });
    expect(motionOf(l, resumed, false, crawl.length - 1)).toMatchObject({ arrive: 20, settle: 20 });
    expect(0.05).toBeLessThan(ARRIVE_SLOW * 0.4);
    // langsam in einer engen Kurve zählt nicht (das regelt `TURN`): nur die Bilder nach der letzten Kurve
    const bend = roundPath(
      [
        [0, 0],
        [100, 0],
        [100, 10],
      ],
      0.5,
    );
    const c: Bend = { curve: bend, arcs: cellsAlong(bend).arcs };
    // bis kurz vor die Kurve gewöhnlich, dann langsam durch die Kurve und weiter bis zum Ende
    const fast = Array.from({ length: 248 }, (_, i) => i * 0.4);
    const slowFrames: number[] = [];
    for (let p = fast.at(-1)! + 0.03; p < 104; p += 0.03) slowFrames.push(p);
    const m = motionOf(c, [...fast, ...slowFrames]);
    expect(m.turn).toBeGreaterThan(ARRIVE_TURN);
    expect(m.arrive).toBeGreaterThan(0);
    expect(m.arrive).toBeLessThan(slowFrames.length - 10);
    // die ganze Einfahrt zählt die langsamen Bilder in der Kurve mit: vom Bremsen bis zum Stillstand
    expect(m.settle).toBe(slowFrames.length);
  });
});
