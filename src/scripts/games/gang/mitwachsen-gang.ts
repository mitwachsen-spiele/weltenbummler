// Test-Gang der Pyramide (#234 P0): ein kleiner, messbarer Gang zum Ausprobieren auf Jonas' Tablet, bevor irgendetwas
// Echtes gebaut wird. Nur mit dem Entwickler-Schalter `?entwickler=pyramide` (mitwachsen-dev.ts, `gangIn`) holt die
// Spielseite dieses Modul nach (import(), eigene Datei mitwachsen-gang.<hash>.js, eigene Zeile im Bundle-Gate); für das
// Kind ändert sich nichts. Der Gang legt sich über das Spiel, das so lange ruht (`GangHooks.rest`), und nichts wird
// gespeichert. Der goldene Raus-Knopf (oder Escape ohne offenes Menü) blendet warm ab, und das Spiel steht wieder da,
// wo der Schalter es geöffnet hat (`GangHooks.wake`).
// Im Eltern-Feld oben links: Ansicht (über die Schulter, Ich-Sicht, von oben), Wände fein oder einfach, Decke an oder
// aus, Pixeldichte 1 oder 1,5, im Gang mitdrehen; dazu die Messung (Bilder je Sekunde, Bildzeit, Verzögerung der
// Eingabe), „Alle messen“ (16 Einstellungen nacheinander mit Probelauf) und „Ergebnis kopieren“.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import { STEP_MS } from '../input-pace';
import { parsePlan, type GangPlan } from './gang-plan';
import { GangWalker, pilot, type GangCmd, type GangPose } from './gang-walk';
import { SHOULDER, ease, shoulderOf, shoulderReach, viewOf, type Shoulder } from './gang-camera';
import {
  DEFAULT_SETTINGS,
  GangMeter,
  resultText,
  settingsLine,
  statsLine,
  sweep,
  type GangRow,
  type GangSettings,
} from './gang-meter';
import { buildDom, fillPad, markToggles, type GangDom } from './gang-ui';
import { GangScene } from './gang-scene-3d';

/** Was das Spiel dem Gang gibt: ruhen lassen, solange er offen ist, und danach weiterlaufen lassen */
export type GangHooks = { rest(): void; wake(): void };

const INSIDE: Record<string, GangCmd> = { ArrowUp: 'vor', ArrowLeft: 'links', ArrowRight: 'rechts', ArrowDown: 'um' };
const ABOVE: Record<string, GangCmd> = { ArrowUp: 'n', ArrowLeft: 'w', ArrowRight: 'e', ArrowDown: 's' };
/** Dauer einer Messung im Durchlauf (ms, samt Anlauf) und Abblenden beim Hinausgehen (wie im CSS) */
export const SWEEP_MS = 4500;
const FADE_MS = 450;
const noop = () => {};

/** Den Test-Gang öffnen (über dem Spiel); ohne WebGL 2 nur ein Hinweis und der Raus-Knopf */
export function openGang(hooks: GangHooks): void {
  const dom = buildDom();
  document.body.append(dom.root);
  hooks.rest();
  const probe = document.createElement('canvas').getContext('webgl2');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  new Gang(dom, hooks, !!probe).start();
}

class Gang {
  private plan: GangPlan = parsePlan();
  private walker = new GangWalker(this.plan);
  private scene: GangScene | null = null;
  private meter = new GangMeter();
  private settings: GangSettings = { ...DEFAULT_SETTINGS };
  private abort = new AbortController();
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private raf = 0;
  private last = 0;
  private cam: Shoulder = { side: 0, swing: 0, reach: SHOULDER.back };
  private still = true; // Figur und Kamera stehen: Nur dann misst ein Druck die Verzögerung der Eingabe
  private seen = '';
  private shownAt = 0;
  private drivenAt = 0;
  private rows: GangRow[] = [];
  private run: { list: GangSettings[]; i: number; t0: number; back: GangSettings } | null = null;
  private leaving = false;
  private sizes: ResizeObserver | null = null;

