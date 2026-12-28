// Wolkenschloss, Schritt e „Feinschliff mit zweiter Messung“ (#255 X5e, Plan docs/games/wolkenschloss.md): jede Zone ihr
// Himmel, mit der Höhe klarer (neutral `InsideLook3D.openAt`, je Zone über das neutrale `zoneOpen`), der Dunst weiter
// weg, das Abblenden in Weiß-Rosa (neutral `GEHEIMORT_FADE`, `fadePlan`). Die Bedingung der Tür prüft
// mitwachsen-stage.test.ts, die Töne mitwachsen-wolkenschloss-toene.test.ts. Nur mit `tryInside('wolkenschloss')`; ohne
// Schalter prüft mitwachsen-wolkenschloss-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GEHEIMORT_FADE } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { INSIDE_FADE } from '../../mitwachsen-inside-rules';
import { INSIDE_FOG } from '../../mitwachsen-inside-3d';
import { liftedSky } from '../../mitwachsen-inside-look';
import { placeMap } from '../../mitwachsen-inside-zonen';
import type { InsideEvent } from '../../mitwachsen-pack-types';
import { fadePlan } from '../../mitwachsen-raus-ui';
import { createWorld, type World } from '../../mitwachsen-world';
import { WOLKEN_PACK, WOLKENSCHLOSS_PACK } from '../../test-worlds';
import { WALK, WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_PLANS } from './mitwachsen-wolkenschloss';
import { WOLKENSCHLOSS_FOG, WOLKENSCHLOSS_HIMMEL, wolkenschlossHimmel } from './mitwachsen-wolkenschloss-licht';
import { WOLKENSCHLOSS_LOOK } from './mitwachsen-wolkenschloss-look';

beforeEach(() => tryInside('wolkenschloss'));
afterEach(() => tryInside('wolkenschloss', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]));
const hex = (s: string) => parseInt(s.slice(1), 16);
/** Rot, Grün, Blau einer Farbe */
const rgb = (s: string) => [(hex(s) >> 16) & 255, (hex(s) >> 8) & 255, hex(s) & 255] as const;
/** Helligkeit 0 … 255 (Mittel der drei Kanäle) */
const light = (s: string) => rgb(s).reduce((a, b) => a + b, 0) / 3;
/** Sättigung grob: Abstand des stärksten zum schwächsten Kanal */
const chroma = (s: string) => Math.max(...rgb(s)) - Math.min(...rgb(s));

describe('Wolkenschloss: jede Zone ihr Himmel, mit der Höhe klarer (#255 X5e)', () => {
  it('jedes begehbare Feld einer Zone hat den Himmel seiner Zone; außerhalb gilt `open`', () => {
    const w = world();
    const at = placeMap(w, 'wolkenschloss', WOLKENSCHLOSS_PLACE)!;
    let n = 0;
    for (const plan of WOLKENSCHLOSS_PLANS) {
      const want = WOLKENSCHLOSS_HIMMEL[plan.id as keyof typeof WOLKENSCHLOSS_HIMMEL];
      expect(want, plan.id).toBeDefined();
      plan.rows.forEach((row, r) =>
        [...row].forEach((ch, c) => {
          if (!WALK.has(ch)) return;
          n++;
          expect(wolkenschlossHimmel(w, ...at(plan.id, c, r)), `${plan.id} ${c},${r}`).toBe(want);
        }),
      );
    }
    expect(n).toBeGreaterThan(2000);
    expect(WOLKENSCHLOSS_LOOK.openAt?.(w, 0, 0)).toBeUndefined();
    expect(WOLKENSCHLOSS_LOOK.open).toBeDefined();
  });

  it('vier verschiedene Himmel, alle hell (Pastell), keiner Gold; unten Morgenrosa, oben im Saal klares Blau', () => {
    const H = WOLKENSCHLOSS_HIMMEL;
    const skies = Object.values(H);
    expect(new Set(skies).size).toBe(4);
    for (const s of skies) {
      expect(light(s), s).toBeGreaterThan(200); // der hellste Ort im Spiel
      for (const g of Object.values(GOLD)) expect(s.toLowerCase()).not.toBe(g.toLowerCase());
      // Hintergrund und Dunst sind ganz der Himmel (überall ganz hell, `lift` 1)
      expect(liftedSky(WOLKENSCHLOSS_LOOK.dark, s, 1)).toBe(hex(s));
    }
    const [r, , b] = rgb(H.wolkenwege);
    expect(r).toBeGreaterThan(b); // morgens rosa: Rot vor Blau
    const [r2, g2, b2] = rgb(H.glockensaal);
    expect(b2).toBeGreaterThan(g2); // oben klares Himmelblau
    expect(g2).toBeGreaterThan(r2);
    // mit der Höhe klarer: der Saal am blauesten und am kräftigsten
    expect(chroma(H.glockensaal)).toBeGreaterThan(chroma(H.schlosshof));
    expect(chroma(H.glockensaal)).toBeGreaterThan(chroma(H.tuerme));
  });

  it('von oben (2D) ändert sich nichts: kein Dunkel, derselbe Grund', () => {
    expect(WOLKENSCHLOSS_LOOK.top).toBeUndefined();
    expect(WOLKENSCHLOSS_LOOK.dark).toBe('#9fc6ec');
  });

  it('der Dunst beginnt weiter weg als bis Schritt d (12 bis 30) und als sonst; der Saal (54 breit) bleibt lesbar', () => {
    expect(WOLKENSCHLOSS_LOOK.fog).toEqual(WOLKENSCHLOSS_FOG);
    expect(INSIDE_FOG).toEqual({ from: 5, far: 13 });
    expect(WOLKENSCHLOSS_FOG.from).toBeGreaterThan(12);
    expect(WOLKENSCHLOSS_FOG.far).toBeGreaterThan(30);
  });
});

