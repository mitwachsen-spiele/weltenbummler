// Gemeinsame Helfer der Browser-Tests: Spiel öffnen und neu laden, bis es steht (`settled`), Fehler der Seite sammeln,
// Test-Uhr (Takte und Bilder auf Zuruf). Nie auf Uhrzeit oder eine Zahl von Bildern warten, sondern auf einen Zustand:
// Die Pipeline zeichnet ohne Grafikkarte, dort dauert alles ein Vielfaches.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { LOCK_HOLD_MS } from '../src/scripts/games/mitwachsen-stage-lock';

/**
 * So lange darf das Spiel zum Stehen brauchen: Laden samt Three.js und erstem 3D-Bild, in der Pipeline und in
 * `gates:ci` (CI=1) per Software-WebGL auf wenigen Kernen und parallel zu einem zweiten Test. Nativ reichen 10 s:
 * Braucht das Laden dort länger, ist es selbst langsamer geworden und soll auffallen, statt in 30 s unterzugehen
 */
const SETTLE_MS = process.env.CI ? 30_000 : 10_000;
/** Ein Takt der Regeln (`TICK_MS` in larmic-mitwachsen.ts) */
export const TICK_MS = 100;
/** Ein Bild der Test-Uhr: so lang wie der längste Schritt, den Gleiten und Drehung je Bild machen (höchstens 0,05 s) */
export const FRAME_MS = 50;

