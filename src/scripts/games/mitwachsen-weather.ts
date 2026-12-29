// Wetter von Mitwachsen – rein, ohne DOM, damit testbar. Es wechselt alle 5 Minuten Spielzeit. Auf der Lichtung gibt
// es Sonne, Wolken und sanften Regen; nach dem Regen steht manchmal ein Regenbogen am Himmel. In der Eis-Welt gibt es
// Sonne, leisen Schneefall und Pustewind mit Böen, nie Regen; nach dem Wind glitzert die Luft. In der Wolkenwelt gibt es
// nur Sonne und ab und zu einen kurzen Sonnenregen ohne graue Wolken, danach einen kleinen Regenbogen (#28; das Bild
// zeichnet ihr Paket). In der Kristallgrotte gibt es kein Wetter: Unter Tage regnet es nie, die Luft bleibt still (#67;
// ihr Leben in der Luft – Tropfen, Lichtgeister, Fledermäuse am Abend – zeichnet ihr Paket). In der Lava-Welt gibt es
// Sonne und die Dampfzeit: Die Geysire pusten große weiße Wolken, im Dampf steht ein kleiner Regenbogen (#96, Aufgabe 9;
// das Bild zeichnet ihr Paket), nie Regen, nie Glimmerflocken. In der Wald-Welt wandern Sonnenflecken über den Boden, ab
// und zu weht der Blätterwind oder fällt ein Herbstregen von den Blättern, danach glänzen Pfützen (#147, Aufgabe 8; das
// Bild zeichnet ihr Paket, alles stumm). In der Wüste scheint meist die Sonne, ab und zu weht ein sanfter Sandwind, der
// Sandkörner über die Dünen rieseln lässt (#217 Aufgabe 12; das Bild zeichnet ihr Paket, stumm, die Tiere suchen keinen
// Schutz); Regen, Sandsturm und Hitzeflimmern gibt es dort nicht. Im Pilzwald scheint meist die Sonne, ab und zu fällt
// ein sanfter Nieselregen (`drizzle` wie der Herbstregen des Walds), danach glitzert Tau auf den Hüten; bei Nieselregen
// laufen die Tiere unter die großen Hüte (#298 PZ12; das Bild zeichnet sein Paket, stumm). Kein Gewitter, kein Nebel, nichts Unheimliches. Gleicher Seed, gleicher Tag, gleiche Spielzeit, gleiche Gegend: gleiches Wetter. Jeder Tag beginnt mit
// Sonne. Die Regeln fragen nur, ob die Tiere der Wiese Schutz suchen (Regen bzw. Pustewind); alles andere ist Bild.
// Spezifikation: docs/specs/mitwachsen.md

import { hash } from '../../lib/games/rng';
import type { RegionId } from '../../data/games/mitwachsen';
import type { Climate } from './mitwachsen-world';

export type WeatherKind =
  'sun' | 'clouds' | 'rain' | 'snow' | 'wind' | 'shower' | 'steam' | 'leaves' | 'drizzle' | 'sandwind';
export const BLOCK = 3000; // Takte je Wetter (5 Minuten)
export const FADE = 200; // Takte für den Übergang (20 Sekunden)
export const RAINBOW = 900; // so lange steht der Regenbogen nach dem Regen (1,5 Minuten)
export const SPARKLE = 900; // so lange glitzert die Luft nach dem Pustewind (1,5 Minuten)
export const GUST = 300; // Takte je Böen-Fenster (30 s): in jedem genau eine Böe
export const SHOWER = 450; // so lange fällt der Sonnenregen der Wolkenwelt am Anfang seines Abschnitts (45 s)
export const BOW = 600; // so lange steht danach der kleine Regenbogen (1 Minute)
const EDGE = 50; // Takte zum Ein- und Ausblenden von Sonnenregen und kleinem Regenbogen (5 s)

