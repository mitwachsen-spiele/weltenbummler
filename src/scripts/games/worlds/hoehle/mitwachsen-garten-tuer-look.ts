// Die Tür zum Garten oben im Bild (#255 X1b), gleich für 2D und 3D – rein, ohne DOM und Three.js: die Wurzeltreppe links
// hinter dem Höhlenbett und die Moosranke an einem Wurzelarm der Treppe, als Körper (`View2D.bodies`, wie die Tür der
// Pyramide). Eigene Formen, kein Gold (Gold nur für Aktionen), kein Rot.
// - Schlafend: Die Wurzeltreppe ist dunkel, ein Vorhang aus feinen Würzelchen hängt vor ihr; die Moosranke hängt nur
//   ein Stück vom Wurzelarm herab, unten eine geschlossene Knospe.
// - Wach (über Schlaf, Tür-Kette #255 K2): Die Wurzeln sind warm und hell, der Vorhang ist offen, die Ranke hängt bis
//   neben das Bett, unten eine offene Blüte in Lila und Rosa (Hub-Seite: „eine Moosranke mit Blüte bis ans Bett“). Über
//   dem Fuß der Treppe der weiße Wach-Stern, wie an jeder wachen Tür (mitwachsen-inside-stern.ts); bei reduzierter
//   Bewegung steht er still.
// Seit #255 X1d das Andenken des Gartens (Hub-Seite: „Ruhiges Ende: Andenken: ein warmweißer Lichtfleck am Höhlenbett,
// für immer“; Entscheidung vom 24.12.2026: „Je Ort genau ein kleines Andenken draußen, kein neues Tier“): Ist die
// Sonnenblume oben aufgegangen (`keepsakes` enthält 'garten'), liegt um das Höhlenbett ein runder, warmweißer
// Lichtfleck, als fiele das Licht des Gartens durch den Schacht herab (`andenkenBodies`; flach am Boden, kein Feld
// ändert sich).
// Seit #255 X1e (Feinschliff) hängt an der wachen Treppe Toks Seil (Hub-Seite, Geheimweg: „Tok hält das Seil unten am
// Bett, er selbst kommt nicht herein“): Es kommt von oben aus dem Lichtschacht über den Wurzelarm der Moosranke, hängt
// über dem rechten Geländer herab und liegt vorn rechts vor der untersten Stufe dick und hell aufgerollt (`seilParts`).
// Tok selbst bleibt der Bote der Grotte mit seinen eigenen Regeln draußen; sein Seil zeigt, wohin der Korb sinkt.
// Die Treppe steht seit #327 immer (ohne den Schalter `GARTEN_LIVE` schlafend, verschlossen); der Lichtfleck des
// Andenkens nur mit dem Schalter (`tuerOn`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Garten oben: Tür und Zone 1 (#255 X1b)“ und „Garten oben: Zone 4
// und die Geschichte (#255 X1d)“)

import type { Fine, Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import { flatRows, roundFlach } from '../../mitwachsen-inside-flach';
import { keepsakes } from '../../mitwachsen-stage-door';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { GARTEN_TUER, RANKE, tuerOn, tuerWach } from './mitwachsen-garten-tuer';

/** Farben der Tür: Wurzelholz (schlafend dunkler), Moos, Ranke, Knospe und Blüte; kein Gold */
export const TUER_COLORS = {
  root: ['#5c4430', '#8a6440'],
  rootTop: ['#6e5238', '#a8804f'],
  rootDark: '#3e2e22',
  moss: '#6f9a4a',
  mossLight: '#a9d488',
  vine: '#5f8f4a',
  leaf: '#86b45a',
  bud: '#8c7aa8',
  petal: '#d9a8e8',
  petalLight: '#f4cfe6',
  heart: '#fff3d6',
  // Toks Seil (#255 X1e): heller Hanf, damit es im lila Licht der Grotte hell bleibt, etwas dunkler gewickelt; kein Gold
  rope: '#f2e8cc',
  ropeDark: '#dccca4',
} as const;
const C = TUER_COLORS;
const BARK: Fine = { skin: 'rinde' };

/** Ein Quader im Körper (Blick nach Norden): vorn (nach Norden), rechts (nach Osten), unten, tief, breit, hoch */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f, r, z, d, w, h, color, top ?? color, undefined, fine];

