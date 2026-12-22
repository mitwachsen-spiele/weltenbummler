// Probe der Schleife mit Halten (#217 Aufgabe 7) – rein, für den Browser-Test und die Messung: Bis die Dattelbahn der
// Wüste kommt (Aufgabe 8), gibt es keine Rundfahrt mit weiteren Halten. Mit dem Entwickler-Schalter und `&halte=<Kennung>`
// (etwa `?entwickler=eis&halte=raupe`) bekommt die Rundfahrt mit dieser Kennung für die Fahr-Engine zwei weitere Halte,
// bei einem und zwei Dritteln ihrer Runde (`withHalts`); so fährt die Schneeraupe als Schleife mit Halten, in 2D und 3D
// mit ihrem eigenen Bild. Ohne `entwickler` oder ohne `halte` ändert sich nichts: Das Kind öffnet das Spiel nie so.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Schleife mit Halten“)

import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { loopOk } from '../../mitwachsen-ride-kit';
import type { RideEngine, RideRoute, Vehicle } from '../../mitwachsen-rider';

/** Name des Parameters neben `?entwickler=` */
export const HALTS_PARAM = 'halte';

/** Welche Rundfahrt `&halte=` weitere Halte gibt; ohne Entwickler-Schalter, ohne Wert oder ohne Rundfahrt nichts */
export function haltProbe(search: string): RideId | null {
  const q = new URLSearchParams(search);
  const id = q.get(HALTS_PARAM);
  if (!q.has('entwickler') || !id) return null;
  return RIDES.find((r) => r.id === id && r.loop)?.id ?? null;
}

const probed = new WeakMap<RideRoute, RideRoute>();
/**
 * Die Runde `r` mit zwei weiteren Halten bei einem und zwei Dritteln ihrer Länge, auf denselben Feldern (je Strecke
 * einmal, damit die Halte gleich bleiben); passt das nicht (keine Schleife, zu kurz), bleibt sie, wie sie ist. Nur für
 * die Fahr-Engine: Sie fragt nie nach dem Bogen, das Bild des Fahrzeugs zeichnet weiter auf dem Bogen seiner Strecke
 * (darum ohne das Bogen-Modul, das sonst ins Paket der Fahrzeuge käme)
 */
export const withHalts = (r: RideRoute) => {
  let out = probed.get(r);
  if (!out) {
    const len = r.path.length - 1;
    const more = { ...r, halts: [Math.round(len / 3), Math.round((2 * len) / 3)] };
    out = r.loop && loopOk(more) ? more : r;
    probed.set(r, out);
  }
  return out;
};

/** Die Fahr-Engine `engine`, in der die Rundfahrt `id` (aus `haltProbe`) weitere Halte hat; ohne `id` dieselbe */
export const haltsFor =
  (engine: RideEngine, id: RideId | null): RideEngine =>
  (vehicles: readonly Vehicle[]) =>
    engine(
      id
        ? vehicles.map((v) =>
            v.spec.id === id ? { ...v, route: (w, s) => ((r) => r && withHalts(r))(v.route(w, s)) } : v,
          )
        : vehicles,
    );