describe('Wolkenschloss: Abblenden in Weiß-Rosa (#255 X5e, Hub-Seite „Hinein“)', () => {
  const ev = (what: InsideEvent['what'], region: InsideEvent['region'] = 'wolkenschloss'): InsideEvent => ({
    type: 'inside',
    what,
    region,
    fade: INSIDE_FADE[what as keyof typeof INSIDE_FADE] ?? 500,
  });
  const look = GEHEIMORT_FADE.wolkenschloss!;

  it('hinein steigt das Wölkchen: lang wie der Flug, Weiß-Rosa, die Farben ziehen nach unten', () => {
    const p = fadePlan(ev('in'), false);
    expect(p.ms).toBe(look.ride);
    expect(look.ride).toBe(INSIDE_FADE.flug);
    expect(p.drift).toBe('auf');
    expect(p.background).toContain(look.edge);
    expect(p.background).toContain(look.mid);
  });

  it('zu Fuß hinaus sinkt es: ebenso lang, die Farben ziehen nach oben', () => {
    expect(fadePlan(ev('out'), false)).toMatchObject({ ms: look.ride, drift: 'ab' });
  });

  it('Treppe, Kuschelwand, Raus und Mond: in denselben Farben, so kurz wie überall, ohne Ziehen', () => {
    for (const what of ['stair', 'geheim', 'raus', 'mond'] as const) {
      const p = fadePlan(ev(what), false);
      expect(p.ms, what).toBe(INSIDE_FADE[what]);
      expect(p.background, what).toContain(look.mid);
      expect(p.drift, what).toBeUndefined();
    }
  });

  it('weniger Bewegung: harter Schnitt wie überall; jeder andere Ort blendet warm ab wie bisher', () => {
    for (const what of ['in', 'out', 'stair'] as const) expect(fadePlan(ev(what), true)).toEqual({ ms: 0 });
    for (const region of ['pyramide', 'garten', 'eisgrotte', 'glutkueche'] as const)
      for (const what of ['in', 'out', 'stair', 'raus'] as const)
        expect(fadePlan(ev(what, region), false), `${region} ${what}`).toEqual({ ms: INSIDE_FADE[what] });
  });

  it('Weiß und helles Rosa, kein Gold', () => {
    expect(look.edge).toBe('#ffffff');
    expect(light(look.mid)).toBeGreaterThan(200);
    const [r, , b] = rgb(look.mid);
    expect(r).toBeGreaterThan(b);
    expect(Object.keys(GEHEIMORT_FADE)).toEqual(['wolkenschloss']);
  });
});
