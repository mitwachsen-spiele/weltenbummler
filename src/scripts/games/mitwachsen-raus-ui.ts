// Raus-Knopf und warmes Abblenden eines Innenraums (#234 P5) an der Spielfläche – klein, im Kern, weil der Knopf immer
// sofort wirken muss: schon beim Berühren (pointerdown), nicht erst beim Loslassen und nicht erst im nächsten Bild; so
// wirkt ein Tippen auch auf einem langsamen Gerät sofort. Escape tut dasselbe, aber nur ohne offenes Menü oder offenen
// Dialog (sonst würfe ein Elternteil, das das Menü schließt, das Kind hinaus). Die Regeln dazu bringt das Paket des
// Innenraums (`WorldRules.inside`, mitwachsen-inside-rules.ts); hier nur Bedienung, Bild und Ton.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Regeln drinnen (#234 P5)“)

import type { Dir } from '../../lib/games/front';
import { GEHEIMORT_FADE, type GeheimortFade } from '../../data/games/mitwachsen-geheimorte';
import type { InsideEvent, InsideWorld } from './mitwachsen-pack-types';

/**
 * Zeigt die Spielseite den goldenen Raus-Knopf? Nur drinnen in einem gebauten Innenraum (`World.insides`) und wach: Im
 * Bett der Bettkammer schläft die Figur, dort hat das Bett seinen eigenen Weg (Plan „Raus heißt raus“)
 */
export const rausShown = (
  world: Pick<InsideWorld, 'insides' | 'realm'>,
  s: { sleeping: boolean; player: { x: number; y: number; dir: Dir } },
): boolean => !s.sleeping && !!world.insides?.has(world.realm(s.player.x, s.player.y));

/**
 * Zeigt die Blase drinnen den goldenen Mond-Knopf (#234 P10)? Nur in der Blase „ins Bett“ (`kind` 'bed', wie sie gerade
 * ist), drinnen, wach, nicht im Fahrzeug und am Abend (`late`: die gewohnte Medienzeit, keine eigene Uhr); die Regeln
 * prüfen dasselbe (`InsideRules.mond`). Eine Stelle für beide Wege der Spielseite (Blase zeigen, jeder Befehl)
 */
export const mondShown = (
  world: Pick<InsideWorld, 'insides' | 'realm'>,
  s: { sleeping: boolean; late: boolean; ride?: unknown; player: { x: number; y: number; dir: Dir } },
  kind: string | undefined,
): boolean => kind === 'bed' && s.late && !s.ride && rausShown(world, s);

/** Der Mond-Knopf wirkt schon beim Berühren wie der Raus-Knopf (Tastatur: Enter, Leertaste) */
export function listenMond(btn: HTMLButtonElement, signal: AbortSignal, bed: () => void) {
  btn.addEventListener('pointerdown', (e) => (e.preventDefault(), bed()), { signal });
  btn.addEventListener('click', (e) => e.detail === 0 && bed(), { signal });
}

/**
 * Raus auch, während eine Welt öffnet (die alte ruht, `apply` nimmt dann keinen Befehl): Der Druck wird gemerkt und gilt,
 * sobald die Welt steht (`stand`). Ein erschrockenes Kind soll nicht zweimal tippen müssen
 */
export function rausLater() {
  let waiting = false;
  return {
    /** Der Knopf: `ready` (die Welt steht) gleich `go`, sonst gemerkt */
    press(ready: boolean, go: () => void) {
      if (ready) go();
      else waiting = true;
    },
    /** Die Welt steht: ein gemerkter Druck gilt jetzt, einmal */
    stand(go: () => void) {
      if (!waiting) return;
      waiting = false;
      go();
    },
  };
}

/** Knopf und Escape an `out` hängen; `busy`: Menü oder Hinweis für Eltern offen */
export function listenRaus(btn: HTMLButtonElement, signal: AbortSignal, busy: () => boolean, out: () => void) {
  btn.addEventListener('pointerdown', (e) => (e.preventDefault(), out()), { signal });
  btn.addEventListener('click', (e) => e.detail === 0 && out(), { signal }); // Tastatur: Enter, Leertaste
  const escape = (e: KeyboardEvent) =>
    e.key === 'Escape' && !btn.hidden && !busy() && !document.querySelector('dialog[open]');
  document.addEventListener('keydown', (e) => escape(e) && out(), { signal });
}

