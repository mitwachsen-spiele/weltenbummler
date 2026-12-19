// Licht und Schatten der feinen Dinge (Entwurf „Feine Grafik“), rein gerechnet für 2D und 3D: Seitenverlauf, helle
// Oberkante, Leuchten kompakter Teile, weicher Fleck unter Körpern und weicher Schatten am Boden neben höheren
// Nachbarn. Gelände bleibt Block: Hier wird nur gerechnet, wie stark etwas abgedunkelt wird, nie eine Textur.

// ---------- Seitenverlauf ----------

/** Leuchtende Teile (`halo`) haben nur die halbe Schattierung: Sie sollen von innen hell wirken */
export const HALO_K = 0.5;

/**
 * Faktoren auf die Farbe der Ecken eines Quaders in 3D (Vertex-Farben, die Beleuchtung kommt dazu): Seiten unten
 * dunkler als oben, die Oberseite hinten etwas heller als vorn – wie der Verlauf in 2D (`faceShade`) und im Entwurf.
 * Leuchtende Teile haben an den Seiten nur die halbe Schattierung; die Oberseite ist bei allen gleich (wie im Entwurf).
 */
export function vertexShade(halo = false): {
  sideTop: number;
  sideBottom: number;
  topFront: number;
  topBack: number;
} {
  const k = halo ? HALO_K : 1;
  return { sideTop: 1, sideBottom: 1 - 0.14 * k, topFront: 1.02, topBack: 1.08 };
}

/**
 * Verlauf über eine Fläche in 2D (Ansicht von vorn), von oben nach unten der Fläche (Seite: Ober- zur Unterkante;
 * Oberseite: hinten nach vorn): Seiten schwarz von 14 % nach 30 % (leuchtende halb), die Oberseite weiß von 10 % nach 2 %
 * (bei allen gleich).
 */
export function faceShade(side: boolean, halo = false): readonly [string, string] {
  const k = halo ? HALO_K : 1;
  const a = (v: number) => +(v * k).toFixed(3);
  return side ? [`rgba(0,0,0,${a(0.14)})`, `rgba(0,0,0,${a(0.3)})`] : ['rgba(255,255,255,.1)', 'rgba(255,255,255,.02)'];
}

// ---------- Helle Oberkante ----------

/** Nur Quader, die groß genug sind, bekommen die helle Kante um ihre Oberseite (sonst wären Pupillen weiße Punkte) */
export const edgeVisible = (w: number, d: number, h: number): boolean => w >= 0.12 && d >= 0.08 && h >= 0.05;
/** Deckkraft der hellen Oberkante (Weiß) */
export const edgeAlpha = (halo = false): number => (halo ? 0.6 : 0.38);
/** Breite der Oberkante in 2D bei Maßstab `scale` (Pixel) */
export const edgeWidth = (scale: number): number => Math.max(0.6, 0.9 * scale);

// ---------- Leuchten ----------

/** Größte Kante eines Teils, das leuchten darf: Lampen, Kristalle, Pilze – keine langen Streifen */
export const HALO_MAX = 0.6;
export const haloCompact = (w: number, d: number, h: number): boolean => Math.max(w, d, h) <= HALO_MAX;
/** Radius des Leuchtens in Feldern (weicher Kreis um die Mitte des Teils) */
export const haloRadius = (w: number, d: number, h: number): number => Math.max(w, d, h) * 1.5;
/** Höchstens so viele Leuchten zugleich (Software-WebGL und 2D bleiben flüssig) */
export const HALO_LIMIT = 64;
/** So viel näher (in Feldern) muss ein neues Leuchten sein, um ein schon gezeigtes zu verdrängen */
export const HALO_HYST = 2;

export type HaloCand = { readonly id: string; readonly x: number; readonly y: number };

/**
 * Welche Leuchten gezeigt werden: die `limit` nächsten zur Figur `focus`. Schon gezeigte (`prev`) zählen um
 * `HALO_HYST` Felder näher, damit beim Laufen am Rand der Auswahl nichts flackert. Gleich weit: nach Kennung.
 */