  constructor(
    private readonly dom: GangDom,
    private readonly hooks: GangHooks,
    webgl: boolean,
  ) {
    if (!webgl) {
      dom.canvas.remove();
      dom.root.insertAdjacentHTML('beforeend', '<p class="mw-gang-note">Dieses Gerät kann kein 3D.</p>');
      return;
    }
    this.scene = new GangScene(dom.canvas, this.plan);
    void import('../../../data/games/worlds/wolken/mitwachsen-drache-model')
      .then((m) => this.scene?.useGlitzi(m.FLAP.map((w) => m.dracheFly(w))))
      .catch(noop);
  }

  start() {
    this.listen();
    this.apply(this.settings);
    if (!this.scene) return;
    this.sizes = new ResizeObserver(() => this.measure());
    this.sizes.observe(this.dom.root);
    this.measure();
    this.raf = requestAnimationFrame(() => this.frame(performance.now()));
  }

  private measure() {
    const r = this.dom.root.getBoundingClientRect();
    this.scene?.resize(Math.max(1, r.width), Math.max(1, r.height), this.settings.dpr);
  }

  /** Einstellung übernehmen: Pfeile, Pixeldichte, Mitdrehen; die Messung beginnt neu */
  private apply(s: GangSettings) {
    const above = s.view === 'oben';
    if (above !== this.walker.absolute || !this.dom.pad.children.length) fillPad(this.dom.pad, above);
    this.settings = { ...s };
    this.walker.absolute = above;
    this.walker.autoTurn = s.autoTurn;
    this.walker.clear();
    this.measure();
    this.meter.reset();
    markToggles(this.dom.dev, s);
    this.dom.root.dataset.view = s.view;
  }

