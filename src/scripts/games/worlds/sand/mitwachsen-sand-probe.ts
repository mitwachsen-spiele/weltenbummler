// Bildraten-Probe der Wüstenwelt (#217 Aufgabe 0, Plan docs/games/wuestenwelt.md, „Bildrate“): Was kostet die
// Sturmglocke um die Pyramide in 2D und 3D, bevor sie gebaut wird? Ein Platzhalter in der geplanten Größe, gezeichnet als
// Körper (`View2D.bodies`, wie der Kochtopfberg der Lava-Welt) vor der Figur: ein Objekt aus 48 schrägen Sandbändern in
// drei Tönen, 12 Körnchen und einer Haube aus 4 Quadern (zusammen 64 Teile, Entwurf: „40 bis 60 Bänder und Teilchen“),
// seine Mitte 6 Felder vor der Figur (im Norden, wie die Pyramide gegenüber dem Tor; der Anker muss im Bild liegen, denn
// 2D zeichnet einen Körper in der Reihe seines Ankers), 34 Felder Durchmesser, 14 Blöcke hoch. Es dreht in festen Stufen
// (je Stufe ein Modell im Speicher der Ansicht, wie Rauch und Flamme des Kochtopfbergs), bei reduzierter Bewegung steht
// es still. Nur mit dem Entwickler-Schalter `?entwickler=sand&probe=sturm` (`probeOf`): Das Paket der Wüste holt das
// Spiel für das Kind nie (`SAND_LIVE` aus, das Sandtor hat keinen Schlüssel), und ohne `probe` liefert es nichts.
// Gemessen mit `node scripts/measure-sand.ts` (nach dem Build). Die Sandfahnen der Probe ersetzt seit Aufgabe 2b die
// echte Fahne auf den Gipfeln der Sandberge (mitwachsen-sand-berg-look.ts); Aufgabe 11 ersetzt die Probe durch die echte
// Sturmglocke.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';

/** Was die Probe zeichnet: die Sturmglocke */
export type SandProbe = { glocke: boolean };
/** Name des Parameters neben `?entwickler=sand` */
export const PROBE_PARAM = 'probe';

/** Was `&probe=` verlangt (`sturm`); ohne Wüste im Entwickler-Schalter oder ohne Wert nichts */
export function probeOf(search: string): SandProbe | null {
  const q = new URLSearchParams(search);
  if (!(q.get('entwickler') ?? '').split(',').includes('sand')) return null;
  return q.get(PROBE_PARAM) === 'sturm' ? { glocke: true } : null;
}

/** Maße der Sturmglocke (Entwurf: etwa 34 Felder Durchmesser, 14 Blöcke hoch, 40 bis 60 Bänder und Teilchen) */
export const GLOCKE = { r: 17, tall: 14, bands: 48, grains: 12, caps: 4, ahead: 6, stages: 12, stepMs: 160 } as const;

/** Farben der Probe: Ocker, Sand und Rost wie im Entwurf, die Haube dunkler */
const C = { ocker: '#c99a4a', sand: '#e6c987', rost: '#b7683a', haube: '#8a6a48', korn: '#f3e2b3' } as const;
const TONES = [C.ocker, C.sand, C.rost] as const;

/** Teile der Sturmglocke in Stufe `stage` (0 … `GLOCKE.stages` − 1): schräge Bänder auf dem Mantel, Körnchen, Haube */
export function glockeParts(stage: number): Part[] {
  const turn = (stage / GLOCKE.stages) * ((2 * Math.PI) / 6); // eine Sechstel-Drehung, dann wiederholt es sich
  const out: Part[] = [];
  for (let i = 0; i < GLOCKE.bands; i++) {
    const ring = i % 6; // sechs Lagen übereinander
    const a = turn + (i / GLOCKE.bands) * 2 * Math.PI + ring * 0.35; // schräg: jede Lage etwas weiter gedreht
    const r = GLOCKE.r * (1 - ring * 0.06);
    const z = 0.6 + ring * ((GLOCKE.tall - 3) / 6);
    out.push([Math.sin(a) * r - 1.2, Math.cos(a) * r - 0.2, z, 2.4, 0.4, 0.5, TONES[i % 3]!]);
  }
  for (let i = 0; i < GLOCKE.grains; i++) {
    const a = -turn * 2 + (i / GLOCKE.grains) * 2 * Math.PI;
    const r = GLOCKE.r * 0.8;
    out.push([Math.sin(a) * r, Math.cos(a) * r, 1 + (i % 4) * 2.5, 0.2, 0.2, 0.2, C.korn]);
  }
  for (let i = 0; i < GLOCKE.caps; i++) {
    const w = GLOCKE.r * (1.3 - i * 0.25);
    out.push([-w / 2, -w / 2, GLOCKE.tall - 2 + i * 0.6, w, w, 0.6, C.haube]);
  }
  return out;
}

/** Stufe der Bewegung zur Zeit `now` (ms); bei reduzierter Bewegung oder „Kamera bewegen: aus“ steht sie still */
const stageAt = (now: number, stepMs: number, stages: number, still: boolean) =>
  still ? 0 : Math.floor(now / stepMs) % stages;

/** Körper der Probe vor der Figur (x, y): leer ohne `probe` */
export function probeBodies(probe: SandProbe | null, x: number, y: number, at: RideAt): RideBody[] {
  if (!probe) return [];
  const still = at.reduced || !!at.calm;
  const out: RideBody[] = [];
  if (probe.glocke) {
    const s = stageAt(at.now, GLOCKE.stepMs, GLOCKE.stages, still);
    const [gx, gy] = [Math.round(x), Math.round(y) - GLOCKE.ahead];
    out.push({
      id: 'sand:probe:glocke',
      key: `sand:probe:glocke:${s}`,
      x: gx,
      y: gy,
      z: 1,
      dir: 's',
      parts: glockeParts(s),
      foot: 0,
      landmark: true,
    });
  }
  return out;
}
