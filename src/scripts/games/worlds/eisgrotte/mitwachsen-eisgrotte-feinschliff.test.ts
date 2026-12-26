// Eisgrotte, Schritt e „Feinschliff mit zweiter Messung“ (#255 X3e, Plan docs/games/eisgrotte.md): jede Zone in ihrem
// eigenen Blau (Hintergrund und Dunst hell wie leuchtendes Eis, neutral `lift`, `open`, `light.bounce`), der Dunst weiter
// weg (neutral `InsideLook3D.fog`, ohne Angabe wie bisher), die Flocke matt, aber hell, und die Schritte knirschen auch
// drinnen. Nur mit `tryInside('eisgrotte')`; ohne Schalter prüft mitwachsen-eisgrotte-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { stepSound } from '../../mitwachsen-air';
import { INSIDE_FOG } from '../../mitwachsen-inside-3d';
import { liftedGround, liftedSky } from '../../mitwachsen-inside-look';
import { placeMap } from '../../mitwachsen-inside-zonen';
import { createWorld, type World } from '../../mitwachsen-world';
import { EISGROTTE_PACK, EIS_PACK } from '../../test-worlds';
import { EISGROTTE_PLACE, EISGROTTE_PLANS, EIS, WALK } from './mitwachsen-eisgrotte';
import { GESCHICHTE_COLORS } from './mitwachsen-eisgrotte-geschichte-look';
import { EISGROTTE_LIFT, EISGROTTE_SKY, eisgrotteLift } from './mitwachsen-eisgrotte-licht';
import { EISGROTTE_LOOK } from './mitwachsen-eisgrotte-look';

beforeEach(() => tryInside('eisgrotte'));
afterEach(() => tryInside('eisgrotte', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [EIS_PACK, EISGROTTE_PACK]));
/** Helligkeit 0 … 255 einer Farbe als Zahl (Mittel der drei Kanäle) */
const light = (n: number) => (((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255)) / 3;
const hex = (s: string) => parseInt(s.slice(1), 16);
/** Rot, Grün, Blau einer Farbe als Zahl */
const rgb = (n: number) => [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;

describe('Eisgrotte: jede Zone in ihrem eigenen Blau (#255 X3e)', () => {
  it('jedes begehbare Feld einer Zone hat die Helligkeit seiner Zone; außerhalb 0', () => {
    const w = world();
    const at = placeMap(w, 'eisgrotte', EISGROTTE_PLACE)!;
    for (const plan of EISGROTTE_PLANS) {
      const want = EISGROTTE_LIFT[plan.id as keyof typeof EISGROTTE_LIFT];
      plan.rows.forEach((row, r) =>
        [...row].forEach((ch, c) => {
          if (!WALK.has(ch) && ch !== EIS) return;
          expect(eisgrotteLift(w, ...at(plan.id, c, r)), `${plan.id} ${c},${r}`).toBe(want);
        }),
      );
    }
    expect(eisgrotteLift(w, 0, 0)).toBe(0);
    expect(EISGROTTE_LOOK.lift?.(w, 0, 0)).toBe(0);
    const [sx, sy] = at('flockensaal', 17, 19);
    expect(EISGROTTE_LOOK.lift?.(w, sx, sy)).toBe(EISGROTTE_LIFT.flockensaal);
  });

  it('der Saal am hellsten, der Eisgang am gedämpftesten; der See ruhiger als die Halle', () => {
    const L = EISGROTTE_LIFT;
    expect(L.flockensaal).toBeGreaterThan(L.klanghalle);
    expect(L.klanghalle).toBeGreaterThan(L.eissee);
    expect(L.eissee).toBeGreaterThan(L.eisgang);
    // jede Zone ein eigenes Blau: Hintergrund und Dunst verschieden, immer blau (Blau vor Grün vor Rot), nie dunkel
    const skies = Object.values(L).map((l) => liftedSky(EISGROTTE_LOOK.dark, EISGROTTE_LOOK.open, l));
    expect(new Set(skies).size).toBe(4);
    for (const s of skies) {
      const [r, g, b] = rgb(s);
      expect(b).toBeGreaterThan(g);
      expect(g).toBeGreaterThan(r);
      expect(light(s), s.toString(16)).toBeGreaterThan(110);
    }
    expect(EISGROTTE_LOOK.open).toBe(EISGROTTE_SKY.open);
    expect(light(hex(EISGROTTE_SKY.dark))).toBeGreaterThan(light(hex('#23466e'))); // heller als das Nachtblau bis Schritt d
  });

  it('der Dunst beginnt weiter weg als sonst (ohne Angabe bleibt er für jeden Ort bei 5 bis 13)', () => {
    const fog = EISGROTTE_LOOK.fog!;
    expect(INSIDE_FOG).toEqual({ from: 5, far: 13 });
    expect(fog.from).toBeGreaterThan(INSIDE_FOG.from);
    expect(fog.far).toBeGreaterThan(INSIDE_FOG.far);
  });

  it('in hellen Zonen kommt Licht von unten zurück (heller als das Blau darunter); die Flocke matt, aber hell', () => {
    const l = EISGROTTE_LOOK.light;
    expect(light(liftedGround(l, EISGROTTE_LIFT.flockensaal))).toBeGreaterThan(light(hex(l.ground)) + 40);
    expect(light(hex(GESCHICHTE_COLORS.flakeDim))).toBeGreaterThan(215);
    expect(light(hex(GESCHICHTE_COLORS.flakeLit))).toBeGreaterThan(light(hex(GESCHICHTE_COLORS.flakeDim)));
  });
});

describe('Eisgrotte: Schritte knirschen auch drinnen (#255 X3e)', () => {
  it('auf dem Schnee und dem Eis des Sees knirscht jeder Schritt; draußen im Tal wie bisher', () => {
    const w = world();
    const at = placeMap(w, 'eisgrotte', EISGROTTE_PLACE)!;
    let n = 0;
    for (const plan of EISGROTTE_PLANS)
      plan.rows.forEach((row, r) =>
        [...row].forEach((_, c) => {
          const [x, y] = at(plan.id, c, r);
          if (w.cell(x, y).solid || !/^(snow|ice)$/.test(w.cell(x, y).ground)) return;
          n++;
          expect(stepSound(w, x, y), `${plan.id} ${c},${r}`).toBe('crunch');
        }),
      );
    expect(n).toBeGreaterThan(2000);
    expect(stepSound(w, ...w.homes.lichtung.wake[0]!)).toBe('step');
  });
});
