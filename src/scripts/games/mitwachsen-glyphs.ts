// Kleine Pixel-Zeichen über der Welt und in der Leiste (Herz, Note, Zzz, Fragezeichen) und Funken, die bei
// Begegnungen aufspringen, mit ihren Farben. Gleich für 2D und die Ebene über 3D.

import { PUMPKIN_SPARKS, type RegionId } from '../../data/games/mitwachsen';
import { APPLE_SPARKS } from '../../data/games/mitwachsen-apfel';
import { OASE_SPARKS } from '../../data/games/mitwachsen-oase';
import { ERDBEER_SPARKS } from '../../data/games/mitwachsen-erdbeere';
import { STRAND_SPARKS } from '../../data/games/mitwachsen-strand';
import { FISH_SPARKS } from '../../data/games/mitwachsen-eis';
import { SHROOM_SPARKS } from '../../data/games/mitwachsen-hoehle';
import { WOLKEN_SPARKS } from '../../data/games/mitwachsen-wolken';

/** Funke: Bildschirmpunkt, Geschwindigkeit, Lebensdauer in Bildern (bei 60 Hz), Farbe, Größe; `still` fliegt nicht */
export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
  still?: true;
  /**
   * Weiches Wölkchen statt eines Funkens (Dampf am Rand der Lava): rund und halb durchsichtig, ohne Schwerkraft; es
   * wartet `wait` Bilder unsichtbar, wächst je Bild um `grow` und verblasst über seine Lebenszeit `full`
   */
  soft?: { wait: number; grow: number; full: number };
  /**
   * Blatt, das aus dem Tannendickicht der Wald-Welt fällt (#147 Aufgabe 2), oder Sandkorn, das vom Sandberg der
   * Wüstenwelt rieselt (#217 Aufgabe 2b): langsam und gleichmäßig, ohne Schwerkraft, pendelt dabei sacht hin und her
   * (`sway` Punkte weit) und verblasst am Ende; flach gezeichnet, breiter als hoch
   */
  leaf?: { sway: number };
};

export const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
export const NOTE = ['..kkkk', '..k..k', '..k..k', 'kkk.kk', 'kkk.kk'];
export const ZZZ = ['zzzz', '..z.', '.z..', 'zzzz'];
/** Kleiner Vogel, der aus der Hecke am Rand der Lichtung schaut (Issue 41), und sein Auge */
export const BIRD = ['.###..', '######', '.####.', '..##..'];
export const BIRD_EYE = ['......', '.#....'];
/** Seine Farbe: warmes Braun, kein Gold */
export const BIRD_COLOR = '#8a5a34';
export const ASK = ['.qqq.', 'q...q', '...q.', '..q..', '.....', '..q..']; // Fragezeichen über verlorenen Tieren

/**
 * Farben der Funken: Handgriffe an Busch, Fischkiste, Pilzbeet und Wasser, dann an Futtertrog, Eisschale, Pilzschale und
 * Wassertrog; dazu die
 * kleine Schneewolke, mit der der verlaufene Pinguin auftaucht, und der Einzug auf der Wiese je Gegend
 */
