// Das Besondere des Pilzwalds im Bild und im Ton (#298 PZ13; Regeln: mitwachsen-pilze-fest.ts), gleich für 2D und 3D
// (Körper am Haken `View2D.bodies`) – rein, ohne DOM und Three.js:
// - Rückblick: Jeder Fleck auf dem Hut des Weltenpilzes, der leuchtet, liegt in der vollen Farbe seiner Welt (die
//   Blumen der Welten, `MEADOW_FLOWERS`) über dem matten Fleck; beim Aufleuchten kurz mit weichem Schein. Oben läuft
//   Glitzi einmal im großen Bogen um den Hut, hinter ihm eine Spur aus Glitzer, und Sporen steigen langsam auf. Ton: der
//   Ton der Torplatte jeder Welt, einmal je Fleck.
// - Fest auf der Lichtung: Die Boten sitzen still im Kreis um das Bett (ihre Modelle bringen die Pakete ihrer Welten,
//   `SPECIES`; fehlt eins, bleibt der Platz leer), schauen zum Bett und, wenn das Kind nah ist, zu ihm; winken sie,
//   hüpfen sie zweimal (ihr eigener Ton). Am Abend winkt einer nach dem anderen, geht ein Stück weg und wird klein, bis
//   er weg ist. Die Wimpelkette hängt vom Rand des Huts am Riesenpilz hinab über das Kopfende des Betts und wieder
//   hinauf: acht Wimpel in den Farben der Welten, jeder mit dem Bild ihrer Torplatte (Schneeflocke, Kristall,
//   Regenbogen, Flamme, Blatt, Pyramide, Tropfen, Pilz); beim Aufhängen trägt Glitzi sie Wimpel für Wimpel hinüber, ein
//   Glitzern hinter ihm (er spielt dazu die acht Töne der Torplatten). Solange Glitzi im Bogen oder mit der Kette
//   fliegt, ist der Begleiter neben dem Kind nicht zu sehen (`festAside`, Haken `View2D.aside`): Es gibt nur einen.
//   Nachts glimmt die Kette leise (weicher Schein). Erzählt der Gute-Nacht-Stein die Reise
//   (mitwachsen-pilze-reise-look.ts), leuchten die Wimpel einer nach dem anderen zu ihrem Ton.
// Bei reduzierter Bewegung kein Bogen, keine Sporen, kein Hüpfen und kein Weggehen: Die Flecken sind einfach an, die
// Kette hängt, die Boten verschwinden am Abend nacheinander. Kein Gold, kein Konfetti, keine Fanfare.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Das Besondere)

import { SPECIES, type GateId, type Point } from '../../../../data/games/mitwachsen';
import { MEADOW_FLOWERS } from '../../../../data/games/mitwachsen-abbau';
import { FLECKEN, PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Dir, Part } from '../../../../lib/games/front';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { mix, type World } from '../../mitwachsen-world';
import { plateHz, plateNote, plateTones, type Scored } from '../../sfx';
import {
  HEIM_GAP,
  OBEN_GAP,
  WINK_AGAIN,
  boteOf,
  festOf,
  fleckSpots,
  ketteHangs,
  rueckblickOf,
  scene,
  seatsOf,
} from './mitwachsen-pilze-fest';
import { reiseNote } from './mitwachsen-pilze-reise-look';
import { weltenpilzOf } from './mitwachsen-weltenpilz';

const T = 10; // Takte je Sekunde
const still = (at: RideAt) => at.reduced || !!at.calm;
const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';
/** So weit (Felder) von der Figur zeichnet das Bild das Besondere überhaupt */
const SEEN = 30;

/** Farbe einer Welt (die Blume, wie auf den Flecken und den Blumenplätzen) */
export const weltFarbe = (g: GateId) => MEADOW_FLOWERS[g][0];

/* ---------- Rückblick ---------- */