/** Stufen der Wurzeltreppe (so viele, so hoch je Stufe) über ihre zwei Felder Tiefe */
export const TREPPE = { steps: 5, rise: 0.26 } as const;

/**
 * Die hohe der zwei Wurzeln hinten an der Treppe (vorn, rechts, Breite und Höhe über der obersten Stufe, um die Mitte
 * der Treppe): An ihrer Spitze setzt der Wurzelarm an, an dem die Moosranke hängt
 */
export const HOHE_WURZEL = { f: 0.75, r: 0.35, w: 0.2, h: 1.9 } as const;

/** Wo die Moosranke oben hängt: Höhe ihres Ansatzes über dem Boden (unter dem Knoten am Wurzelarm) */
export const RANKE_TOP = 3.6;

/**
 * Die Wurzeltreppe als Teile um ihre Mitte (zwei Felder breit, zwei tief): Stufen aus Wurzelholz steigen nach Norden,
 * Moos auf den Kanten, links und rechts eine dicke Wurzel als Geländer, hinten steigen zwei Wurzeln weiter hinauf zum
 * Lichtschacht. Schlafend dunkel und mit einem Vorhang aus Würzelchen vor der untersten Stufe
 */
export function treppeParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { steps, rise } = TREPPE;
  const out: Part[] = [];
  const len = 2 / steps;
  for (let s = 0; s < steps; s++) {
    const f0 = -1 + s * len; // Anfang der Stufe (vorn ist Norden)
    out.push(q(f0, -0.92, 0, 1 - f0, 1.84, (s + 1) * rise, C.root[i], C.rootTop[i], BARK));
    out.push(q(f0, -0.8, (s + 1) * rise, 0.1, 1.6, 0.04, C.moss, C.mossLight)); // Moos an der Kante
  }
  // Geländer: zwei dicke Wurzeln an den Seiten, schräg hinauf in drei Stücken
  for (const side of [-1, 1]) {
    const r = side < 0 ? -1 : 0.82;
    for (let k = 0; k < 3; k++) out.push(q(-1 + k * 0.66, r, k * 0.42, 0.7, 0.18, 0.62, C.rootDark, C.root[i], BARK));
  }
  // hinten zwei Wurzeln weiter hinauf, zum Schacht (zeigen „hinauf“)
  out.push(q(0.7, -0.6, steps * rise, 0.22, 0.22, 1.5, C.root[i], C.rootTop[i], BARK));
  const t = HOHE_WURZEL;
  out.push(q(t.f, t.r, steps * rise, t.w, t.w, t.h, C.root[i], C.rootTop[i], BARK));
  out.push(q(0.62, -0.62, steps * rise + 1.5, 0.3, 0.3, 0.12, C.moss, C.mossLight));
  out.push(q(t.f - 0.08, t.r - 0.04, steps * rise + t.h, 0.28, 0.28, 0.12, C.moss, C.mossLight));
  if (wach) out.push(...seilParts());
  if (!wach)
    // der Vorhang: feine Würzelchen vor der untersten Stufe, verschieden lang
    for (let k = 0; k < 7; k++) {
      const long = 0.5 + ((k * 37) % 5) * 0.1;
      out.push(q(-1.04, -0.84 + k * 0.26, 1.1 - long, 0.05, 0.05, long, k % 2 ? C.root[0] : C.rootDark));
    }
  return out;
}

/**
 * Toks Seil an der Treppe (Review X1e: über der Schulter muss man es als Seil lesen): wo der Strang hängt (rechts, quer
 * zur Treppe, über dem rechten Geländer), wie dick, und wo die Rolle vorn rechts vor der untersten Stufe am Boden liegt
 * (Mitte vorn, rechts, Seitenlänge des äußeren Rings; in den Maßen der Treppe)
 */
export const SEIL = { r: 0.95, thick: 0.15, coil: { f: -1.5, r: 1.12, s: 0.72 } } as const;

/** So hoch liegt die Rolle höchstens (flach am Boden, nie im Weg) */
export const SEIL_FLACH = 0.3;

