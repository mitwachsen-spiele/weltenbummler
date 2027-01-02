# Riff

Der Geheimort der Wasserwelt, X2 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“, der dritte Ort der Kette (Pyramide, Garten oben, Riff, …). Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Das Riff“ (Skizzen 4a und 4b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Die Welt darüber: [wasserwelt.md](wasserwelt.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234) und die gebauten Orte, zuletzt das Lichternetz ([lichternetz.md](lichternetz.md), X7).

**Status:** Schritte a und b gebaut. Seit b steht der Tauchsteg am Südufer der Bucht vor dem Pfahlhaus in jeder Wasserwelt, verschlossen, mit Steinfeld davor und einem großen Korallentor (#355); das ist das Einzige, was sich für Jonas ändert. Drinnen gibt es die Gegend `riff`, das eigene Paket `worlds/riff/` und das Flachriff (Zone 1) mit Aussehen und den Lichterfischen, alles nur mit `RIFF_LIVE` (aus) oder dem Blick hinein `?entwickler=wasser&innen=1`. Es folgen c bis f wie bei allen Orten.

## Aus der Hub-Seite und dem Issue

- Drinnen Stufe 4, XL, über die Schulter, der dritte Ort der Kette. Die Kamera liegt höher, weiter hinten und etwas steiler als in der Pyramide, damit Jonas über die Korallen schaut; Jonas schwebt eine Handbreit über dem Sand und wippt leicht, die Kamera folgt dem Wippen nicht, nichts schaukelt.
- Hinein: über den Tauchsteg. Entschieden am 24.12.2026 (#255): „Der Tauchsteg liegt am Pfahlhaus nah am Bett“, nicht an der Nordspitze der Insel (so stand es auf der Seite „Wasserwelt öffnen“). Wach steigt ein Blasenring auf. Läuft Jonas hinein, setzt Glitzi ihm die Maske auf, um den Kopf liegt eine Luftblase. Nie eine Luftanzeige.
- Vier Zonen (Skizze 4b), jede etwas tiefer und etwas blauer; zwischen zwei Zonen sinkt Jonas an einer Ankerkette oder über eine Korallenrampe ab, ein kurzes Abblenden wie die Treppe der Pyramide; die nächste Zone leuchtet schon vorn: 1 Flachriff (Steg (1), Korallen-Allee mit zwei Bögen (2), Lichterfisch-Platz (3)), 2 Seetangwald (ein Weg durch hohen, langsam wiegenden Tang (4) zu einer hellen Lichtung (5)), 3 Das Wrack (Laderaum (6) und Rumpf mit Rippen statt Decke (7), offen an Bug und Heck), 4 Tiefe Senke (Krakenplatz (8) und der Perlensaal mit der großen Muschel (9), der große Schlussraum).
- Nebenräume: Glockenblüten-Nische (A), Schneckengarten (B), zwei Guckpuschel-Höhlen (C), Kapitänskiste (E), Perlschnecken-Nische (F). Jeder Nebenraum ist kurz und hat einen Fund.
- Bett und Rast: **Unter Wasser gibt es kein Bett.** In der Kajüte des Wracks steht eine Luftglocke (D) zum Ausruhen und Schauen. Ist Jonas müde, hat die Bett-Blase den Mond-Knopf: Glitzi fliegt ihn hinauf ins Bett im Pfahlhaus. Wer das Spiel im Riff schließt, wacht dort auf, nie tief unten.
- Geheimweg (G), genau einer: Im Perlensaal steigt ein Blasenlift. Er trägt Jonas sanft zurück auf den Lichterfisch-Platz. Am Geheimweg steht derselbe Wegweiser wie auf der Lichtung (#255, Frage 18).
- Die Geschichte: Die kleine Blubberkrake hat ihre drei Leuchtperlen verloren, darum bleibt die große Muschel zu. Eine Perle liegt bei den Lichterfischen, eine im Tangwald, eine im Laderaum. Jonas bringt sie, die Krake pustet vor Freude Blasenringe; mit der dritten geht die Muschel auf, und das ganze Riff leuchtet. Gefundene Perlen bleiben gefunden.
- Wesen, vier, die es nur hier gibt: die Blubberkrake (klein und rund, streckt nie einen Arm nach der Figur; Jonas läuft durch ihre Blasenringe, es kitzelt mit einem Ton), die Lichterfische (schon auf dem Platz, leuchten heller, wenn Jonas stillsteht, kommen nicht zu ihm), der Guckpuschel (versteckt sich kichernd und taucht zwei Korallen weiter wieder auf; Jonas folgt ihm), der Sternenrochen (gleitet einmal je Besuch hoch über den Perlensaal, ausgelöst von Jonas, nicht in festem Abstand). Gesammelt wird keins. Schnecken und kleine Fische im Hintergrund sind Kulisse.
- Was Jonas tut: stillstehen und staunen; durch die Bögen schweben (jeder klingt leise); durch den Tang (er wiegt sich zur Seite und schließt sich hinter ihm sanft); durchs Wrack (Rippen statt Decke, Bullaugen glimmen); durch die Blasenringe.
- Licht: heller als die Pyramide, blauer als der See darüber; oben fast weißer Sand, Korallen in Rosa, Mint und Flieder; je tiefer, desto blauer, nie schwarz, in der Senke leuchten die Wesen selbst. Die Dunkelheit der Pyramide nur schwach als blauer Rand.
- Wege 3 Felder breit (Hub-Seite: „Gänge 2 Felder breit (im Riff 3, wegen der Korallen)“), Bögen, Tang und Wrack hoch genug, dass die Kamera nie anstößt; in jeder Zone höchstens 30 Schritte zurück zum Übergang.
- Größe: XL, vier Zonen mit je etwa 500 bis 700 begehbaren Feldern, zusammen etwa 2 000 bis 2 800, neun Räume am Hauptweg, sechs Nebenräume, etwa 70 bis 110 KB im eigenen Paket. Der Platz in der Wasserwelt (W0, 64 × 32 hinter der Klippe) reicht nur für einen kleinen Ort; für XL die Stelle weit weg (K0). Der Prüfstein ist die Bildrate auf dem Tablet (viele Korallen, Tang, Wesen): immer nur eine Zone geladen.

## Schritt b: Tür und Zone 1 mit erster Messung

### Der Tauchsteg draußen

- **Wo:** am Südufer der Bucht vor dem Pfahlhaus, gleich rechts vom Anfang des langen Stegs (`TAUCHSTEG` in `worlds/wasser/mitwachsen-riff-tuer.ts`, im Grundriss quer 8 und 9 in der Reihe −52, in jedem Seed gleich). Zwei Felder Wasser der Bucht werden zu einer kurzen Plattform aus Planken (Ding `steg`, Steg `tauch` des Grundrisses), fest; davor liegen zwei Felder Strand, dort ist das Steinfeld (Vorfeld) und dort dreht die 3D-Kamera zur Tür (`DOOR_REACH`). Vom Pfahlhaus-Bett sind es etwa 15 Schritte.
- **Warum dort und nicht auf dem langen Steg:** Über den langen Steg geht Jonas zum Glasbodenboot; ein Vorfeld mitten darauf drehte bei jedem Gang zum Boot die Kamera. Am Ufer daneben ist das Steinfeld eine kleine Sackgasse, in die man nur geht, wenn man will. Das Gebiet des Tretboots Plitsch liegt westlich der Brücke, weit weg; sein Steg, die Durchfahrt unter der Brücke und die Bojen bleiben, wie sie sind (geprüft in `mitwachsen-riff-live.test.ts`: dasselbe Gebiet wie ohne Steg, mindestens 4 Felder Abstand), die Tests des Boots bleiben grün.
- **Verschlossen** (ohne Schalter, wie jede Tür seit #327/#330): zwei Pfähle aus nassem Holz, eine Leiter hinab ins Wasser, Algen an Pfählen und Leiter, kein Gold, kein Licht, kein Ton. Gelegt wird der Steg ganz zuletzt in `buildWasser`; so ändern sich nur seine zwei Felder, und aus den Wohnplätzen fallen nur die Felder davor.
- **Wach** (`RIFF_LIVE` an, Stufe 4, über Schlaf, Tür-Kette): hinter der Leiter steigt langsam ein Ring aus hellen Blasen auf (eine Runde in 4,2 s, bei reduzierter Bewegung und „Kamera bewegen: aus“ still), davor der goldene Trittstein, darüber der weiße Wach-Stern (neutral `wachBodies`); die Korallen des Tors werden kräftig und ihre Spitzen leuchten.
- **Großes Tor (#355):** das Korallentor über dem Steg: zwei Säulen aus Kalk und Korallen, oben ein Bogen mit einer großen Muschel in Rippen (gut 10,5 Blöcke hoch), aus jeder Säule wachsen über Kopfhöhe zwei Arme zur Seite, auf dem unteren stehen Finger wie bei einer Geweihkoralle (gut 7 Felder breit), hinten im Wasser runde Hirnkorallen. Unten steht es nur auf den Feldern des Stegs und im freien Wasser der Bucht; dafür kennt `torFree`/`placeTor` seit X2b ein `open` je Tor (Felder, auf die niemand tritt, zählen wie Himmel), nur das Korallentor nutzt es. Über dem langen Steg und dem Strand beginnen die Arme erst über Kopfhöhe. Geprüft mit den anderen Toren in `mitwachsen-tore-gross.test.ts`.

### Drinnen: das Flachriff

- **Bau** (`mitwachsen-riff-bau.ts`): nur das Flachriff (`RIFF_BUILT`), neutral mit `buildInside`, **kein Bett drinnen** (`bed: 'draussen'`): Mond-Knopf, Schlaf und Neustart führen ins Pfahlhaus (Glitzi fliegt Jonas hinauf), wie im Garten oben. Boden aus fast weißem Sand, Wände 2 darüber aus Fels und Korallen. Die Korallenrampe `U` hinab in den Seetangwald ist zu und fest, bis Schritt c die Zone baut; davor hängt ein Vorhang aus hohem Tang. Raus aus jedem Feld mit einem Tippen vor den Steg.
- **Aussehen** (`mitwachsen-riff-look.ts`): hell und kühl, das Dunkel von oben nur schwach und blau (`mask` 0,22), keine Laternen (das Licht kommt von oben), Lichtinseln um Jonas, am Tauchsteg und um die Wesen. Eine Note je Raum: der Steg hell und sandig, die Korallen-Allee rosa, die Glockenblüten-Nische flieder, der Lichterfisch-Platz mint, der Schneckengarten warm. Dinge: der Tauchsteg von innen (Leiter hinauf zu einem runden Fleck Tageslicht in der Wand), der Tangvorhang vor der Rampe, die zwei Korallenbögen über der Allee (Unterkante 2,2 über dem Boden), die erste Perle in ihrer Muschel auf dem Platz (nur zum Anschauen bis Schritt d), die Glockenblüte in ihrer Nische, drei Schnecken im Schneckengarten, das Ende des Blasenlifts in der Südwand des Platzes und an den Wänden kleine Korallen, Anemonen und Seesterne. Kein Gold.
- **Die Lichterfische** (`mitwachsen-riff-wesen.ts`, `-wesen-look.ts`): ein Schwarm aus sieben kleinen türkisen Fischen, der langsam im Kreis hoch über der Mitte des Platzes zieht (eine Runde in 26 s, über Jonas' Kopf; er schwebt unter ihnen durch). Steht Jonas in der Nähe still (höchstens 5 Schritte, 1 s lang), leuchten sie 3 s heller und rücken im Kreis etwas zusammen, nie zu ihm hin; erst nach dem nächsten Schritt und neuem Stehen wieder. Neu und neutral dafür: `BeingKind.still` in `mitwachsen-inside-wesen.ts` (das Muster der Pusteln im Wolkenschloss, für jeden Ort). Sie bewegen sich nie auf Jonas zu und folgen ihm nicht.

### Alle Töne im Riff (bis Schritt b)

| Wann | Ton |
| --- | --- |
| Die Lichterfische leuchten heller (Stillstehen oder darunter durchschweben) | E6 kurz, gleich darauf ein leiseres G6, Sinus, zusammen unter 0,3 s (C-Pentatonik) |

Der Tauchsteg selbst ist stumm, auch der Blasenring; was beim Hineingehen klingt, spielt der Kern wie an jeder Tür. Nichts im Takt.

### Tests

- `mitwachsen-riff-live.test.ts`: die Gegend; ohne Schalter kein Riff und nur die zwei Felder des Stegs anders (vier Seeds, Umkreis 70), Strand davor erreichbar, keine Tiere darauf, Tiere wie vorher; das Gebiet des Tretboots gleich und weit weg; Seeds 1 bis 40 (tief); mit Schalter draußen nichts weiter; das Bild schlafend und wach.
- `worlds/riff/mitwachsen-riff-bau.test.ts`: Bau, Tür hinein und hinaus, Raus, Mond-Knopf ins Pfahlhaus, die Lichterfische (Stillstehen, darunter durch, Ton, Bild), Räume und Dinge.
- Die Abdrücke der Welt des Kindes mit der Wasserwelt (`mitwachsen-wasser-live.test.ts`, `mitwachsen-pilz-live.test.ts`) sind bewusst neu gesetzt, je Zeile mit „#255 X2 … (vorher …)“. Ohne die Türen (`withoutTueren`) gelten die Abdrücke von Schritt a weiter: neu `WASSER_OHNE_TUEREN` (auf feat/255-riff-a und danach gleich gemessen) und `PILZ_OHNE_TUEREN` unverändert.
- `mitwachsen-tueren-live.test.ts` und `mitwachsen-tore-gross.test.ts` kennen den Tauchsteg, `mitwachsen-dev.test.ts` den Blick hinein, `e2e/smoke.spec.ts` den Weg hinein, die Lichterfische und Raus (2D und 3D) und die zehn Minuten Ruhe drinnen (#354).

### Messung Schritt b

Kein Gate. Chromium mit Software-WebGL wie in der Pipeline, Seed 1, 1024 × 768, `taskset -c 0,1` (2 CPUs wie gates:ci), im caige-Container am 02.01.2027. Die echten Zahlen kommen vom Tablet.

`ORT=riff node scripts/measure-inside.ts` (3D über der Schulter, feine Wände; je 10 s im Stand und im Gehen):

| Stelle | fps Stand | fps Gehen | Aufrufe je Bild |
| --- | --- | --- | --- |
| Steg hinter dem Tauchsteg | 11,8 | 21,5 | 34 (höchstens 76) |
| Korallen-Allee | 9,8 | 13,5 | 35 (35) |
| Lichterfisch-Platz | 15,9 | 16,0 | 24 (24) |
| Schneckengarten | 14,1 | 10,8 | 8 (49) |

Zum Vergleich gleich danach im selben Container das Lichternetz (Zone 1): Raum an der Klappe 13,9 / 8,1, langer Gang 6,2 / 6,7 fps. Das Riff liegt gleichauf oder darüber. In 2D (`TWO_D=1`) überall 57,0 bis 60,0 fps, 1,2 bis 1,5 ms je Bild.

Die Wasserwelt am Pfahlhaus-Bett mit dem Tauchsteg und dem Korallentor im Bild (`PROBES= SPOT=bett RUNS=2 node scripts/measure-wasser.ts`, 3D): vorher (feat/255-riff-a) 33,4 und 33,5 fps, nachher 33,2 und 33,1 fps, p95 jeweils 33,4 ms; im Rauschen.

Bundle: „Welt-Paket Riff“ 73,8 KB (Grenze gemessen + 10 %: 81,2 KB); die Wasserwelt mit dem Tauchsteg 195,4 KB von 201,3 KB.

### Wo der Plan offen war, nächstliegend gewählt

- **Die Maske, das Schweben und die höhere Kamera** (Hub-Seite: Glitzi setzt Jonas beim Hineingehen die Maske auf, Jonas schwebt eine Handbreit über dem Sand, die Kamera liegt höher): nicht in Schritt b. Drinnen gilt die neutrale Kamera über der Schulter wie in den anderen Orten; die Bögen liegen so hoch, dass sie nicht anstößt. Die Maske und das Schweben kommen mit dem Feinschliff (Schritt e), damit die Regeln drinnen für alle Orte gleich bleiben, bis sie dort gebaut sind.
- **Die Lichterfische antworten auch beim Durchschweben:** Sie schwimmen über dem Platz, auf dem Jonas sowieso unterwegs ist; wie bei den anderen Wesen antworten sie, wenn er in sie hineinläuft (`steppedOn`), dazu neu beim Stillstehen in der Nähe. Der Kern ist das Stillstehen (Hub-Seite), das Durchschweben gibt dem Kind, das nicht stillsteht, auch eine Antwort.
- **Die Perle auf dem Platz** liegt schon da, aber nur zum Anschauen; aufheben und der Krake bringen kommt mit der Geschichte (Schritt d).
- **Das Ende des Blasenlifts** ist eine runde dunkelblaue Öffnung in der Wand mit drei ruhenden Blasen; der Geheimweg dorthin kommt mit Zone 4.

## Schritt a: Pläne mit Prüfungen

### Der Platz weit weg

Das Riff hat seinen Platz an der Stelle weit weg seit K0: den zweiten der Reihe (`FAR_SLOTS.riff` in `src/data/games/mitwachsen-geheimorte.ts`), x 1130 bis 1249, y −105 bis −6, Welt mit der Tür `wasser`. Die Kennung `riff` steht seit K1 in `GEHEIMORT_IDS`, `INSIDE_IDS` (`RIFF_LIVE`, aus) und `STAGE_PLACES` (seit W0 mit `world: 'wasser'`); daran ändert Schritt a nichts. Die Stelle (`FERNE`) bleibt, wie sie ist.

**Gemessen: keine Welt rückt** (`scripts/measure-ferne.ts`, 02.01.2027). Je Seed die Lage der Welt des Kindes, ohne sie zu bauen: jedes Feld der acht Tore, jede Welt mit eigenem Paket (Eis, Grotte, Wolken, Lava, Wald, Wüste, Wasserwelt, Pilzwald) samt Bett und Steg, als Abdruck; einmal vor Schritt a (Stand feat/255-lichternetz-e), einmal danach.

| Was | Seeds 1 bis 900 |
| --- | --- |
| Seeds verglichen | 900 (je 8 Welten samt Toren, Stegen und Betten) |
| **Seeds, in denen etwas rückt** (Abdruck der Lage anders) | **0** |
| Luft bis zur Stelle vorher | mindestens 148 (Seed 367) |
| Luft bis zur Stelle nachher | mindestens 148 (Seed 367) |

Aufruf: `ROWS=vorher.json node scripts/measure-ferne.ts` auf dem Stand davor und `ROWS=nachher.json …` danach, dann `COMPARE=vorher.json,nachher.json node scripts/measure-ferne.ts` (je Lauf etwa 80 s im Container).

Die Pläne des Riffs liegen nur im Paket, keine Gegend und keine Welt kennt sie; die Stelle und ihre Plätze bleiben gleich. Die Abstands-Tests (`mitwachsen-welten-ferne.test.ts`, `mitwachsen-abstand-ferne.test.ts`, `mitwachsen-abstand-ferne-pilze.test.ts`) prüfen weiter über die Seeds 1–900; die Wasserwelt steht dort seit W12. Der freie Platz für unter Wasser in der Wasserwelt (W0) bleibt frei und wird nicht gebraucht.

### Die vier Zonen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/riff/`: Zeichen, Übergänge, Perlen, Halte des Guckpuschels, Funde, Geheimweg und Wesen in `mitwachsen-riff.ts`, die vier Text-Pläne in `mitwachsen-riff-zonen.ts`, Tests in `mitwachsen-riff.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts`, `mitwachsen-inside-zonen.ts` und dem Werkzeug `src/scripts/games/test-inside-plans.ts`, ohne Kopie; nichts musste neu verallgemeinert werden.

Lage im Platz des Riffs (`FAR_SLOTS.riff`, 120 × 100) wie Skizze 4b, mindestens 3 Felder dazwischen (`RIFF_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Flachriff (`flachriff`), unten links | 40 × 34 | [2, 2] | 423 | 1, 0 | 1 der breite Steg am Tauchsteg, 2 die Korallen-Allee (genau 3 breit, zwei Bögen quer), 3 der runde Lichterfisch-Platz mit der ersten Perle | Glockenblüten-Nische `A` an der Allee, Schneckengarten `S` (B) am Platz; in der Südwand des Platzes das Ende des Blasenlifts `L` |
| 2 Seetangwald (`seetangwald`), unten rechts | 44 × 32 | [45, 2] | 591 | 1, 0 | 4 der Tangwald mit dem Tangweg aus Sand (genau 3 breit) und einem Band aus Tang quer über den ganzen Wald, 5 die helle Lichtung mit der zweiten Perle | zwei Guckpuschel-Höhlen `C`, eine am Tangwald, eine an der Lichtung |
| 3 Das Wrack (`wrack`), oben rechts | 36 × 31 | [50, 39] | 476 | 1, 0 | 6 der Laderaum hinter dem offenen Heck mit der dritten Perle, 7 der Rumpf mit drei Rippen quer, zum Bug schmaler | Kapitänskiste `E` am Laderaum, die Kajüte mit der Luftglocke `D` am Rumpf |
| 4 Tiefe Senke (`senke`), oben links | 44 × 34 | [2, 39] | 581 | 1, 0 | 8 der Krakenplatz mit der Blubberkrake und ihren Blasenringen, 9 der Perlensaal, nach Norden schmaler wie eine Muschel, oben die große Muschel | Perlschnecken-Nische `F` am Krakenplatz; in der Südwand des Saals der Blasenlift `G` |

Zusammen **2 071 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite: etwa 2 000 bis 2 800; geprüft wird beides zugleich, 2 000 bis 2 800).

Zeichen, begehbar: `.` Sand, `T` der Tauchsteg (hinauf und hinaus), `U` Korallenrampe, `V` Ankerkette, `W` Korallenrampe (die Übergänge zwischen den Zonen, kurzes Abblenden), `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), `a` ein Korallenbogen (`BOGEN`, Jonas schwebt darunter durch), `g` hoher Tang (`TANG`, wiegt sich zur Seite), `p` eine Leuchtperle (`PERLE`), `r` eine Rippe des Wracks (`RIPPE`, Rippen statt Decke), `q` die Blasenringe der Krake (`RINGE`), die Funde `A`, `S`, `C`, `D` (die Luftglocke, `RAST`), `E`, `F` (die Buchstaben der Skizze, nur der Schneckengarten heißt `S`, weil `B` das Bett ist). Nicht begehbar: `#` Fels und Korallen, `h` eine Planke des Wracks (`PLANKE`), `o` ein Bullauge in den Planken (`BULLAUGE`), `K` die Blubberkrake (`KRAKE`, 2 × 2 frei im Raum), `M` die große Muschel (`MUSCHEL`, 4 × 2 an der Nordwand), `G` der Blasenlift und `L` drüben sein Ende am Lichterfisch-Platz (`LIFT`). Kein `B`: Es gibt kein Bett drinnen (`RIFF_BED` = `'draussen'`).

Weitere Daten für die späteren Schritte: `PERLEN_RAUM` (in welchem Raum jeder Zone eine Perle liegt: 3, 5, 6), `GUCK_HALTE` (wo der Guckpuschel im Seetangwald und im Wrack auftaucht: 4, 5, 6, 7), `HAUPTWEG_STUFEN` (je Zone eine Stufe hinab), `WESEN` (den Guckpuschel kann Jonas folgen, die Lichterfische, die Blubberkrake und der Sternenrochen bleiben an ihrem Platz).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Tauchsteg oder Übergang zurück) erreichbar (`stepsBack`) |
| Größe | zusammen 2 000 bis 2 800 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 250, die gemessenen Zahlen je Zone stehen im Test |
| Lage | die vier Zonen in der Größe ihres Platzes, ringsum Fels, nur bekannte Zeichen, mit 3 Feldern Abstand im Platz (`fitProblems`), angeordnet wie Skizze 4b |
| Wege 3 breit | jedes begehbare Feld in einem Quadrat 2 × 2 (`narrowSpots`), je zwei begehbare Nachbarn in einem gemeinsamen Quadrat 2 × 2 (kein schräger Durchschlupf); jedes Feld des Hauptwegs jeder Zone mindestens 3 breit (`widthAt`), nur Tauchsteg und Übergänge 2; die Räume 1, 3 bis 9 mindestens 6 |
| Korallen-Allee | die Allee (2) genau 3 breit über mindestens 5 Reihen, geradeaus vom Steg zum Platz, breiter nur in den 2 Reihen der Mündung der Glockenblüten-Nische |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`), gemessen 30, 30, 29, 30; darum werden Platz, Lichtung und Perlensaal nach außen schmaler und der Bug des Wracks spitz |
| Stufen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Stufe zwischen zwei ebenen Stücken (`rampProblems`), jedes begehbare Feld mit seiner Ziffer (`missingLevels`) |
| Jede Zone etwas tiefer | auf dem Hauptweg jeder Zone genau eine Stufe, immer hinab (`levelMoves`, `HAUPTWEG_STUFEN`): vom Steg auf den Sand, vom Absatz der Rampe in den Tangwald, vom Sand am Heck ins Wrack, vom Absatz auf den Krakenplatz |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tauchsteg, Übergänge, die 9) höchstens 6 Felder tief und mit ihrem Fund; sieben Nebenräume: Glockenblüten-Nische und Schneckengarten, zwei Guckpuschel-Höhlen, Kajüte und Kapitänskiste, Perlschnecken-Nische; jeder auch Feld für Feld eine Sackgasse (genau ein Eingang, 2 Felder breit); höchstens eine Abzweigung je Raum (`branchesPerRoom`) |
| Übergänge | Paare `U` Flachriff–Seetangwald, `V` Seetangwald–Wrack, `W` Wrack–Senke, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal, 1–3, 4–5, 6–7, 8–9, in jeder Zone weiter weg vom Übergang zurück; vom Absatz jedes Eingangs das nächste Ziel in Sicht (der Übergang tiefer hinein, in der Senke die 9, `inSight`) |
| Kein Bett | kein `B` in den Plänen; `buildInside` mit `bed: 'draussen'` (`RIFF_BED`) baut alle vier Zonen in den Platz des Riffs (nur Felder des Platzes, ganz, ohne Bett), mit `bed: 'drinnen'` wäre es ein Fehler |
| Tauchsteg und Raus | der Tauchsteg nur im Flachriff, 2 Felder am Rand, dahinter fest, der Steg (1) höchstens 8 Schritte weit; jede Zone hängt über ihren Übergang zurück am Tauchsteg (`wayBack`), der Weg drinnen kennt Tauchsteg und alle Übergänge in beide Richtungen |
| Rast | die Luftglocke `D` genau einmal, in der Kajüte des Wracks (ein Nebenraum, der vom Rumpf abgeht), ringsum Sand (`ringOf`) |
| Geheimweg | genau einer: der Blasenlift `G` in der geraden Südwand des Perlensaals, 2 Felder, davor je ein Feld Sand, an beiden Enden Fels, höchstens 30 Schritte von der Ankunft (gemessen 23), weiter weg als der Krakenplatz. Drüben steht Jonas auf dem Lichterfisch-Platz vor dem Ende des Lifts `L` in dessen Südwand, den Blick nach Norden, höchstens 12 Felder von der 3 und mit Blick auf sie, höchstens 30 Schritte zum Tauchsteg (gemessen 21). Er spart über 80 Schritte zurück durch alle Zonen (gemessen 92); daneben Sand für den Wegweiser (#255 K3). Gemessen mit `secretWay` |
| Bögen | zwei Korallenbögen, nur im Flachriff, je eine ganze Reihe quer über die Allee (3 Felder); ohne sie käme Jonas nicht zum Platz: Er schwebt unter beiden durch |
| Tang | nur im Seetangwald, begehbar; der Tangweg (4) aus Sand genau 3 breit mit Tang links und rechts; ohne den Tang käme Jonas nicht zur Lichtung (das Band quer über den Wald), mit ihm schon |
| Wrack | Planken nur im Wrack; drei Rippen quer über den Rumpf von Planke zu Planke, unter denen Jonas durchschwebt; vier Bullaugen in den Planken, jedes nur von innen zu sehen (`inWallProblems`); Jonas kommt am offenen Heck vor dem Schiff an und verlässt es am offenen Bug, Laderaum und Rumpf zwischen Planken |
| Perlen | drei, je ein Feld, in den Räumen 3, 5 und 6: höchstens 5 Felder vom Merkfeld, von ihm aus zu sehen, 1 bis 4 Felder neben dem Hauptweg (Jonas schwebt bewusst hin) |
| Blubberkrake | 2 × 2 frei auf dem Krakenplatz (`leansOnWall` nein), höchstens 5 Felder von der 8, mindestens 2 neben dem Hauptweg; ihre Blasenringe gleich neben ihr, der Hauptweg führt hindurch |
| Muschel | 4 × 2 an der Nordwand des Perlensaals, die 9 gleich davor (höchstens 2 Felder), die 9 vom Absatz des Übergangs zu sehen |
| Guckpuschel | taucht an den Räumen 4, 5 und 6, 7 auf (`GUCK_HALTE`), der Reihe nach weiter weg; vom Absatz jedes Eingangs sieht Jonas den ersten Halt, von jedem Halt den nächsten (höchstens 16 Schritte weiter), vom letzten den Übergang tiefer hinein |
| Wesen | vier (`WESEN`: Lichterfische, Guckpuschel, Blubberkrake, Sternenrochen), jedes mit seinen Plätzen im Plan; nur dem Guckpuschel folgt man |

### Wo der Plan offen war, nächstliegend gewählt

- **Größe 2 000 bis 2 800:** Das Issue sagt für alle Orte 2 000 bis 3 000, die Hub-Seite für das Riff etwa 2 000 bis 2 800. Geprüft wird, was beide erlauben. Die „je etwa 500 bis 700“ je Zone der Hub-Seite hält der Plan für zwei Zonen nicht ganz (Flachriff 423, Wrack 476): Mit einem Tauchsteg am Rand und höchstens 30 Schritten zurück passen in Flachriff und Wrack nicht mehr Felder, ohne Wege enger als 3 oder Räume als Sackgassen zu machen. Wie bei allen Orten prüft der Test jede Zone mit mindestens 250.
- **Wege 3 breit:** Die Vorgabe des Auftrags „Gänge 2 breit“ ist die Regel aller Orte; die Hub-Seite macht für das Riff 3 daraus. Geprüft ist beides: jedes Feld in einem Quadrat 2 × 2 wie überall, auf dem Hauptweg mindestens 3. Die kurzen Gänge in die Nebenräume sind 2 breit (die Nebenräume sind kurz, und nur so erkennt `pockets` sie als Sackgasse).
- **Übergänge 2 breit:** Korallenrampe und Ankerkette sind Treppen-Paare wie bei allen Orten, 2 Felder mit Absatz; der Weg davor ist 3 breit oder ein Raum.
- **Jede Zone eine Stufe hinab:** „Jede Zone liegt etwas tiefer“. Im Plan geht es in jeder Zone genau eine Stufe hinab (Höhe 1 am Eingang, 0 dahinter); zwischen den Zonen liegt das Abblenden. Wie tief jede Zone wirkt (blauer, weiter hinab), zeigt das Bild ab Schritt b.
- **Die Luftglocke als Nebenraum:** Die Skizze zählt D zu „Bett oder Rast“, die Kajüte ist ein Raum am Rumpf. Im Plan ist die Kajüte ein kurzer Nebenraum durch eine Lücke in den Planken, die Luftglocke mitten darin mit Sand ringsum, damit Jonas unter ihr stehen und schauen kann. Sie ist kein Bett: Mond-Knopf, Aufwachen und Neustart bleiben im Pfahlhaus.
- **Die Kapitänskiste am Laderaum:** Die Skizze legt Kajüte und Kiste beide ans Wrack. Weil je Raum höchstens eine Abzweigung abgeht, liegt die Kiste am Laderaum (6), die Kajüte am Rumpf (7).
- **Der Tang begehbar:** „Der Tang wiegt sich zur Seite, wenn Jonas hineinschwebt, und schließt sich hinter ihm sanft“: Tang ist Boden mit Tang darauf, keine Wand. Der Tangweg ist der Sand durch die Mitte; ein Band aus Tang quer über den ganzen Wald sorgt dafür, dass Jonas einmal hindurchschwebt.
- **Bögen und Rippen begehbar:** Bögen über der Allee und Rippen über dem Rumpf sind oben; im Plan sind sie eigene Zeichen auf dem Boden, damit Bild und Ton (ein leiser Klang je Bogen, Schritt c) wissen, wo sie stehen.
- **Der Lichterfisch-Platz, die Lichtung und der Perlensaal rund:** Von einem Übergang am Rand sind in 30 Schritten nur Felder in einem halben Rhombus erreichbar. Darum werden die drei großen Räume nach außen in Stufen schmaler; der Perlensaal wird so zur Muschel, die sich zur großen Muschel hin verjüngt.
- **Das Wrack aufrecht von Süden nach Norden:** Skizze 4b zeichnet den Rumpf quer. Mit dem Heck am Übergang und dem Bug am nächsten liegt der ganze Weg durchs Schiff in 30 Schritten; quer läge der Bug zu weit weg.
- **Die Krake neben dem Weg, die Ringe darüber:** „In der Senke durch die Blasenringe der Blubberkrake laufen“: Die Krake schwebt rechts neben dem Weg, ihre Ringe ziehen quer über ihn; so läuft Jonas hindurch, und die Krake kommt ihm nie in den Weg.
- **Der Blasenlift in der Südwand:** Ein Stück in der Wand braucht eine gerade Wand mit Boden davor; die Südwand des Perlensaals neben dem Gang vom Krakenplatz ist gerade. Drüben endet er in der geraden Südwand des Lichterfisch-Platzes neben der Allee, mit Blick über den Platz.
- **Der Platz weit weg:** schon seit K0 reserviert; die Messung zeigt, dass Schritt a keine Welt rückt. Der freie Platz der Wasserwelt (W0) wird nicht gebraucht; er bleibt frei, wie er ist.
- **Der Tauchsteg draußen (Schritt b):** Er liegt nach der Entscheidung vom 24.12.2026 am Pfahlhaus, wenige Schritte vom Bett, mit seinem flachen Steinfeld davor und verschlossen, solange `RIFF_LIVE` aus ist (Regel des Vaters vom 28.12. und 31.12.2026). Er darf das Gebiet des Tretboots Plitsch (#336), dessen Steg und die Durchfahrt unter der Brücke nicht sperren; das prüft Schritt b mit den Tests des Boots.