export function haloPick<T extends HaloCand>(
  cands: readonly T[],
  focus: readonly [number, number],
  prev: ReadonlySet<string>,
  limit = HALO_LIMIT,
): T[] {
  if (cands.length <= limit) return [...cands];
  const key = (c: T) => Math.hypot(c.x - focus[0], c.y - focus[1]) - (prev.has(c.id) ? HALO_HYST : 0);
  return cands
    .map((c) => ({ c, k: key(c) }))
    .sort((a, b) => a.k - b.k || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0))
    .slice(0, limit)
    .map((e) => e.c);
}

// ---------- Weicher Fleck unter Körpern ----------

/** Ab dieser Höhe über dem Boden (Ebenen) ist der Fleck am kleinsten */
const LIFT_FULL = 0.6;
/** Wie weit ein Sprung ist (0 … 1); bei reduzierter Bewegung nur in drei Stufen */
function liftOf(lift: number, reduced: boolean) {
  const t = Math.max(0, Math.min(1, lift / LIFT_FULL));
  return reduced ? Math.round(t * 2) / 2 : t;
}
/** Radius des weichen Flecks unter einem Körper mit Fußabdruck `footprint` (Halbbreite in Feldern) */
export const contactRadius = (footprint: number, lift = 0, reduced = false): number =>
  footprint * 1.35 * (1 - 0.35 * liftOf(lift, reduced));
/** Deckkraft in der Mitte des Flecks: Er wird beim Hüpfen blasser */
export const contactAlpha = (lift = 0, reduced = false): number => 0.32 * (1 - 0.5 * liftOf(lift, reduced));
/** Knick des Flecks: bis hierhin (Anteil des Radius) bleibt er kräftig, dort hat er noch `CONTACT_MID` der Mitte */
export const CONTACT_KNEE = 0.45;
export const CONTACT_MID = 0.75;
/** Deckkraft des Flecks über den Radius (0 Mitte … 1 Rand) als Anteil der Mitte: erst sanft, dann weich auf 0 */
export function contactFall(r: number): number {
  if (r >= 1) return 0;
  const t = Math.max(0, r);
  return t < CONTACT_KNEE ? 1 - (1 - CONTACT_MID) * (t / CONTACT_KNEE) : (CONTACT_MID * (1 - t)) / (1 - CONTACT_KNEE);
}

// ---------- Schatten von Dingen in der Luft (#210 J2) ----------

/**
 * Versatz eines Schattens am Boden je Ebene Höhe (x, y in Feldern), wenn die Sonne in Richtung `toSun` steht (x, Höhe,
 * y wie in der 3D-Ansicht, vom Ziel zur Sonne): Der Schatten liegt der Sonne gegenüber, umso weiter, je höher das Ding
 */
export function sunSlope(toSun: readonly [number, number, number]): [number, number] {
  const up = Math.max(1e-6, toSun[1]);
  return [-toSun[0] / up, -toSun[2] / up];
}

/** Ein geworfener Schatten: Mitte am Boden (x, y), Höhe des Bodens dort `z`, Höhe des Punkts über diesem Boden `lift` */
export type CastSpot = { x: number; y: number; z: number; lift: number };

/** So fein (Ebenen) tastet `castSpot` den Sonnenstrahl ab */
export const CAST_STEP = 0.25;

/**
 * Wo die Sonne den Schatten des Punkts (x, y, Höhe z) hinwirft: Der Strahl läuft vom Punkt weg von der Sonne
 * (`sunSlope`, je Ebene abwärts so weit zur Seite), in Schritten von `CAST_STEP` Ebenen abgetastet, bis er auf den Boden
 * trifft (`groundAt`: Höhe der Oberfläche an einer Stelle, null über dem Himmel) oder in etwas, das dort in der Luft ist
 * (`solidAt`: Laub einer Krone). Der Schatten liegt dann genau dort, wo der Strahl die Höhe des Getroffenen erreicht, so
 * passen Stelle und Höhe zusammen, auch an einer Stufe; an einer Wand liegt er auf ihrer Kante. Null, wo der Strahl keinen Boden trifft (über dem Himmel)
 */