export const SPARKS = {
  pick: ['#c8323a', '#ef5b5b', '#3f9a3c'],
  catch: FISH_SPARKS.catch,
  gather: SHROOM_SPARKS.gather,
  fill: ['#3f8fd8', '#7fc0f0', '#ffffff'],
  berries: ['#c8323a', '#ef5b5b', '#ffd47e'],
  fish: FISH_SPARKS.feed,
  pilze: SHROOM_SPARKS.feed,
  pour: ['#3f8fd8', '#7fc0f0', '#ffd47e'],
  snow: ['#ffffff', '#dfe9f2', '#bfe6f5'],
  lichtung: ['#ffd47e', '#ffffff', '#6cc46f'], // ein Tier zieht auf der Wiese der Lichtung ein
  eis: ['#7fd6ff', '#ffffff', '#3f8fd8'], // … auf der Schneewiese: eine Funkenwolke in Eisblau
  hoehle: ['#b48cf0', '#ffffff', '#a07cff'], // … in der Grotte: Lila wie ihr Portal
  wolken: WOLKEN_SPARKS, // … auf der Kuschelwolke: Weiß und Pastell
  lava: ['#ffffff', '#fff0b8', '#f2c27a'], // … im Dampftal: Weiß, Vanille und Honig
  wald: ['#ffd47e', '#ffffff', '#7fdc6a'], // … am Waldbett: Sonnengold, Weiß und Grün wie sein Portal
  sand: ['#ffd98a', '#ffffff', '#ecd9a2'], // … auf der Wiese der Oase: Vanille, Weiß und Sand wie das Sandtor (#217)
  pyramide: ['#ecd9a2', '#ffffff', '#d9bf7f'], // … in der Pyramide (#234; dort wohnt kein Tier der Leiste): Sand und Weiß, kein Gold
  garten: ['#bfe8cf', '#ffffff', '#d8c8f0'], // … im Garten oben (#255 X1b; kein Tier der Leiste): Mint, Weiß und Lila wie die Grotte, kein Gold
  eisgrotte: ['#bfe6ff', '#ffffff', '#8fe8e0'], // … in der Eisgrotte (#255 X3b; kein Tier der Leiste): Eisblau, Weiß und Türkis, kein Gold
  glutkueche: ['#ffd9b0', '#ffffff', '#f2a27a'], // … in der Glutküche (#255 X4b; kein Tier der Leiste): Honig, Weiß und Terrakotta, kein Gold
  wolkenschloss: ['#ffffff', '#cfe6ff', '#f7d3e6'], // … im Wolkenschloss (#255 X5b; kein Tier der Leiste): Wolkenweiß, Himmelblau und Rosa, kein Gold
  biberbau: ['#c9a27a', '#ffffff', '#9cc27a'], // … im Biberbau (#255 X6b; kein Tier der Leiste): Holz, Weiß und Moosgrün, kein Gold
  lichternetz: ['#e08cff', '#fff4c8', '#b9a3ff'], // … im Lichternetz (#255 X7b; kein Tier der Leiste): Fadenlila, Glimmers Licht und Flieder, kein Gold
  riff: ['#c8f0ff', '#ffffff', '#f6c8e0'], // … im Riff (#255 X2b; kein Tier der Leiste): Wasserlicht, Weiß und Korallenrosa, kein Gold
  wasser: ['#a6dcfb', '#ffffff', '#f6c0c8'], // … am Pfahlhaus der Wasserwelt (#235): Glanz, Weiß und Muschelrosa wie das Muscheltor
  // … am Pilzbett des Pilzwalds (#298 PZ6): helles Moos-Lila, Weiß und Stielcreme, kein Gold. Eigener Schlüssel, weil
  // `pilze` das Futter der Grotte ist (die Pilzschale); `homeSparks` wählt ihn für die Gegend `pilze`
  pilzwald: ['#cbbcf2', '#ffffff', '#f3efe6'],
  // Funken der Feuerwesen der Lava-Welt beim ersten Treffen (#137 Aufgabe 5): Gelb, Orange, Rot, sie verglühen
  feuer: ['#ffe46a', '#ff8a2a', '#e2402c', '#fff0b8'],
} as const;

/**
 * Funken, wenn ein Tier zu Hause einzieht, in den Farben seiner Gegend (`SPARKS[gegend]`); der Pilzwald hat einen eigenen
 * Schlüssel (`pilzwald`), weil `pilze` die Funken an der Pilzschale der Grotte sind (#298 PZ6)
 */
export const homeSparks = (realm: RegionId): readonly string[] => (realm === 'pilze' ? SPARKS.pilzwald : SPARKS[realm]);

/** Waren es Äpfel von der Krone des Riesenbaums (Ereignis `pick` oder `feed` mit `apple`, #161 Aufgabe B4)? */
export const isApple = (e: { type: string; apple?: true }): boolean => !!e.apple;