/**
 * Toks Seil an der Treppe (#255 X1e), nur an der wachen Treppe: Es kommt aus dem Schacht über den Wurzelarm der
 * Moosranke (dort mit einer Windung um den Arm gelegt) und hängt über dem rechten Geländer gerade herab, im Geländer
 * bis zum Boden und dort nach vorn bis an die unterste Stufe; von da liegt es aufgerollt vor der Treppe (`rolleParts`,
 * eigener Körper). Dick und hell (Hanf), damit es im lila Licht der Grotte nicht wie ein Pfosten wirkt. Alles auf den
 * Feldern der Treppe (fest)
 */
export function seilParts(): Part[] {
  const { r, thick: t } = SEIL;
  // die Stelle des Wurzelarms über dem rechten Geländer (Arm in den Maßen der Treppe, `armAt`)
  const off = rankeOffset();
  const a = armStart();
  const u = Math.max(0, Math.min(1, (r - off.r - a.r) / -a.r));
  const arm = armAt(u);
  const [af, ar] = [arm.f + off.f, arm.r + off.r];
  const low = arm.z - arm.w / 2; // Unterkante des Arms: bis hierher hängt der Strang
  return [
    // der Strang: vom Arm gerade herab über dem rechten Geländer bis zum Boden
    q(af - t / 2, ar - t / 2, 0, t, t, low, C.rope, C.rope),
    // um den Arm gelegt: eine Windung, etwas dicker als der Arm
    q(af - arm.w / 2 - 0.05, ar - t / 2 - 0.01, low - 0.04, arm.w + 0.1, t + 0.02, arm.w + 0.1, C.ropeDark, C.rope),
    // am Boden im Geländer nach vorn bis an die unterste Stufe, dort kommt es zur Rolle heraus
    q(-1, ar - t / 2, 0, af + t / 2 + 1, t, 0.1, C.rope),
  ];
}

/** Die Spirale der Rolle: so viele Stücke, so viele Windungen, Halbmesser innen (Mitte des Seils) */
export const ROLLE = { pieces: 30, turns: 2.2, inner: 0.06 } as const;

/**
 * Die Rolle von Toks Seil vor der Treppe, um ihre Mitte (`SEIL.coil`, eigener Körper, damit sie in 2D über ihrem Feld
 * liegt und nicht unter dem Boden davor): vom Fuß des rechten Geländers kommt das Seil heran und liegt in einer Spirale
 * von gut zwei Windungen von außen nach innen (runde Stücke, abwechselnd heller und etwas dunkler wie gedreht), so liest
 * man es als aufgerolltes Seil und nicht als Platte. Flach, nie im Weg
 */
export function rolleParts(): Part[] {
  const { r, thick: t, coil } = SEIL;
  const outer = coil.s / 2 - t / 2; // Halbmesser der äußeren Windung (Mitte des Seils)
  const lead = r - coil.r; // quer: dort kommt das Seil aus dem Geländer
  const a0 = Math.acos(Math.max(-1, Math.min(1, lead / outer))); // dort beginnt die äußere Windung
  const f0 = Math.sin(a0) * outer;
  const out: Part[] = [
    // heran vom Fuß des Geländers (vorn an der untersten Stufe) bis an die äußere Windung
    q(f0, lead - t / 2, 0, -1 - coil.f - f0 + 0.02, t, 0.1, C.rope),
  ];
  const n = ROLLE.pieces;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const a = a0 + u * ROLLE.turns * Math.PI * 2;
    const rad = outer - (outer - ROLLE.inner) * u;
    const [f, rr] = [Math.sin(a) * rad, Math.cos(a) * rad];
    const color = i % 2 ? C.ropeDark : C.rope;
    out.push(q(f - t / 2, rr - t / 2, 0.005 * (i % 2), t, t, 0.1, color, color)); // dicht an dicht, nichts flimmert
  }
  return out;
}

/** Mitte eines Felder-Satzes relativ zum Bett (wie die Körper liegen: Mittel der Felder) */
const mid = (cells: readonly (readonly [number, number])[]): [number, number] => [
  cells.reduce((a, [x]) => a + x, 0) / cells.length,
  cells.reduce((a, [, y]) => a + y, 0) / cells.length,
];

/**
 * Wo der Wurzelarm ansetzt, um den Fuß der Ranke (vorn = Norden, rechts = Osten, Höhe): an der Spitze der hohen Wurzel
 * hinten an der Treppe. Aus den Feldern der Treppe und der Ranke gerechnet, so wandert er mit, wenn sie wandern
 */