/** So lange (Takte) hat ein Fleck nach dem Aufleuchten einen Schein */
export const FLECK_SHINE = 20;
/** So lange (Takte) dauert oben der Bogen um den Hut; so weit (Felder von der Mitte) und so hoch fliegt Glitzi */
export const BOGEN = { ticks: 60, r: 6.2, z: 1.8 } as const;
/** So viele Glitzer hinter Glitzi und Sporen über dem Hut */
const GLITZER = 6;
const SPOREN = 14;

/** Ein leuchtender Fleck: rund wie der matte darunter (zwei gekreuzte flache Quader), ohne Schatten */
function fleckParts(color: string, shine: boolean): Part[] {
  const fine = shine
    ? { plain: true as const, noShadow: true as const, halo: true as const }
    : { plain: true as const, noShadow: true as const };
  return [
    [-0.36, -0.26, 0, 0.72, 0.52, 0.02, color, color, undefined, fine],
    [-0.26, -0.36, 0, 0.52, 0.72, 0.02, color, color, undefined, { plain: true, noShadow: true }],
  ];
}

/** Die Flecken, die leuchten, und oben der Bogen mit Glitzi und die Sporen */
export function rueckblickBodies(state: State, world: World, at: RideAt): RideBody[] {
  const n = rueckblickOf(state.packs);
  const pilz = weltenpilzOf(world);
  if (!n || !pilz) return [];
  if (Math.hypot(state.player.x - pilz.mid[0], state.player.y - pilz.mid[1]) > SEEN) return [];
  const now = state.tick + at.frac;
  const out: RideBody[] = [];
  const flecken = fleckSpots(world);
  for (let i = 0; i < Math.min(n, flecken.length); i++) {
    const [x, y] = flecken[i]!;
    const lit = scene.fleck.get(i);
    if (lit !== undefined && now < lit) continue; // oben: leuchtet gleich, einer nach dem anderen
    const shine = lit !== undefined && now - lit < FLECK_SHINE;
    const g = FLECKEN[i]!;
    out.push({
      id: `pilze:fleck:${i}`,
      key: `pilze:fleck:${g}:${shine ? 1 : 0}`,
      x,
      y,
      z: world.cell(x, y).h + 0.035,
      dir: 'e',
      parts: fleckParts(weltFarbe(g), shine),
      shadowless: true,
      foot: 0,
    });
  }
  if (scene.oben !== undefined && !still(at)) out.push(...bogen(world, pilz.mid, now - scene.oben));
  return out;
}