/** Gegenden mit Sonne und genau einem anderen Wetter zu 25 %: Salz ihrer Reihe und dieses Wetter */
const ONE_IN_FOUR: Partial<Record<RegionId, readonly [number, WeatherKind]>> = {
  wolken: [59, 'shower'],
  lava: [61, 'steam'],
  sand: [73, 'sandwind'],
  pilze: [79, 'drizzle'],
};

/**
 * Wetter eines Abschnitts in einer Gegend; der erste jedes Tages ist sonnig. Lichtung: Sonne 50 %, Wolken 25 %,
 * Regen 25 %. Eis-Welt (eigene Reihe): Sonne 50 %, leiser Schneefall 25 %, Pustewind 25 %, nie Regen. Pustewind gibt
 * es erst, wenn der Pinguin auf der Schneewiese wohnt (`windOk`); vorher scheint an seiner Stelle die Sonne.
 * Wolkenwelt (eigene Reihe): Sonne 75 %, Sonnenregen 25 % (er fällt nur `SHOWER` Takte lang, danach scheint die Sonne).
 * Grotte (#67): immer stille Höhlenluft (`sun`, kein Wetter), nie Regen, ihre Tiere bleiben an ihren Plätzen.
 * Lava-Welt (eigene Reihe, #96 Aufgabe 9): Sonne 75 %, Dampfzeit 25 % (den ganzen Abschnitt lang), nie Regen.
 * Wald-Welt (eigene Reihe, #147 Aufgabe 8): Sonnenflecken 50 % (`sun`, der Normalzustand), Blätterwind 25 % (`leaves`),
 * Herbstregen 25 % (`drizzle`), je den ganzen Abschnitt; nie Gewitter, Nebel, Schnee oder grauer Regen.
 * Wüste (eigene Reihe, #217 Aufgabe 12): Sonne 75 %, sanfter Sandwind 25 % (`sandwind`, den ganzen Abschnitt); nie Regen,
 * nie Sandsturm (den Sturm gibt es nur als Glocke um die Pyramide).
 * Pilzwald (eigene Reihe, #298 PZ12): Sonne 75 %, sanfter Nieselregen 25 % (`drizzle`, den ganzen Abschnitt); nie
 * Gewitter.
 */
export function kindOf(
  seed: number,
  day: number,
  block: number,
  realm: RegionId = 'lichtung',
  windOk = true,
): WeatherKind {
  if (block <= 0 || realm === 'hoehle') return 'sun';
  const one = ONE_IN_FOUR[realm];
  if (one) return hash(seed, day, block, one[0]) % 4 === 3 ? one[1] : 'sun';
  if (realm === 'wald') {
    const roll = hash(seed, day, block, 67) % 4;
    return roll < 2 ? 'sun' : roll === 2 ? 'leaves' : 'drizzle';
  }
  if (realm === 'eis') {
    const roll = hash(seed, day, block, 53) % 4;
    return roll < 2 ? 'sun' : roll === 2 ? 'snow' : windOk ? 'wind' : 'sun';
  }
  const roll = hash(seed, day, block, 31) % 4;
  return roll < 2 ? 'sun' : roll === 2 ? 'clouds' : 'rain';
}

const kindAt = (seed: number, day: number, tick: number, realm: RegionId, windOk: boolean) =>
  kindOf(seed, day, Math.floor(tick / BLOCK), realm, windOk);

/** Regnet es gerade auf der Lichtung? */
export const raining = (seed: number, day: number, tick: number) =>
  kindAt(seed, day, tick, 'lichtung', true) === 'rain';

/** Weht in der Eis-Welt gerade der Pustewind? */
export const windy = (seed: number, day: number, tick: number, windOk = true) =>
  kindAt(seed, day, tick, 'eis', windOk) === 'wind';

/**
 * Suchen die Tiere der Wiese einer Gegend gerade Schutz unter ihrem Unterstand? Auf der Lichtung bei Regen (unter dem
 * Riesenpilz), in der Eis-Welt bei Pustewind (im Iglu), im Pilzwald bei Nieselregen (unter dem Schirmpilz; die Tiere
 * draußen unter die großen Hüte, `coverSpots` in mitwachsen-meadow.ts, #298 PZ12). Im Herbstregen des Walds sucht
 * niemand Schutz. Jede Wiese folgt nur dem Wetter ihrer Gegend.
 */