/** Sammelt Fehler der Seite; am Ende des Tests muss die Liste leer sein */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Verstöße gegen WCAG 2.2 A/AA laut axe-core: je Verstoß Regel, Wirkung und betroffene Elemente */
export async function violations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return result.violations.map(
    (v) => `${v.impact}: ${v.id} – ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  );
}

/**
 * Warten, bis das Spiel steht (`settled` an der Komponente): Welt offen, Tasten und Klicks kommen an, die endgültige
 * Ansicht (3D, ohne WebGL 2D) ist da. Davor kann ein Druck verloren gehen
 */
export const settled = (page: Page) =>
  expect(page.locator('larmic-mitwachsen')).toHaveClass(/\bsettled\b/, { timeout: SETTLE_MS });

/** Hat der Browser WebGL (Projekte `3d` und `pwa-update-3d`)? Geht auf jeder Seite, auch vor dem ersten Aufruf */
export const hasWebGL = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));

/**
 * Die Ansicht passt zum Projekt: mit WebGL (Projekt `3d`) zeichnet die 3D-Ansicht (Klasse `three`), ohne WebGL (Projekt
 * `game`) die 2D-Ansicht. Liefert, ob WebGL da ist. Für Tests mit Tag @3d, damit ihr Lauf im Projekt `3d` sicher in 3D
 * zeichnet und nicht still in 2D
 */
export async function expectView(page: Page) {
  const webgl = await hasWebGL(page);
  const game = page.locator('larmic-mitwachsen');
  if (webgl) await expect(game).toHaveClass(/\bthree\b/);
  else await expect(game).not.toHaveClass(/\bthree\b/);
  return webgl;
}

/**
 * 3D: Bilder der Test-Uhr, bis der 3D-Teil des Welt-Pakets `id` geladen und eingebaut ist (`look` der 3D-Ansicht kennt
 * sein Tor). Ohne 3D-Ansicht (2D) gibt es nichts zu warten
 */
export const view3d = (page: Page, id: string) =>
  expect
    .poll(async () => {
      await render(page);
      return page
        .locator('larmic-mitwachsen')
        .evaluate(
          (node, gate) =>
            !(node as unknown as { r3d: unknown }).r3d ||
            !!(node as unknown as { gl3d: { views: { look(gate: string): unknown } } }).gl3d.views.look(gate),
          id,
        );
    })
    .toBe(true);

/**
 * Die Spielseite aufrufen, ohne zu warten. Nur für Tests, die das Laden selbst prüfen (ohne JavaScript, ohne Netz, der
 * Hinweis für Eltern beim ersten Mal); sonst `openGame`
 */
export const gotoGame = (page: Page, dev?: string) => page.goto(dev ? `/?entwickler=${dev}` : '/');

/**
 * Test-Uhr der Seite, vor ihrem ersten Skript: `performance.now()` – die eine Uhr des Spiels für Takt, Tasten und Bild –
 * steht, bis `ticks` oder `render` sie vorstellen; mit `__MW_TEST` ruhen Takt und Bildschleife des Spiels
 * (larmic-mitwachsen.ts). So läuft im Test genau das, was er abspielt, egal wie schnell der Rechner zeichnet
 */
function installClock() {
  type Game = {
    opening: string;
    live: string;
    packs: { loading: Map<string, Promise<unknown>>; get(id: string): unknown; held: readonly { id: string }[] };
  };
  /**
   * Welt-Pakete, die noch laden (ein gescheitertes fällt aus `loading`, ein geladenes steht in `get`). Ein angekommenes,
   * das unterwegs in einem Fahrzeug bis nach der Fahrt wartet (`Packs.hold`, #210 J1), lädt nicht mehr: Sonst wartete
   * `idle` auf ein längst erfülltes Versprechen immer wieder, ohne Takt, und die Seite hinge
   */
  const loading = (g: Game) =>
    [...g.packs.loading].filter(([id]) => !g.packs.get(id) && !g.packs.held.some((p) => p.id === id)).map(([, p]) => p);
  /**
   * Bis kein Welt-Paket mehr lädt und keine Welt mehr öffnet (`opening` ist `live`); null, wenn schon so (dann kein
   * Umweg über die Ereignisschleife). Wartet auf das Laden selbst, nicht auf eine Zeit (#77)
   */
  const idle = (el: unknown): Promise<void> | null => {
    const g = el as Game;
    if (!loading(g).length && g.opening === g.live) return null;
    return (async () => {
      for (let p = loading(g); p.length || g.opening !== g.live; p = loading(g))
        await (p.length ? Promise.all(p) : new Promise((done) => setTimeout(done, 10)));
    })();
  };
  const clock = { ms: 0, idle };
  const t0 = performance.now();
  (window as unknown as { __MW_TEST: typeof clock }).__MW_TEST = clock;
  performance.now = () => t0 + clock.ms;
}

/** Die Test-Uhr in der Seite (`installClock`) */
type TestClock = { ms: number; idle(el: unknown): Promise<void> | null };

/**
 * Seed einer neuen Welt fest vorgeben (vor dem ersten Skript der Seite): Das Spiel würfelt ihn mit
 * `crypto.getRandomValues` in ein `Uint32Array` der Länge 1 (`randomSeed`), genau dieser Aufruf liefert `seed`
 */
function fixSeed(seed: number) {
  const real = crypto.getRandomValues.bind(crypto);
  const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
    a instanceof Uint32Array && a.length === 1 ? a.fill(seed) : real(a);
  Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
}

/**
 * Spiel öffnen, bis es steht, und den Hinweis für Eltern schließen. `info: false`: Er kommt nicht (schon gesehen,
 * etwa im zweiten Tab desselben Kontexts). `clock: true`: mit Test-Uhr (`ticks`, `render`), ein Bild ist gezeichnet.
 * `dev`: mit dem Entwickler-Schalter in diese Welt blicken (`?entwickler=<welt>`, mitwachsen-dev.ts). `seed`: eine feste
 * Welt statt einer zufälligen, nur für Tests, die eine bestimmte Lage brauchen. Zum Nachstellen eines roten Laufs
 * (`DIAGNOSE` nennt den Seed, #199) setzt `MW_SEED=<seed>` ihn für jeden Test, der keinen eigenen hat
 */
export async function openGame(
  page: Page,
  { info = true, clock = false, dev = '', seed = Number(process.env.MW_SEED) || undefined } = {},
) {
  if (clock) await page.addInitScript(installClock);
  if (seed !== undefined) await page.addInitScript(fixSeed, seed);
  await gotoGame(page, dev);
  await settled(page);
  if (info) await page.getByRole('button', { name: /Verstanden/ }).click();
  if (clock) await render(page);
  return page.locator('larmic-mitwachsen');
}

/** Seite neu laden und warten, bis das Spiel wieder steht (der Hinweis kommt nicht wieder); mit Test-Uhr ein Bild */
export async function reloadGame(page: Page) {
  await page.reload();
  await settled(page);
  if (await page.evaluate(() => '__MW_TEST' in window)) await render(page);
}

/** Was die Test-Uhr an der Komponente nutzt: ihre eigenen Wege für Takt und Bild */
type Clocked = {
  apply(cmd: { type: 'tick'; held: unknown }): void;
  frame(t: number): void;
  pace: { held(): unknown };
  state: { player: { x: number; y: number } };
  bodies: Map<string, { x: number; y: number }>;
};

/**
 * Test-Uhr: `n` Takte der Regeln, wie der Takt der Seite sie gäbe (die Uhr geht je Takt 0,1 s vor), ohne Bild. Vor
 * jedem Takt und nach dem letzten wartet sie, bis kein Welt-Paket mehr lädt und keine Welt mehr öffnet (#77): Ein
 * Paket, das ein Takt anfordert, ist im nächsten eingebaut, wie im Spiel, wo zwischen zwei Takten 0,1 s liegen. Sonst
 * käme es irgendwann während der Takte an, je nach Last des Rechners, und die Takte davor verliefen ohne es (die Tiere
 * seiner Welt fehlten, der Pinguin ohne seine Regeln). `packs: false` wartet nicht: für Tests, die ein Paket im Netz
 * festhalten
 */
export const ticks = (page: Page, n: number, { packs = true } = {}) =>
  page.locator('larmic-mitwachsen').evaluate(
    async (node, [count, ms, wait]) => {
      const el = node as unknown as Clocked;
      const clock = (window as unknown as { __MW_TEST: TestClock }).__MW_TEST;
      for (let i = 0; i < count; i++) {
        if (wait) await clock.idle(el);
        clock.ms += ms;
        el.apply({ type: 'tick', held: el.pace.held() });
      }
      if (wait) await clock.idle(el);
    },
    [n, TICK_MS, packs] as const,
  );

/**
 * Test-Uhr: warten, bis kein Welt-Paket mehr lädt und keine Welt mehr öffnet, ohne Takt und Bild (#77). Nach Befehlen,
 * die ein Test selbst gibt (`apply` über die Komponente), bevor er weitere in einem Zug gibt: So kommt ein Paket, das
 * sie anfordern, an derselben Stelle an, egal wie schnell der Rechner lädt. `ticks` und `play` warten von selbst
 */
export const packed = (page: Page) =>
  page
    .locator('larmic-mitwachsen')
    .evaluate(async (node) => void (await (window as unknown as { __MW_TEST: TestClock }).__MW_TEST.idle(node)));

/**
 * Test-Uhr: `n` Bilder, je `ms` später (sonst `FRAME_MS`), ohne Takt der Regeln (wie bei offenem Menü); was nur im Bild
 * läuft (Gleiten, Drehung, Postkarte, Nachladen von Bild und Ton), läuft mit. Größere Abstände für das, was nur nach der
 * Uhr fragt (etwa wie lange die Figur auf einer Torplatte steht): Gleiten und Drehung gehen je Bild höchstens 0,05 s
 */
export const render = (page: Page, n = 1, ms = FRAME_MS) =>
  page.locator('larmic-mitwachsen').evaluate(
    (node, [count, gap]) => {
      const el = node as unknown as Clocked;
      const clock = (window as unknown as { __MW_TEST: { ms: number } }).__MW_TEST;
      for (let i = 0; i < count; i++) {
        clock.ms += gap;
        el.frame(performance.now());
      }
    },
    [n, ms] as const,
  );

/**
 * Test-Uhr: Bilder, je `FRAME_MS` später, bis der Körper der Figur auf ihrem Feld steht (kurze Wege gleitet er, je Bild
 * höchstens 0,05 s weit; weite springen), höchstens 3 s. Liefert, ob er angekommen ist
 */
export const arrive = (page: Page) =>
  page.locator('larmic-mitwachsen').evaluate((node, ms) => {
    const el = node as unknown as Clocked;
    const clock = (window as unknown as { __MW_TEST: { ms: number } }).__MW_TEST;
    const there = () => {
      const body = el.bodies.get('player');
      return !!body && body.x === el.state.player.x && body.y === el.state.player.y;
    };
    for (let i = 0; i < 3000 / ms && !there(); i++) {
      clock.ms += ms;
      el.frame(performance.now());
    }
    return there();
  }, FRAME_MS);

/**
 * Test-Uhr: `ms` lang wie die Seite selbst, Takt und Bild verzahnt: je `FRAME_MS` ein Bild, je Takt (0,1 s) davor ein
 * Takt der Regeln. Für das, was beides braucht (die Drehung zur Torfront zählt die Stehzeit der Regeln und dreht im Bild).
 * Vor jedem Takt und am Ende wartet sie wie `ticks` auf Welt-Pakete, die noch laden
 */
export const play = (page: Page, ms: number) =>
  page.locator('larmic-mitwachsen').evaluate(
    async (node, [total, frame, tick]) => {
      const el = node as unknown as Clocked;
      const clock = (window as unknown as { __MW_TEST: TestClock }).__MW_TEST;
      for (let t = frame; t <= total; t += frame) {
        if (t % tick === 0) await clock.idle(el);
        clock.ms += frame;
        if (t % tick === 0) el.apply({ type: 'tick', held: el.pace.held() });
        el.frame(performance.now());
      }
      await clock.idle(el);
    },
    [ms, FRAME_MS, TICK_MS] as const,
  );

/** Eine Pose eines Fahrzeugs in einem Bild (`rideFrames`): Lage, Kurs (`yaw`), ob es gerade fährt (`go`) */
export type RidePose = { x: number; y: number; yaw: number; go: boolean };

/**
 * Test-Uhr: Fahrt Bild für Bild wie `play` (je Takt ein Takt der Regeln und zwei Bilder im Abstand `FRAME_MS`) und je
 * Bild die Pose des Körpers `id`, höchstens `max` Takte und nur, solange die Figur fährt. `frames: false` spielt nur die
 * Takte, ohne Bild und Pose (schnell vorspulen); `near`: hält vorher an, sobald die Figur näher als `reach` Felder an
 * diesem Punkt ist. Kein Warten auf Zeit: Es zählt nur, was die Test-Uhr abspielt (Aufgabe 19, Ballon geschmeidig)
 */
export const rideFrames = (
  page: Page,
  id: string,
  {
    max,
    frames = true,
    near,
    reach = 0,
  }: { max: number; frames?: boolean; near?: readonly [number, number]; reach?: number },
) =>
  page.locator('larmic-mitwachsen').evaluate(
    async (node, [body, count, withFrames, goal, dist, frame]) => {
      type Pose = { x: number; y: number; yaw: number; go: boolean };
      const el = node as unknown as Clocked & {
        state: { ride?: { phase: string }; player: { x: number; y: number } };
        rides: readonly { id: string; x: number; y: number; yaw?: number }[];
      };
      const clock = (window as unknown as { __MW_TEST: TestClock }).__MW_TEST;
      const out: Pose[] = [];
      const shot = () => {
        el.frame(performance.now());
        const b = el.rides.find((r) => r.id === body);
        if (b) out.push({ x: b.x, y: b.y, yaw: b.yaw ?? Number.NaN, go: el.state.ride?.phase === 'go' });
      };
      for (let i = 0; i < count && el.state.ride; i++) {
        const p = el.state.player;
        if (goal && Math.hypot(p.x - goal[0], p.y - goal[1]) < dist) break;
        await clock.idle(el);
        clock.ms += frame;
        el.apply({ type: 'tick', held: el.pace.held() });
        if (withFrames) shot();
        clock.ms += frame;
        if (withFrames) shot();
      }
      await clock.idle(el);
      return out;
    },
    [id, max, frames, near ?? null, reach, FRAME_MS] as const,
  );

/**
 * Ein Bild der Fahrt wie auf einem Tablet (`smoothFrames`): Lage des Körpers, Phase der Fahrt, Fortschritt der Regeln;
 * `swap`: die Welt wurde seit dem ersten Bild neu gebaut (ein Welt-Paket eingebaut, #210 J1); `stay`: eine Schleife mit
 * Halten steht an einem Halt unterwegs (`Ride.stay`, #217 Aufgabe 7); `key`: Schlüssel seines Modells (Aussehen und
 * Mitfahrer, #217 Aufgabe 9)
 */
export type SmoothFrame = {
  x: number;
  y: number;
  z: number; // Höhe des Körpers (#352 F6: der Schirmchenflug steigt und sinkt)
  key: string;
  phase: string | null;
  pos: number | null;
  swap: boolean;
  stay: boolean;
  /** Mitte der Kamera in 2D (Felder, `camera()` der Seite; #352 F6 Review: sie hebt sich mit dem Schirmchen), in 3D null */
  cam: { x: number; y: number } | null;
};

/**
 * Test-Uhr wie ein Tablet mit 60 Hz (#210 J1): je Bild 1/60 s, Takte alle 100 ms, jeder dritte ein Bild zu spät (wie in
 * Chromium gemessen, src/lib/games/glide-clock.ts), und je Bild die Lage des Körpers `id` (so, wie die Seite ihn
 * zeichnet), bis die Fahrt vorbei ist oder `max` Bilder. Vor jedem Takt wartet sie wie `ticks` auf Welt-Pakete. Vorher
 * `drawEvery`, sonst zeichnet die Seite jedes Bild (Software-WebGL oder Canvas; die Lage der Körper rechnet das Bild
 * trotzdem). Mit `stays` (Schleife mit Halten, #217 Aufgabe 7) endet sie, sobald sie an so vielen Halten unterwegs zu
 * stehen begann
 */
export const smoothFrames = (page: Page, id: string, max: number, stays = Infinity) =>
  page.locator('larmic-mitwachsen').evaluate(
    async (node, [body, count, tick, halts]) => {
      const el = node as unknown as Clocked & {
        state: { ride?: { phase: string; pos: number; stay?: unknown } };
        rides: readonly { id: string; key: string; x: number; y: number; z: number }[];
        world: unknown;
        r3d: unknown;
        camera(): { x: number; y: number };
      };
      const clock = (window as unknown as { __MW_TEST: TestClock }).__MW_TEST;
      const out: SmoothFrame[] = [];
      const world = el.world;
      const start = clock.ms;
      let [k, begun, was] = [1, 0, false];
      for (let f = 1; f <= count && el.state.ride && begun < halts; f++) {
        const t = start + (f * 1000) / 60;
        for (let due = start + k * tick + (k % 3 === 0 ? 1000 / 60 : 0); due <= t;) {
          await clock.idle(el);
          clock.ms = due;
          el.apply({ type: 'tick', held: el.pace.held() });
          k++;
          due = start + k * tick + (k % 3 === 0 ? 1000 / 60 : 0);
        }
        clock.ms = t;
        el.frame(performance.now());
        const b = el.rides.find((r) => r.id === body);
        const ride = el.state.ride;
        const stay = !!ride?.stay;
        if (stay && !was) begun++;
        was = stay;
        if (b)
          out.push({
            x: b.x,
            y: b.y,
            z: b.z,
            key: b.key,
            phase: ride?.phase ?? null,
            pos: ride?.pos ?? null,
            swap: el.world !== world,
            stay,
            cam: el.r3d ? null : (({ x, y }) => ({ x, y }))(el.camera()),
          });
      }
      await clock.idle(el);
      return out;
    },
    [id, max, TICK_MS, stays] as const,
  );

/** Ein Bild der echten Seite (`liveFrames`): Zeit (ms), Lage des Körpers, Phase der Fahrt; `swap` wie `SmoothFrame` */
export type LiveFrame = { t: number; x: number; y: number; phase: string | null; swap: boolean };

/**
 * Ohne Test-Uhr (#210 J1): Takt (`setInterval`) und Bild (`requestAnimationFrame`) der Seite laufen wie beim Kind, auch
 * Laden und Einbauen der Welt-Pakete. Je Bild der Seite Zeit, Lage des Körpers `id` (wie gezeichnet) und Phase, von
 * jetzt bis die Fahrt vorbei ist (höchstens `maxMs`). So sieht der Test, was das Bild zeigt: lange Bilder, Stillstand,
 * Kriechen am Ende, eine Welt, die mitten in der Fahrt neu gebaut wird. Nur in 2D aussagekräftig (Software-WebGL der
 * Pipeline braucht je Bild bis 150 ms)
 */
export const liveFrames = (page: Page, id: string, maxMs: number) =>
  page.locator('larmic-mitwachsen').evaluate(
    (node, [body, ms]) =>
      new Promise<LiveFrame[]>((done) => {
        const el = node as unknown as {
          state: { ride?: { phase: string } };
          rides: readonly { id: string; x: number; y: number }[];
          world: unknown;
        };
        const out: LiveFrame[] = [];
        const [world, start] = [el.world, performance.now()];
        let rode = false;
        const loop = (t: number) => {
          const ride = el.state.ride;
          rode ||= !!ride;
          const b = el.rides.find((r) => r.id === body);
          if (b) out.push({ t, x: b.x, y: b.y, phase: ride?.phase ?? null, swap: el.world !== world });
          if ((rode && !ride) || t - start > ms) done(out);
          else requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }),
    [id, maxMs] as const,
  );

/**
 * 3D: Nur jedes `n`-te Bild auf dem Schirm wirklich an WebGL geben (`n = 1`: wieder jedes). Software-WebGL braucht in
 * der Pipeline je Bild 80–150 ms, auch in kleinem Fenster (die Ecken der Welt und die Schattenkarte kosten), und die
 * Seite holt das beim nächsten Aufruf nach. Kamera, Drehung, Sonne, Schattenziel und Regeln laufen in jedem Bild weiter,
 * es fällt nur der letzte Aufruf weg (`renderer.render` am Ende von `render` in mitwachsen-3d.ts); Bilder in ein Ziel
 * (Postkarte) bleiben. Für Tests, die viele Bilder abspielen und den Zustand prüfen, nicht die Pixel.
 * 2D (ohne WebGL, Projekt `game`): ebenso nur jedes `n`-te Bild zeichnen (`Renderer.draw` in mitwachsen-render.ts, die
 * ganze Szene im Canvas, in der Pipeline 25–30 ms je Bild); Lage der Körper, Fahrt, Gleiten und Regeln rechnet `frame`
 * vorher in jedem Bild (#210, Einfahrt im Bild: rund 960 Bilder, jedes gezeichnet 27–31 s von 30 s Frist)
 */
export const drawEvery = (page: Page, n: number) =>
  page.locator('larmic-mitwachsen').evaluate((node, every) => {
    type Draw = (...args: unknown[]) => void;
    type Renderer = { render: Draw; getRenderTarget(): unknown; mwDraw?: Draw };
    type Flat = { draw: Draw; mwDraw?: Draw };
    const el = node as unknown as { gl3d?: { renderer: Renderer }; renderer: Flat };
    let i = 0;
    if (!el.gl3d) {
      const flat = el.renderer;
      const paint = (flat.mwDraw ??= flat.draw.bind(flat));
      flat.draw = every === 1 ? paint : (...args) => void (i++ % every === 0 && paint(...args));
      return;
    }
    const r = el.gl3d.renderer;
    const draw = (r.mwDraw ??= r.render.bind(r));
    r.render =
      every === 1
        ? draw
        : (...args) => {
            if (r.getRenderTarget() !== null || i++ % every === 0) draw(...args);
          };
  }, n);

/**
 * Menü für Eltern über das Zahnrad öffnen. Offen heißt gefüllt: Das Spiel füllt das nachgeladene Menü erst und zeigt es
 * dann (`openMenu` in larmic-mitwachsen.ts)
 */
export async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menü für Eltern' }).click();
  const menu = page.locator('dialog.mw-settings');
  await expect(menu).toHaveJSProperty('open', true);
  return menu;
}

/**
 * Test-Uhr: Sperre der Spielstufe (#234 P2) im Schritt „Halten“ gedrückt halten, bis die Rechenaufgabe kommt. Die Uhr
 * geht dabei `LOCK_HOLD_MS` vor, ohne Takt: Den Ring füllt die Bildschleife des Menüs mit `performance.now()`. Liefert die
 * Rechenaufgabe (`.mw-sum`); losgelassen ist danach
 */
export async function holdLock(page: Page, lock: Locator) {
  const box = (await lock.getByRole('button', { name: 'Halten' }).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const sum = lock.locator('.mw-sum');
  await expect(sum).toBeHidden(); // gleich nach dem Drücken noch nicht
  await page.evaluate((ms) => {
    (window as unknown as { __MW_TEST: TestClock }).__MW_TEST.ms += ms;
  }, LOCK_HOLD_MS);
  await expect(sum).toBeVisible(); // nach 3 s gehalten: die Rechenaufgabe
  await page.mouse.up();
  return sum;
}

/** So lange darf die Seite für die Diagnose antworten; sonst hängt ihr Hauptfaden (eine Schleife im Spiel) */
const PROBE_MS = 5000;

/**
 * Diagnose bei Fehlschlag (#68): Ein Test, der nach dem Laden hängt (etwa 30 s auf `settled`), schreibt ins Log, wie weit
 * das Spiel kam – Klassen samt Zeit seit dem Aufruf (`ready`: Welt offen, `three`: 3D-Ansicht da, `settled`: erstes Bild),
 * Seed und Besuche der Welt, offene und geladene Welt-Pakete, ob der Service Worker die Seite steuert, Anfragen ohne
 * Antwort und die Konsole der Seite – und hängt es an den Bericht (`diagnose`, samt Trace). Antwortet die Seite nicht,
 * steht das da: Dann hängt ihr Hauptfaden. Einmal je Spec-Datei aufrufen, die das Spiel öffnet
 */
export function diagnoseOnFailure() {
  const logs = new WeakMap<Page, { console: string[]; pending: Map<unknown, string> }>();
  test.beforeEach(async ({ page }) => {
    const log = { console: [] as string[], pending: new Map<unknown, string>() };
    logs.set(page, log);
    const started = Date.now();
    const at = () => ((Date.now() - started) / 1000).toFixed(1);
    page.on('console', (m) => log.console.push(`${at()} s ${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => log.console.push(`${at()} s pageerror: ${e.message}`));
    page.on('request', (r) => log.pending.set(r, `${at()} s ${r.method()} ${r.url()}`));
    page.on('requestfinished', (r) => log.pending.delete(r));
    page.on('requestfailed', (r) => log.pending.set(r, `${log.pending.get(r) ?? r.url()} – ${r.failure()?.errorText}`));
    // Zeiten der Klassen am Spiel seit dem Aufruf der Seite (echte Uhr, die Test-Uhr stellt nur performance.now)
    await page.addInitScript(() => {
      const t0 = Date.now();
      const marks: Record<string, number> = {};
      (window as unknown as { __MW_BOOT: typeof marks }).__MW_BOOT = marks;
      new MutationObserver(() => {
        const el = document.querySelector('larmic-mitwachsen');
        for (const c of el?.classList ?? []) marks[c] ??= Date.now() - t0;
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    });
  });
  test.afterEach(async ({ page }, info) => {
    if (info.status === info.expectedStatus) return;
    const log = logs.get(page);
    const probe = page.evaluate(() => {
      type Game = {
        saved?: { seed: number; visits: number };
        opening?: string;
        live?: string;
        packs?: { loaded: readonly { id: string }[]; loading: Map<string, unknown> };
        gl3d?: unknown;
        r3d?: unknown;
      };
      const el = document.querySelector('larmic-mitwachsen');
      const g = el as unknown as Game | null;
      return {
        url: location.pathname + location.search,
        classes: el?.className ?? '(kein Spiel)',
        boot: (window as unknown as { __MW_BOOT?: Record<string, number> }).__MW_BOOT ?? null,
        saved: g?.saved && { seed: g.saved.seed, visits: g.saved.visits },
        opening: g?.opening,
        live: g?.live,
        packs: g?.packs && {
          loaded: g.packs.loaded.map((p) => p.id),
          pending: [...g.packs.loading.keys()].filter((id) => !g.packs?.loaded.some((p) => p.id === id)),
        },
        gl3d: !!g?.gl3d,
        r3d: !!g?.r3d,
        sw: !!navigator.serviceWorker?.controller,
        webgl: !!document.createElement('canvas').getContext('webgl2'),
      };
    });
    const state = await Promise.race([
      probe.then(
        (s) => JSON.stringify(s),
        (e: Error) => `Seite nicht lesbar: ${e.message.split('\n')[0]}`,
      ),
      new Promise<string>((done) =>
        setTimeout(() => done(`Seite antwortet nicht in ${PROBE_MS} ms (Hauptfaden hängt?)`), PROBE_MS),
      ),
    ]);
    const text = [
      `DIAGNOSE ${info.project.name} › ${info.title} (${info.status}, ${(info.duration / 1000).toFixed(1)} s)`,
      `Spiel: ${state}`,
      `Anfragen ohne Antwort: ${[...(log?.pending.values() ?? [])].join(' | ') || 'keine'}`,
      'Konsole:',
      ...(log?.console.slice(-40) ?? []).map((l) => `  ${l}`),
    ].join('\n');
    console.log(text);
    await info.attach('diagnose', { body: text, contentType: 'text/plain' });
  });
}