/** Glitzi im großen Bogen um den Hut, Glitzer hinter ihm, Sporen über dem Hut (zur Zeit `t` Takte nach `oben`) */
function bogen(world: World, mid: readonly [number, number], t: number): RideBody[] {
  if (t < 0 || t > BOGEN.ticks + 20) return [];
  const top = world.cell(Math.floor(mid[0]), Math.floor(mid[1])).h;
  const out: RideBody[] = [];
  const on = (k: number) => {
    const a = (2 * Math.PI * Math.min(BOGEN.ticks, Math.max(0, k))) / BOGEN.ticks - Math.PI / 2;
    return [mid[0] - 0.5 + BOGEN.r * Math.cos(a), mid[1] - 0.5 + BOGEN.r * Math.sin(a), a] as const;
  };
  if (t <= BOGEN.ticks) {
    for (let j = 1; j <= GLITZER; j++) {
      const [x, y] = on(t - j * 2);
      const s = 0.1 - j * 0.012;
      out.push({
        id: `pilze:glitzer:${j}`,
        key: `pilze:glitzer:${j}`,
        x,
        y,
        z: top + BOGEN.z + 0.3 + 0.05 * Math.sin(t / 3 + j),
        dir: 'e',
        parts: [
          [
            -s / 2,
            -s / 2,
            0,
            s,
            s,
            s,
            j % 2 ? '#ffffff' : '#f4a6cc',
            '#ffffff',
            undefined,
            { plain: true, noShadow: true },
          ],
        ],
        shadowless: true,
        foot: 0,
        aloft: true,
      });
    }
    // Glitzi selbst: Der Begleiter neben dem Kind ist so lange nicht zu sehen (`festAside`), er fliegt hier
    const glitzi = SPECIES.drache;
    if (glitzi.parts.length) {
      const [x, y, a] = on(t);
      const [dx, dy] = [-Math.sin(a), Math.cos(a)];
      out.push({
        id: 'pilze:bogen:glitzi',
        key: 'pilze:bogen:glitzi',
        x,
        y,
        z: top + BOGEN.z,
        dir: dirOf(dx, dy),
        yaw: Math.atan2(dy, dx),
        parts: glitzi.parts,
        aloft: true,
        foot: 0,
      });
    }
  }
  // Sporen steigen langsam über dem Hut auf und vergehen oben
  for (let j = 0; j < SPOREN; j++) {
    const born = (j * 37) % 30;
    const k = (t - born) / (BOGEN.ticks - 10);
    if (k < 0 || k > 1) continue;
    const a = j * 2.39996;
    const r = 1 + ((j * 53) % 30) / 10;
    out.push({
      id: `pilze:oben:spore:${j}`,
      key: 'pilze:oben:spore',
      x: mid[0] - 0.5 + r * Math.cos(a),
      y: mid[1] - 0.5 + r * Math.sin(a),
      z: top + 0.4 + 2.2 * k,
      dir: 'e',
      parts: [[-0.03, -0.03, 0, 0.06, 0.06, 0.06, '#e3c4ff', '#f3e6ff', undefined, { plain: true, noShadow: true }]],
      shadowless: true,
      foot: 0,
    });
  }
  return out;
}

/* ---------- Boten ---------- */

/** Teile eines Modells um `s` vergrößert (wie das tragende Tier beim Abbau) */
const scaled = (parts: readonly Part[], s: number): Part[] =>
  parts.map((p) => [p[0] * s, p[1] * s, p[2] * s, p[3] * s, p[4] * s, p[5] * s, ...p.slice(6)] as unknown as Part);

/** Ablauf des Heimgehens eines Boten (Takte ab seinem Beginn): winken, weggehen, klein werden */
export const HEIM = { wave: 10, walk: 26, gone: 34 } as const;

/** Die Boten auf ihren Plätzen am Tag des Festes und am Abend beim Heimgehen */
export function botenBodies(state: State, world: World, at: RideAt): RideBody[] {
  const f = festOf(state.packs);
  if (!f || state.sleeping || (f.stage !== 'tag' && f.stage !== 'abend')) return [];
  if (f.stage === 'abend' && scene.heim === undefined) return []; // nach dem Laden am Abend: schon heim
  const bed = world.homes.lichtung.bed;
  if (Math.hypot(state.player.x - bed[0], state.player.y - bed[1]) > SEEN) return [];
  const now = state.tick + at.frac;
  const out: RideBody[] = [];
  seatsOf(world).forEach(({ gate, at: seat }, i) => {
    const sp = SPECIES[boteOf(gate)];
    const model = sp.solo ?? sp.parts;
    if (!model.length) return; // ohne Modell (Paket fehlt): der Platz bleibt leer
    const [sx, sy] = seat;
    const away: Point = [sx - bed[0], sy - bed[1]];
    const len = Math.hypot(...away) || 1;
    let [x, y] = [sx, sy];
    let size = 1;
    let hop = 0;
    const near = Math.max(Math.abs(state.player.x - sx), Math.abs(state.player.y - sy)) < WINK_AGAIN;
    let look: Point = near ? [state.player.x - sx, state.player.y - sy] : [bed[0] - sx, bed[1] - sy];
    const wink = scene.wink.get(gate);
    if (wink !== undefined && now - wink < 15 && !still(at))
      hop = 0.16 * Math.abs(Math.sin(((now - wink) / 15) * 2 * Math.PI));
    if (f.stage === 'abend') {
      const t = now - (scene.heim! + i * HEIM_GAP);
      if (t >= HEIM.gone || (still(at) && t >= 0)) return; // heim (reduziert: einfach fort)
      if (t >= 0 && t < HEIM.wave) {
        look = [state.player.x - sx, state.player.y - sy];
        hop = 0.16 * Math.abs(Math.sin((t / HEIM.wave) * 2 * Math.PI));
      } else if (t >= HEIM.wave) {
        const k = Math.min(1, (t - HEIM.wave) / (HEIM.walk - HEIM.wave));
        [x, y] = [sx + (away[0] / len) * 3 * k, sy + (away[1] / len) * 3 * k];
        look = away;
        if (t >= HEIM.walk) size = 1 - Math.ceil(((t - HEIM.walk) / (HEIM.gone - HEIM.walk)) * 3) / 3;
      }
    }
    if (size <= 0) return;
    out.push({
      id: `pilze:fest:${gate}`,
      key: `pilze:fest:${sp.id}:${size.toFixed(2)}`,
      x,
      y,
      z: world.cell(Math.round(x), Math.round(y)).h + hop,
      dir: dirOf(look[0], look[1]),
      yaw: Math.atan2(look[1], look[0]),
      parts: scaled(model, sp.scale * size),
    });
  });
  return out;
}

