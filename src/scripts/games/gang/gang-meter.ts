// Test-Gang der Pyramide (#234 P0) – Messung, rein, ohne DOM: Bilder je Sekunde, Bildzeit (Median, 95 %, längste) und
// Verzögerung der Eingabe (vom Tippen bis zum ersten Bild, in dem sich etwas bewegt, und zwar bis zum Beginn des
// nächsten Bildes: Erst dann hat der Browser es gezeigt; das Abschicken allein kostet auf der Grafikkarte fast nichts). Die Anzeige und der Text zum
// Kopieren für den Vater entstehen hier; gemessen wird auf Jonas' Tablet (der Container zeichnet mit Software-WebGL).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

/** Wie viele Bilder die Messung zurückblickt (gut 5 s bei 60 Bildern je Sekunde) */
export const WINDOW = 320;
/** Bilder, die nach einem Wechsel der Einstellung nicht zählen (Shader bauen, Muster laden) */
export const WARMUP = 20;

/** Einstellungen, die der Test vergleicht */
export type GangSettings = {
  view: 'schulter' | 'ich' | 'oben';
  fine: boolean;
  ceiling: boolean;
  dpr: 1 | 1.5;
  autoTurn: boolean;
};

export const DEFAULT_SETTINGS: GangSettings = { view: 'schulter', fine: true, ceiling: true, dpr: 1, autoTurn: false };

export type GangStats = {
  frames: number;
  fps: number;
  p50: number;
  p95: number;
  max: number;
  /** Verzögerung der Eingabe: Median und längste (ms); null ohne Eingabe */
  input: { n: number; p50: number; max: number } | null;
};

/** Wert am Anteil `q` (0 … 1) einer Liste (nächster Rang); 0 ohne Werte */
export function quantile(values: readonly number[], q: number): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1))]!;
}

export class GangMeter {
  private times: number[] = [];
  private inputs: number[] = [];
  private last = 0;
  private skip = WARMUP;
  private waiting: number | null = null;
  private drawn = false; // das erste bewegte Bild nach der Eingabe ist gezeichnet, gezeigt ist es beim nächsten

  /** Alles neu (Einstellung gewechselt): erst nach `WARMUP` Bildern zählt es wieder */
  reset() {
    this.times = [];
    this.inputs = [];
    this.last = 0;
    this.skip = WARMUP;
    this.waiting = null;
    this.drawn = false;
  }

  /** Eingabe zur Zeit `at` (Zeitstempel des Ereignisses); die erste wartende zählt */
  input(at: number) {
    this.waiting ??= at;
  }

  /** Ein neues Bild beginnt (Zeit `now`): Das bewegte Bild nach einer Eingabe ist jetzt gezeigt */
  begin(now: number) {
    if (!this.drawn || this.waiting === null) return;
    this.inputs.push(Math.max(0, now - this.waiting));
    if (this.inputs.length > 64) this.inputs.shift();
    [this.waiting, this.drawn] = [null, false];
  }

  /** Ein Bild ist gezeichnet (Zeit `now` nach dem Zeichnen); `moved`: In ihm hat sich die Figur oder die Kamera bewegt */
  frame(now: number, moved: boolean) {
    if (this.waiting !== null && moved) this.drawn = true;
    const dt = this.last ? now - this.last : 0;
    this.last = now;
    if (!dt) return;
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.times.push(dt);
    if (this.times.length > WINDOW) this.times.shift();
  }

  stats(): GangStats {
    const t = this.times;
    const sum = t.reduce((a, b) => a + b, 0);
    return {
      frames: t.length,
      fps: sum ? (t.length * 1000) / sum : 0,
      p50: quantile(t, 0.5),
      p95: quantile(t, 0.95),
      max: t.length ? Math.max(...t) : 0,
      input: this.inputs.length
        ? { n: this.inputs.length, p50: quantile(this.inputs, 0.5), max: Math.max(...this.inputs) }
        : null,
    };
  }
}

const VIEW_NAME: Record<GangSettings['view'], string> = { schulter: 'Schulter', ich: 'Ich-Sicht', oben: 'von oben' };
const n1 = (v: number) => v.toFixed(1).replace('.', ',');

/** Einstellungen in einer Zeile, wie im Ergebnis */
export const settingsLine = (s: GangSettings) =>
  `${VIEW_NAME[s.view]} · Wände ${s.fine ? 'fein' : 'einfach'} · Decke ${s.ceiling ? 'an' : 'aus'} · ` +
  `Pixel ${n1(s.dpr)} · Schatten aus · Mitdrehen ${s.autoTurn ? 'an' : 'aus'}`;