/**
 * Farben der Funken, die bei einem Handgriff (`kind`) von der Figur aufspringen, die an der Stelle `at` steht, in der
 * Gegend dort (`world.realm`): In der Lava-Welt kommen beim Pflücken am Kürbisbeet und an der Futterkrippe Kürbisse statt
 * roter Beeren (`PUMPKIN_SPARKS`); waren es Äpfel von der Krone des Riesenbaums (`apple`, #161 Aufgabe B4), rote und
 * grüne (`APPLE_SPARKS`); in der Wüste Dattelbraun, Bernstein und Rosa-Orange (`OASE_SPARKS`); in der Wasserwelt
 * Kokosbraun, Weiß und Meergrün (`STRAND_SPARKS`, #235 W4); im Pilzwald Erdbeerrot, Weiß und Waldgrün (`ERDBEER_SPARKS`,
 * #298 PZ3)
 */
export const choreSparks = (
  kind: keyof typeof SPARKS,
  world: { realm(x: number, y: number): RegionId },
  at: { x: number; y: number },
  apple = false,
): readonly string[] => {
  const fruit = kind === 'pick' || kind === 'berries';
  if (fruit && apple) return APPLE_SPARKS;
  const realm = world.realm(at.x, at.y);
  if (fruit && realm === 'sand') return OASE_SPARKS; // Datteln und Kaktusfeigen der Oase (#217 Aufgabe 3)
  if (fruit && realm === 'wasser') return STRAND_SPARKS; // Kokosnüsse und Seegras der Wasserwelt (#235 W4)
  if (fruit && realm === 'pilze') return ERDBEER_SPARKS; // Walderdbeeren des Pilzwalds (#298 PZ3)
  return realm === 'lava' && fruit ? PUMPKIN_SPARKS : SPARKS[kind];
};

/** Pixel-Zeichen zeichnen: unten mittig bei (cx, bottom), jedes Pixel `px` groß */
export function sprite(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  color: string,
  cx: number,
  bottom: number,
  px: number,
) {
  ctx.fillStyle = color;
  const w = grid[0]?.length ?? 0;
  grid.forEach((row, r) => {
    for (let c = 0; c < w; c++)
      if (row[c] !== '.')
        ctx.fillRect(
          Math.round(cx + (c - w / 2) * px),
          Math.round(bottom + (r - grid.length) * px),
          Math.ceil(px),
          Math.ceil(px),
        );
  });
}

/** `n` Funken, die vom Bildschirmpunkt (sx, sy) in einem Bogen nach oben springen, in den Farben `colors` */
export function sparks([sx, sy]: readonly [number, number], colors: readonly string[], n: number, zoom: number) {
  return Array.from({ length: n }, (_, i): Particle => {
    const a = (i / n) * Math.PI * 2;
    const v = 1 + (i % 4) * 0.8;
    return {
      x: sx,
      y: sy,
      vx: Math.cos(a) * v,
      vy: -Math.abs(Math.sin(a)) * v * 1.4 - 1,
      life: 40 + (i % 5) * 6,
      color: colors[i % colors.length]!,
      size: (3 + (i % 3) * 2) * zoom,
    };
  });
}

/**
 * Kurzes Glitzern an einem Punkt (ein Eiszapfen klingt): wenige kleine Funken, die langsam auseinanderstieben; bei
 * reduzierter Bewegung (`still`) blitzen sie nur kurz an ihrem Platz auf
 */
export function glints(at: readonly [number, number], colors: readonly string[], zoom: number, still: boolean) {
  return sparks(at, colors, 6, zoom).map((p, i): Particle => {
    if (!still) return { ...p, vx: p.vx * 0.5, vy: p.vy * 0.5, life: 22 };
    const a = i * 2.4;
    return {
      ...p,
      x: p.x + Math.cos(a) * 9 * zoom,
      y: p.y + Math.sin(a) * 7 * zoom,
      vx: 0,
      vy: 0,
      life: 18,
      still: true,
    };
  });
}