export function sheltering(seed: number, day: number, tick: number, realm: RegionId, windOk = true): boolean {
  const kind = kindAt(seed, day, tick, realm, windOk);
  if (kind === 'drizzle') return realm === 'pilze';
  return kind === 'rain' || kind === 'wind' || (kind === 'shower' && tick % BLOCK < SHOWER);
}

/**
 * Böe im Fenster eines Takts: Jedes Fenster (`GUST`) hat genau eine, sie beginnt 0 bis 5 s nach seinem Anfang und
 * dauert 6 bis 10 s. So kommt etwa alle 25 bis 35 s eine Böe. Gleicher Seed, Tag und Takt: gleiche Böe.
 */
export function gustOf(seed: number, day: number, tick: number): { start: number; len: number } {
  const w = Math.floor(tick / GUST);
  return { start: w * GUST + (hash(seed, day, w, 72) % 51), len: 60 + (hash(seed, day, w, 71) % 41) };
}

/** Wie stark die Böe gerade bläst (0 … 1, weich an- und abschwellend), unabhängig vom Wetter */
export function gustAt(seed: number, day: number, tick: number): number {
  const { start, len } = gustOf(seed, day, tick);
  const into = tick - start;
  return into < 0 || into >= len ? 0 : Math.sin((Math.PI * into) / len);
}

/** Wie das Wetter aussieht, je 0 … 1; Schneefall, Pustewind, Böe und Glitzerluft gibt es nur in der Eis-Welt */
export type WeatherLook = {
  cloud: number;
  rain: number;
  rainbow: number;
  snow: number; // leiser Schneefall
  wind: number; // Pustewind: eine leichte Brise, die Böen kommen dazu
  gust: number; // Böe gerade
  sparkle: number; // Glitzerluft nach dem Pustewind
  shower?: number; // Sonnenregen der Wolkenwelt (ohne Wolken: Den Himmel dämpft er nicht)
  bow?: number; // kleiner Regenbogen der Wolkenwelt nach dem Sonnenregen
  steam?: number; // Dampfzeit der Lava-Welt: Geysire, weiße Wolken, kleiner Regenbogen (dämpft den Himmel nicht)
  leaves?: number; // Blätterwind der Wald-Welt: Blätter wehen aus den Kronen, der Laubhaufen wird größer
  drizzle?: number; // Herbstregen der Wald-Welt, Nieselregen des Pilzwalds: Tropfen fallen (dämpft den Himmel nur leicht)
  puddle?: number; // nach dem Herbstregen glänzen Pfützen, nach dem Nieselregen glitzert Tau auf den Hüten
  sandwind?: number; // sanfter Sandwind der Wüste: Sandkörner rieseln über die Dünen (dämpft den Himmel nicht)
};

/** Wolken, Regen, Schneefall und Wind je Wetter; Schnee und Wind lassen den Himmel hell (höchstens leicht milchig) */
const LOOKS: Record<WeatherKind, readonly [number, number, number, number]> = {
  sun: [0, 0, 0, 0],
  clouds: [0.7, 0, 0, 0],
  rain: [1, 1, 0, 0],
  snow: [0.15, 0, 1, 0],
  wind: [0.2, 0, 0, 1],
  shower: [0, 0, 0, 0], // Sonnenregen: Tropfen und Regenbogen zeichnet das Paket der Wolkenwelt
  steam: [0, 0, 0, 0], // Dampfzeit: Geysire, Wolken und Regenbogen zeichnet das Paket der Lava-Welt
  leaves: [0, 0, 0, 0], // Blätterwind: Blätter und Laubhaufen zeichnet das Paket der Wald-Welt (den Wind gibt `windAt`)
  drizzle: [0.2, 0, 0, 0], // Herbstregen: etwas gedämpftes Licht, die Tropfen zeichnet das Paket der Wald-Welt
  sandwind: [0, 0, 0, 0], // sanfter Sandwind: die Körner zeichnet das Paket der Wüste (den Wind gibt `windAt`)
};