/* ---------- Wimpelkette ---------- */

/**
 * Bild der Torplatte jeder Welt auf ihrem Wimpel, 4 × 4 Punkte von oben (x: Punkt da): Schneeflocke, Kristall,
 * Regenbogen, Flamme, Blatt, Pyramide, Tropfen, Pilz
 */
export const WIMPEL_BILD: Readonly<Record<GateId, readonly string[]>> = {
  eis: ['x..x', '.xx.', '.xx.', 'x..x'],
  hoehle: ['.x..', 'xxx.', '.xx.', '.x..'],
  wolken: ['.xx.', 'x..x', 'x..x', '....'],
  lava: ['..x.', '.xx.', 'xxxx', '.xx.'],
  wald: ['..xx', '.xxx', 'xxx.', 'x...'],
  sand: ['....', '.xx.', 'xxxx', '....'],
  wasser: ['.x..', 'xxx.', 'xxx.', '.x..'],
  pilze: ['xxxx', 'xxxx', '.xx.', '.xx.'],
};

/** Maße der Kette: Halbbreite eines Wimpels, Lagen (Breite je Lage von oben, Höhe je Lage), Dicke, Punkt des Bilds */
const WIMPEL = { w: [0.44, 0.33, 0.22, 0.11], lage: 0.12, dick: 0.03, punkt: 0.065 } as const;
/** Farbe der Schnur (hell wie die Stiele) */
const SCHNUR = '#efe6d6';
/** So viele Takte nach einander kommt beim Aufhängen ein Wimpel */
export const KETTE_GAP = 4;

/** So hoch (Felder über dem Boden) hängt die Kette an den Enden am Hut und in der Mitte über dem Bett */
export const KETTE_HOCH = { hut: 3.3, bett: 1.9 } as const;

/**
 * Wo die Kette hängt: vom linken vorderen Rand des Huts am Unterstand hinab bis über das Bett und wieder hinauf zum
 * rechten Rand; die mittleren Wimpel hängen über dem Kopfende des Betts
 */
export function ketteAt(world: World): { x: number; y: number; z: number }[] {
  const home = world.homes.lichtung;
  const { x0, x1, y1 } = home.shelter;
  const [bx, by] = home.bed;
  const h = world.cell(bx, by).h;
  const [a, b] = [x0 - 0.1, x1 + 1.1];
  const front = y1 + 1.15;
  const over = by + 0.35; // über dem Kopfende des Betts
  return FLECKEN.map((_, i) => {
    const k = (i + 0.5) / FLECKEN.length;
    const sag = 4 * k * (1 - k); // 0 an den Enden, 1 in der Mitte
    return {
      x: a + (b - a) * k - 0.5,
      y: front - 0.5 + (over - front) * sag,
      z: h + KETTE_HOCH.hut - (KETTE_HOCH.hut - KETTE_HOCH.bett) * sag,
    };
  });
}