export function armStart(): { f: number; r: number; z: number } {
  const [sx, sy] = mid([...GARTEN_TUER.gate, ...GARTEN_TUER.back]);
  const t = HOHE_WURZEL;
  // Mitte der hohen Wurzel auf der Karte, dann vom Fuß der Ranke aus gesehen
  const [wx, wy] = [sx + t.r + t.w / 2, sy - (t.f + t.w / 2)];
  return { f: RANKE[1] - wy, r: wx - RANKE[0], z: TREPPE.steps * TREPPE.rise + t.h };
}

/** Stücke des Wurzelarms: so viele, wie dick am Ansatz und an der Ranke, wie weit er sich in der Mitte hebt */
export const ARM = { pieces: 20, thick: 0.2, thin: 0.13, lift: 0.3 } as const;

/**
 * Ein Punkt auf dem Wurzelarm (`u` 0 an der hohen Wurzel … 1 an der Ranke), vom Fuß der Ranke aus gesehen: Mitte (vorn,
 * rechts, Höhe) und Dicke. Die Ranke und Toks Seil, das über dem Arm hängt, rechnen mit derselben Linie
 */
export function armAt(u: number, a = armStart()): { f: number; r: number; z: number; w: number } {
  const w = ARM.thick + (ARM.thin - ARM.thick) * u;
  return {
    f: a.f * (1 - u),
    r: a.r * (1 - u),
    z: a.z + (RANKE_TOP + 0.06 - a.z) * u + ARM.lift * Math.sin(Math.PI * u),
    w,
  };
}

/** Vom Fuß der Ranke zur Mitte der Treppe (vorn, rechts): so viel kommt zu einem Punkt der Ranke in den Maßen der Treppe */
export function rankeOffset(): { f: number; r: number } {
  const [sx, sy] = mid([...GARTEN_TUER.gate, ...GARTEN_TUER.back]);
  return { f: sy - RANKE[1], r: RANKE[0] - sx };
}

/**
 * Die Moosranke als Teile um ihren Fuß. Oben hängt sie an einem Arm aus Wurzelholz, der von der Spitze der hohen
 * Wurzel hinten an der Treppe in einem flachen Bogen herüberreicht (Review X1b: nichts schwebt), am Ansatz der Ranke ein
 * Knoten aus Moos; 2D und 3D dieselben Teile. Der Strang hängt ab Höhe 3,6 herab, mit Blättchen; schlafend nur bis
 * Höhe 2,4 mit geschlossener Knospe, wach bis knapp über den Boden mit offener Blüte (vier Blütenblätter um eine helle
 * Mitte). Schlafend ist der Arm dunkel wie die Treppe
 */
export function rankeParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const top = RANKE_TOP;
  const low = wach ? 0.55 : 2.4;
  const out: Part[] = [q(-0.04, -0.04, low, 0.08, 0.08, top - low, C.vine)];
  for (let z = low + 0.3; z < top; z += 0.45) {
    const side = Math.round(z * 10) % 2 ? 0.04 : -0.2;
    out.push(q(-0.06, side, z, 0.12, 0.16, 0.05, C.leaf));
  }
  // der Wurzelarm: von der Spitze der hohen Wurzel zum Ansatz der Ranke, in der Mitte ein wenig gehoben
  const a = armStart();
  const n = ARM.pieces;
  for (let k = 0; k <= n; k++) {
    const { f, r, z: mz, w } = armAt(k / n, a);
    const z = mz - w / 2;
    out.push(q(f - w / 2, r - w / 2, z, w, w, w, C.root[i], C.rootTop[i], BARK));
    if (k % 6 === 3) out.push(q(f - 0.1, r - 0.1, z + w, 0.2, 0.2, 0.05, C.moss, C.mossLight)); // Moos auf dem Arm
  }
  // der Knoten aus Moos, an dem die Ranke hängt
  out.push(q(-0.14, -0.14, top - 0.08, 0.28, 0.28, 0.2, C.moss, C.mossLight));
  if (!wach) out.push(q(-0.09, -0.09, low - 0.22, 0.18, 0.18, 0.24, C.bud, C.leaf));
  else {
    const z = low - 0.06;
    out.push(
      q(-0.24, -0.08, z, 0.16, 0.16, 0.05, C.petal, C.petalLight),
      q(0.08, -0.08, z, 0.16, 0.16, 0.05, C.petal, C.petalLight),
      q(-0.08, -0.24, z, 0.16, 0.16, 0.05, C.petal, C.petalLight),
      q(-0.08, 0.08, z, 0.16, 0.16, 0.05, C.petal, C.petalLight),
      q(-0.07, -0.07, z + 0.02, 0.14, 0.14, 0.06, C.heart),
    );
  }
  return out;
}

