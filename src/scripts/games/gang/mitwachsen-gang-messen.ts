// Messung auf dem Gerät in der echten Pyramide (#234 P11; Konzeptseite: „Wohlbefinden, Bildrate und Raus-Zeit erst als
// erledigt melden, wenn sie auf dem Gerät gemessen sind“). Nur mit `?entwickler=sand&innen=1&messen=1` (`messenIn` in
// mitwachsen-dev.ts) per import() nachgeladen, wie der Test-Gang nie vorab gespeichert und nie für das Kind; die Seite
// speichert mit dem Entwickler-Schalter nichts. Eine kleine Leiste unten links: „Messen“ misst 15 s an der Stelle, an
// der Jonas gerade spielt (Bilder je Sekunde, Bildzeit, Verzögerung der Eingabe, mit `GangMeter` aus dem Test-Gang;
// seit #255 X1e in 3D auch die Zeichenaufrufe je Bild),
// dazu jedes Tippen auf den Raus-Knopf, bis die Figur draußen steht und das warme Abblenden (`.mw-fade`) vorbei ist, das
// Bild also klar ist: so lange wartet das Kind; „Kopieren“ legt das Ergebnis in die Zwischenablage.
// Anleitung für den Vater: docs/games/pyramide-messen.md.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“)

import { GangMeter, SPOT_MS, spotLine, spotText, viewLabel, wallsLabel, type SpotRow } from './gang-meter';

/**
 * Was die Leiste vom Spiel wissen muss: wo die Figur steht (Gegend, Feld), ob gerade 3D zeichnet, und die
 * Elternschalter so, wie das Spiel sie liest (an der Spielfläche, sonst aus dem Speicher; nicht erst, wenn das Menü
 * offen war): „Kamera bewegen: aus“ (`calm`) und „Feine Wände drinnen: aus“ (`plain`)
 */
export type MeterHooks = {
  place(): { realm: string; x: number; y: number };
  three(): boolean;
  /** #255 X1e: Zeichenaufrufe im letzten Bild in 3D (in 2D undefined) */
  calls?(): number | undefined;
  calm(): boolean;
  plain(): boolean;
};

const STYLE =
  'position:fixed;left:8px;bottom:8px;z-index:50;max-width:min(92vw,560px);padding:8px 10px;border-radius:10px;' +
  'background:rgba(40,30,20,.82);color:#fff6e4;font:13px/1.35 system-ui,sans-serif;';
const BUTTON =
  'margin:6px 6px 0 0;padding:6px 12px;border-radius:8px;border:0;font:inherit;background:#f4e6c8;color:#3a2a1a;';

/** Die Leiste: Zeile mit dem Stand, Liste der Messungen, zwei Knöpfe */
function buildBar() {
  const root = document.createElement('div');
  root.className = 'mw-messen';
  root.setAttribute('style', STYLE);
  const line = document.createElement('div');
  const list = document.createElement('div');
  list.style.whiteSpace = 'pre-wrap';
  const go = document.createElement('button');
  const copy = document.createElement('button');
  go.textContent = 'Messen (15 s)';
  copy.textContent = 'Ergebnis kopieren';
  for (const b of [go, copy]) {
    b.type = 'button';
    b.setAttribute('style', BUTTON);
  }
  root.append(line, list, go, copy);
  document.body.append(root);
  return { line, list, go, copy };
}

/** Die Leiste öffnen und messen, solange die Seite offen ist */
export function openMeter(hooks: MeterHooks): void {
  const { line, list, go, copy } = buildBar();
  const meter = new GangMeter();
  const rows: SpotRow[] = [];
  const raus: number[] = [];
  let run: { until: number; raus: number[]; calls: number[] } | null = null;
  let tapped = 0; // Raus-Knopf getippt um diese Zeit; die Messung endet, wenn die Figur draußen und das Bild klar ist
  let shown = 0;

  const view = () => viewLabel(hooks.three(), hooks.calm() || matchMedia('(prefers-reduced-motion: reduce)').matches);
  // läuft das warme Abblenden noch (fadeWarm in mitwachsen-raus-ui.ts, eine Animation im Browser)?
  const fading = () =>
    (document.querySelector<HTMLElement>('.mw-fade')?.getAnimations?.() ?? []).some(
      (a) => a.playState === 'running' || a.pending,
    );
  const place = () => {
    const p = hooks.place();
    return `${p.realm} (${p.x}, ${p.y})`;
  };
  const walls = () => wallsLabel(hooks.plain());

  const input = (e: Event) => meter.input(e.timeStamp || performance.now());
  document.addEventListener('keydown', input, true);
  document.addEventListener('pointerdown', input, true);
  document.addEventListener(
    'pointerdown',
    (e) => {
      if ((e.target as Element | null)?.closest?.('.mw-raus') && hooks.place().realm === 'pyramide')
        tapped = e.timeStamp || performance.now();
    },
    true,
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hooks.place().realm === 'pyramide') tapped = e.timeStamp || performance.now();
  });

  go.addEventListener('click', () => {
    meter.reset();
    run = { until: performance.now() + SPOT_MS, raus: [], calls: [] };
  });
  copy.addEventListener('click', () => {
    const text = spotText(rows, raus, {
      ua: navigator.userAgent,
      w: innerWidth,
      h: innerHeight,
      dpr: devicePixelRatio,
    });
    void navigator.clipboard?.writeText(text).then(
      () => (copy.textContent = 'Kopiert ✓'),
      () => (list.textContent = text), // ohne Zwischenablage: Text zum Abschreiben zeigen
    );
  });

  const frame = (now: number) => {
    meter.begin(now);
    meter.frame(now, true);
    if (tapped && hooks.place().realm !== 'pyramide' && !fading()) {
      const t = now - tapped;
      raus.push(t);
      run?.raus.push(t);
      tapped = 0;
    }
    const calls = hooks.calls?.();
    if (run && calls !== undefined) run.calls.push(calls);
    if (run && now >= run.until) {
      const c = run.calls;
      const drawn = c.length ? { calls: { mean: c.reduce((a, n) => a + n, 0) / c.length, max: Math.max(...c) } } : {};
      rows.push({ place: place(), view: view(), walls: walls(), stats: meter.stats(), raus: run.raus, ...drawn });
      list.textContent = rows.map(spotLine).join('\n');
      run = null;
    }
    if (now - shown > 500) {
      shown = now;
      const st = meter.stats();
      const left = run ? ` · misst noch ${Math.ceil((run.until - now) / 1000)} s` : '';
      line.textContent = `${place()} · ${view()} · ${st.fps.toFixed(1).replace('.', ',')} B/s${left}`;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