/** Messwerte in einer Zeile: Bilder je Sekunde, Bildzeit, Eingabe (mit Anzahl `n`, damit leere Zeilen auffallen) */
export function statsLine(st: GangStats): string {
  const input = st.input
    ? `Eingabe ${Math.round(st.input.p50)} ms (max ${Math.round(st.input.max)}, n ${st.input.n})`
    : 'Eingabe – (n 0)';
  return (
    `${n1(st.fps)} B/s · Bildzeit ${n1(st.p50)}/${n1(st.p95)}/${n1(st.max)} ms (Median/95 %/max) · ${input}` +
    ` · ${st.frames} Bilder`
  );
}

/** Eine Zeile der Tabelle aller Messungen (Durchlauf): Einstellung, dann Messwerte */
export type GangRow = { settings: GangSettings; stats: GangStats };

/**
 * Text zum Kopieren: Kopfzeile mit Gerät und Bildschirm, dann je Messung Einstellung und Werte. Der Vater fügt ihn in
 * das Issue oder schickt ihn uns
 */
export function resultText(
  rows: readonly GangRow[],
  device: { ua: string; w: number; h: number; dpr: number },
): string {
  const head = `Test-Gang Pyramide (#234 P0) · ${device.w}×${device.h} px, Gerät-Pixel ${n1(device.dpr)} · ${device.ua}`;
  return [head, ...rows.map((r) => `- ${settingsLine(r.settings)}: ${statsLine(r.stats)}`)].join('\n');
}

/** Alle Kombinationen für den Durchlauf: Schulter/Ich × fein/einfach × Decke an/aus × Pixel 1/1,5 (16 Messungen) */
export function sweep(base: GangSettings = DEFAULT_SETTINGS): GangSettings[] {
  const out: GangSettings[] = [];
  for (const view of ['schulter', 'ich'] as const)
    for (const fine of [true, false])
      for (const ceiling of [true, false])
        for (const dpr of [1, 1.5] as const) out.push({ ...base, view, fine, ceiling, dpr });
  return out;
}

// ——— Messung auf dem Gerät in der echten Pyramide (#234 P11, `&messen=1`, gang/mitwachsen-gang-messen.ts) ——————————————

/** So lange misst „Messen“ an einer Stelle (ms); danach steht die Zeile im Ergebnis */
export const SPOT_MS = 15_000;

/** Eine Messung an einer Stelle des Spiels: Ort, Ansicht, Wände, Werte, dazu die Zeiten des Raus-Knopfs (ms) */
export type SpotRow = {
  place: string;
  view: string;
  walls: 'fein' | 'einfach';
  stats: GangStats;
  raus: number[];
  /** #255 X1e: Zeichenaufrufe je Bild in 3D (Mittel, höchstens); in 2D keine */
  calls?: { mean: number; max: number };
};

/**
 * Die Ansicht, wie das Spiel sie zeichnet: ohne 3D von oben; mit 3D über der Schulter, außer „Kamera bewegen: aus“ oder
 * reduzierte Bewegung (`calm`), dann von oben
 */
export const viewLabel = (three: boolean, calm: boolean): string =>
  three ? (calm ? '3D von oben' : '3D über der Schulter') : '2D von oben';

/** Die Wände, wie das Spiel sie zeichnet: Elternschalter „Feine Wände drinnen: aus“ (`plain`) heißt einfach */
export const wallsLabel = (plain: boolean): SpotRow['walls'] => (plain ? 'einfach' : 'fein');

/** Eine Zeile einer Messung an einer Stelle */
export const spotLine = (r: SpotRow): string =>
  `- ${r.place} · ${r.view} · Wände ${r.walls}: ${statsLine(r.stats)}` +
  (r.calls ? ` · Zeichenaufrufe ${Math.round(r.calls.mean)} (max ${r.calls.max})` : '') +
  (r.raus.length ? ` · Raus ${r.raus.map((t) => Math.round(t)).join('/')} ms` : '');

/**
 * Text zum Kopieren nach der Messung in der echten Pyramide: Kopfzeile mit Gerät und Bildschirm, je Messung eine Zeile,
 * dazu alle Zeiten des Raus-Knopfs (vom Tippen, bis die Figur draußen steht und das warme Abblenden vorbei ist) und
 * die längste
 */
export function spotText(
  rows: readonly SpotRow[],
  raus: readonly number[],
  device: { ua: string; w: number; h: number; dpr: number },
): string {
  const head = `Pyramide auf dem Gerät (#234 P11) · ${device.w}×${device.h} px, Gerät-Pixel ${n1(device.dpr)} · ${device.ua}`;
  const out = raus.length
    ? `Raus-Knopf bis draußen: ${raus.map((t) => Math.round(t)).join(', ')} ms (längste ${Math.round(Math.max(...raus))} ms, Ziel unter 1000)`
    : 'Raus-Knopf: nicht gemessen';
  return [head, ...rows.map(spotLine), out].join('\n');
}