/** Farben des Dampfs am Rand der Lava: nur Weiß; die Blase davor in hellem Vanille */
export const STEAM = ['#ffffff', '#f6f3ee', '#ebe6df'] as const;
export const BUBBLE = '#fff4d6';
const BUBBLE_LIFE = 14;

/**
 * Dampf am Rand der Lava (#96): Eine runde Blase steigt aus der Lava und platzt („blubb“), danach steigt ein kleines
 * weißes Wölkchen langsam auf, wird etwas größer und verblasst. Nur aufwärts, ohne Schwerkraft, nichts sprüht oder
 * fällt zurück (kein Funke, kein Spritzer). Bei reduzierter Bewegung gibt es es nicht (die Hände wärmen trotzdem)
 */
export function steamPuff([sx, sy]: readonly [number, number], zoom: number): Particle[] {
  const bubble: Particle = {
    x: sx - 3 * zoom,
    y: sy + 6 * zoom,
    vx: 0,
    vy: -0.35 * zoom,
    life: BUBBLE_LIFE,
    color: BUBBLE,
    size: 6 * zoom,
    soft: { wait: 0, grow: 0.12 * zoom, full: BUBBLE_LIFE },
  };
  return [bubble, ...cloudlet([sx - 4 * zoom, sy], zoom, BUBBLE_LIFE)];
}

/**
 * Ein kleines weißes Wölkchen aus vier runden, halb durchsichtigen Bällchen: Es steigt langsam auf, wird etwas größer
 * und verblasst, ohne Schwerkraft. Nach dem Dampf an der Lava (`steamPuff`, nach der Blase, `wait` Bilder später) auch
 * das Wölkchen, das der Pustling des Pilzwalds beim ersten Treffen pustet (#298 PZ6, `PUFFY`; `scale`: so viel größer,
 * damit es neben Herz und Note als Wölkchen zu lesen ist)
 */
export function cloudlet([sx, sy]: readonly [number, number], zoom: number, wait = 0, scale = 1): Particle[] {
  const z = zoom * scale;
  return Array.from({ length: 4 }, (_, i): Particle => {
    const life = 46 + i * 6;
    return {
      x: sx + (i - 1.5) * 4 * z,
      y: sy,
      vx: (i - 1.5) * 0.06 * zoom,
      vy: -(0.45 + (i % 2) * 0.15) * zoom,
      life,
      color: STEAM[i % STEAM.length]!,
      size: (7 + (i % 2) * 3) * z,
      soft: { wait: wait + i * 3, grow: 0.1 * zoom, full: life },
    };
  });
}

/** Farben der zwei Blätter am Tannendickicht: Sonnengold und helles Moosgrün, nie Rot */
export const LEAF_COLORS = ['#e8b04c', '#8fbf5a'] as const;
/** So lange schwebt ein Blatt (Bilder bei 60 Hz) */
export const LEAF_LIFE = 80;

/**
 * Zwei Blätter fallen aus dem Tannendickicht (#147 Aufgabe 2), vom Bildschirmpunkt (sx, sy) oben am Dickicht: langsam,
 * gleichmäßig, sacht pendelnd, nebeneinander versetzt. Bei reduzierter Bewegung (`still`) erscheinen sie nur still an
 * ihrem Platz und verblassen
 */
export function leafFall([sx, sy]: readonly [number, number], zoom: number, still: boolean): Particle[] {
  return LEAF_COLORS.map((color, i): Particle => {
    const leaf: Particle = {
      x: sx + (i ? 7 : -9) * zoom,
      y: sy + (i ? 6 : 0) * zoom,
      vx: 0,
      vy: (0.42 + i * 0.08) * zoom,
      life: LEAF_LIFE - i * 8,
      color,
      size: 5 * zoom,
      leaf: { sway: (5 + i) * zoom },
    };
    return still ? { ...leaf, vy: 0, life: 40, still: true } : leaf;
  });
}