/** Ein Wimpel: Stück Schnur, Dreieck in Lagen, das Bild der Torplatte vorn; `shine`: mit weichem Schein */
function wimpelParts(g: GateId, spacing: number, shine: boolean, bright: boolean): Part[] {
  const base = weltFarbe(g);
  const color = bright ? mix(base, '#ffffff', 0.35) : base;
  const bild = mix(base, '#2b2440', 0.55);
  const { w, lage, dick, punkt } = WIMPEL;
  const out: Part[] = [
    [-spacing / 2, -0.01, 0, spacing, 0.02, 0.02, SCHNUR, SCHNUR, undefined, { plain: true, noShadow: true }],
  ];
  w.forEach((wi, j) => {
    const fine = j === 0 && shine ? { plain: true as const, halo: true as const } : { plain: true as const };
    out.push([-wi / 2, -dick / 2, -(j + 1) * lage, wi, dick, lage, color, color, undefined, fine]);
  });
  WIMPEL_BILD[g].forEach((row, r) =>
    [...row].forEach((c, k) => {
      if (c !== 'x') return;
      out.push([
        (k - 2) * punkt,
        dick / 2,
        -0.05 - (r + 1) * punkt,
        punkt,
        0.01,
        punkt,
        bild,
        bild,
        undefined,
        { plain: true },
      ]);
    }),
  );
  return out;
}

/** Die Wimpelkette: hängt sie, für immer; beim Aufhängen Wimpel für Wimpel mit Glitzern; nachts glimmend */
export function ketteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!ketteHangs(state.packs)) return [];
  const bed = world.homes.lichtung.bed;
  if (Math.hypot(state.player.x - bed[0], state.player.y - bed[1]) > SEEN) return [];
  const now = state.tick + at.frac;
  const points = ketteAt(world);
  const spacing = points.length > 1 ? points[1]!.x - points[0]!.x : 0.9;
  const since = scene.kette !== undefined && !still(at) ? now - scene.kette : Infinity;
  const night = state.sleeping || (at.night ?? 0) > 0.3;
  // die Reise-Geschichte: Wimpel `i` leuchtet zu seinem Ton
  const told = scene.erzaehlt !== undefined && state.sleeping && scene.erzaehlt === state.sleptAt;
  const tone = told ? reiseNote(now - scene.erzaehlt!) : -1;
  const out: RideBody[] = [];
  points.forEach((p, i) => {
    if (since < i * KETTE_GAP) return; // noch nicht da
    const g = FLECKEN[i]!;
    const bright = tone === i;
    out.push({
      id: `pilze:wimpel:${i}`,
      key: `pilze:wimpel:${g}:${night ? 1 : 0}:${bright ? 1 : 0}`,
      x: p.x,
      y: p.y,
      z: p.z,
      dir: 'e',
      parts: wimpelParts(g, spacing, night || bright, bright),
      shadowless: true,
      foot: 0,
      aloft: true,
    });
  });
  // Glitzi vorneweg trägt die Kette Wimpel für Wimpel hinüber, ein Glitzern hinter ihm (der Begleiter neben dem Kind ist
  // so lange nicht zu sehen, `festAside`)
  const head = since / KETTE_GAP;
  if (head >= 0 && head < points.length) {
    const p = points[Math.floor(head)]!;
    const q = points[Math.floor(head) + 1] ?? { x: p.x + spacing, y: p.y, z: p.z };
    const f = head % 1;
    const [x, y, z] = [p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, p.z + (q.z - p.z) * f];
    out.push({
      id: 'pilze:kette:glitzer',
      key: 'pilze:kette:glitzer',
      x,
      y,
      z: z + 0.15,
      dir: 'e',
      parts: [[-0.06, -0.06, 0, 0.12, 0.12, 0.12, '#ffffff', '#ffffff', undefined, { plain: true, halo: true }]],
      shadowless: true,
      foot: 0,
      aloft: true,
    });
    const glitzi = SPECIES.drache;
    if (glitzi.parts.length)
      out.push({
        id: 'pilze:kette:glitzi',
        key: 'pilze:kette:glitzi',
        x: x + 0.35,
        y,
        z: z + 0.25,
        dir: 'e',
        yaw: 0,
        parts: glitzi.parts,
        aloft: true,
        foot: 0,
      });
  }
  return out;
}

