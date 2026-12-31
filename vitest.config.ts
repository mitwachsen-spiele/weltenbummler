// Unit-Tests für die reine Logik (Würfel-Grafik, Spielregeln, Bundle- und Seiten-Gate). Kein DOM, kein Astro nötig.
import { availableParallelism, totalmem } from 'node:os';
import { getHeapStatistics } from 'node:v8';
import { defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { budgetMs, calibrate } from './scripts/test-budget.ts';

// Fristen: 60 s je Test und 120 s je Hook, lokal wie in der Pipeline. Sie fangen nur Hänger ab und sind kein Maß für
// Geschwindigkeit: Eine an den Rechner kalibrierte Grenze als Fehler riss bei jeder neuen Welt einen anderen Test, je
// nach Last des Rechners. Langsam wird darum nur gemeldet: Tests über dem Budget (scripts/test-budget.ts: 4 s auf dem
// Bezugsrechner mit Abdeckung, relativ zur Geschwindigkeit dieses Rechners) markiert der Bericht. Damit die Laufzeit
// nicht mit jeder Welt wächst, laufen Eigenschafts-Tests über SAMPLE_SEEDS und REGRESSION_SEEDS (`seedsFor` in
// test-worlds.ts), die vollen Seed-Bereiche im tiefen Lauf (`npm run test:deep`, MITWACHSEN_DEEP=1, Job deep der
// Pipeline und gates:ci).
// Welten kommen über `worldOf`/`bareOf` (test-worlds.ts), kein `expect` in Schleifen je Takt oder Feld.
const CI = !!process.env.CI;
const DEEP = process.env.MITWACHSEN_DEEP === '1';
const coverage = process.argv.includes('--coverage');
// Ein Teil des Laufs mit Abdeckung (`test:cov:1` bis `test:cov:19`): Die Schwellen gelten erst für die zusammengeführte
// Abdeckung (`test:cov:merge`), ein Teil allein deckt nur einen Teil ab
const sharded = process.argv.some((a) => a.startsWith('--shard'));
const calib = calibrate();
const budget = budgetMs(calib, coverage);
// in der Pipeline sichtbar: Stimmt der Faktor zum Bezugsrechner (REF in scripts/test-budget.ts)?
if (CI) console.log(`::notice title=Zeitbudget::Kalibrierung ${calib.toFixed(0)} ms, langsam ab ${budget} ms`);

/**
 * Tiefer Lauf: Dateien nach Pfad sortiert statt nach Größe, so laufen die Dateien eines Ordners (einer Welt)
 * nacheinander im selben Worker und teilen sich die zuletzt gebauten Welten (test-deep-setup.ts)
 */
/**
 * Schnitte zwischen den Teilen des tiefen Laufs: ab hier (Pfad relativ zum Projekt) der nächste Teil; seit 30.11.2026
 * (#52) die Wolkenwelt in zwei Teilen (bis `mitwachsen-glitzi-kommt`, ab `mitwachsen-regen`; bis #68 ab
 * `mitwachsen-schafe`: Teil 3 brauchte in gates:ci 233 und 237 s von 220 s, Teil 4 nur 98 s). Seit 01.12.2026 (#90)
 * sechs Teile: Im parallelen gates:ci (fünf Teile gleichzeitig) brauchten Teil 1 und 3 235 und 237 s von 220 s; fünf
 * gleichzeitige Teile laufen je etwa 30 % langsamer als einer allein (gemessen 152 → 196 s). Geschnitten nach der Laufzeit
 * der Dateien (Ziel: jeder Teil unter 85 % der Grenze, auch im langsamsten Lauf): Kern bis `mitwachsen-wolken-live`,
 * Steg bis Schlittenbahn der Eiswelt, Rest der Eiswelt bis Höhle samt `wolken/mitwachsen-begleiter`, der Rest der
 * Wolkenwelt in drei Teilen (ab `mitwachsen-blase`, `mitwachsen-flight`, `mitwachsen-schafe`). Seit 11.12.2026 (#147)
 * acht: Der Kern ab `mitwachsen-wald` bis vor `mitwachsen-wolken-steg` liegt in zwei eigenen Teilen (Lage der Grotte mit
 * dem Wald über alle 900 Seeds 66 s und `mitwachsen-wald-live` 15 s; ab `mitwachsen-wald-weg`: Weg zum Waldbett über alle
 * 900 Seeds 37 s und `mitwachsen-welten-lage` 50 s; im Container mit einem Worker gemessen, zusammen 176 s, zu viel für
 * einen Teil). Der Kern-Teil lag schon ohne sie bei 149 s auf dem Runner. Seit 13.12.2026 zehn: Teil 1 riss auf dem
 * Runner zweimal seine 8 min (vorher 317 bis 434 s), weil `mitwachsen-specht` mit der Strecke von jedem Bett über 100
 * Seeds allein 237 bis 390 s brauchte, eine Datei am Stück auf einem Worker (im Container mit einem Worker 183 s, davon
 * 169 s die Strecke). Die Strecke liegt nun reihum in drei Dateien (`mitwachsen-specht-strecke-1` bis `-3`, je gut 56 s
 * mit einem Worker): Teil 2 die ersten beiden, Teil 3 die dritte samt `mitwachsen-specht` und dem Rest des Kerns bis vor
 * `mitwachsen-wald`. Seit 14.12.2026 (#175 Aufgabe D2) vierzehn: Teil 6 riss auf dem Runner seine 8 min, weil die neue
 * Prüfung des Gleises auf dem Bogen über alle 900 Seeds (je Seed eine Welt mit Grotte und Bahn, im Container mit einem
 * Worker 346 s am Stück) in ihn fiel; sie liegt nun reihum in drei Dateien (`mitwachsen-line-seeds-1` bis `-3`, je 116 s
 * mit einem Worker), jede in einem eigenen Teil (7 bis 9); der Rest des alten Teils 6 ab `mitwachsen-line.test` in Teil 10
 * (zusammenhängend nach Pfad: die drei Dateien liegen mitten in ihm). Seit 19.12.2026 achtzehn: Teil 11 (Eis ab
 * `mitwachsen-sled-look` bis `wolken/mitwachsen-begleiter`, 76 Dateien) riss auf main zweimal seine 8 min (Tests 420 bis
 * über 480 s auf dem Runner, vorher schon bis 418 s Jobdauer), nachdem die runden Spuren und Gleise (#197:
 * `mitwachsen-sled-route`, `mitwachsen-grube-round`, `mitwachsen-lane`) und der Traktor in jeder Welt (#199:
 * `mitwachsen-traktor`, `mitwachsen-traktor-seeds`) hineinfielen; im Container mit einem Worker 406 s am Stück. Er liegt
 * nun in fünf Teilen, geschnitten an den Ordnern und im Wald vor `mitwachsen-wald*` (mit einem Worker gemessen): Eis,
 * Fahrt und Grube 109 s, Höhle 100 s, Lava 106 s, Wald bis zum Traktor 85 s, Wald ab `mitwachsen-wald` samt Begleiter
 * 40 s (beide zusammen in einem Teil 159 s, zu nah an der Grenze). Seit 23.12.2026 (#217 Aufgabe 8) zwanzig: Teil 13
 * (Lava und Wüste) lag auf main schon bei 396 bis 478 s Jobdauer von 8 min und riss sie mit der Dattelbahn
 * (`sand/mitwachsen-dattelbahn`, `-seeds`: Tests 472 s auf dem Runner, davon `mitwachsen-sand-weg` 339 s und
 * `mitwachsen-sand-berg` 229 s am Stück). Er liegt nun in drei Teilen, geschnitten am Ordner `sand` und vor
 * `sand/mitwachsen-sand-weg`: Lava, Wüste ohne den Weg, der Weg (samt `mitwachsen-sand.test`, nach Pfad dahinter).
 * Seit 23.12.2026 (#217 Aufgabe 9) einundzwanzig: Teil 1 lag auf main schon bei 414 s Jobdauer von 8 min und riss sie
 * mit dem Sandsegler (Tests 481 s auf dem Runner, davon `mitwachsen-bogen-guard` 286 s und das neue
 * `mitwachsen-segler-traktor` 291 s, beide über 100 Seeds im tiefen Lauf). Geschnitten vor `mitwachsen-segler-traktor`:
 * Teil 1 wie auf main, der neue Teil 2 der Segler samt dem Rest des Kerns bis vor `mitwachsen-specht`. Dort brauchte
 * die Datei am Stück auf einem Worker 433 s von 8 min; ihre Seeds liegen darum reihum in drei Dateien
 * (`mitwachsen-segler-traktor-1` bis `-3`), die im Teil auf mehreren Workern laufen. Seit 23.12.2026 dreiundzwanzig:
 * Danach riss Teil 1 erneut, weil `mitwachsen-bogen-guard` mit dem Sandsegler allein bis 453 s am Stück brauchte (auf
 * main 310 s; die Wegsuche seiner sieben Strecken je Welt). Seine Fahrten prüft nun `mitwachsen-bogen-guard-segler`
 * (Maschinerie geteilt in test-bogen-guard.ts) in einem eigenen Teil, geschnitten davor und vor
 * `mitwachsen-bogen-guard.test`: Teil 1 bis vor den Guard, Teil 2 der Guard des Seglers, Teil 3 der Guard samt dem
 * Rest des alten Teils 1. Seit 25.12.2026 (#255 K3) vierundzwanzig: Teil 3 (ab `mitwachsen-bogen-guard.test` bis vor
 * `mitwachsen-segler-traktor`, drei Worker) lag auf main schon bei 415 s Jobdauer von 8 min (Tests 399 s, davon
 * `mitwachsen-bogen-guard` 253 s und `mitwachsen-ferne-probe` 192 s am Stück) und riss sie auf langsameren Runnern
 * zweimal hintereinander (alle Dateien etwa 25 % langsamer, lokal gleich schnell wie main). Geschnitten vor
 * `mitwachsen-lava`: Teil 3 der Guard, die Ferne-Probe und der Kern bis `mitwachsen-inside*` (Tests etwa 375 s auf
 * drei Workern, die zwei langen Dateien parallel), Teil 4 ab `mitwachsen-lava-live` bis vor den Segler (Tests etwa
 * 460 s, längste Datei `mitwachsen-sand-live` 100 s). Seit 25.12.2026 (#217 Aufgabe 14) fünfundzwanzig: Mit der Wüste
 * in jeder Welt brauchten die Dateien von Teil 9 (ab `mitwachsen-wald-weg`) etwa 1,6-mal so lange (`mitwachsen-wald-weg`
 * 154 s, `mitwachsen-wegweiser` 248 s), der Teil riss seine 8 min; geschnitten vor `mitwachsen-welten`: die beiden
 * Welten-Tests und `mitwachsen-wolken-live` in eigenem Teil
 * Seit 27.12.2026 (#235 W10b) achtundzwanzig: das Muschelboot der Wasserwelt, gemessen im Container mit einem Worker
 * im tiefen Lauf: sein Bogen-Guard `mitwachsen-bogen-guard-muschelboot` 173 s (Pendel und Fahrt der Öffnung von sieben
 * Betten in jeder Welt, wie der des Seglers), die Wegsuche von jedem Bett `wasser/mitwachsen-muschelboot-tor` 183 s,
 * `wasser/mitwachsen-muschelboot` 74 s. Der Guard fiele nach Pfad in Teil 1 (auf main 158 s Jobdauer), die beiden
 * Dateien in den Teil ab `wald/mitwachsen-wald` (252 s): mit ×1,34 auf dem Runner zusammen über 85 % der 8 min. Darum
 * wie beim Segler eigene Teile: geschnitten vor dem Guard des Muschelboots (bis vor den des Seglers), vor
 * `wasser/mitwachsen-muschelboot-tor` (allein) und vor `wasser/mitwachsen-muschelboot.test` (mit dem Rest der
 * Wasserwelt bis vor `wolken/mitwachsen-blase`).
 * Seit 28.12.2026 (#298 PZ0) neunundzwanzig: Mit dem Pilzwald im Abstands-Test brauchte `mitwachsen-abstand-ferne` im
 * tiefen Lauf auf dem Runner 462 s statt 274 s am Stück, Teil 1 riss seine 8 min. Der Durchgang des Pilzwalds steht nun in
 * `mitwachsen-abstand-ferne-pilze` (nach Pfad davor), geschnitten vor `mitwachsen-abstand-ferne.test`: Teil 1 bis
 * einschließlich des Pilzwalds, Teil 2 der Abstands-Test der Welt des Kindes samt dem Rest des alten Teils 1.
 * Seit 28.12.2026 (#298 PZ1) dreißig: Der Grundriss des Pilzwalds bringt seine Welt-Tests über die Seeds (gebaute Welt
 * und Weg vom Gang über 1–900, gemessen im Container mit einem Worker zusammen mit `mitwachsen-pilz-live` 168 s). Nach
 * Pfad fielen sie in den Teil ab `worlds/lava` (Lava bis vor die Wüste); wie beim Muschelboot vorab ein eigener Teil,
 * geschnitten vor `worlds/pilze` (bis vor `worlds/sand`, samt der Pyramide), so wächst der Pilzwald mit jeder
 * Lieferung in seinem Teil.
 * Seit 29.12.2026 (#298 PZ9) einunddreißig: Der Teil des Pilzwalds lag auf main bei 404 s Jobdauer von 8 min (Schnirkels
 * Test 241 s am Stück). Mit dem Pilzkarussell (`pilze/mitwachsen-karussell`, 203 s am Stück auf dem Runner: Aussteigen
 * per Antippen an neun Stellen je Seed) riss er seine 8 min. Geschnitten vor `pilze/mitwachsen-schnirkel`: Pilzwald bis
 * vor Schnirkel samt Karussell (die zwei langen Dateien in verschiedenen Teilen), dann Schnirkel, Weltenpilz und Pyramide.
 * Seit 31.12.2026 (#298 PZ15) zweiunddreißig: Mit dem Pilzwald in jeder Welt riss der Teil ab `mitwachsen-lava` (bis vor
 * `mitwachsen-segler-traktor`) seine 8 min (476 s, auf main 351 s); `mitwachsen-pilz-live` allein 270 s am Stück,
 * `mitwachsen-sand-live` 149 s, `mitwachsen-lava-weg` 138 s. Geschnitten vor `mitwachsen-pyramide-live`: Lava bis
 * Pilzwald (gut 650 s Testzeit über die Worker), dann Pyramide bis vor den Segler (gut 560 s), die drei langen Dateien
 * verteilt.
 */
const DEEP_CUTS = [
  'src/scripts/games/mitwachsen-abstand-ferne.test',
  'src/scripts/games/mitwachsen-bogen-guard-muschelboot',
  'src/scripts/games/mitwachsen-bogen-guard-segler',
  'src/scripts/games/mitwachsen-bogen-guard.test',
  'src/scripts/games/mitwachsen-lava',
  'src/scripts/games/mitwachsen-pyramide-live',
  'src/scripts/games/mitwachsen-segler-traktor',
  'src/scripts/games/mitwachsen-specht',
  'src/scripts/games/mitwachsen-specht-strecke-3',
  'src/scripts/games/mitwachsen-wald',
  'src/scripts/games/mitwachsen-wald-weg',
  'src/scripts/games/mitwachsen-welten',
  'src/scripts/games/mitwachsen-wolken-steg',
  'src/scripts/games/worlds/bahn/mitwachsen-line-seeds-1',
  'src/scripts/games/worlds/bahn/mitwachsen-line-seeds-2',
  'src/scripts/games/worlds/bahn/mitwachsen-line-seeds-3',
  'src/scripts/games/worlds/bahn/mitwachsen-line.test',
  'src/scripts/games/worlds/eis/mitwachsen-sled-look',
  'src/scripts/games/worlds/hoehle',
  'src/scripts/games/worlds/lava',
  'src/scripts/games/worlds/pilze',
  'src/scripts/games/worlds/pilze/mitwachsen-schnirkel',
  'src/scripts/games/worlds/sand',
  'src/scripts/games/worlds/sand/mitwachsen-sand-weg',
  'src/scripts/games/worlds/wald',
  'src/scripts/games/worlds/wald/mitwachsen-wald',
  'src/scripts/games/worlds/wasser/mitwachsen-muschelboot-tor',
  'src/scripts/games/worlds/wasser/mitwachsen-muschelboot.test',
  'src/scripts/games/worlds/wolken/mitwachsen-blase',
  'src/scripts/games/worlds/wolken/mitwachsen-flight',
  'src/scripts/games/worlds/wolken/mitwachsen-schafe',
];

/**
 * Schnitte zwischen den Teilen des Laufs mit Abdeckung (`test:cov:1` bis `test:cov:9`). Seit 29.11.2026 (#34) drei
 * Teile (Kern, Pakete Bahn bis Grotte, Wolkenwelt): Der ganze Lauf brauchte auf dem Runner 612 s von 660 s. Seit
 * 01.12.2026 (#90) sieben: Im parallelen gates:ci lagen alle drei dauerhaft über ihrer Frist von 190 s (bis 307 s);
 * geschnitten nach der Laufzeit der Dateien samt Laden (Ziel: jeder Teil unter 85 % der Frist, auch im langsamsten Lauf).
 * Seit 20.12.2026 (#215) neun: Die Schnitte für die Gleis-Seeds (#175) kamen ohne weitere Skripte dazu, aus zehn
 * Schnitten wurden elf Teile bei sieben `test:cov:N`; `CovShards` griff darum nicht mehr, die Dateien wurden nach Hash
 * verteilt, und Teil 2 bekam `wald/mitwachsen-traktor`, `wolken/mitwachsen-wolken` und `eis/mitwachsen-sled-route`
 * zusammen (bis 482 s der 9 min auf dem Runner). Neu geschnitten nach den Laufzeiten der Dateien auf dem Runner (drei
 * Worker, ohne Cache die größte Datei zuerst; Ziel: jeder Teil unter 70 % seiner 9 min). Die langen Dateien bestimmen
 * ihren Teil: `wald/mitwachsen-traktor` (bis 258 s) beginnt Teil 7, `wolken/mitwachsen-flight` (bis 188 s) Teil 8,
 * `wolken/mitwachsen-wolken` (bis 200 s) läuft allein in Teil 9. Seit 23.12.2026 (#217 Aufgabe 9) zehn: Teil 6 (Lava
 * ab `lava-abnahme`, Wüste, Wald bis vor den Traktor) lag auf main bei 322 s und riss mit `sand/mitwachsen-segler` (307 s
 * auf dem Runner neben `sand/mitwachsen-sand-berg` mit 440 s) seine 9 min; geschnitten vor `sand/mitwachsen-segler`: der
 * Segler beginnt Teil 7 samt dem Wald bis vor den Traktor. Seit 23.12.2026 (#217 Aufgabe 9) elf: Teil 2 (Kern ab
 * `mitwachsen-ride-height`, auf main 299 s) riss mit `mitwachsen-segler-traktor` seine 9 min; geschnitten vor
 * `mitwachsen-segler-traktor` (jetzt drei Dateien, reihum): Teil 3 beginnt mit dem Segler samt Spechtstrecke,
 * Zustand und `mitwachsen-tor-dauer`. Seit 25.12.2026 (#255 K3) zwölf: Teil 1 (alles vor `mitwachsen-ride-height`, Tests
 * 953 s auf drei Workern) lag auf main bei 427 s von 9 min und riss sie auf langsameren Runnern zweimal (alle Dateien
 * etwa 30 % langsamer); geschnitten vor `mitwachsen-erdmaennchen`: Teil 1 bis vor die Erdmännchen mit den drei langen
 * Dateien `mitwachsen-bogen-guard` (247 s), `-segler` (124 s) und `mitwachsen-apron-traktor` (76 s) auf je einem Worker
 * (Tests etwa 500 s), Teil 2 von den Erdmännchen bis vor `mitwachsen-ride-height` (Tests etwa 455 s, längste Datei
 * `mitwachsen-pyramide-live` 74 s). Seit 27.12.2026 (#255 X4d) dreizehn: Teil 5 (ab `mitwachsen-tracks` bis vor
 * `bahn/mitwachsen-rail-look`) lag auf main bei 538 s von 9 min (#297) und riss sie mit 545 s (Tests 531 s auf dem
 * Runner, längste Dateien `mitwachsen-wasser-live` 345 s, `mitwachsen-wald-live` 197 s, `mitwachsen-wegweiser` 180 s,
 * `mitwachsen-wolken-steg` 104 s); geschnitten vor `mitwachsen-wegweiser`: Teil 5 bis vor den Wegweiser mit Wasser und
 * Wald auf je einem Worker, Teil 6 ab dem Wegweiser mit Wolken, Welt und dem Anfang der Bahn. Die Zahl der Teile ist `COV_CUTS.length + 1`, so viele
 * Skripte `test:cov:N` braucht package.json; eine andere Zahl bricht ab (`CovShards`), statt still nach Hash zu teilen
 * Seit 27.12.2026 (#235 W10b) sechzehn: Mit dem Muschelboot wäre Teil 10 (ab `wald/mitwachsen-traktor.test`, auf main
 * 294 s Jobdauer) über 70 % seiner 9 min gekommen; zuerst nur vor `wasser/mitwachsen-muschelboot` geschnitten (geschätzt
 * nach 88 s und 106 s im Container ohne Abdeckung). Auf dem Runner mit Abdeckung brauchte `wasser/mitwachsen-muschelboot`
 * allein 328 s, `-tor` lief nach 9 min noch, und der Teil samt Wasserwelt und Wolkenwelt bis vor `wolken/mitwachsen-flight`
 * riss seine 9 min (540 s, #300). Darum je ein eigener Teil: geschnitten vor `wasser/mitwachsen-muschelboot` (beginnt mit
 * `-tor`, „-“ steht vor „.“), `wasser/mitwachsen-muschelboot.test` und `wasser/mitwachsen-wasser`; die übrige Wasserwelt mit der Wolkenwelt bis vor
 * `wolken/mitwachsen-flight` (Tests dort etwa 620 s auf drei Workern) in einem Teil. Seit 29.12.2026 (#331) achtzehn:
 * Im Lauf des Branches lag Teil 9 (Lava ab `lava-abnahme`, Pilze, Pyramide, Wüste bis vor den Segler) auch mit
 * gemerkten Sandbergen bei 451 s Jobdauer (84 % seiner 9 min; Tests 1214 s auf drei Workern, gewachsen mit
 * `lava-mix`, `pilze-tiere` und `pilze-weg`), Teil 2 (Erdmännchen bis vor `mitwachsen-ride-height`, auf main 336 und
 * 360 s) auf einem langsamen Runner bei 541 s und riss seine 9 min (Tests 1373 s, `mitwachsen-pilz-live` allein 305 s).
 * Geschnitten vor `worlds/pyramide` (Lava und Pilze etwa 650 s, Pyramide und Wüste etwa 560 s auf demselben Runner)
 * und vor `mitwachsen-lava-live` (bis dorthin etwa 580 s, ab dort etwa 795 s, `mitwachsen-pilz-live` auf einem Worker).
 * Dann neunzehn: Mit 18 Teilen lag Teil 1 (alles vor den Erdmännchen) auf einem gewöhnlichen Runner (Kalibrierung
 * 127 ms) bei 483 s Jobdauer (89 %; Tests 1257 s, `mitwachsen-bogen-guard` 334 s, `-muschelboot` 271 s, `-segler`
 * 170 s, `mitwachsen-eisgrotte-live` 149 s). Geschnitten vor `mitwachsen-bogen-guard.test` (beginnt mit `-muschelboot`
 * und `-segler`, „-“ steht vor „.“): bis dorthin etwa 760 s auf drei Workern, das Muschelboot mit 271 s am längsten; ab
 * dort der Guard selbst mit 334 s auf einem Worker samt Eisgrotte (etwa 500 s).
 * Seit 29.12.2026 (#298 PZ10) einundzwanzig: Schnirkels Test `pilze/mitwachsen-schnirkel.test` braucht im Container mit
 * Abdeckung auf einem Worker genau so lange wie `wasser/mitwachsen-muschelboot.test` (je 88 s; ganze Welten mit allen
 * Paketen über die Stichprobe), und der brauchte auf dem Runner allein 328 s. Nach Pfad fiele er in den Teil ab
 * `lava/mitwachsen-lava-abnahme` (Lava und Pilzwald bis vor `worlds/pyramide`, dort etwa 650 s auf drei Workern) und
 * brächte ihn über 70 % seiner 9 min. Darum wie beim Muschelboot ein eigener Teil: geschnitten vor
 * `pilze/mitwachsen-schnirkel` und vor `pilze/mitwachsen-weltenpilz` (die nächste Datei nach Pfad).
 */
const COV_CUTS = [
  'src/scripts/games/mitwachsen-bogen-guard.test',
  'src/scripts/games/mitwachsen-erdmaennchen',
  'src/scripts/games/mitwachsen-lava-live',
  'src/scripts/games/mitwachsen-ride-height',
  'src/scripts/games/mitwachsen-segler-traktor',
  'src/scripts/games/mitwachsen-tracks',
  'src/scripts/games/mitwachsen-wegweiser',
  'src/scripts/games/worlds/bahn/mitwachsen-rail-look',
  'src/scripts/games/worlds/eis/mitwachsen-valley',
  'src/scripts/games/worlds/lava/mitwachsen-lava-abnahme',
  'src/scripts/games/worlds/pilze/mitwachsen-schnirkel',
  'src/scripts/games/worlds/pilze/mitwachsen-weltenpilz',
  'src/scripts/games/worlds/pyramide',
  'src/scripts/games/worlds/sand/mitwachsen-segler',
  'src/scripts/games/worlds/wald/mitwachsen-traktor.test',
  'src/scripts/games/worlds/wasser/mitwachsen-muschelboot',
  'src/scripts/games/worlds/wasser/mitwachsen-muschelboot.test',
  'src/scripts/games/worlds/wasser/mitwachsen-wasser',
  'src/scripts/games/worlds/wolken/mitwachsen-flight',
  'src/scripts/games/worlds/wolken/mitwachsen-wolken.test',
];

/** Zusammenhängende Stücke der nach Pfad sortierten Dateien, geschnitten an `cuts` (Teil `index`, 1 …) */
function cutShard(files: TestSpecification[], root: string, cuts: readonly string[], index: number) {
  const rel = (f: TestSpecification) => f.moduleId.slice(root.length + 1);
  const part = (f: TestSpecification) => cuts.filter((cut) => rel(f) >= cut).length + 1;
  return [...files].sort((a, b) => a.moduleId.localeCompare(b.moduleId)).filter((f) => part(f) === index);
}

/**
 * Teile des Laufs mit Abdeckung (`--shard=k/21`): geschnitten an `COV_CUTS` statt nach Hash, damit die Teile planbar
 * bleiben; innerhalb eines Teils die übliche Reihenfolge (lange Dateien zuerst). Eine andere Teilung bricht ab: Bis
 * 20.12.2026 fiel sie still auf die Verteilung nach Hash zurück, weil `COV_CUTS` elf Teile ergab, package.json aber
 * sieben aufrief
 */
class CovShards extends BaseSequencer {
  override shard(files: TestSpecification[]) {
    const { index, count } = this.ctx.config.shard!;
    if (count !== COV_CUTS.length + 1) {
      throw new Error(
        `--shard=${index}/${count}: COV_CUTS in vitest.config.ts ergibt ${COV_CUTS.length + 1} Teile – Schnitte, Skripte test:cov:N und Matrix in deploy.yml gleich halten`,
      );
    }
    return Promise.resolve(cutShard(files, this.ctx.config.root, COV_CUTS, index));
  }
}

class ByFolder extends BaseSequencer {
  override sort(files: TestSpecification[]) {
    return Promise.resolve([...files].sort((a, b) => a.moduleId.localeCompare(b.moduleId)));
  }
  /**
   * Teile des tiefen Laufs (`--shard=k/25`, `test:deep:1` bis `test:deep:25`): zusammenhängende Stücke der nach Pfad
   * sortierten Dateien statt der Verteilung nach Hash, damit die Dateien einer Welt im selben Teil bleiben und sich ihre
   * Welten teilen. Geschnitten an `DEEP_CUTS` (Ordnergrenzen): seit 28.11.2026 zwei Teile (Teil 1 130 s, Teil 2 159 s
   * mit einem Worker), seit 29.11.2026 (#25) drei, weil Teil 2 in gates:ci 223 s von 220 s brauchte: die Wolkenwelt
   * bekommt ihren eigenen Teil; seit 30.11.2026 (#52) vier, weil die Wolkenwelt in gates:ci 214 s von 220 s brauchte (über
   * 85 %): sie liegt in zwei Teilen; seit #68 mit dem Sonnenregen (#28) im vierten statt im dritten Teil; seit
   * 01.12.2026 (#90) sechs, seit 11.12.2026 (#147) acht, seit 13.12.2026 zehn, seit 14.12.2026 vierzehn, seit 19.12.2026 achtzehn, seit 23.12.2026 zwanzig, dann dreiundzwanzig, seit 25.12.2026 vierundzwanzig, dann fünfundzwanzig, seit 27.12.2026 achtundzwanzig, seit 28.12.2026 neunundzwanzig, dann dreißig, seit 29.12.2026 einunddreißig, seit 31.12.2026 zweiunddreißig, siehe `DEEP_CUTS`. Reißt ein Teil in gates:ci seine Grenze, einen Schnitt verschieben oder
   * einen weiteren Teil anlegen; andere Teilungen (`--shard=k/n`) nach Anzahl
   */
  override shard(files: TestSpecification[]) {
    const { index, count } = this.ctx.config.shard!;
    const sorted = [...files].sort((a, b) => a.moduleId.localeCompare(b.moduleId));
    if (count === DEEP_CUTS.length + 1) return Promise.resolve(cutShard(files, this.ctx.config.root, DEEP_CUTS, index));
    const size = Math.ceil(sorted.length / count);
    return Promise.resolve(sorted.slice((index - 1) * size, index * size));
  }
}
/**
 * Tiefer Lauf: Welten über das Ende einer Datei behalten (test-deep-setup.ts) nur, wo der Speicher reicht: ab 2 GB je
 * Kern (Speicher des Rechners, im Container seine Grenze, durch die Kerne; gates:ci 3,5 GB mit einem Worker, Job deep
 * 4 GB), und nur, solange der Worker unter 65 % seines Heaps liegt. Gemessen mit einem Worker auf 2 Kernen: höchstens
 * 1,4 GB Heap nach einer Datei, 1,6 GB RSS (Heap-Grenze 2,2 GB). Lokal mit vielen Kernen: alles vergessen wie bisher
 */
const memPerCore = Math.min(process.constrainedMemory() || Infinity, totalmem()) / availableParallelism();
const keepHeap = memPerCore >= 2e9 ? Math.round(getHeapStatistics().heap_size_limit * 0.65) : 0;

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 120_000,
    // Tests über dem Budget markiert der Bericht (nur Warnung); kalibriert, also auch auf dem langsameren Runner passend
    slowTestThreshold: budget,
    // Lokal die Hälfte der Kerne: weniger Rauschen durch viele Worker (und Effizienzkerne)
    maxWorkers: CI ? undefined : '50%',
    // Tiefer Lauf ohne Isolation je Datei: Jeder Worker lädt die Module (Pakete, Modelle) einmal für alle seine Dateien
    // statt je Datei neu; gebaute Welten vergisst er nach jeder Datei bis auf die zuletzt gebrauchten (test-deep-setup.ts,
    // alle behalten reicht der Speicher nicht), die Dateien nach Ordnern sortiert (`ByFolder`), damit die nächste Datei
    // derselben Welt sie nicht noch einmal baut. test:deep lag in gates:ci am 24.11.2026 bei 139 bis 154 s von 150 s, am
    // 25.11.2026 mit Funkel bei 152 s (dort läuft nur ein Worker: 2 CPUs); mit dem Behalten CI-nah gemessen (ein Worker auf
    // 2 Kernen) 161 s → 135 s. `npm test` bleibt isoliert und findet so
    // Tests, die von einer anderen Datei abhängen
    isolate: !DEEP,
    setupFiles: DEEP ? ['src/scripts/games/test-deep-setup.ts'] : [],
    env: { MITWACHSEN_KEEP_HEAP: String(keepHeap) },
    ...(DEEP ? { sequence: { sequencer: ByFolder } } : sharded ? { sequence: { sequencer: CovShards } } : {}),
    // Abdeckung nur für die reinen Module – Web Components, Canvas und Three.js prüft der Browser-Test (e2e/)
    coverage: {
      provider: 'v8',
      include: [
        'src/lib/**/*.ts',
        'src/data/games/**/*.ts',
        'src/scripts/games/{input-pace,pwa-update}.ts',
        'src/scripts/games/mitwachsen-{abbau,abbau-look,air,answer-book,bedtime,behind,border,camera,chores,corner,crowns,dark,deco-look,dev,dusk,fine-2d,fine-3d,fine-bodies-3d,fine-chunk-3d,fog,footprints,footprints-3d,frame,free,gait,gate-flora,growth,guide,halo,herald,hint-look,home,inside,inside-2d,inside-camera,inside-look,inside-rules,inside-steer,inside-turn,meadow,pack,packs,plate,plate-toy,portal,postcard,preload,ride-ground,ride-kit,ride-pendel,ride-pendel-look,ride-save,ride-tor,ride-view,row,save,scatter,site,spawns,stage-door,stage-lock,state,stone-look,tired,travel,tree-look,turn,turn-pace,view,view-3d,weather,wegweiser,wegweiser-look,wild,world,yard-look}.ts',
        'src/scripts/games/worlds/*/*.ts',
        // Test-Gang der Pyramide (#234 P0): die reinen Teile; Szene, Bedienung und Ablauf prüft der Browser-Test
        'src/scripts/games/gang/gang-{plan,walk,meter,look,camera}.ts',
        'scripts/{bundles,dist,flaky,pwa,test-budget}.ts',
      ],
      // Zeichnen auf dem Canvas in den Welt-Paketen (Wetter, Bild der Weltgrenze) prüft der Browser-Test
      exclude: ['src/scripts/games/worlds/*/mitwachsen-{ice-sky,border-view}.ts'],
      reporter: [['text', { skipFull: true }], 'text-summary'],
      // Knapp unter dem gemessenen Stand: Sinkt die Abdeckung, fällt das Gate. Steigt sie, die Schwellen mitziehen.
      thresholds: sharded
        ? {}
        : {
            statements: 92,
            branches: 89,
            functions: 91,
            lines: 92,
            // Die Spielregeln enger
            'src/scripts/**/*.ts': { statements: 95, branches: 86, functions: 95, lines: 95 },
          },
    },
  },
});