export function castSpot(
  at: { x: number; y: number; z: number },
  slope: readonly [number, number],
  groundAt: (x: number, y: number) => number | null,
  solidAt?: (x: number, y: number, h: number) => boolean,
): CastSpot | null {
  const spot = (h: number): CastSpot => {
    const lift = at.z - h;
    return { x: at.x + lift * slope[0], y: at.y + lift * slope[1], z: h, lift };
  };
  for (let t = 0; t <= at.z + 2; t += CAST_STEP) {
    const s = spot(at.z - t);
    const g = groundAt(s.x, s.y);
    // getroffen: auf der Höhe des Bodens dort; ragt er über die letzte Probe hinaus (eine Wand), auf seine Kante
    if (g !== null && g >= s.z)
      return g < s.z + CAST_STEP || t === 0 ? spot(Math.min(g, at.z)) : wallEdge(spot, groundAt, at.z - t, CAST_STEP);
    if (t > 0 && solidAt?.(s.x, s.y, s.z)) return s;
  }
  return null;
}

/**
 * Kante einer Wand, an die der Strahl zwischen den Höhen `h + step` (davor) und `h` (in der Wand) stößt: halbiert, bis
 * die Stelle auf ein Hundertstel Ebene genau ist; der Schatten liegt dort oben auf der Wand
 */
function wallEdge(
  spot: (h: number) => CastSpot,
  groundAt: (x: number, y: number) => number | null,
  h: number,
  step: number,
): CastSpot {
  let [outside, inside] = [h + step, h];
  let g = groundAt(spot(inside).x, spot(inside).y)!;
  while (outside - inside > 0.01) {
    const mid = (outside + inside) / 2;
    const m = spot(mid);
    const at = groundAt(m.x, m.y);
    if (at !== null && at >= mid) [inside, g] = [mid, at];
    else outside = mid;
  }
  const s = spot(inside);
  return { ...s, z: g, lift: s.z + s.lift - g };
}

/**
 * Ab so viel über dem Boden (Ebenen) blendet ein Ding in der Luft (`RideBody.aloft`) seinen gemalten Schatten ein; bis
 * `AIR_SOLO` wird er stufenlos kräftiger (`airFade`), der echte Schatten bleibt so lange daneben
 */
export const AIR_FROM = 0.3;
/** Ab so viel über dem Boden (Ebenen) ist der gemalte Schatten voll da, und der echte ist aus (kein Wechsel in einem Bild) */
export const AIR_SOLO = 1;
/** Ab dieser Höhe über dem Boden (Ebenen) ist der gemalte Schatten am kleinsten und blassesten */
export const AIR_FULL = 8;
/** Kleinere Dinge (halbe Breite in Feldern) werfen in der Luft keinen gemalten Schatten (Funken, Tropfen, Blätter) */
export const AIR_MIN = 0.18;
/** Einblenden des gemalten Schattens über die Höhe (0 bis `AIR_FROM`, smoothstep bis 1 bei `AIR_SOLO`) */
export function airFade(lift: number): number {
  const t = Math.max(0, Math.min(1, (lift - AIR_FROM) / (AIR_SOLO - AIR_FROM)));
  return t * t * (3 - 2 * t);
}
const airT = (lift: number) => Math.max(0, Math.min(1, (lift - AIR_SOLO) / (AIR_FULL - AIR_SOLO)));
/**
 * Radius des gemalten Schattens eines Dings mit halber Breite `half` in der Höhe `lift`: größer als das Ding (der weiche
 * Rand, `airFall`, lässt ihn so groß wirken wie es), je höher, desto kleiner (bis 105 % der halben Breite, dann wirkt er
 * deutlich kleiner als das Ding)
 */
export const airRadius = (half: number, lift: number): number => half * (1.4 - 0.35 * airT(lift));
/**
 * Deckkraft in der Mitte: blasser, je höher (von 0,6 bis 0,45), unten eingeblendet (`airFade`). Kräftiger als der Fleck
 * unter einem Körper (0,32), weil er weicher ausläuft und frei auf dem Boden liegt; auch ganz oben deutlich zu sehen
 */