/** Farben der Sandkörnchen am Sandberg der Wüstenwelt: Vanille und helles Bernstein, nie Gold */
export const GRAIN_COLORS = ['#efdeaa', '#d6b07a'] as const;
/** So viele Körnchen rieseln je Mal (Entwurf: 3 bis 5) */
export const GRAINS = 4;

/**
 * Ein Sandrinnsal rieselt vom Sandberg (#217 Aufgabe 2b): vom Bildschirmpunkt `top` an der Flanke bis vor die Füße
 * (`foot`) fallen `GRAINS` Körnchen in einer schmalen Spur, eins über dem anderen, langsam und gleichmäßig (ohne
 * Schwerkraft), kaum pendelnd; jedes verblasst, wenn es unten ankommt. Bei reduzierter Bewegung (`still`) liegen sie
 * nur still an der Flanke und verblassen
 */
export function sandTrickle(
  top: readonly [number, number],
  foot: readonly [number, number],
  zoom: number,
  still: boolean,
): Particle[] {
  const vy = 0.75 * zoom;
  const fall = Math.max(8 * zoom, foot[1] - top[1]);
  return Array.from({ length: GRAINS }, (_, i): Particle => {
    const lag = i * 7 * zoom; // jedes Körnchen etwas höher: eine Spur, die nachrieselt
    const grain: Particle = {
      x: top[0] + (i % 2 ? 1.5 : -1.5) * zoom,
      y: top[1] - lag,
      vx: 0,
      vy,
      life: Math.round((fall + lag) / vy),
      color: GRAIN_COLORS[i % 2]!,
      size: 2.5 * zoom,
      leaf: { sway: 1.2 * zoom },
    };
    return still ? { ...grain, y: top[1] + (fall * i) / GRAINS, vy: 0, life: 40, still: true } : grain;
  });
}

/**
 * Was am Rand einer Welt aufsteigt oder fällt (`edgeAnswer` in mitwachsen-edge.ts, `show`): Dampf an der Lava etwas über
 * dem Boden, zwei Blätter oben am Tannendickicht, ein Sandrinnsal von der Flanke des Sandbergs (fast zwei Blöcke hoch,
 * oder ab `top`: knapp über dem gezeichneten Hang, `View2D.edgeTop`) bis vor die Füße; `at(dz)` ist der Bildschirmpunkt
 * `dz` Blöcke über dem Rand. Sonst nichts
 */
export function edgeParticles(
  show: string | null,
  at: (dz: number) => readonly [number, number],
  zoom: number,
  still: boolean,
  top?: readonly [number, number],
): Particle[] {
  if (show === 'steam') return steamPuff(at(0.6), zoom);
  if (show === 'sand') return sandTrickle(top ?? at(1.9), at(0.1), zoom, still);
  return show === 'leaves' ? leafFall(at(2), zoom, still) : [];
}

/**
 * Funken fliegen `dt` Sekunden weiter (in Zeit, nicht in Bildern: 120-Hz-Schirme) und fallen (Dampf steigt, Blätter
 * schweben, beide ohne Schwerkraft); verloschene fallen weg
 */
export function fly(particles: Particle[], dt: number): Particle[] {
  const k = dt * 60;
  for (const p of particles) {
    if (p.soft && p.soft.wait > 0) {
      p.soft.wait = Math.max(0, p.soft.wait - k); // wartet unsichtbar (das Wölkchen nach der Blase)
      continue;
    }
    p.life -= k;
    if (p.still) continue;
    p.x += p.vx * k;
    p.y += p.vy * k;
    if (p.leaf)
      p.x += Math.sin(p.life / 9) * p.leaf.sway * (k / 9) * 0.5; // pendelt sacht, fällt gleichmäßig
    else if (p.soft)
      p.size += p.soft.grow * k; // Dampf steigt ohne Schwerkraft und wächst ein wenig
    else p.vy += 0.22 * k;
  }
  return particles.filter((p) => p.life > 0);
}
