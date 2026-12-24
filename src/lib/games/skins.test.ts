import { describe, expect, it } from 'vitest';
import { SKINS, SKIN_COLS, SKIN_PERIOD, SKIN_UPRIGHT, skinAtlas, skinCell, skinPixels, type Skin } from './skins';

/** Kennzahlen einer Kachel: mittlere und größte Deckkraft (0 … 1), ob alles Grau ist */
function stats(px: Uint8ClampedArray) {
  let sum = 0,
    max = 0,
    gray = true;
  for (let i = 0; i < px.length; i += 4) {
    sum += px[i + 3]!;
    max = Math.max(max, px[i + 3]!);
    if (px[i] !== px[i + 1] || px[i] !== px[i + 2]) gray = false;
  }
  return { mean: sum / (px.length / 4) / 255, max: max / 255, gray };
}

describe('Feine Oberflächen (Skins)', () => {
  it('kennt siebzehn Muster, jedes mit eigener Stelle im Atlas und einer Periode', () => {
    expect(SKINS).toHaveLength(17);
    const cells = new Set(SKINS.map((s) => skinCell(s).join(',')));
    expect(cells.size).toBe(17);
    for (const s of SKINS) expect(SKIN_PERIOD[s]).toBeGreaterThan(0.3);
    expect(SKIN_PERIOD.fell).toBeLessThan(SKIN_PERIOD.quilt); // Fell fein, Steppdecke grob
  });

  it('zeichnet jedes Muster leise und neutral: Grau mit Deckkraft, nie deckend, nie leer', () => {
    const bad: string[] = [];
    for (const s of SKINS) {
      const { mean, max, gray } = stats(skinPixels(s));
      if (!gray) bad.push(`${s}: nicht grau`);
      if (mean <= 0.002 || mean > 0.45) bad.push(`${s}: mittlere Deckkraft ${mean.toFixed(3)}`);
      if (max <= 0.05 || max > 0.96) bad.push(`${s}: größte Deckkraft ${max.toFixed(3)}`);
    }
    expect(bad).toEqual([]);
  });

  it('ist deterministisch: gleiche Pixel bei jedem Aufruf', () => {
    for (const s of ['fell', 'holz', 'eisblock'] satisfies Skin[]) expect(skinPixels(s)).toEqual(skinPixels(s));
  });

  it('unterscheidet die Muster voneinander', () => {
    const keys = new Set(SKINS.map((s) => Array.from(skinPixels(s, 16)).join(',')));
    expect(keys.size).toBe(SKINS.length);
  });

  it('kachelt nahtlos: Die Ränder gegenüber passen so gut zueinander wie Nachbarzeilen im Inneren', () => {
    const n = 64;
    const bad: string[] = [];
    for (const s of SKINS) {
      const px = skinPixels(s, n);
      const a = (x: number, y: number) => px[(y * n + x) * 4 + 3]!;
      const diff = (f: (i: number) => number) => {
        let d = 0;
        for (let i = 0; i < n; i++) d += Math.abs(f(i));
        return d / n;
      };
      // Sprung über die Naht (Zeile n−1 → 0, Spalte n−1 → 0) gegen den mittleren Sprung zwischen zwei Zeilen innen
      const seam = Math.max(
        diff((i) => a(i, n - 1) - a(i, 0)),
        diff((i) => a(n - 1, i) - a(0, i)),
      );
      let inner = 0;
      for (let y = 1; y < n; y++) inner += diff((i) => a(i, y - 1) - a(i, y));
      for (let x = 1; x < n; x++) inner += diff((i) => a(x - 1, i) - a(x, i));
      inner /= 2 * (n - 1);
      if (seam > inner * 3 + 4) bad.push(`${s}: Naht ${seam.toFixed(1)} gegen ${inner.toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  });

  it('kachelt ohne Nahtstreifen: Randzeilen und -spalten decken so stark wie die im Inneren', () => {
    // Eine Linie über die ganze Kachel darf ihre Enden an der Naht nicht doppelt decken (sonst ein dunklerer Strich alle
    // Kachellängen). Steppdecke, Eisblock, Bodenplatte (Fuge Feld an Feld) und das Band (Ränder oben und unten) haben ihre
    // Nähte gewollt am Rand.
    const n = 64;
    const bad: string[] = [];
    const edged = new Set<Skin>(['quilt', 'eisblock', 'platte', 'platte2', 'platte3', 'band']);
    for (const s of SKINS.filter((s) => !edged.has(s))) {
      const px = skinPixels(s, n);
      const a = (x: number, y: number) => px[(y * n + x) * 4 + 3]!;
      const mean = (f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i)).reduce((p, c) => p + c) / n;
      for (const [name, line] of [
        ['Zeile', (k: number) => mean((i) => a(i, k))],
        ['Spalte', (k: number) => mean((i) => a(k, i))],
      ] as const) {
        const inner = Array.from({ length: n - 2 }, (_, k) => line(k + 1));
        const m = inner.reduce((p, c) => p + c) / inner.length;
        const sd = Math.sqrt(inner.reduce((p, c) => p + (c - m) ** 2, 0) / inner.length);
        for (const k of [0, n - 1])
          if (Math.abs(line(k) - m) > 2 * sd + 0.5)
            bad.push(`${s}: ${name} ${k} ${line(k).toFixed(1)} gegen ${m.toFixed(1)} ± ${sd.toFixed(1)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('legt alle Muster in einen Atlas aus Kacheln, jede an ihrer Stelle', () => {
    const size = 16;
    const { pixels, cols, rows } = skinAtlas(size);
    expect(cols).toBe(SKIN_COLS);
    expect(cols * rows).toBeGreaterThanOrEqual(SKINS.length);
    expect(pixels).toHaveLength(cols * rows * size * size * 4);
    const width = cols * size;
    for (const s of SKINS) {
      const tile = skinPixels(s, size);
      const [c, r] = skinCell(s);
      const row = (y: number) =>
        Array.from(
          pixels.subarray(((r * size + y) * width + c * size) * 4, ((r * size + y) * width + (c + 1) * size) * 4),
        );
      expect(row(0)).toEqual(Array.from(tile.subarray(0, size * 4)));
      expect(row(size - 1)).toEqual(Array.from(tile.subarray((size - 1) * size * 4)));
    }
  });
});

describe('Muster drinnen (#234 P7): Sandstein, Platte, Band', () => {
  /** mittlere Deckkraft (0 … 255) einer Zeile `y` und einer Spalte `x` */
  const rowOf = (px: Uint8ClampedArray, y: number, n = 64) =>
    Array.from({ length: n }, (_, x) => px[(y * n + x) * 4 + 3]!).reduce((a, b) => a + b) / n;
  const colOf = (px: Uint8ClampedArray, x: number, n = 64) =>
    Array.from({ length: n }, (_, y) => px[(y * n + x) * 4 + 3]!).reduce((a, b) => a + b) / n;

  it('stehen hinter den zwölf älteren Mustern: Jedes ältere behält seine Stelle im Atlas', () => {
    expect(SKINS.slice(12)).toEqual(['sandstein', 'platte', 'band', 'platte2', 'platte3']);
    expect(skinCell('fell')).toEqual([0, 0]);
    expect(skinCell('eisblock')).toEqual([3, 2]);
    expect(skinCell('band')).toEqual([2, 3]);
  });

  it('Ziegel und Platten liegen Feld an Feld (eine Kachel je Feld), das Band ist so hoch wie eine Kachel', () => {
    expect(SKIN_PERIOD.sandstein).toBe(1);
    expect(SKIN_PERIOD.platte).toBe(1);
    // zwei Kacheln je Feld: Das Band endet an jeder Wand nach ganzen Kacheln, kein Zeichen wird abgeschnitten
    expect(Number.isInteger(1 / SKIN_PERIOD.band)).toBe(true);
  });

  it('Sandstein: vier Lagen mit Fugen im Inneren, versetzte Stoßfugen, ruhig (wenig Deckkraft)', () => {
    const px = skinPixels('sandstein');
    const rows = Array.from({ length: 64 }, (_, y) => rowOf(px, y));
    const mean = rows.reduce((a, b) => a + b) / 64;
    // Lagerfugen bei 4, 20, 36, 52: deutlich mehr Deckkraft als der Durchschnitt, der Rand der Kachel nicht
    for (const y of [4, 20, 36, 52]) expect(rows[y]!).toBeGreaterThan(mean * 1.8);
    expect(rows[0]!).toBeLessThan(mean * 1.4);
    expect(rows[63]!).toBeLessThan(mean * 1.4);
    // Stoßfugen: In der ersten Lage bei 8 und 40, in der zweiten um 16 versetzt
    const a = (x: number, y: number) => px[(y * 64 + x) * 4 + 3]!;
    const lage = (y0: number, x: number) =>
      Array.from({ length: 10 }, (_, k) => a(x, y0 + 3 + k)).reduce((p, c) => p + c);
    expect(lage(4, 8)).toBeGreaterThan(lage(4, 24) * 1.6);
    expect(lage(20, 24)).toBeGreaterThan(lage(20, 8) * 1.6);
    expect(rows.reduce((p, c) => p + c) / 64 / 255).toBeLessThan(0.14);
  });

  it('Platte in drei Spielarten: die Fuge liegt auf dem Rand (Platte an Platte), innen leise', () => {
    for (const s of ['platte', 'platte2', 'platte3'] as const) {
      const px = skinPixels(s);
      expect(rowOf(px, 0), s).toBeGreaterThan(rowOf(px, 32) * 3);
      expect(colOf(px, 0), s).toBeGreaterThan(colOf(px, 32) * 3);
      let inner = 0;
      for (let y = 4; y < 60; y++) inner += rowOf(px, y);
      expect(inner / 56 / 255, s).toBeLessThan(0.08);
      expect(SKIN_PERIOD[s]).toBe(1);
    }
  });

  it('Platte: die Spielarten unterscheiden sich innen (Riss an anderer Stelle, ohne Riss), Fuge und Lippe gleich', () => {
    // Review P7: nicht auf jeder Platte derselbe Riss an derselben Stelle
    const a = skinPixels('platte'),
      b = skinPixels('platte2'),
      c = skinPixels('platte3');
    /** dunkle Striche (Riss; die meiste Körnung ist leiser) im Viertel ab (x0, y0) */
    const ink = (px: Uint8ClampedArray, x0: number, y0: number) => {
      let n = 0;
      for (let y = y0; y < y0 + 28; y++)
        for (let x = x0; x < x0 + 28; x++) if (px[(y * 64 + x) * 4]! < 128 && px[(y * 64 + x) * 4 + 3]! > 25) n++;
      return n;
    };
    // der Riss der ersten oben rechts, der zweiten unten links, die dritte ohne
    expect(ink(a, 34, 4)).toBeGreaterThan(ink(b, 34, 4) + 10);
    expect(ink(b, 4, 34)).toBeGreaterThan(ink(a, 4, 34) + 10);
    expect(ink(c, 34, 4) + ink(c, 4, 34)).toBeLessThan(Math.min(ink(a, 34, 4), ink(b, 4, 34)));
    // Fuge oben und links gleich in allen (so laufen sie Feld an Feld weiter)
    for (const px of [b, c]) {
      expect(Math.abs(rowOf(px, 0) - rowOf(a, 0))).toBeLessThan(6);
      expect(Math.abs(colOf(px, 0) - colOf(a, 0))).toBeLessThan(6);
    }
  });

  it('Band: oben und unten ein Rand, dazwischen zwei Reihen Bildzeichen, die ein Oben haben', () => {
    const px = skinPixels('band');
    const rows = Array.from({ length: 64 }, (_, y) => rowOf(px, y));
    // Rand oben und unten, Trennlinie in der Mitte
    expect(rows[1]!).toBeGreaterThan(80);
    expect(rows[62]!).toBeGreaterThan(80);
    expect(Math.max(rows[31]!, rows[32]!)).toBeGreaterThan(30);
    // in jeder Reihe Zeichen: in der Mitte der Reihe viel mehr Deckkraft als im Leerraum am Rand der Reihe
    const reihe = (y0: number, y1: number) => rows.slice(y0, y1).reduce((a, b) => a + b) / (y1 - y0);
    expect(reihe(14, 24)).toBeGreaterThan(reihe(5, 8) * 4);
    expect(reihe(40, 52)).toBeGreaterThan(reihe(56, 59) * 4);
    // auf den Kopf gestellt sähe es anders aus (Vogel, Katze, Skarabäus mit Kugel): darum `SKIN_UPRIGHT`
    const flipped = Array.from({ length: 64 }, (_, y) => rows[63 - y]!);
    expect(flipped.reduce((d, v, y) => d + Math.abs(v - rows[y]!), 0)).toBeGreaterThan(200);
    expect(SKIN_UPRIGHT.has('band')).toBe(true);
    expect(SKIN_UPRIGHT.has('sandstein') || SKIN_UPRIGHT.has('platte')).toBe(false);
  });

  it('Band: sechs eigene Bildzeichen in drei Spalten, jede Spalte gezeichnet, zwischen ihnen Luft', () => {
    const px = skinPixels('band');
    const a = (x: number, y: number) => px[(y * 64 + x) * 4 + 3]!;
    for (const [y0, y1] of [
      [8, 29],
      [35, 57],
    ] as const)
      for (let c = 0; c < 3; c++) {
        const cx = Math.round(((c + 0.5) * 64) / 3);
        let ink = 0,
          gap = 0;
        const mid = (y0 + y1) / 2;
        let rows = 0;
        for (let y = y0; y < y1; y++) {
          for (let x = cx - 6; x <= cx + 6; x++) ink += a(x, y);
          // auf der Grenze zwischen zwei Zeichen, über und unter dem kleinen Trennpunkt
          if (Math.abs(y + 0.5 - mid) > 3) {
            gap += a(Math.round((c * 64) / 3), y);
            rows++;
          }
        }
        expect(ink / (13 * (y1 - y0))).toBeGreaterThan((gap / rows) * 3);
      }
  });
});