/* ---------- Ton ---------- */

/** Ton der Torplatte einer Welt (der erste Ton ihres Motivs), weich */
const plateNoteOf = (g: GateId, at: number, gain = 0.06): Scored => [
  plateHz(g, plateNote(g, 0)),
  0.3,
  'triangle',
  gain,
  1,
  at,
];

/**
 * Töne des Besonderen: je Fleck der Ton der Torplatte seiner Welt (Klonk und Ton wie beim Betreten); oben die übrigen
 * nacheinander; Glitzi spielt beim Aufhängen der Kette die acht Töne der Torplatten einmal; ein Bote ruft mit seinem
 * eigenen Ton. Glitzis stiller Ruf (`n` −1): nichts. Ein anderes Ereignis: undefined
 */
export function festScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'pilzort') return undefined;
  const n = e.n ?? 0;
  switch (e.ort) {
    case 'fleck':
      return n < 0 ? [] : plateTones(FLECKEN[n] ?? 'pilze', 0);
    case 'oben':
      return FLECKEN.slice(n).map((g, i) => plateNoteOf(g, (i * OBEN_GAP) / T));
    case 'kette':
      return FLECKEN.map((g, i) => plateNoteOf(g, 0.6 + (i * KETTE_GAP) / T, 0.05));
    case 'bote': {
      const g = FLECKEN[n];
      const tone = g && SPECIES[boteOf(g)].tone;
      if (!tone) return [];
      return tone.notes.map((hz, i): Scored => [
        hz,
        tone.len,
        tone.wave,
        tone.gain ?? 0.08,
        1,
        i * (tone.len + tone.gap),
      ]);
    }
    default:
      return undefined;
  }
}

/** Alles Besondere im Bild (`View2D.bodies`) */
export const festBodies = (state: State, world: World, at: RideAt): RideBody[] => [
  ...rueckblickBodies(state, world, at),
  ...botenBodies(state, world, at),
  ...ketteBodies(state, world, at),
];

/**
 * Glitzi fliegt selbst im Bild des Festes (der Bogen um den Hut, das Aufhängen der Kette): So lange zeichnen die Ansichten
 * den Begleiter neben dem Kind nicht (`View2D.aside`), damit es nur einen Glitzi gibt. Bei reduzierter Bewegung und
 * ruhiger Kamera (`still`) gibt es weder Bogen noch Aufhängen: Er bleibt beim Kind
 */
export function festAside(state: State, world: World, still: boolean): string[] {
  if (still || !SPECIES.drache.parts.length) return [];
  const t = state.tick;
  const pilz = weltenpilzOf(world);
  const arc = scene.oben !== undefined && t >= scene.oben && t <= scene.oben + BOGEN.ticks;
  const hang =
    scene.kette !== undefined &&
    ketteHangs(state.packs) &&
    t >= scene.kette &&
    t < scene.kette + FLECKEN.length * KETTE_GAP;
  if (!arc && !hang) return [];
  const [cx, cy] = arc && pilz ? pilz.mid : world.homes.lichtung.bed;
  return state.animals.filter((a) => a.species === 'drache' && Math.hypot(a.x - cx, a.y - cy) <= SEEN).map((a) => a.id);
}

/** Höhe des Huts, auf dem oben der Bogen fliegt (für Tests) */
export const HUT_TOP = PILZE.weltenpilz.hut.top;