export const airAlpha = (lift: number): number => airFade(lift) * airTone(lift);
/** Deckkraft in der Mitte ohne das Einblenden: 0,6 bis `AIR_SOLO`, dann blasser bis 0,45 bei `AIR_FULL` */
export const airTone = (lift: number): number => 0.6 - 0.15 * airT(lift);
/** Bis hierhin (Anteil des Radius) bleibt der gemalte Schatten voll, dann läuft er weich (smoothstep) auf 0 aus */
export const AIR_KNEE = 0.35;
/** Deckkraft über den Radius (0 Mitte … 1 Rand) als Anteil der Mitte: weicher als der Fleck unter einem Körper */
export function airFall(r: number): number {
  if (r >= 1) return 0;
  const t = Math.max(0, (r - AIR_KNEE) / (1 - AIR_KNEE));
  return 1 - t * t * (3 - 2 * t);
}

// ---------- Weicher Schatten am Boden neben Höherem ----------

/** Um so viel muss ein Nachbar höher sein (Block oder stehendes Ding), damit am Boden ein Schatten liegt */
export const EDGE_RISE = 0.5;
/** Streifen in 2D: von der Kante `depth` Felder nach innen, Deckkraft an der Kante, Farbe (RGB) */
export const EDGE_STRIP = { depth: 0.35, alpha: 0.3, rgb: '20,24,34' } as const;
/** Abdunkeln einer Ecke in 3D, ganz eingeschlossen (zwei Seiten); eine Seite oder nur schräg 45 %, Seite und schräg 90 % */
export const EDGE_AO = 0.3;

