// Buch der Orte, die antworten – rein, ohne DOM: Welcher Ort zuletzt wann geantwortet hat, je Feld, mit der Zahl seines
// Ereignisses. Daraus zeichnen die Ansichten die Antworten (`answering`), und ein Ort antwortet nicht noch einmal,
// solange er antwortet (`busy`, kein Dauerfeuer). Gemeinsam für die Orte der Wüste (worlds/sand/mitwachsen-sand-orte.ts)
// und der Wasserwelt (worlds/wasser/mitwachsen-wasser-orte.ts, #235 W6); das Ereignis selbst schickt jede Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wüstenwelt“ und „Die Wasserwelt“, Orte)

/** Ein Ort, der gerade antwortet: Feld, Art, Zahl des Ereignisses (`n`) und wie weit (0 … 1) */
export type Answer<O extends string> = { x: number; y: number; what: O; n: number; p: number };

export type AnswerBook<O extends string> = {
  /** Die Orte, die zur Zeit `tick` (plus `frac` eines Takts) gerade antworten */
  answering: (tick: number, frac?: number) => Answer<O>[];
  /** Antwortet ein Ort der Art `what` (auf dem Feld `k` "x,y" oder, ohne `k`, irgendwo) gerade? */
  busy: (tick: number, what: O, k?: string) => boolean;
  /** Ein Ort antwortet ab `tick` auf dem Feld (x, y); antwortet er als Ganzes, endet seine vorige Antwort anderswo */
  tell: (tick: number, what: O, x: number, y: number, n?: number) => void;
  /** Einträge aus einem früheren Spiel vergessen (eine neue oder gewechselte Welt beginnt wieder bei Takt 0) */
  forgetLater: (tick: number) => void;
  /** Alles vergessen (für Tests und eine neue Welt) */
  forget: () => void;
};

/**
 * Ein Buch für die Orte einer Welt: `ticks` je Art, wie lange (Takte zu 0,1 s) sie antwortet; `whole` die Arten, die
 * als Ganzes antworten (nicht je Feld); `later` vergisst dazu die eigenen Erinnerungen der Welt, die nach `tick` liegen
 */
export function answerBook<O extends string>(
  ticks: Readonly<Record<O, number>>,
  whole: ReadonlySet<O>,
  later?: (tick: number) => void,
): AnswerBook<O> {
  const told = new Map<string, { what: O; tick: number; n: number }>();
  const forgetLater = (tick: number) => {
    for (const [k, a] of told) if (a.tick > tick) told.delete(k);
    later?.(tick);
  };
  return {
    answering: (tick, frac = 0) => {
      forgetLater(tick);
      const out: Answer<O>[] = [];
      for (const [k, a] of told) {
        const p = (tick - a.tick + frac) / ticks[a.what];
        if (p < 0 || p >= 1) continue;
        const [x, y] = k.split(',').map(Number) as [number, number];
        out.push({ x, y, what: a.what, n: a.n, p });
      }
      return out;
    },
    busy: (tick, what, k) => {
      forgetLater(tick);
      for (const [at, a] of told)
        if (a.what === what && (!k || at === k) && tick >= a.tick && tick - a.tick < ticks[what]) return true;
      return false;
    },
    tell: (tick, what, x, y, n = 0) => {
      if (whole.has(what)) for (const [at, a] of told) if (a.what === what) told.delete(at);
      told.set(`${x},${y}`, { what, tick, n });
    },
    forgetLater,
    forget: () => told.clear(),
  };
}