/**
 * Wie das Bild abblendet (#255 X5e): `ms` lang (0: harter Schnitt), `background` statt des warmen Sands (ohne: warm wie
 * überall, `.mw-fade`), `drift`: die Farben ziehen am Bild vorbei, `auf` nach unten (Jonas steigt), `ab` nach oben (er sinkt)
 */
export type FadePlan = { ms: number; background?: string; drift?: 'auf' | 'ab' };

/**
 * Das Abblenden zu einem Ereignis drinnen (rein): Blendet der Ort eigen ab (`GEHEIMORT_FADE`, das Wolkenschloss in
 * Weiß-Rosa), in seinen Farben, hinein und zu Fuß hinaus mit dem Aufzug-Wölkchen länger (`ride`) und mit ziehenden
 * Farben; sonst warm wie bisher. `reduced` (weniger Bewegung): harter Schnitt wie bisher
 */
export function fadePlan(e: Pick<InsideEvent, 'what' | 'region' | 'fade'>, reduced: boolean): FadePlan {
  const look = (GEHEIMORT_FADE as Readonly<Partial<Record<string, GeheimortFade>>>)[e.region];
  if (reduced) return { ms: 0 };
  if (!look) return { ms: e.fade };
  const background = `linear-gradient(180deg, ${look.edge}, ${look.mid} 50%, ${look.edge})`;
  if (e.what !== 'in' && e.what !== 'out') return { ms: e.fade, background };
  return { ms: Math.max(e.fade, look.ride), background, drift: e.what === 'in' ? 'auf' : 'ab' };
}

/**
 * Warm abblenden: Das Bild ist sofort warmer Sand und hellt in `ms` wieder auf. Die Animation läuft im Browser, nicht
 * in der Bildschleife: Auch bei langsamen Bildern ist sie nach `ms` vorbei. Sie beginnt beim Druck, nicht erst mit dem
 * nächsten Bild: Ohne festen Start wartet eine neue Animation auf das nächste Bild, auf einem langsamen Gerät käme so ein
 * ganzes Bild hinzu. `ms` 0 (reduzierte Bewegung): harter Schnitt. Seit #255 X5e auch in den Farben eines Orts
 * (`look.background`, das Wolkenschloss), dabei können die Farben ziehen (`look.drift`)
 */
export function fadeWarm(el: HTMLElement, ms: number, look: Omit<FadePlan, 'ms'> = {}) {
  for (const a of el.getAnimations?.() ?? []) a.cancel();
  el.style.background = look.background ?? '';
  el.style.backgroundSize = look.drift ? '100% 300%' : '';
  if (!(ms > 0 && el.animate)) return;
  const [from, to] = look.drift === 'ab' ? ['0%', '100%'] : ['100%', '0%'];
  const at = (y: string) => (look.drift ? { backgroundPosition: `50% ${y}` } : {});
  const a = el.animate(
    [
      { opacity: 1, ...at(from) },
      { opacity: 1, offset: 0.3 },
      { opacity: 0, ...at(to) },
    ],
    {
      duration: ms,
      easing: 'ease-in',
    },
  );
  // die Zeit des Drucks: `timeline.currentTime` steht noch auf dem letzten Bild (bei langsamen Bildern weit zurück)
  if (el.ownerDocument.timeline) a.startTime = performance.now();
}

/**
 * Leiser Ton dazu: hinein ein tiefer Glockenton, Treppe und Geheimgang (P11) ein Pling, hinaus ins Licht (auch der Flug
 * am Schluss und seit #255 X1d das Sinken im Korb-Aufzug; nichts im Takt); der Mond-Knopf still (gleich danach kommt das Schlaflied der guten Nacht), der Morgen-Ruf
 * (#255 K2) auch: Das Aufwachen klingt schon
 */
export function insideSound(sfx: { bell(high: boolean): void; pling(): void; wake(): void }, e: InsideEvent) {
  if (e.what === 'in') sfx.bell(false);
  else if (e.what === 'stair' || e.what === 'geheim') sfx.pling();
  else if (e.what !== 'mond' && e.what !== 'morgen') sfx.wake();
}