/** Richtung zu einem Nachbarn: links, rechts, hinten, vorn */
export type GroundEdge = readonly [-1 | 0 | 1, -1 | 0 | 1];
const AROUND: readonly GroundEdge[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/**
 * Kanten eines Bodenfelds, an denen ein höherer Nachbar steht. `heightAt` gibt die Höhe der Oberseite (samt
 * stehendem Ding) oder `null`, wo kein Boden ist (Wasser, Lava, Himmel): Dort liegt kein Schatten, und daneben wirft
 * nichts einen. Nur die vier Seiten zählen, nicht die Ecken (schräge Nachbarn): für den Streifen in 2D (`EDGE_STRIP`);
 * die Ecken in 3D rechnet `cornerShade` samt schräger Nachbarn.
 */
export function groundEdges(heightAt: (x: number, y: number) => number | null, x: number, y: number): GroundEdge[] {
  const h = heightAt(x, y);
  if (h === null) return [];
  return AROUND.filter(([dx, dy]) => {
    const n = heightAt(x + dx, y + dy);
    return n !== null && n >= h + EDGE_RISE;
  });
}

/** Faktoren der vier Ecken der Oberseite eines Bodenfelds, benannt nach ihrer Lage (x0y0 = links hinten) */
export type Corners = { readonly x0y0: number; readonly x1y0: number; readonly x1y1: number; readonly x0y1: number };

/**
 * Weicher Schatten des Bodenfelds (x, y) in 3D, je Ecke seiner Oberseite (wie Umgebungsverdeckung bei Voxeln): Jede
 * Ecke zählt die beiden Nachbarn an ihren Seiten und den schrägen dazwischen, die höher sind (`groundEdges`). So haben
 * Felder, die sich eine Ecke teilen, dort denselben Faktor, auch am Ende einer Mauer (sonst eine harte Stufe entlang
 * der Feldgrenze). Die Textur des Bodens bleibt, nur die Farbe der Ecke ändert sich. Ohne Boden (null) bleibt alles 1.
 */
export function cornerShade(
  heightAt: (x: number, y: number) => number | null,
  x: number,
  y: number,
  strength = EDGE_AO,
): Corners {
  const h = heightAt(x, y);
  const high = (dx: number, dy: number) => {
    const n = h === null ? null : heightAt(x + dx, y + dy);
    return n !== null && h !== null && n >= h + EDGE_RISE ? 1 : 0;
  };
  const corner = (sx: -1 | 1, sy: -1 | 1) => {
    const a = high(sx, 0),
      b = high(0, sy);
    const n = a && b ? 3 : a + b + high(sx, sy);
    return 1 - strength * Math.min(1, n * 0.45);
  };
  return { x0y0: corner(-1, -1), x1y0: corner(1, -1), x1y1: corner(1, 1), x0y1: corner(-1, 1) };
}

// ---------- Weiche Ränder flacher Marken (Spuren, Fleck am Halt) ----------

/** Ab dieser Länge (Felder) läuft eine Marke ins Nachbarfeld weiter (Kufenspur): Diese Achse bleibt hart, sonst Lücken */
export const MARK_FULL = 0.95;
/** Anteil der weichen Fläche je Seite, über den die Maske ausläuft (die alte Kante liegt in der Mitte dieses Saums) */
export const MARK_RAMP = 0.25;
/** Deckkraft des äußeren Saums in 2D (Anteil der Deckkraft der Marke) */
export const MARK_FRINGE = 0.4;

/** Läuft die Marke auf dieser Achse weich aus? (nicht über die ganze Länge eines Felds) */
export const softAxis = (len: number): boolean => len < MARK_FULL;

/**
 * Eine weiche Achse: von `at` aus `len` lang, gewachsen um den Saum; `t0`/`t1` Koordinate in der Maske (0 … 1). Der Saum
 * bleibt im eigenen Feld (sonst malt er in 2D über Dinge der Reihe davor und hängt in 3D über tieferem Nachbarboden in
 * der Luft): Liegt die Marke nah am Feldrand, wächst sie nur so weit, der Verlauf liegt dann weiter innen.
 */
function axis(at: number, len: number): readonly [number, number, number, number] {
  if (!softAxis(len)) return [at, len, 0.5, 0.5]; // hart: mitten im vollen Teil der Maske
  const field = Math.floor(at + 1e-9);
  const room = Math.max(0, Math.min(at - field, field + 1 - (at + len)));
  const grow = Math.min((len * MARK_RAMP) / (2 * (1 - MARK_RAMP)), room);
  return [at - grow, len + 2 * grow, 0, 1];
}

/**
 * Flache Marke [x, y, Breite, Tiefe] mit weichem Rand: um den Saum gewachsen (die alte Kante liegt mitten im Verlauf,
 * so bleibt sie gleich groß) und die Koordinaten in der Maske (`markMask`) je Achse. Achsen über die Länge eines Felds
 * bleiben hart (`softAxis`)
 */
export function softMark(x: number, y: number, w: number, d: number) {
  const [sx, sw, u0, u1] = axis(x, w);
  const [sy, sd, v0, v1] = axis(y, d);
  return { x: sx, y: sy, w: sw, d: sd, u: [u0, u1] as const, v: [v0, v1] as const };
}

/** Verlauf am Rand der Maske: 0 an der Kante, 1 nach `MARK_RAMP`, weich (smoothstep) */
function ramp(t: number): number {
  const s = Math.max(0, Math.min(1, Math.min(t, 1 - t) / MARK_RAMP));
  return s * s * (3 - 2 * s);
}

/** Maske einer weichen Marke (n × n, RGBA, weiß, Deckkraft im Alphakanal): Mitte voll, Rand läuft je Achse aus */
export function markMask(n = 32): Uint8Array {
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      data.set([255, 255, 255, Math.round(255 * ramp((x + 0.5) / n) * ramp((y + 0.5) / n))], (y * n + x) * 4);
  return data;
}

/**
 * 2D in zwei Lagen statt einer Maske: zuerst der gewachsene Saum, dann die Marke selbst. Deckkraft beider Lagen so,
 * dass die Mitte genau `alpha` hat: [Saum, Marke]
 */
export function fringeAlpha(alpha: number): readonly [number, number] {
  const outer = alpha * MARK_FRINGE;
  return [outer, 1 - (1 - alpha) / (1 - outer)];
}