/** Wo der Wach-Stern schwebt: über dem Fuß der Treppe, ein Stück davor (Felder) und so hoch über dem Boden */
export const STERN_AT = { out: 0.9, z: 1.7 } as const;

const body = (id: string, key: string, x: number, y: number, z: number, parts: readonly Part[]): RideBody => ({
  id,
  key,
  x,
  y,
  z,
  dir: 'n',
  parts,
  foot: 0,
  fixed: true, // gehört zu einem festen Ding: macht nichts davor durchsichtig
});

/**
 * Die Tür zum Garten oben je Bild: Wurzeltreppe, Moosranke, wach dazu Toks Seil und der Wach-Stern. Seit #327 auch ohne
 * `GARTEN_LIVE` (dann immer schlafend: verschlossen)
 */
export function tuerBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!doorOf(world, 'garten')) return []; // die Grotte hat keine Treppe gelegt
  const bed = world.homes.hoehle?.bed;
  if (!bed || world.cell(...bed).deco !== 'bed') return [];
  const wach = tuerWach(state.packs, state.age);
  const [mx, my] = mid([...GARTEN_TUER.gate, ...GARTEN_TUER.back]);
  const [cx, cy] = [bed[0] + mx, bed[1] + my];
  const [gx, gy] = GARTEN_TUER.gate[0];
  const z = world.cell(bed[0] + gx, bed[1] + gy).h;
  const out = [
    body('hoehle:gartentreppe', `hoehle:gartentreppe:${wach}`, cx, cy, z, treppeParts(wach)),
    body('hoehle:ranke', `hoehle:ranke:${wach}`, bed[0] + RANKE[0], bed[1] + RANKE[1], z, rankeParts(wach)),
  ];
  if (!wach) return out;
  const { coil } = SEIL;
  out.push(body('hoehle:seilrolle', 'hoehle:seilrolle', cx + coil.r, cy - coil.f, z, rolleParts()));
  const step = starStep(at.now, at.reduced || !!at.calm, 600);
  const star = body(
    'hoehle:stern',
    `hoehle:stern:${step}`,
    cx,
    cy + 1 + STERN_AT.out,
    z + STERN_AT.z,
    sternParts(step),
  );
  return [...out, star];
}

/** Farben des Andenkens: warmweißes Licht (nie Gold), außen weich, innen heller */
export const ANDENKEN_COLORS = { outer: '#f4ecd8', mid: '#fbf3e2', core: '#fff8ea' } as const;
/** Halbmesser der drei Lagen des Lichtflecks um die Mitte des Betts (Felder) */
export const ANDENKEN_R = [1.9, 1.45, 1] as const;

/**
 * Das Andenken des Gartens oben (#255 X1d): ein runder, warmweißer Lichtfleck um das Höhlenbett (das Feld des Betts
 * bleibt frei, so bleibt das Bett zu sehen), flach am Boden (je Reihe ein Körper), für immer, sobald die Sonnenblume
 * aufgegangen ist. Nur mit `GARTEN_LIVE`; kein Feld ändert sich
 */
export function andenkenBodies(state: Pick<State, 'packs'>, world: World): RideBody[] {
  if (!tuerOn() || !keepsakes(state.packs).includes('garten')) return [];
  const bed = world.homes.hoehle?.bed;
  if (!bed || world.cell(...bed).deco !== 'bed') return [];
  const [cx, cy] = [bed[0] + 0.5, bed[1] + 0.5];
  const colors = [ANDENKEN_COLORS.outer, ANDENKEN_COLORS.mid, ANDENKEN_COLORS.core];
  const rects = ANDENKEN_R.flatMap((r, i) => roundFlach(cx, cy, r, 0.006 + i * 0.004, colors[i]!, colors[i]!, [bed]));
  return flatRows('hoehle:andenken', 'hoehle:andenken', rects, world.cell(...bed).h, true);
}