/** Nach einem Wetter eine Weile Regenbogen bzw. Glitzerluft, weich ein- und ausgeblendet */
const after = (into: number, last: number) => Math.min(1, into / FADE) * Math.min(1, Math.max(0, (last - into) / FADE));

/** 0 … 1 für `t` Takte in einem Fenster der Länge `len`, an beiden Enden `EDGE` Takte weich */
const soft = (t: number, len: number) => (t < 0 || t >= len ? 0 : Math.min(1, t / EDGE, (len - t) / EDGE));

/** Wie das Wetter einer Gegend gerade aussieht, mit weichem Übergang am Anfang jedes Abschnitts */
export function weatherLook(
  seed: number,
  day: number,
  tick: number,
  realm: RegionId = 'lichtung',
  windOk = true,
): WeatherLook {
  const block = Math.floor(tick / BLOCK);
  const into = tick - block * BLOCK;
  const now = kindOf(seed, day, block, realm, windOk);
  const before = kindOf(seed, day, block - 1, realm, windOk);
  const t = Math.min(1, into / FADE);
  const mix = (i: 0 | 1 | 2 | 3) => LOOKS[before][i] + (LOOKS[now][i] - LOOKS[before][i]) * t;
  const wind = mix(3);
  const rainbow = now === 'sun' && before === 'rain' && block > 0 ? after(into, RAINBOW) : 0;
  const sparkle = now !== 'wind' && before === 'wind' && block > 0 ? after(into, SPARKLE) : 0;
  const look = {
    cloud: mix(0),
    rain: mix(1),
    rainbow,
    snow: mix(2),
    wind,
    gust: wind * gustAt(seed, day, tick),
    sparkle,
  };
  // Sonnenregen am Anfang seines Abschnitts, der kleine Regenbogen kommt, während die letzten Tropfen fallen
  if (now === 'shower') return { ...look, shower: soft(into, SHOWER), bow: soft(into - SHOWER + EDGE, BOW) };
  // weich über den Wechsel der Abschnitte (wie Wolken und Regen)
  const share = (k: WeatherKind) => +(now === k) * t + +(before === k) * (1 - t);
  // Dampfzeit der Lava-Welt, sanfter Sandwind der Wüste
  for (const k of ['steam', 'sandwind'] as const) {
    const v = share(k);
    if (v > 0) return { ...look, [k]: v };
  }
  // nach dem Herbstregen glänzen die Pfützen eine Weile
  const puddle = now !== 'drizzle' && before === 'drizzle' && block > 0 ? after(into, RAINBOW) : 0;
  return waldLook(look, share('leaves'), share('drizzle'), puddle);
}

/** Blätterwind, Herbstregen und Pfützen der Wald-Welt dazu, nur was gerade da ist */
function waldLook(look: WeatherLook, leaves: number, drizzle: number, puddle: number): WeatherLook {
  if (!leaves && !drizzle && !puddle) return look;
  return { ...look, ...(leaves > 0 && { leaves }), ...(drizzle > 0 && { drizzle }), ...(puddle > 0 && { puddle }) };
}

/**
 * Wind: überall eine leichte Brise, stärker Richtung Wolken und Wald, bei Wolken und Regen und am stärksten beim
 * Pustewind mit seinen Böen; der Blätterwind der Wald-Welt wiegt die Bäume etwas stärker, der sanfte Sandwind der Wüste
 * die Palmwedel ebenso (0 … 1)
 */
export function windAt(mood: Climate, look: WeatherLook): number {
  const dir = mood.id === 'wolken' ? 0.4 : mood.id === 'wald' ? 0.25 : 0;
  return Math.min(
    1,
    0.15 +
      dir * mood.strength +
      look.cloud * 0.15 +
      look.rain * 0.25 +
      look.wind * 0.5 +
      look.gust * 0.3 +
      (look.leaves ?? 0) * 0.35 +
      (look.sandwind ?? 0) * 0.3,
  );
}