  private listen() {
    const signal = this.abort.signal;
    const keys = () => (this.settings.view === 'oben' ? ABOVE : INSIDE);
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && !document.querySelector('dialog[open]')) return this.leave();
        const cmd = keys()[e.key];
        if (!cmd || e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        e.stopImmediatePropagation(); // das Spiel darunter bekommt die Pfeile nicht
        if (e.repeat) return;
        if (this.still) this.meter.input(e.timeStamp);
        this.walker.press(cmd, performance.now());
      },
      { capture: true, signal },
    );
    window.addEventListener(
      'keyup',
      (e) => {
        const cmd = keys()[e.key];
        if (!cmd) return;
        e.stopImmediatePropagation();
        this.walker.release(cmd);
      },
      { capture: true, signal },
    );
    window.addEventListener('blur', () => this.walker.clear(), { signal });
    this.listenPad(signal);
    this.dom.raus.addEventListener('click', () => this.leave(), { signal });
    this.dom.dev.addEventListener('click', (e) => this.devClick(e), { signal });
  }

  /** Große Pfeile: drücken und halten wie draußen */
  private listenPad(signal: AbortSignal) {
    const pad = this.dom.pad;
    pad.addEventListener(
      'pointerdown',
      (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('.mw-gang-key');
        if (!b) return;
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        b.classList.add('down');
        if (this.still) this.meter.input(e.timeStamp);
        this.walker.press(b.dataset.cmd as GangCmd, performance.now());
      },
      { signal },
    );
    const up = (e: Event) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.mw-gang-key');
      if (!b) return;
      b.classList.remove('down');
      this.walker.release(b.dataset.cmd as GangCmd);
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, up, { signal });
  }

  private devClick(e: Event) {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.key) {
      this.apply({ ...this.settings, [b.dataset.key]: JSON.parse(b.dataset.value ?? 'null') as unknown });
    } else if (b.dataset.act === 'copy') this.copy(b);
    else if (b.dataset.act === 'sweep' && !this.run) {
      this.rows = [];
      this.run = { list: sweep(this.settings), i: 0, t0: performance.now(), back: this.settings };
      this.apply(this.run.list[0]!);
    }
  }

  private result(): string {
    const current = { settings: this.settings, stats: this.meter.stats() };
    const device = { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio };
    return resultText(this.run || !this.rows.length ? [current] : this.rows, device);
  }

  /** Ergebnis in die Zwischenablage; geht das nicht, steht es zum Markieren in der Anzeige */
  private copy(b: HTMLButtonElement) {
    const text = this.result();
    this.dom.out.textContent = text;
    const done = (ok: boolean) => (b.textContent = ok ? 'Kopiert ✓' : 'Text unten markieren');
    if (navigator.clipboard)
      navigator.clipboard.writeText(text).then(
        () => done(true),
        () => done(false),
      );
    else done(false);
  }

  private frame(now: number) {
    this.raf = requestAnimationFrame(() => this.frame(performance.now()));
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.meter.begin(now);
    if (this.run) this.drive(now);
    const pose = this.walker.frame(now, dt);
    const cam = this.cam;
    const aim = shoulderOf(this.plan, pose);
    cam.side = ease(cam.side, aim.side, dt, 0.35); // über die Schulter zur offenen Seite, sanft
    cam.swing = ease(cam.swing, aim.swing, dt, 0.3); // an einer Ecke sanft schräg hinter die Figur
    const reach = shoulderReach(this.plan, pose, cam.side, cam.swing);
    cam.reach = reach < cam.reach ? reach : ease(cam.reach, reach, dt, 0.25); // an der Wand sofort, weg sanft
    const view = viewOf(this.plan, pose, this.settings.view, cam);
    this.scene!.render(pose, view, this.settings, now, dt, this.reduced.matches);
    const key = [...view.eye, ...view.look, pose.facing].map((v) => v.toFixed(3)).join();
    this.meter.frame(performance.now(), key !== this.seen);
    this.still = key === this.seen;
    this.seen = key;
    this.mark(pose);
    if (now - this.shownAt > 250) this.show(now);
  }

  /** Durchlauf: die Figur läuft selbst (`pilot`), nach `SWEEP_MS` die nächste Einstellung */
  private drive(now: number) {
    const run = this.run!;
    if (now - this.drivenAt >= STEP_MS) {
      this.drivenAt = now;
      const cmd = pilot(this.plan, this.walker.x, this.walker.y, this.walker.quarter);
      if (this.still) this.meter.input(now); // auch der Probelauf misst, wenn die Figur stand
      this.walker.press(cmd, now);
      this.walker.release(cmd);
    }
    if (now - run.t0 < SWEEP_MS) return;
    this.rows.push({ settings: this.settings, stats: this.meter.stats() });
    run.i++;
    run.t0 = now;
    const next = run.list[run.i];
    if (next) return this.apply(next);
    this.run = null;
    this.apply(run.back);
    this.dom.out.textContent = this.result();
    this.dom.root.dataset.sweep = 'fertig';
  }

  /** Zustand für Browser-Tests und Messung: Feld, Richtung, Schritte, Drehungen */
  private mark(pose: GangPose) {
    const d = this.dom.root.dataset;
    d.cell = `${this.walker.x},${this.walker.y}`;
    d.dir = this.walker.dir;
    d.steps = String(this.walker.steps);
    d.turns = String(this.walker.turns);
    d.busy = String(pose.moving || pose.turning);
    d.ready = '1';
  }

  private show(now: number) {
    this.shownAt = now;
    if (!this.dom.dev.open) return;
    const lines = [settingsLine(this.settings), statsLine(this.meter.stats())];
    if (this.run) lines.push(`Messe ${this.run.i + 1} von ${this.run.list.length} …`);
    if (this.rows.length && !this.run) lines.push('', this.result());
    this.dom.out.textContent = lines.join('\n');
  }

  /** Raus: warm abblenden, Spiel weiterlaufen lassen, Gang entfernen; aus jedem Zustand, ohne Rückfrage */
  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    this.run = null;
    this.walker.clear();
    const ms = this.reduced.matches ? 150 : FADE_MS;
    this.dom.fade.classList.add('on');
    setTimeout(() => {
      cancelAnimationFrame(this.raf);
      this.abort.abort();
      this.sizes?.disconnect();
      this.scene?.dispose();
      this.dom.root.style.background = 'transparent';
      for (const el of [this.dom.canvas, this.dom.pad, this.dom.raus, this.dom.dev]) el.remove();
      this.hooks.wake();
      this.dom.fade.classList.remove('on');
      setTimeout(() => this.dom.root.remove(), ms + 50);
    }, ms + 50);
  }
}
