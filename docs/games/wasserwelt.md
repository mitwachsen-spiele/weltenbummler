# Die Wasserwelt: Plan

Im Repo seit W0 (Tracking #235). **Status: für Jonas freigeschaltet, live seit 28.12.2026 (`WASSER_LIVE` an, W12; vom Vater am 27.12.2026 entschieden: „wasserwelt komplett bauen und anschalten“). W0 (Platz und Schalter), W10a (Umbau), W1 (Grundriss), W2 (Riff als Rand), W3 (Wasserbild), W4 (Zuhause), W5 (Tiere), W6 (Orte, die antworten), W7 (Muschelrutsche), W8 (Glasbodenboot), W10b (Muschelboot), W11 (Öffnen) und W12 (Schalter an) gebaut. Offen sind die Messung auf Jonas' Tablet (vorbereitet in [wasserwelt-messen.md](wasserwelt-messen.md)) und der Spieltest mit ihm (unten, „W12“).** Die achte Welt, nach der Wüste. Konzept mit Skizzen im Hub-Artefakt „larmic.de und Mitwachsen“, Seite „Wasserwelt öffnen“ (`wasserwelt-oeffnen.html`, ersetzt den alten Entwurf „Wasser-Welt öffnen“ vom 20.11.2026). Am 23.12.2026 entschieden: alles wie empfohlen. Der Vater sagte am 24.12.2026 „Wasserwelt starten“. Im Code heißt die Gegend `wasser`, im Spiel „Wasserwelt“.

## Kurz gesagt

Hinter dem Muscheltor liegt ein Strand mit einem Pfahlhaus, davor ein großer, ruhiger See mit einer Insel und einem Leuchtturm, den man von überall sieht. Eine Plankenbrücke führt zur Insel. Ringsum steht ein Riff aus hellen Felsen mit Schaum am Fuß, im Norden als hohe Klippe mit einem Wasserfall. Hat das Kind alle acht Arten der Wüste getroffen und schläft, liegt nachts eine rosa Muschel auf der Decke; am Morgen warten drei Otter mit dem **Muschelboot** am selben Bett. Später kommt ein Teil unter Wasser auf dem System der Pyramide (#234) dazu, mit eigenem Issue.

## Entscheidungen (23.12.2026, alles wie empfohlen, aus #235)

- **Öffnen über Schlaf:** Bedingung: alle 8 Arten der Wüste getroffen, dann Schlaf in einem beliebigen Bett. Nachts liegt eine rosa Muschel auf der Decke. Am Morgen warten drei Otter mit dem Muschelboot am selben Bett (rosa Schale auf vier Schaufelrädern, Glitzi oben auf der eingerollten Spitze; das Boot fährt nur an Land, wie Segler und Traktor). Am Muscheltor tritt das Kind auf vier Wellensteine (C5, E5, G5, A5), jede Reihenfolge zählt. Danach sinkt die Wasserwand. Tor-Geschichte angepasst (Otter statt Robbe, eine Insel). Sonderfälle Wolken-, Höhlen- und Wüstenbett; Tests für alle 7 Bett-Arten.
- **Welt:** ein See mit Insel und Leuchtturm; das Bett im Pfahlhaus, 8 bis 10 Schritte hinter dem Gang; eine Plankenbrücke zur Insel (zu Fuß erreichbar); flaches Wasser begehbar.
- **Tiere:** Reiher, Pelikan, Krabbe, Seestern, Zwergflusspferd, Möwe, Seekuh und Delfin; keine Art aus einer anderen Welt, jedes Tier zu Fuß zu treffen.
- **Rutsche:** Muschelrutsche ins begehbare Planschbecken; der Schwimmring später.
- **Glasbodenboot:** Schleife mit 3 Halten um den Möwenfelsen, kreuzt die Brücke nicht; ein „Fenster unter Wasser“ zeigt allen ab 3 den Blick nach unten. Keine Seilfähre.
- **Rand, Töne, Abend:** Riff aus hellen Felsen mit Schaum am Fuß; gekürzte Töne (keine Klangmuscheln, kein Dauerrauschen); am Abend leuchtet der Leuchtturm; Regen später.
- **Unter Wasser:** eigenes Issue, erst nach der Pyramide; ab Stufe 4, dasselbe Innen-Modul wie die Pyramide (über die Schulter, Vierteldrehungen, goldener Auftauchen-Knopf), Maske mit Luftblase am Tauchsteg, kein Bett unter Wasser.
- **Freie Fläche** für unter Wasser schon in W0; beide Varianten gemessen, der Vater entscheidet nach der Grotten-Liste (unten).
- **Name:** „Wasserwelt“.

### Feste Regeln für jede Lieferung

- Für das Kind ändert sich nichts, solange `WASSER_LIVE` aus ist (Abdruck-Test `mitwachsen-wasser-live.test.ts`). Freigeschaltet wird zuletzt (W12), erst wenn `SAND_LIVE` an ist (seit 25.12.2026). **Seit W12 (28.12.2026) an.**
- Fahrten so geschmeidig wie Zug und Schlitten, ruhiger Ton, nichts im Takt, Gold nur für Aktionen, eigene Grafik, 2D und 3D. Sichtbares wird im echten Spiel geprüft.
- Je Lieferung ein Branch `feat/235-wasser-<n>`; Gate ist die Pipeline auf GitHub, lokal nur die schnellen Prüfungen. Höchstens zwei Bau-Agenten gleichzeitig.

## Lieferungen

| Nr. | Lieferung | Inhalt | nach |
| --- | --- | --- | --- |
| W0 | Platz und Schalter (**gebaut**, unten) | Gegend, Schalter und Raum mit freier Fläche, Abdruck-Test; Grotten-Verschiebungen über Seeds 1–900 mit und ohne Fläche; See-Probe für die Bildrate | Wüste Aufgabe 10, P3a |
| W1 | Grundriss (**gebaut**, unten) | See, Insel, Strand, Stege (`'steg'`), Brücke und Bettplatz; alles zu Fuß erreichbar, höchstens 80 Schritte, keine Sackgassen; dazu die offenen Punkte aus W0 (Fälle ohne Platz, Grotte in 660) | W0 |
| W2 | Riff als Rand (**gebaut**, unten) | 2D, 3D und Kontrast | W1 |
| W3 | Wasserbild (**gebaut**, unten) | Schimmern, Schaum, Glanz in 2D, Bildrate am Bett und über dem See (nur, wenn die Probe aus W0 gut war) | W1 |
| W4 | Zuhause (**gebaut**, unten) | Pfahlhaus mit Bett, Tröge, Kokosnüsse und Seegras, die langsam nachwachsen | W1 |
| W5 | Tiere (**gebaut**, unten) | 8 × 4; Schwimmer an festen Stellen in Treffweite vom Ufer, Treffen vom Boot über `onTick`; Prüfung auf doppelte Arten über alle Gegenden | W1 |
| W6 | Orte, die antworten (**gebaut**, unten) | Leuchtturm, Wasserfall, Fischschwarm, Gezeitenbecken, Schilf, Flaschenpost | W4, W5 |
| W7 | Muschelrutsche (**gebaut**, unten) | ins Planschbecken; `bath` wird nicht umbenannt, der Abdruck der Lava-Welt bleibt | W1 |
| W8 | Glasbodenboot (**gebaut**, unten) | Schleife mit Halten an den Stegenden, Aussteigen nie ins Wasser, Fenster unter Wasser in 3D und 2D | W1 |
| W10a | Umbau | Weg und Öffnungsfahrt des Seglers allgemein ins gemeinsame Modul für Pakete; Segler-Tests bleiben grün | Wüste Aufgabe 10 |
| W10b | Muschelboot | Pendel und Öffnungsfahrt von 7 Bett-Arten, Mess- und Nachbesserungsrunde für enge Kurven | W10a, W1 |
| W11 | Öffnen (**gebaut**, unten) | Otter, `GATES`, `CARRIER`, `OPENING`; Muschel auf der Decke, Wellensteine, neue Tor-Geschichte | W10b |
| W12 | Messen und Schalter an (**gebaut**, live seit 28.12.2026, unten) | Messen auf Jonas' Tablet (vorbereitet, misst der Vater), Spec und Doku, `WASSER_LIVE` an | alle, `SAND_LIVE` an |

## W0: Platz und Schalter (#235, 25.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` ist aus, das Muscheltor geht nie auf, und die Welt des Kindes ist Feld für Feld dieselbe wie auf `main` (Abdruck-Test). Muster war die Aufgabe 0 der Wüste (#217): Schalter, Gegend, Raum und Tests wie dort, die Hilfen der Tests gemeinsam (`roomFrame`, `roomFields` in `test-worlds.ts`, auch vom Test der Wüste genutzt).

### Schalter und Gegend

- `src/data/games/mitwachsen-live.ts`: `LIVE_IDS` = `wolken`, `lava`, `wald`, `sand`, `wasser`; `WASSER_LIVE` war bis W11 aus, seit W12 (28.12.2026) ist er an. `liveOn('wasser')`, `tryLive('wasser')` wie bei den anderen Welten.
- Entwickler-Schalter `?entwickler=wasser`: schaltet `WASSER_LIVE` nur für diese Seite an (`livesIn`), holt das Paket der Wasserwelt (`LOADERS.wasser`, `worlds/wasser/`) und speichert nichts. Bis W1 hat die Wasserwelt keine Welt und kein Pfahlhaus: Die Figur wacht im Bett der Lichtung auf, hinter dem Muscheltor liegt ihr Platz (am Ende des Gangs eine Klippe), das Tor bleibt zu, auch mit `&tor=1`.
- Gegend `wasser` in `REGION_IDS`/`REGIONS` hinter dem Garten oben (#255 X1b) und vor `hoehle` (`WASSER_REGION` in `src/data/games/mitwachsen-wasser.ts`): zwischen Wüste und Höhle, wie das Konzept es will; Pyramide und Garten (Gegenden in einer Gegend ohne eigenen Platz) bleiben davor. Name „Wasserwelt“, noch ohne Tiere (die acht Arten kommen mit W5), `live: 'wasser'`, `aside` 5, `asideFrom` 4, `yields` und `wayClear` wie die Wüste. Platzhalter für das Zuhause (`HOMES.wasser`, Tröge bei (−4, 3) und (4, 3), Unterstand hinter dem Bett), Verteilung der Tiere (`SCATTER`, `SPREAD`) und Funken (`SPARKS.wasser`: Glanz, Weiß und Muschelrosa aus den Farben des Muscheltors, kein Gold); W4 baut das Zuhause.
- `OPENING`: Kein früherer Bote fragt nach Arten der Wasserwelt (`wasser` steht in jeder Liste); für die Otter zählt jede Welt außer ihr (`OPENING.wasser` = `['wasser']`). Die genaue Bedingung („alle Arten der Wüste getroffen“) bringt W11.
- Der Geheimort Riff (#255, `STAGE_PLACES`) hängt seit W0 am Schalter seiner Welt (`world: 'wasser'`), wie die Pyramide an der Wüste; `RIFF_LIVE` bleibt aus. Seine Pläne (#255 X2a) stehen in [riff.md](riff.md); seit X2b steht seine Tür, der Tauchsteg, am Südufer der Bucht vor dem Pfahlhaus (gleich rechts vom langen Steg), verschlossen, solange `RIFF_LIVE` aus ist; er liegt an der Stelle weit weg, der freie Platz für unter Wasser (unten) wird dafür nicht gebraucht.

### Raum (`WASSER_ROOM`, `src/data/games/worlds/wasser/mitwachsen-wasser.ts`)

Lagen [quer, nach Norden] relativ zur Mitte des Raums, das Tor im Süden:

- **Fläche:** Ellipse 36 × 42 (Halbachsen) um (0, −28): 4 750 Felder, ein Drittel davon See (gut 1 580), bleiben etwa 3 170 Felder Land, so viel wie in der Wüste (Konzept: 3 000 bis 3 500). Riff ringsum im Süden 3, an den Seiten 4, im Norden als hohe Klippe 6 Felder. Der Südrand liegt gleich am Rand des Raums, der Boden beginnt 5 Reihen dahinter (`aside` 5, Test).
- **Freie Fläche für unter Wasser:** ein Rechteck 64 × 32 = 2 048 Felder nördlich hinter der Klippe, mindestens 4 Felder fern der Wasserwelt samt Riff (Test). Platz für zwei bis drei kleine Räume des Konzepts (etwa Korallengarten 24 × 24 und Muschelfeld 28 × 26 nebeneinander, dazwischen die Senke mit dem Segelboot), gelegt wie die Etagen der Pyramide in ihrer Stelle (#234 P3b). Hinein kommt man später nur durch eine Tür am Tauchsteg; bis dahin liegt dort nichts, und keine andere Welt bekommt den Platz.
- **Platz:** Die Ellipse um alles (`Region.room`) hat die Halbachsen **48 × 74** mit Abstand 2. Ohne die freie Fläche wären es **41 × 47** (`WASSER.plain`, die Mitte der Fläche dann bei (0, −1); Test: dieselbe Welt passt, Südrand und `aside` gleich). Das Konzept nannte „etwa rx 41, ry ~80“; rx 41 reicht für die Welt allein, mit der Fläche wird die Ellipse breiter, weil sie oben schmal wird. **Gebaut ist der Raum mit der freien Fläche** (Empfehlung des Konzepts); der Vater entscheidet nach der Liste unten.

### Gemessen: was die Wasserwelt mit Schalter verschiebt (mit und ohne freie Fläche)

Seeds 1 bis 900 (Messung `node scripts/measure-wasser-platz.ts`, kein Gate, gut 40 Minuten; gemessen am 26.12.2026 nach dem Rebase auf origin/main 3006523 mit dem Garten oben, #255 X1b), je Seed die ganze Welt des Kindes mit Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava-, Wald- und Wüstenwelt (samt ihrem Paket), einmal ohne und einmal mit `?entwickler=wasser`, mit Raum 48 × 74 (mit Fläche) und 41 × 47 (ohne). Verglichen: alle Betten, die Gleisfelder rund um Höhlentor und Grotte, die Felder der Lichtung (± 70 um die Mitte), dazu ob ein Feld einer anderen Welt im Land der Wasserwelt liegt, und der Weg zu Fuß vom Ende des Höhlengangs zum Höhlenbett.

| Was | mit freier Fläche (48 × 74, gebaut) | ohne freie Fläche (41 × 47) |
| --- | --- | --- |
| Lichtung, Eis-, Wolken-, Lava-, Wald- und Wüstenwelt (Betten) | 0 von 900 | 0 von 900 |
| Grotte (Höhlenbett) | 12 von 900 (1,3 %): 48, 125, 408, 539, 566, 628, 660, 705, 786, 788, 837, 874; im Median um 57,5 Felder; am weitesten **660 (734)**, 786 (277), 874 (275), 125 (81) | dieselben 12 Seeds, im Median um 57,5 Felder; am weitesten 786 (277), 874 (275), **660 (266)**, 125 (81) |
| Weg vom Gang zum Höhlenbett (Schritte) | 48: 48 → 55, 125: 37 → 52, 408: 36 → 54, 539: 37 → 71, 566: 47 → 53, 628: 45 → 54, **660: 124 → kein Weg** (die Grotte ist vom Gang aus nicht mehr zu Fuß erreichbar), 705: 37 → 78, 786: 113 → 182, 788: 49 → 53, 837: 44 → 56, 874: 115 → 182 | gleich, nur **660: 124 → 194** |
| Gleis der Höhlenbahn (Ausbau 2) | in denselben 12 Seeds | in denselben 12 Seeds |
| Felder der Lichtung (± 70) | 14 von 900: 10 der 12 durch Gleis und Grotte, dazu in 4 (422, 695, 746, 877) nur die Klippe am Ende des Gangs hinter dem geschlossenen Muscheltor, wie hinter jedem Tor, dessen Welt Platz, aber noch kein Paket hat | gleich |
| Irgendetwas anders | 16 von 900 | 16 von 900 |
| **Fälle ohne Platz** | 3 von 900: 209, 745, 851. Die Wasserwelt findet weder gerade hinter noch neben ihrem Gang eine Lage fern der früheren Welten (`Aside.touches`); gerade dahinter führt ihr Land durch die Wüste (209: 88 Felder, jedes zweite gezählt) oder die Eis-Welt (745: 126, 851: 196) | gleich: dieselben 3 Seeds (209: 78, 745: 99, 851: 180 Felder) |
| Lage | gerade hinter dem Gang in 186, daneben in 714 | 184 und 716 |
| Steg vom Ende des Gangs bis zum Südrand des Riffs (Felder geradeaus, quer und wieder geradeaus wie `stegOf`) | im Median 39, länger als 20 in 677, länger als 40 in 417, höchstens 231 | im Median 31, länger als 20 in 617, länger als 40 in 262, höchstens 232 |

**Nach dem Rebase nachgerechnet** (26.12.2026, mit dem Garten oben #255 X1b und W10a #274 auf main): alle Zahlen gleich wie am 25.12.; nur der Steg ist jetzt als Weg in Feldern gezählt (vorher Reihen bis zur Mündung, im Median 42 und 34: derselbe Unterschied von 8). Das Skript rechnet jede Variante in einem eigenen Prozess, weil der Kern die Lage neben dem Gang je Lage der Tore und Stand der Schalter merkt (`asides` in mitwachsen-world.ts), nicht je Größe des Raums.

**Ergebnis für die Entscheidung:** Die freie Fläche kostet keine zusätzliche Verschiebung: In beiden Varianten rückt nur die Grotte, in denselben 12 Seeds, keine andere Welt. Der Preis der Fläche ist **Seed 660**: Dort rückt die Grotte mit der Fläche 734 Felder gerade hinter ihren Gang und ist zu Fuß nicht mehr zu erreichen (ohne Fläche 266 Felder, 194 Schritte); dazu ein im Median 8 Felder längerer Steg zur Mündung. Die 3 Fälle ohne Platz gibt es in beiden Varianten. Gebaut ist, wie das Konzept empfiehlt, der Raum mit der Fläche; Seed 660 steht als `it.fails` im Abdruck-Test, bis W1 ihn löst (oder der Vater die Variante ohne Fläche wählt: dann wird `WASSER_ROOM` zu `WASSER.plain`).

**Die Welt des Kindes:** In 884 von 900 Welten (auch in den Seeds 1, 2, 7, 16, 42, 339, 588 und 861 der Tests) bleibt mit der Wasserwelt alles, wie es ist, in 4 weiteren steht nur hinter dem geschlossenen Muscheltor eine Klippe; in 12 von 900 rückt die Grotte samt Gleis. Ob Jonas' Welt dazugehört, zeigt ihr Welt-Code im Menü: vor dem Freischalten (W12) prüfen.

**Gelöst in W1** (Abschnitt „W1: Grundriss“): die 3 Seeds ohne Platz und die Grotte in 660 (`Region.rescues`), der Weg vom Gang zum Pfahlhaus ist über alle Seeds gemessen. Der Text aus W0: In den 3 Seeds ohne Platz (209, 745, 851) eine Lage suchen, deren Weg frei bleibt (wie Aufgabe 2 der Wüste für 140, 320 und 628, etwa mit größerer Suche `WAY_REACH`/`WAY_SIDE` oder einem schmalen Steg); in 660 die Grotte erreichbar halten, falls die freie Fläche bleibt. Den Weg vom Gang zum Pfahlhaus messen (Konzept: 8 bis 10 Schritte, höchstens 20): Der Steg ist wie bei Wald und Wüste oft länger als 20 Reihen; das Muschelboot fährt ihn (wie der Segler).

### Paketzeile

- **Welt-Paket Wasser** (`welt-wasser` samt `welt-wasser-3d`): neue Zeile in `scripts/verify-bundles.ts`, gemessen 2,2 KB (2 299 Bytes: Einstieg, leere Zeichenteile und die See-Probe), Startgrenze nach gemessen + 10 %: 2,5 KB. Das Paket holt das Spiel für das Kind nie (das Muscheltor hat keinen Schlüssel); vorab gespeichert wird es wie jedes Welt-Paket.
- **Gemessen auf diesem Stand** (Build im Container, 25.12.2026): vorab gespeichert ohne Three.js 1 578,6 KiB von 1 677,1 KiB (5,9 % Luft). Keine andere Grenze geändert; `max-lines` von `src/data/games/mitwachsen.ts` bleibt nach dem Rebase bei 736 (#255 X1b hob sie für den Garten an; gemessen 704 mit `garten` und `wasser`, über 3 % Luft).

### See-Probe: Bildrate eines großen Sees

Gemessen vor dem Bau, damit W1 und W3 wissen, was sie sich leisten können (Konzept: „Läuft ein großer See flüssig auf Jonas' Tablet? Das wurde nie gemessen“, #189). Die Probe (`worlds/wasser/mitwachsen-wasser-probe.ts`, `?entwickler=wasser&probe=see|glanz`) zeichnet Platzhalter in der geplanten Größe als flache Körper rund um die Figur: den **See** als Ellipse 26 × 20 (1 623 Felder, ein Drittel der Fläche), je Reihe ein Streifen Wasser in den Wasserfarben des Kerns; mit **`glanz`** dazu, was W3 plant: 60 Glanzlichter (eines auf 27 Feldern See), die in 8 Stufen aufblitzen und verlöschen, und Schaum auf jedem dritten Feld des Ufers (6 Stufen), jede Stelle mit eigener Phase, still bei reduzierter Bewegung. Die Figur steht im See wie auf einem Steg: Das ganze Bild ist Wasser, unten das Südufer (der schwerste Fall, wie über dem See, vom Steg oder aus dem Glasbodenboot; mit dem See nur vor der Figur sah man in einem ersten Lauf nur einen Streifen am oberen Bildrand, die Zahlen davon taugen nicht).

Messung: `node scripts/measure-wasser.ts` (2D: `TWO_D=1`) nach dem Build, 2 CPUs (`taskset -c 0,1`), 960 × 540, **Software-WebGL im Container** (keine Grafikkarte: Die Zahlen zeigen den Unterschied, nicht die Bildrate auf dem Tablet), Seed 1, im Stand am Bett der Lichtung, je Lauf 12 s, zwei Läufe:

| Ansicht | ohne | See | See mit Glanz und Schaum |
| --- | --- | --- | --- |
| 3D, Bilder je s (Median ms) | 27,0–27,1 (33,4) | 20,0 (50) | 19,8 (50) |
| 3D, `render` im Mittel | 0,46 ms | 0,57–0,59 ms | 0,61–0,63 ms |
| 2D, Bilder je s (95 % unter) | 59,9–60,0 (16,8 ms) | 58,1–58,8 (16,8 ms) | 57,9–58,0 (16,8 ms) |
| 2D, Zeichnen je Bild im Mittel | 10,1 ms | 10,1–10,2 ms | 10,1–10,2 ms |

Ergebnis: **Glanz und Schaum kosten fast nichts** (3D 0,2 Bilder je s, 2D 0,5). Der See selbst kostet in 3D gut ein Viertel (27 → 20 Bilder je s, der Median springt im Raster der Software-WebGL von 33 auf 50 ms); `render` bleibt unter 0,7 ms, die Zeit geht in die Füllrate der Software-Grafik (eine zweite Fläche über dem ganzen Bild). Das ist eine obere Grenze: Der echte See (W1) ist Gelände, sein Wasser ersetzt den Boden darunter (ein Stück des Gelände-Meshes, halb durchsichtig), statt als zweite Fläche darüber zu liegen. In 2D bleibt alles bei fast 60 Bildern je s. **Folge:** Die Probe war gut genug für W3 (Glanz und Schaum wie geplant); W3 misst am Bett und über dem See mit dem echten Wasser neu, auch auf Jonas' Tablet (`?entwickler=wasser&probe=glanz` mit `&messen=1`, solange es die Probe gibt). Bilder der Probe: im Pull Request.

**2D und 3D zeichnen die Probe verschieden** (beim Nachprüfen der Bilder gesehen, bleibt so, weil die Probe nur misst): In 3D sind die Streifen halb durchsichtig und liegen flach unter Bett, Trögen und Steinen; Gras, das höher liegt, ragt hindurch. In 2D liegen die Streifen deckend über dem Boden und über Bett und Trögen (vom Bett sieht man nur den Rahmen), nur manche Grasfelder und Steinblöcke zeichnet die 2D-Ansicht darüber. Die 2D-Zahl misst also eine **deckende** Fläche über dem Bild, die 3D-Zahl eine **halb durchsichtige** darunter; beide zeigen, was ein See dieser Größe die Ansicht kostet, aber nicht dieselbe Szene. Der echte See (W1) zeichnet in beiden Ansichten Gelände statt Körper; W3 misst dann beide neu.

### Tests

- `src/scripts/games/mitwachsen-wasser-live.test.ts`: Schalter aus, Gegend und Platz, Tor zu, `OPENING`; Abdrücke der ganzen Welt des Kindes ohne Schalter (auf origin/main gemessen, e5e12cf: Seeds 1, 2, 7, 861, 48, 660, 874, 209); mit Schalter liegen die früheren Welten wie ohne, nichts anderes liegt im Platz, die freie Fläche liegt ganz im Land und bleibt Feld für Feld wie ohne Pakete (Seeds 1, 2, 48, 660); Fälle ohne Platz (209, 745, 851) und die Grotte in 660 als `it.fails` für W1.
- `src/data/games/worlds/wasser/mitwachsen-wasser.test.ts`: Raum, Fläche, Riff, freie Fläche und die Variante ohne sie.
- `src/scripts/games/worlds/wasser/mitwachsen-wasser-probe.test.ts`: See-Probe nur mit dem Schalter, Größe, Farben, Stufen, still bei reduzierter Bewegung.
- `mitwachsen-dev.test.ts` (`?entwickler=wasser`), Listen in den Tests von Lava, Wald, Wüste, Pyramide, Stufen und Paketen um `wasser` ergänzt.

## W1: Grundriss (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe, auch mit dem Paket der Wasserwelt (`mitwachsen-wasser-live.test.ts`). Zu sehen mit `?entwickler=wasser`: Die Figur wacht im Bett am Pfahlhaus auf, die Wasserwelt ist in 2D und 3D Strand, Wiese und See mit Platzhaltern (Riff als zwei Stufen heller Felsen, Stege und Brücke als Planken, der Sockel des Leuchtturms in Weiß; nichts Rotes, nichts Goldenes). Das Aussehen kommt mit den späteren Lieferungen (Riff W2, Wasserbild W3, Pfahlhaus W4, Leuchtturm W6). Muster war Aufgabe 2 der Wüste (#217): Grundriss unabhängig vom Seed, gebaut in die Lage, die der Kern ihr gibt, Tests des Grundrisses, der gebauten Welt und des Wegs vom Gang.

### Grundriss (`wasserPlan`, unabhängig vom Seed)

Alle Lagen [quer, nach Norden] relativ zur Mitte des Raums (`WASSER` in `src/data/games/worlds/wasser/mitwachsen-wasser.ts`), das Tor im Süden, die Mitte der Fläche bei (0, −28). Der Bau steht in `src/scripts/games/worlds/wasser/mitwachsen-wasser.ts`.

- **Fläche:** Ellipse 36 × 42 (aus W0), die hinteren Ecken abgeschnitten wie in der Wüste, hier um die Lage des Betts: |quer − 3| + (Norden − Mitte) ≤ 43 (`WASSER.corner`). Weiter lägen Felder über 80 Schritte vom Bett. Was abgeschnitten ist, wird Riff; im Norden reicht der See an die Klippe (dort fällt später der Wasserfall). Ringsum das **Riff** (`riff`, fest, Gegend `border`): bis W2 ein Platzhalter aus zwei Stufen heller Felsen.
- **Bett** bei (3, −63) am Strand rechts der Mündung (näher geht nicht, ohne die 80 Schritte zu reißen: unten „Bett näher an die Mündung?“); bis W4 stehen dort nur Bett, Wiese und zwei Tröge (`HOMES.wasser`). Davor die **Bucht** (Ellipse 6 × 9 um (7, −44)), in die der **lange Steg** führt.
- **See:** Ellipse 20 × 28 um (0, −12) samt Bucht, im Norden bis an die Klippe; tiefes Wasser, eine Stufe tiefer, nie begehbar. An einem Stück: Brücke und Stege teilen ihn nicht (das Glasbodenboot, W8, kommt überall hin).
- **Insel:** Kreis mit Halbmesser 7 um (0, −24), Sand am Ufer, innen Wiese, in der Mitte der **Sockel des Leuchtturms** (3 × 3, fest; den Leuchtturm darauf brachte W6).
- **Plankenbrücke** (`planke`) vom Strand im Südwesten zur Insel, zwei Felder breit, 2 × 11 Planken über dem Wasser, westlich der Insel. Sie ist der einzige Weg zu Fuß auf die Insel (Test); die Runde des Glasbodenboots liegt im Osten um den Möwenfelsen und kreuzt sie nicht.
- **Stege** (`steg`, zwei Felder breit, Planken nur über dem Wasser, auf der Höhe des Landes; `Cell.note` sagt welcher; die Bretter liegen quer zur Laufrichtung, auch im gedrehten Gang: läuft man längs x der Karte, steht `RUN_X` in `note`, ebenso bei der Brücke): der **lange Steg** vom Pfahlhaus durch die Bucht in den See (Halt 1, am Ende der Fischschwarm), der **Inselsteg** an der Ostseite der Insel (Halt 2), der **Buchtsteg** in der Nordostbucht unter dem Wasserfall (Halt 3), der **Tauchsteg** an der Nordspitze der Insel (schläft bis zum Teil unter Wasser). Die drei Halte liegen mindestens 8 Felder auseinander (Konzept), an jedem Ende ist ringsum Wasser.
- **Strand und Wiese:** Sand, wo Wasser höchstens 3 Felder weit ist, und im Süden bis 10 Reihen vor das Bett; sonst Wiese.
- **Orte** (`WASSER.places`, Kreise) für spätere Lieferungen: Strand, Rutschfelsen und Planschbecken am Weststrand (W7), Gezeitenbecken im Westen und Schilf im Osten (W6), Wasserfall in der Nordostbucht (W6, Land und Wasser), Möwenfelsen im See östlich der Insel (nur Wasser, W8), Fischschwarm am Ende des langen Stegs, die Insel. Der Grundriss hält sie frei (Test). Der Platz des Klangsteins des Muscheltors (W11) liegt am Strand gleich hinter der Mündung.
- **Die freie Fläche für unter Wasser** bleibt leer: kein Feld des Grundrisses näher als 4 Felder (Test).
- **Andere Variante:** Gezeichnet ist der Grundriss für den Raum mit freier Fläche. Stellt der Vater auf den Raum ohne sie um (`Region.room` 41 × 47), rückt er um `liftOf` (27 Reihen) nach Norden, die Mündung liegt gleich weit hinter dem Rand des Raums (Test); das Messskript rechnet so beide Varianten.

### Gemessen (Grundriss)

| Prüfung (Konzept) | gemessen |
| --- | --- |
| begehbares Land „etwa so viel wie in der Wüste (3 000 bis 3 500)“ | 2 713 Felder (Land, Insel, Stege und Brücke): Mit einem See von einem Drittel und höchstens 80 Schritten passt nicht mehr hinein (das Riff in den abgeschnittenen Ecken liegt sonst weiter als 80 Schritte) |
| See „etwa ein Drittel der Fläche“ | 1 458 Felder Wasser, 35 % der Fläche |
| längster Weg zu Fuß „höchstens 80 Schritte“ | 79 im Grundriss (ganz links am Riff, auf Höhe der Insel); in der gebauten Welt in den Seeds 1–20 und 209, 660, 745, 851 höchstens 80 |
| Bett „8 bis 10 Schritte hinter dem Gang, höchstens 20, gerade hinter dem Gang“ | von der Mündung 9 Schritte; vom Ende des Gangs 16 bis 19, wo die Welt gleich hinter dem Gang beginnt (unten) |
| alles erreichbar, keine Sackgasse | ja: jedes begehbare Feld hat mindestens zwei begehbare Nachbarn, auch die Enden der Stege |
| Insel zu Fuß | nur über die Brücke |

### Lage in den Fällen aus W0 (`Region.rescues`)

In W0 fand die Wasserwelt in 209, 745 und 851 weder gerade hinter noch neben ihrem Gang eine Lage fern der früheren Welten und der Grotte: Gerade dahinter führte ihr Steg durch die Wüste (209) oder die Eis-Welt (745, 851), daneben lag die Grotte (wie sie ohne die Wasserwelt liegt). In 660 lag die Wasserwelt gerade hinter ihrem Gang, und der Grotte blieb zwischen ihr und der Eis-Welt kein Platz: Ihr Gang hatte keinen Boden. Weiter suchen half nicht (gemessen: bis 520 Felder Steg und 170 quer, je Seed bis 113 s, keine Lage), ebenso wenig ein schmaler Steg gerade dahinter (die Felder der Wüste und der Eis-Welt liegen auf der Mitte des Stegs).

Gebaut (`Region.rescues`, nur die Wasserwelt; `rescueOf` in `mitwachsen-behind.ts`, `fitsAfter` in `mitwachsen-world.ts`): Findet sie fern der Grotte keine Lage und berührte sie gerade dahinter eine frühere Welt oder ließe sie dort der Grotte keinen Platz, rückt sie trotzdem neben ihren Gang, fern nur der früheren Welten (ihr Steg darf schmal sein), in die kürzeste Lage, in der die Grotte noch Platz hat (gefragt mit der Suche der Grotte selbst). Dann gilt sie nicht als „fern der Grotte“ (`Aside.clear` fehlt): Die Grotte meidet ihr Land und rückt. Wich sie nur der Grotte nicht aus (660), rückt sie mindestens um ihre eigene Breite samt Abstand (50 Felder), sonst fragte die Suche die Grotte für jede Lage gleich daneben (je bis 2 s). Für alle anderen Welten und Seeds ändert sich nichts.

**Was die Rettung kostet (Review von W1):** Zuerst baute sich die Welt in den geretteten Seeds 10- bis 15-mal langsamer (gemessen im Container, ganze Welt des Kindes samt Paket der Wasserwelt, ohne → mit Schalter: 209: 704 → 8 593 ms, 745: 653 → 11 953 ms, 851: 1 028 → 11 686 ms, 660: 668 → 1 822 ms); auf Jonas' Tablet wäre das ein Start von weit über 10 s. Die Zeit ging nicht in die Fragen an die Grotte (`fits`: je Seed nur ein- oder zweimal gefragt, je 0,2 bis 0,3 s, darum kein Gedächtnis dafür), sondern in die Suche davor: Sie prüft fern der Grotte bis 400 Felder Steg und 60 quer, rund 48 000 Lagen, und findet in diesen Seeds keine. Jede Lage rechnete den Steg (`turnOf`) und den Rand der Hülle neu, obwohl das meiste davon nicht von der Lage abhängt. Jetzt merkt sich die Suche, was für jede Lage gleich ist (in `mitwachsen-aside-search.ts`; `clearOf`: welche Felder ohne die Hülle frei sind, wie weit der Weg geradeaus frei ist, welche Reihen je Spalte nicht passen; `gridOf`: den Platz als Tabelle im Raster des Gangs); die Antwort jeder Lage bleibt dieselbe (alle 900 Seeds: Lagen von Wolken-, Lava-, Wald-, Wüsten- und Wasserwelt mit Schalter Feld für Feld gleich, Abdrücke gleich). Gemessen danach (dieselbe Messung, ohne → mit Schalter): 209: 763 → 1 510 ms, 745: 704 → 998 ms, 851: 1 094 → 1 305 ms, 660: 758 → 1 380 ms; Seeds 1, 2 und 16 wie ohne Schalter (791 bis 835 ms). Der Rest ist die Frage an die Grotte und ihr längerer Weg beim Bau. Der Weg-Test über 900 Seeds rechnet so auch nicht mehr je Seed bis 12 s.

| Seed | W0 | W1 | Grotte, Weg vom Gang (Schritte) |
| --- | --- | --- | --- |
| 209 | gerade dahinter, Steg durch die Wüste | 67 quer neben dem Gang | rückt, 67 → 127 |
| 745 | gerade dahinter, Steg durch die Eis-Welt | 53 quer, schmaler Steg | rückt, 44 → 110 |
| 851 | gerade dahinter, Steg durch die Eis-Welt | 56 quer | rückt, 44 → 53 |
| 660 | gerade dahinter, Grotte ohne Weg | 50 quer | rückt, 124 → 180 |

### Bett näher an die Mündung? (Review von W1)

Entschieden ist „8 bis 10 Schritte hinter dem Gang“; gemessen sind gerade hinter dem Gang 16 bis 19. Der Review schlug vor, das Bett 4 bis 6 Reihen näher an die Mündung zu rücken und den Kreis der Wiese über Riff und Sandweg reichen zu lassen wie in der Wüste. Der Test des Zuhauses prüft darum jetzt nicht mehr den ganzen Kreis, sondern was fest steht oder wo man aufwacht, in jeder Lage des Gangs (vier Richtungen, auch gespiegelt: Das Zuhause liegt im Raster der Karte): Bett, Tröge, Plätze zum Aufwachen und der Platz des Pfahlhauses (W4) auf dem Land, nie in der Mündung. Gemessen im Grundriss (Schritte von der letzten Reihe des Sandwegs bis neben das Bett, schlechteste Lage):

| Bett | von der Mündung | weitestes Feld (schlechteste Seite des Betts) |
| --- | --- | --- |
| (3, −63), gebaut | 10 | 80 |
| (3, −64) | 9 | 81 |
| (2, −64) | 8 | 82 |
| (1, −64) | 7 | 83 |
| (0, −65) | 5 | (die Rückwand des Pfahlhauses stünde in einer Lage in der Mündung) |
| (3, −67), Vorschlag | – | Tröge lägen in manchen Lagen im Riff (die Fläche ist an der Mündung 15 Felder breit) |

**Was blockiert:** die Grenze von 80 Schritten. Der Grundriss ist so geschnitten, dass das weiteste Feld genau 80 Schritte vom Bett liegt (in der Nordostecke und am Buchtsteg); jede Reihe näher an die Mündung macht den Weg dorthin länger. Halten ließe sie sich nur, wenn die Ecken weiter abgeschnitten werden (`corner` k 42 statt 43): Das kostet 34 bis 38 Felder Land (2 675 bis 2 679 statt 2 713, unter der Grenze von 2 700 im Test) und legt Klippe in den Kreis des Wasserfalls (W6 braucht dort Land und Wasser). Gewinn wären 1 bis 3 Schritte. Dazu kommt, dass schon der Sandweg vom Ende des Gangs bis zur Mündung 6 bis 9 Schritte lang ist (der Boden beginnt 5 Reihen hinter dem Rand des Raums, `aside` 5): 8 bis 10 Schritte hießen das Bett 1 bis 3 Schritte hinter der Mündung, wo Tröge und Pfahlhaus in keiner Lage Platz haben. **Darum bleibt das Bett, wo es ist** (Grenze 20 wie in der Wüste, dort 17 bis 20, vom Vater angenommen); ein kürzerer Weg ginge nur mit einem anderen Grundriss (breiterer Süden), das wäre eine Entscheidung für den Vater. Der Grundriss-Test prüft die 80 Schritte jetzt von allen vier Seiten des Betts.

### Weg vom Gang zum Bett (Seeds 1–900)

Gezählt zu Fuß vom Ende des Gangs bis neben das Bett, in der Wasserwelt samt Sandweg (`kesselBuild`, im Test geprüft: derselbe Weg wie in der ganzen Welt).

| Lage | Seeds | Schritte vom Ende des Gangs ins Bett |
| --- | --- | --- |
| gerade hinter dem Gang, Platz gleich dort | 162 | 16 bis 19, im Median 17 (Grenze 20 gehalten; das Ziel 8 bis 10 geht nicht: Der Boden beginnt 5 Reihen hinter dem Rand des Raums, `aside` 5, und der Kreis des Zuhauses braucht Platz) |
| gerade hinter dem Gang, weiter draußen (daneben kein Platz) | 20 | 40 bis 158: 3: 67, 48: 158, 125: 58, 227: 74, 402: 86, 408: 158, 414: 69, 500: 76, 526: 80, 539: 61, 566: 61, 577: 62, 579: 82, 580: 82, 628: 70, 633: 63, 705: 57, 788: 40, 831: 71, 837: 46. In 9 davon (48, 125, 408, 539, 566, 628, 705, 788, 837) liegt sie, wo ohne sie die Grotte läge, und die Grotte rückt. Im Test als gemessene Liste (`LONG_STRAIGHT`), wie die 13 Seeds der Wüste (dort vom Vater angenommen: „so lassen“) |
| neben dem Gang | 718 | 16 bis 244, im Median 53 (Viertel 41 und 64): der Sandweg bis zur Mündung plus 4 bis 10 |
| alle | 900 | im Median 49; höchstens 20 in 168, über 80 in 79 |

Der Sandweg (Reihen vom Ende des Gangs bis zur Mündung, wie `stegOf` ihn legt) ist im Median 42 Reihen lang, länger als 20 in 700, länger als 40 in 471. Schmal ist er in 56 Seeds. Kein Land berührt eine frühere Welt (`Aside.touches` in 0 von 900). Seed 16, 339, 588 und 861 liegen gerade dahinter mit 16 Schritten; 1 neben dem Gang mit 106, 2 mit 33, 7 mit 68, 42 mit 70.

**Der längere Steg** (W0: im Median 8 Felder länger als ohne freie Fläche) bleibt: Er kommt vom größeren Raum (48 × 74 statt 41 × 47), der neben dem Gang seltener Platz findet; kürzer würde er nur mit einem anderen Raum, also mit einer anderen Lage aller späteren Welten. Wo der Weg lang ist, fährt das Muschelboot (W10b).

### Grotten-Liste nach W1 (Seeds 1–900, mit und ohne freie Fläche)

Neu gemessen am 26.12.2026 mit dem Grundriss und `Region.rescues` (`node scripts/measure-wasser-platz.ts`, seit W1 samt dem Paket der Wasserwelt; im Raum ohne Fläche rückt der Grundriss um `liftOf`), je Seed die ganze Welt des Kindes ohne und mit `?entwickler=wasser`:

| Was | mit freier Fläche (48 × 74, gebaut) | ohne freie Fläche (41 × 47) |
| --- | --- | --- |
| Betten anderer Gegenden als der Grotte | 0 von 900 | gleich |
| Grotte (Höhlenbett, Felder quer plus längs) | 15 von 900: 48, 125, 209, 408, 539, 566, 628, 660, 705, 745, 786, 788, 837, 851, 874; im Median um 60 Felder; am weitesten 786 (277), 874 (275), 660 (192), 745 (132) | 15 von 900: 48, 125, 209, 408, 539, 566, 628, 660, 705, 745, 786, 788, 837, 851, 874; im Median um 60 Felder; am weitesten 786 (277), 874 (275), 660 (266), 209 (169) |
| Weg vom Gang bis neben das Höhlenbett (Schritte, ohne → mit Schalter) | 48: 48 → 55, 125: 37 → 52, 209: 67 → 127, 408: 36 → 54, 539: 37 → 71, 566: 47 → 53, 628: 45 → 54, 660: 124 → 180, 705: 37 → 78, 745: 44 → 110, 786: 113 → 182, 788: 49 → 53, 837: 44 → 56, 851: 44 → 53, 874: 115 → 182 | 48: 48 → 55, 125: 37 → 52, 209: 67 → 236, 408: 36 → 54, 539: 37 → 71, 566: 47 → 53, 628: 45 → 54, 660: 124 → 194, 705: 37 → 78, 745: 44 → 108, 786: 113 → 182, 788: 49 → 53, 837: 44 → 56, 851: 44 → 53, 874: 115 → 182 |
| Felder um die Mitte der Lichtung (± 70), Zahl der Felder | 29 von 900: 48 (67), 74 (7), 123 (7), 125 (54), 221 (7), 322 (7), 350 (7), 408 (61), 422 (18), 437 (6), 487 (7), 539 (64), 566 (74), 616 (7), 628 (72), 647 (6), 650 (6), 660 (1), 695 (7), 705 (53), 706 (7), 745 (35), 746 (7), 788 (84), 810 (6), 837 (60), 851 (46), 877 (18), 897 (6) | 29 von 900: 48 (67), 51 (6), 74 (7), 123 (7), 125 (54), 221 (7), 322 (7), 350 (7), 408 (61), 422 (18), 437 (6), 487 (7), 539 (64), 566 (74), 616 (7), 628 (72), 647 (6), 650 (6), 660 (1), 695 (7), 705 (53), 706 (7), 745 (35), 746 (7), 788 (84), 810 (6), 837 (60), 851 (46), 877 (18) |
| Irgendetwas davon anders | 32 von 900 | gleich |
| **Fälle ohne Platz** (`Aside.touches` oder Felder früherer Welten im Land, jedes zweite gezählt) | 0 von 900 | gleich |
| Lage | gerade hinter dem Gang in 182, daneben in 718 | gerade hinter dem Gang in 181, daneben in 719 |
| Steg vom Ende des Gangs bis zum Südrand des Riffs (Felder) | im Median 39 Felder, länger als 20 in 678, länger als 40 in 418, höchstens 231 | im Median 31 Felder, länger als 20 in 617, länger als 40 in 262, höchstens 232 |

**Was sich gegen W0 ändert:**

- **Kein Fall ohne Platz mehr** (W0: 209, 745, 851), in beiden Varianten. Dafür rückt dort die Grotte: jetzt 15 statt 12 Seeds, keine andere Welt rückt.
- **Die Grotte ist überall zu Fuß erreichbar**, auch in 660 mit freier Fläche (W0: kein Weg; jetzt 192 Felder gerückt, 180 Schritte vom Gang; ohne Fläche 266 Felder, 194 Schritte).
- **Felder um die Mitte der Lichtung:** 29 statt 14 Seeds. Neu sind nur Felder der Wasserwelt selbst: Seit W1 baut ihr Paket den Sandweg mit Riff hinter dem Muscheltor (6 bis 7 Felder, wo vorher die Klippe stand) und in 745 und 851 die gerückte Grotte. „Irgendetwas anders“ darum 32 statt 16 von 900.
- **Steg** unverändert: im Median 39 Felder mit, 31 ohne freie Fläche.
- In den 12 Seeds aus W0 rückt die Grotte wie in W0 (die Wasserwelt liegt dort gerade dahinter wie vorher).

**Zur Entscheidung des Vaters: längere Wege zur Grotte (neu durch die Rettung).** Mit dem Schalter rückt die Grotte, die Jonas kennt, in 15 Seeds. In 3 davon kommt das erst durch die Rettung (209, 745, 660; in 851 nur 44 → 53), und dort wird der Weg vom Gang zum Höhlenbett etwa doppelt so lang oder erreicht 180 Schritte: **209: 67 → 127**, **745: 44 → 110**, **660: 124 → 180**. Schon aus W0 (die Wasserwelt liegt dort gerade dahinter) sind 705: 37 → 78, 786: 113 → 182 und 874: 115 → 182. Die Regel heißt „keine langen Wege“; das ist ein neuer Preis für eine Welt, die Jonas schon kennt. Möglich sind:

1. **So lassen** (gebaut): Die Wasserwelt hat in allen 900 Seeds Platz, die Grotte rückt in 15 Seeds, in den sechs oben wird ihr Weg lang.
2. **Raum ohne freie Fläche** (`Region.room` 41 × 47): dieselben 15 Seeds, 209 wird schlechter (236 Schritte), 660 wird 194, 745 108.
3. **Die Wasserwelt weicht der Grotte** statt umgekehrt: In 209, 745 und 851 gibt es dann keine Lage (W0: bis 520 Felder Steg und 170 quer gesucht); dort stünde hinter dem Muscheltor eine Klippe, die Wasserwelt fehlte in diesen Seeds (wie ohne Paket). In 660 läge sie gerade dahinter, und die Grotte hätte ohne die freie Fläche wieder einen Weg (194 Schritte), mit ihr keinen.

Ob Jonas' Welt zu diesen Seeds gehört, zeigt ihr Welt-Code im Menü (vor W12 prüfen).

**Zur Entscheidung des Vaters (freie Fläche):** Die Fläche kostet keine zusätzliche Verschiebung (dieselben 15 Seeds in beiden Varianten) und seit W1 keinen Seed ohne Weg zur Grotte; der Preis bleibt der im Median 8 Felder längere Steg. Mit Fläche ist der Weg zur Grotte in 209 kürzer (127 statt 236 Schritte), in 660 auch (180 statt 194), in 745 etwas länger (110 statt 108).

### Paketzeile

- **Welt-Paket Wasser** (`welt-wasser` samt `welt-wasser-3d`): gemessen 8,6 KB (8 774 Bytes; W0: 2,2 KB), über der Grenze 2,5 KB, darum nach der Regel gemessen + 10 % = 9,5 KB (`scripts/verify-bundles.ts`).
- **Kern** 300,4 KB von 316,9 KB (5,2 % Luft): nicht angehoben.
- **Vorab gespeichert** ohne Three.js 1 633,3 KiB von 1 677,1 KiB (gemessen auf main mit #255 X1e): nur noch 2,6 % Luft, darum nach der Regel auf gemessen + 10 % = 1 796,6 KiB (`scripts/verify-pwa.ts`).
- **ESLint:** keine Grenze angehoben (`mitwachsen.ts`, `mitwachsen-world.ts` und `mitwachsen-behind.ts` bleiben darunter).

### Tests

- `worlds/wasser/mitwachsen-wasser-plan.test.ts` (Grundriss einmal, schnell: Platz, Größe, See ein Drittel, alles erreichbar ohne Sackgasse, höchstens 80 Schritte, Bett nah an der Mündung, eben, See an einem Stück bis an die Klippe, Insel nur über die Brücke, Stege zwei Felder breit mit Halten an den Enden, Halte 8 Felder auseinander, Zuhause in jeder Lage des Gangs samt Platz für das Pfahlhaus, 80 Schritte von jeder Seite des Betts, Orte, freie Fläche, die andere Variante).
- `worlds/wasser/mitwachsen-wasser.test.ts` (gebaute Welt, Seeds 1–20 im tiefen Lauf und 209, 745, 851, 660: Grundriss steht so, Wasser und Leuchtturm nie begehbar, alles erreichbar samt Insel, höchstens 80 Schritte, Zuhause, Sandweg mit Riff, Wohnplätze auch auf der Insel; Bretter quer zur Laufrichtung in Seed 1 und 16 (gedreht); Paket, Entwickler-Schalter, Platzhalter in 2D und 3D gleich, Farben der Karte).
- `worlds/wasser/mitwachsen-wasser-weg.test.ts` (Weg vom Gang zum Bett samt den 20 gemessenen Ausnahmen und kein Land einer früheren Welt; tief über alle Seeds 1–900).
- `mitwachsen-wasser-live.test.ts` (Abdrücke auch mit dem Paket der Wasserwelt; mit Schalter samt Paket: frühere Welten wie ohne sie, freie Fläche wie ohne Pakete; die Fälle aus W0 sind gewöhnliche `it`: kein Land einer früheren Welt, Grotte zu Fuß erreichbar; seit dem Review auch dort die früheren Welten wie ohne sie, und 660 allein, nach und vor 209 in frisch geladenen Modulen derselbe Abdruck).
- `mitwachsen-dev.test.ts` (`?entwickler=wasser` weckt am Pfahlhaus), Browser-Test „Spiel: Welt wasser wird gezeichnet, ohne Fehler“ (2D und 3D: Bett, Riff, Stege, Brücke, Leuchtturm; gegen See, Leuchtturm und Riff bleibt die Figur stehen; gespeichert wird nichts).

### Selbst entschieden (nächst am Konzept)

- **Land 2 713 statt 3 000 bis 3 500:** Die 80 Schritte sind eine Regel des Issues, das Land eine Schätzung des Konzepts („etwa“); mit einem See von einem Drittel geht beides nicht zugleich. Gewählt: 80 Schritte gehalten, der See ein Drittel, das Land so groß, wie es dann geht.
- **Der See reicht im Norden an die Klippe:** Land hinter dem See läge über 80 Schritte vom Bett. Der Weg hinter dem Wasserfall (W6) bekommt seinen Platz in der Nordostbucht am Ende des Ostufers.
- **Brücke gerade:** Das Konzept zeigt sie geschwungen; im Raster ist eine gerade Brücke zwei Felder breit überall begehbar. Den Schwung kann das Aussehen (W2/W4) zeigen.
- **Leuchtturm als Sockel schon in W1:** Er steht im Grundriss (fest), damit die Tests von Anfang an mit ihm rechnen; der Leuchtturm selbst kommt mit W6.
- **Gemeinsamer Weg vom Gang und gemeinsame Erreichbarkeit** (Review von W1): Den Weg vom Ende des Gangs samt Wand legen Wald, Wüste und Wasserwelt mit `arrivalOf` (`mitwachsen-arrival.ts`, nur Boden und Wand sind ihre eigenen), was man vom Bett aus erreicht, rechnen Wald, Wüste, Lava-, Wolken- und Wasserwelt mit `reachOf` (`mitwachsen-reach.ts`; Lava- und Wolkenwelt sagen, worauf man nicht steht). Die Kopien in den Paketen sind weg; die Tests von Wald, Wüste, Lava- und Wolkenwelt samt Abdrücken zeigen, dass sich nichts ändert. Das Gerüst von `buildWasser` (Grundriss legen, Weg, Zuhause, Unerreichbares zu Rand, Wohnplätze) bleibt je Welt: Es unterscheidet sich in jeder Welt in mehr als Boden und Wand (Gondel, Rutsche, Bahn, Sandberge, Tiere).

### Offen

- **Der Vater** entscheidet weiter über die freie Fläche (gebaut: mit ihr). Seit W1 sind die Gründe dagegen aus W0 gelöst (Seed 660), der Preis ist der längere Steg; ohne sie: `Region.room` auf 41 × 47, der Grundriss rückt von selbst.
- **20 Seeds gerade hinter dem Gang mit mehr als 20 Schritten** (Liste oben): dem Vater vorgelegt, wie bei der Wüste („so lassen“ oder anders lösen).
- **Ziel 8 bis 10 Schritte** vom Gang ins Bett: gemessen 16 bis 19 (Grenze 20 gehalten); näher geht nur mit einem anderen Grundriss (oben „Bett näher an die Mündung?“).
- **Längere Wege zur Grotte** in 209, 745 und 660 durch die Rettung (oben, „Zur Entscheidung des Vaters“).
- Aus W0 weiter offen: Welt-Code von Jonas' Welt prüfen, Bildrate auf Jonas' Tablet.

## W2: Riff als Rand (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=wasser`: Ringsum steht statt des Platzhalters ein Riff aus hellen, runden Felsen mit nassem, dunklem Fuß und weißem Schaum, im Norden hinter dem See als hohe Klippe (Konzept „Der Rand“). Muster war Aufgabe 2b der Wüste (Sandberge), mit ihrer Lehre: Aussehen in 2D und 3D und Kontrast in einer Lieferung.

### Gebaut

- **Felder bleiben, wie der Grundriss sie legt** (`riff`, fest, Gegend `border`, Höhe des Bodens). Die Höhe im Bild steht beim Bau in `Cell.note` (Zehntel eines Blocks über dem Boden; `riffHeights` in `worlds/wasser/mitwachsen-wasser-riff.ts`, Maße `WASSER.riff`), so zeichnen 2D und 3D dieselben Felsen.
- **Höhe:** Die innerste Reihe liegt mindestens 2 über jedem begehbaren Nachbarn (Regel am Rand wie bei den Sandbergen, `needAt`), die zweite Reihe auf halbem Weg zum Kamm, dahinter der Kamm (`crestAt`): im Süden und bis zur Mitte der Fläche 2,6, nach Norden weich bis zur hohen Klippe 5,4 hinter dem See. Je Feld bis 0,35 höher: runde Felsen statt einer Mauer. Anders als die Dünen ohne Glätten über die Nachbarn (Felsen dürfen Stufen haben).
- **Vorn zur Kamera:** Liegt ein Fels bis 6 Reihen vor einem Feld der Wasserwelt, auf dem man steht (in seiner Spalte nach Norden), steigt er nur so steil wie die Sichtlinie in 2D (2 + 1,1 je Reihe) und ist über der untersten Lage durchscheinend wie Laub (`see`; `crowns` in 2D und 3D, auch vor Tieren und den späteren Booten). Die unterste Lage (höchstens `foot` = 2 hoch, was sie darüber trüge, trägt die zweite), der nasse Fuß und der Schaum bleiben fest: Sie decken die Figur nie, und die Linie des Riffs bleibt in 3D wie in 2D geschlossen (Review W2: sonst las sich vorn unter der Figur eine Lücke wie ein Weg hinaus). Hinten bleibt das Riff fest. Die Regel am Rand (innerste Reihe `foot` über jedem Nachbarn, auf dem man steht) und das Zählen der Reihen davor teilen Riff und Sandberge der Wüste in `src/scripts/games/mitwachsen-wall.ts` (nur für Welt-Pakete, Regel `wall-is-for-packs`); ob man auf einem Feld steht, sagt `standable` aus `mitwachsen-reach.ts`.
- **Bild** (`riffBoxes` in `worlds/wasser/mitwachsen-wasser-riff-look.ts`): je Feld ein Fels aus Lagen, die nach oben schmaler werden (`RIFF_MASS`): am Rand vier (Sockel, zwei Lagen, Kuppe), tief im Riff drei; die oberen Lagen je Feld etwas versetzt. Hell und warmgrau wie die Skizze (`WASSER_COLORS.riff` #bdb6a8/#d6d0c2, `riffZwei` je Feld abwechselnd, die Kuppe am hellsten `riffKuppe` #e4dfd3). Ohne helle Oberkante und in 3D ohne Schattenwurf (`plain`, wie die Sandberge), vorn durchscheinend auch ohne Schattenwurf (`noShadow`).
- **Nasser Fuß mit Schaum:** an jeder Seite zu einem Feld der Wasserwelt, auf dem man steht, und zum Wasser des Sees ein nasser, dunkler Fuß (`riffNass` #2a3437/#253033, 0,26 hoch, 0,16 ins Feld; der Fels tritt dort 0,05 zurück), darauf zwei bis drei weiße Schaumflocken (`schaum` #f4fbfb), je Feld anders lang, tief und hoch, auf jeder zweiten ein Bläschen. Tief im Riff nur Fels. An der Klippe im Norden liegt der Fuß gleich über dem Wasser (Wasser im Bild bei 0,8, der Fuß ab 1).
- **Antwort beim Dagegenlaufen:** Rand-Art `riff` (`PACK_EDGES` in `mitwachsen-edge.ts`): der weiche Ton wie an jedem Rand und ein paar weiße Schaumflocken (`puffs`, dieselben Flocken wie am Wolkenwulst), bei reduzierter Bewegung nur der Ton. Höchstens alle 1,5 s, kein neuer Ton.
- **Kein Weg hinaus, nichts Fremdes sichtbar:** `wasser` steht in `WALLED` (`mitwachsen-fog.ts`).
- **Karte:** das Riff im Ton seines nassen Fußes (`WASSER_MAP.riff` #253033; klein wäre der helle Fels vom Sand kaum zu unterscheiden).
- **Messung:** `scripts/measure-wasser.ts` kann mit `SPOT=rand` vor der Klippe im Norden messen, `PROBES=` (leer) nur ohne Probe.

### Gemessen

| Prüfung | gemessen |
| --- | --- |
| Kontrast des nassen Fußes, wie 2D zeichnet (Test, gegen jeden Ton von Sand, Gras und Weg mit 5 % Weiß) | oben 3,47 gegen den dunklen Ton des Wegs #b48d58 und 3,48 gegen das dunkle Gras #58a73a (das Kleinste), gegen Sand 5,5 bis 7,5, Seiten 4,95 bis 10,7; die hellen Felsen allein unter 3 : 1 (auch das prüft der Test) |
| Kontrast des nassen Fußes, wie 3D zeichnet (Test, `litColor`, oben und jede Seite, gegen die beleuchteten Böden) | mindestens 3 : 1 |
| Kontrast im Bild (Pixel, Seed 1, vor der Klippe im Norden, gegen den Sand davor) | 2D: Fuß #1e2527 bis #262c2e 7,9 bis 8,5, Fels #a09b8d 1,5; 3D: Fuß #151e20 8,5 bis 10,1, Fels #787c73 2,1 bis 2,6 |
| Felsen je Welt (Seeds 1, 2, 16) | über 800; innerste Reihe über 200, über 40 mindestens 5 hoch (Klippe); über 150 Felsen mit einer Seite zum Land, über 5 zum See |
| Quader je Fels | tief im Riff 3, am Rand 4 Lagen plus je offener Seite der Fuß und 2 bis 6 Schaumflocken |

**Bildrate** mit `node scripts/measure-wasser.ts` (`PROBES=`, `SPOT=bett` und `SPOT=rand`), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe; vorher der Bau von W5 (Platzhalter), nachher dieser:

| Ansicht und Ort | vorher | nachher |
| --- | --- | --- |
| 3D am Bett, Bilder je s (`render`) | 35,3–35,4 (0,38–0,40 ms) | 37,0 (0,38 ms) |
| 3D vor der Klippe im Norden | 24,4–24,5 (0,40–0,41 ms) | 24,7 (0,36–0,38 ms) |
| 2D am Bett, ms je Bild in `draw` | 1,41 | 1,47–1,49 (59,8 Bilder je s) |
| 2D vor der Klippe im Norden | 1,01 | 1,13–1,16 (59,9 Bilder je s) |

Ein erster Stand mit hellen Oberkanten und Schattenwurf kam am Bett auf 31,2 und vor der Klippe auf 19,6 Bilder je s. Ohne Schattenwurf der Felsen (`plain`) waren es vor der Klippe wieder 24,7; am Bett fehlten noch 4 Bilder je s: Die Felsen vorn am Südrand sind durchscheinend (`see`), und durchscheinende Teile werfen sonst echten Schatten. Mit `noShadow` dort 37,0.

**Seed-Verschiebung: keine.** Erzeugung und Felder sind unberührt (nur `note` des Riffs, das Bild, die Karte und `WALLED` der Wasserwelt); ohne Schalter derselbe Abdruck.

### Paketzeile

Welt-Paket Wasser 29,3 KB (30 030 Bytes; vorher 25,9 KB), über der Grenze 28,6 KB aus W5, nach der Regel gemessen + 10 % = 32,3 KB (`scripts/verify-bundles.ts`). Vorab gespeichert ohne Three.js 1 656,5 von 1 796,6 KiB: nicht angehoben.

### Selbst entschieden (nächst am Issue)

1. **Den Kontrast trägt der nasse Fuß, nicht der Fels.** Helle Felsen haben gegen den hellen Sand höchstens 1,6 : 1; 3 : 1 geht nur mit einem dunklen Rand, wie bei den Sandbergen. Ein nasser, dunkler Fuß gehört zu einem Riff, und der Schaum darauf hebt sich weiß von ihm ab. Er liegt an jeder Seite zu Land und zum See, auch an Gras und am Sandweg vom Gang.
2. **Schaum am Fuß auch zum Land.** Das Konzept sagt „Schaum am Fuß“ ohne Einschränkung; an Land liegen die Flocken auf dem nassen Fuß, so ist der Rand ringsum gleich.
3. **Lagen statt Schrägen.** Rund heißt hier: Lagen, die nach oben schmaler werden, wie die Felsen in den Skizzen des Konzepts; keine glatten Flächen wie die Dünen (Felsen dürfen Kanten haben, und Quader kosten weniger Füllrate).
4. **Antwort mit Schaumflocken, ohne neuen Ton.** Das Konzept nennt für den Rand keinen Ton und will wenige Töne; der weiche Rand-Ton bleibt, dazu die weißen Flocken, die es schon am Wolkenwulst gibt.
5. **Höhe nach dem Abstand statt einer Breitensuche.** Felsen brauchen keinen glatten Hang; die Höhe hängt nur von den drei nächsten Reihen und der Lage im Grundriss ab.
6. **Die freie Fläche für unter Wasser bleibt** (Variante „mit“ aus W0); die Klippe und ihre Höhe hängen nur am Grundriss und gelten so auch im Raum ohne Fläche.

### Offen

- Mit Jonas ansehen, ob er das Riff auf den ersten Blick als Rand erkennt.
- Der Wasserfall an der Klippe kam mit W6; der Schaum am Ufer des Sees kam mit W3.
- Bildrate auf Jonas' Gerät (W12).

### Tests

`worlds/wasser/mitwachsen-wasser-riff.test.ts` (Seeds 1, 2, 16: Höhe in `note`, Regel am Rand, hohe Klippe im Norden, Kamm; vorn niedrig, über der untersten Lage durchscheinend, unterste Lage, Fuß und Schaum fest und höchstens `foot` hoch, ohne Schattenwurf, hinten fest, alles im eigenen Feld, so hoch wie `note`; nasser Fuß mit Schaum an jeder Seite zu Land und See, tief im Riff nur Fels; 2D und 3D dieselben Quader, nie rot, nie golden, `crowns`; helle, warme Felsen, Lagen nach oben schmaler, ohne Oberkante; Kontrast 3 : 1 des Fußes gegen Sand, Gras und Weg in 2D und 3D, die hellen Felsen allein nicht; Böden am Riff sind nur Sand, Gras und Weg; Karte; `WALLED`, nichts Fremdes aufgedeckt; Antwort `riff`, im Spiel höchstens alle 1,5 s), `mitwachsen-fog.test.ts` (`WALLED`), `worlds/wasser/mitwachsen-wasser.test.ts` (Platzhalter ohne Riff, Karte). Gemeinsame Rechnung für Kontrast und Zeichnen in 2D (auch im Test der Sandberge): `src/scripts/games/test-contrast.ts`.

## W3: Wasserbild (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe, und das Wasser draußen (Lichtung, Grotte, Eis-Welt) sieht aus wie vorher: Nur Wasser mit der Welt `wasser` bekommt das neue Bild. Zu sehen mit `?entwickler=wasser`. Konzept „Technik“, Wasserbild: „In 3D bekommt das Wasser ein langsames Schimmern über einen Zeitwert, ohne Spiegelung, ohne Textur und ohne zweiten Durchgang. Am Ufer kommt ein heller Schaumstreifen dazu. In 2D wechseln 2 bis 3 Glanzbilder nur etwa alle halbe Sekunde.“ Die Probe aus W0 war gut (Glanz und Schaum kosteten 0,2 Bilder je s), darum gebaut wie geplant.

### Gebaut

- **Rein im Paket** (`worlds/wasser/mitwachsen-wasser-bild.ts`): was 2D und 3D je Wasserfeld zeigen, als flache Flecken im Feld (`WaterMark`: Lage und Größe als Anteil des Felds, Farbe). Zwei kleine Haken im Kern: `View2D.waves` (2D fragt je Bild und Wasserfeld die Welt des Felds; liefert sie Flecken, zeichnet 2D sie statt des wandernden Glitzerns) und `View3D.shimmer` (liefert sie für ein Wasserfeld eine Liste, liegt sein Wasser im Material mit Schimmern, die Flecken fest im Stück).
- **Glanz in 2D:** nur, wo dieselben drei Wellen wie das Schimmern in 3D das Wasser hell machen (`brightAt` in der Feldmitte über `GLANZ_HELL` = 1,4, wo in 3D das helle Band beginnt; die Zeit hält jedes Feld für seinen Schritt fest, `heldAt`). So glänzt der See in wenigen weichen Gruppen, die langsam wandern wie die hellen Flecken in 3D, auf Seed 1 im Mittel ein Feld von 11 (höchstens 9 %, im Test höchstens 12 %). Dort je Feld drei Glanzbilder, eines davon ohne Glanz (`darkFrame`, fest aus der Lage); in den anderen ein kurzer weißer Strich mit hellerem Kern, je Bild an einer anderen Stelle. Jedes Feld wechselt in seinem eigenen Takt zwischen 0,44 und 0,6 s mit eigener Phase (`stageAt`): nie alle Felder zugleich (im Test nie mehr als 5 % im selben Augenblick), nichts im Gleichschritt.
- **Schaum am Ufer in 2D:** an jeder Seite eines Wasserfelds, deren Nachbar kein Wasser ist (Strand, Wiese, Steg, Brücke, Riff, Möwenfelsen), ein heller Streifen im Weiß des Riffs (`WASSER_COLORS.schaum`, halb durchsichtig), der in vier Stufen von 0,8 s ein Stück aufläuft (0,10 → 0,14 → 0,18 Feld) und sich zurückzieht; ein Takt für alle Ufer, die Phase wandert mit der Lage (0,15 Stufen je Schritt in x + y, `foamAt`), so läuft er als eine ruhige Welle das Ufer entlang, Nachbarn an derselben Seite höchstens eine Stufe auseinander; beim Auflaufen davor ein, zwei Bläschen. An der Südseite deckt in 2D das Land davor ein Stück des Wassers (es steht 0,2 Ebenen höher, `FRONT_HIDE` = 0,18 Feld); dort reicht der Streifen darum vom Rand so weit ins Feld, dass er davor so breit zu sehen ist wie an den anderen Seiten.
- **Schimmern in 3D** (`shimmer` in `composeShader`, `src/scripts/games/mitwachsen-fine-3d.ts`): ein eigenes Material für das Wasser der Wasserwelt (`World3D.shine`, sonst wie das Wasser: Vertex-Farben, 0,8 durchsichtig), im Fragment-Shader nach den Vertex-Farben drei langsame Wellen über Ort und Zeit (`mwWave`, s); wo sie zusammenkommen, wird das Wasser etwas heller (weiche, wandernde Lichtflecken), in den Tälern einen Hauch dunkler. Keine Textur, keine Spiegelung, kein zweiter Durchgang, ein Zeichenaufruf mehr je Stück mit Wasser der Wasserwelt.
- **Schaum in 3D:** derselbe Streifen wie in 2D in Ruhe (0,12 Feld, an der Südseite wie in 2D bis an den Rand), als flache Vierecke 0,01 über dem Wasser im selben Stück; er atmet im Shader nur in seiner Deckkraft (0,78 bis 0,98, je Stelle versetzt), fast weiße Vertex-Farbe erkennt ihn.
- **Still:** bei reduzierter Bewegung und „Kamera bewegen: aus“ steht alles: in 2D das erste Glanzbild und der Schaum in Ruhe, in 3D steht die Zeit des Schimmerns (`mwWave` = 0), das Muster bleibt. Keine Töne (kein Dauerrauschen, Entscheidung vom 23.12.2026).
- **Farben:** nur Weiß (Glanz) und das Weiß des Riffs (Schaum); kein Gold, keine neue Farbe.

### Gemessen

**Bildrate** mit `node scripts/measure-wasser.ts` (`PROBES=`), am Bett (`SPOT=bett`), am Ende des langen Stegs wie in W8 (`SPOT=boot`, `STILL=1`, der See dort noch im Nebel) und neu über dem erkundeten See (`SPOT=see`: erst die ganze Wasserwelt erkundet, dann im Stand am Ende des langen Stegs, das Bild voll Wasser, Schaum an Steg und Ufer), 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, je zwei Läufe; vorher der Stand von W8 (derselbe Branch ohne W3), nachher dieser:

| Ansicht und Ort | vorher | nachher |
| --- | --- | --- |
| 3D am Bett, Bilder je s (ms in `render`) | 35,0 und 34,9 (0,39–0,41) | 35,0 und 35,0 (0,36–0,40) |
| 3D am Ende des Stegs (See im Nebel) | 36,7 und 36,7 (0,36) | 35,6 und 35,5 (0,35) |
| 3D über dem erkundeten See | 35,4 und 36,0 (0,38–0,40) | 35,0 und 35,2 (0,35) |
| 3D, Abstand der Bilder p50 / p95 | 33,3 / 33,4 ms | 33,3 / 33,4 ms |
| 2D am Bett, Bilder je s (ms je Bild in `draw`) | 59,8 und 59,8 (1,57–1,61) | 59,9 und 59,8 (1,50–1,52) |
| 2D am Ende des Stegs (See im Nebel) | 59,9 und 59,9 (0,93–0,94) | 59,9 und 59,8 (0,93–0,95) |
| 2D über dem erkundeten See | 59,9 und 59,9 (1,88–1,90) | 59,9 und 59,9 (1,92–1,93) |

Das Schimmern kostet in 3D über dem See gut 2 % der Bilder (0,6 Bilder je s), am Steg 3 %, am Bett nichts (dort ist kein Wasser im Bild); die Bilder hängen weiter am Takt von 33,3 ms der Software-Grafik, die Zeit in `render` bleibt gleich (die Arbeit liegt in der Grafik, ein Zeichenaufruf mehr je Stück und ein paar Rechnungen je Bildpunkt). In 2D bleibt es bei 60 Bildern je s, Glanz und Schaum kosten je Bild 0,03 ms. Das passt zur Probe aus W0 (Glanz und Schaum 0,2 Bilder je s in 3D, 0,5 in 2D). Auf Jonas' Tablet misst W12 (`?entwickler=wasser&messen=1`); bleibt es zu langsam, wird nach dem Konzept das tiefe Wasser undurchsichtig (nicht gebaut).

**Seed-Verschiebung: keine.** W3 ändert keine Felder; ohne Schalter derselbe Abdruck, auch „Gelände bleibt Block“ unverändert (das Wasser draußen geht weiter in sein Material wie vorher).

**Paketzeile:** 3D-Ansicht 108,8 KB von 113,1 KB (Konzept: „etwa 1 KB für das Schimmern“), Welt-Paket Wasser 76,8 KB von 81,4 KB; vorab gespeichert ohne Three.js 1 711,9 von 1 796,6 KiB. Keine Grenze angehoben (überall mehr als 3 % Luft).

**Bilder:** über dem See und am Bett, in 2D und 3D, je zwei Bilder gut 0,35 s auseinander (der Glanz wechselt, das Schimmern zieht) und bei reduzierter Bewegung (gleich), im Bilder-Branch des Pull Requests. Nach dem ersten Ansehen nachgebessert: Der Glanz war in 2D nur ein Punkt (jetzt ein kurzer Strich, 0,3 bis 0,44 Feld breit), und der Schaum an der Südseite lag in 2D und 3D ganz unter dem Land davor (jetzt reicht er vom Rand bis davor). Nach dem Review: Der Glanz lag auf zwei Dritteln aller Felder, der See glitzerte überall und sah anders aus als in 3D (jetzt nur, wo die Wellen von 3D hell sind); der Schaum wählte je Feld eigenen Takt und Phase und franste aus (jetzt eine Welle das Ufer entlang).

### Selbst entschieden (nächst am Konzept)

1. **Zwei Glanzbilder und ein leeres** statt drei mit Glanz: „2 bis 3 Glanzbilder“; mit einem Bild ohne Glanz je Feld blitzt der See ruhiger, und jedes Feld zeigt den Wechsel.
2. **Eigener Takt je Feld** (0,44 bis 0,6 s) für den Glanz statt eines gemeinsamen Takts von 0,5 s: Sonst wechselten alle Felder im selben Augenblick, das Bild ruckte im Takt („nichts im Takt“). Der Schaum dagegen hat einen Takt, versetzt nach der Lage: So wechselt auch er nie überall zugleich, bleibt aber an einem Ufer eine Linie.
3. **Schaum an jeder Seite ohne Wasser**, auch an Stegen, Brücke und Möwenfelsen, nicht nur am Strand: Das Konzept sagt „am Ufer“; an Planken und Fels sieht es ebenso nach Wasser aus, das anschlägt. Am Riff liegt er vor dem Schaum am nassen Fuß aus W2.
4. **Der Haken im Kern, das Bild im Paket:** Was je Feld gezeichnet wird, liegt im Paket der Wasserwelt; der Kern kennt nur Flecken auf dem Wasser und ein Material mit Schimmern (wie die Block-Lava ihr Material im Kern hat). Anderes Wasser bleibt in seinem Material, sein Bild unverändert.
5. **Die See-Probe aus W0 bleibt** bis W12: Mit ihr lässt sich auf Jonas' Tablet die obere Grenze messen (`&probe=glanz`); weg kommt sie, wenn dort gemessen ist.

### Offen

- Bildrate auf Jonas' Tablet über dem See (W12); wenn zu langsam: das tiefe Wasser undurchsichtig (Konzept).
- Mit Jonas ansehen, ob der Glanz in 2D ruhig genug ist.

### Tests

`worlds/wasser/mitwachsen-wasser-bild.test.ts` (neu: je Feld drei Glanzbilder, eins ohne Glanz, Strich und Kern im Feld, an anderer Stelle je Bild; Wechsel je Feld alle 0,44 bis 0,6 s in festem Takt; nie mehr als 5 % der Felder zugleich; Seed 1: höchstens 12 % der Felder mit Glanz, nur wo die Wellen von 3D hell sind; Schaum als Welle das Ufer entlang, Nachbarn höchstens eine Stufe auseinander; im Kern `Renderer`: Wasser der Wasserwelt zeichnet die Flecken aus `waves`, Teich der Lichtung, Eis-Welt und Grotte glitzern wie bisher; still bei reduzierter Bewegung; nur Weiß; Schaum in vier Stufen mit Bläschen, an der Südseite bis vor das Land davor; Seed 1: Schaum genau an den Ufern des Sees, in 2D und 3D an denselben Seiten, in 3D fest; nur Wasser der Welt `wasser` schimmert, das Wasser der Lichtung und der Eis-Welt nicht), `mitwachsen-fine-3d.test.ts` (eigener Schlüssel `mw-fog-shimmer`, Wellen nach den Vertex-Farben und vor dem Nebel, ohne Textur und Spiegelung, nur wer es will), `mitwachsen-terrain-hash.test.ts` (unverändert grün: „Gelände bleibt Block“), Browser „Spiel: Welt wasser wird gezeichnet, ohne Fehler“ (neu: am Ende des langen Stegs zeichnen Glanz, Schaum und Schimmern über gut zwei Sekunden ohne Fehler, 2D und 3D). Messung `SPOT=see` in `scripts/measure-wasser.ts`.

## W4: Zuhause (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=wasser`: Die Figur wacht im Bett im Pfahlhaus auf, ringsum das Zuhause wie die Oase der Wüste (Konzept „Zuhause: das Pfahlhaus“ und „Futter und Wasser“). Muster: Aufgabe 3 der Wüste (docs/games/wuestenwelt.md), wiederverwendet statt kopiert: dieselbe langsame Schlange (`slowQueue`), derselbe Korb, dieselben Handgriffe im Kern.

### Gebaut

- **Pfahlhaus** (`pfahlhaus`, `diele`; Bild `houseBoxes`, `dieleBoxes` in `worlds/wasser/mitwachsen-wasser-home-look.ts`): zur Kamera und zu den Seiten offen wie das Zelt. Hinten in der Mitte die geflochtene Rückwand aus Schilf mit rundem Fenster, Bändern und zwei Schwimmern am Netz (`shelterStem`, das einzige feste Feld). Sie trägt das Schilfdach nur über der hinteren Hälfte (dem Unterstand, `HOMES.wasser.shelter`, 7 × 3 Felder hinter dem Bett, dort stehen die Tiere bei Regen), gestuft zum First, längs in Bündeln, vorn Fransen, auf dem First ein Wulst; das Dach endet eine Handbreit über dem Kopfende, so sieht man das Bett von oben. Es ist `see` (durchscheinend, solange die Figur zu Hause ist, `openRoof`). Sechs Pfähle, unten dunkel und nass: vier tragen das Dach, zwei stehen vorn an den Ecken; vor dem Haus drei flache Stufen. Der Boden aus Dielen reicht von der Rückwand bis in die Reihe des Betts (7 × 5 Felder, `houseOf`), begehbar, Wiese wie ringsum; vorn in der Reihe des Betts eine Kante mit Pfahlköpfen.
- **Bett aus Treibholz** (`WASSER_BED` über `bedFrame`): Rahmen silbrig grau, Decke in Meertürkis (W11 legt die rosa Muschel darauf).
- **Tröge aus Treibholz** links und rechts vor dem Haus (`treibholztrog`, `treibholzwanne`): ausgehöhlte Stämme auf zwei Klötzen. Sie zeigen, ob sie voll sind (`SHOWS_FULL`), bis die Tiere sie nach 30 s geleert haben (`REGROW`); im Futtertrog liegt, was hineinkam: Seegras oder Kokosnüsse (`packs.wasser.trog`, `shoreFedOf`, nur fürs Bild).
- **Vier Kokospalmen** (`kokospalme`, `WASSER.shore.palms`): zwei am Strand zwischen Pfahlhaus und Bucht, zwei auf der Insel. Schlanker Stamm in Ringen, der sich zur Seite neigt, Wedel im Kreuz (`see`, ohne Schattenwurf in 3D wie die Dattelpalme), darunter vier Kokosnüsse, so weit vorn, dass sie unter den Wedeln hervorschauen. Hineinlaufen legt Kokosnüsse in den Korb (`pick` mit `fruit: 'kokos'`, Korb `KOKOS_BASKET_PARTS`).
- **Seegras** (`seegras`, `WASSER.shore.seegras`): drei Büschel im Wasser an den Ufern der Bucht vor dem Pfahlhaus, lange Halme in Meergrün, deren Spitzen zur Seite kippen. Vom Ufer hineinlaufen legt Seegras in den Korb (`fruit: 'seegras'`, `SEEGRAS_BASKET_PARTS`); gepflückt bleiben zwei kurze Spitzen, und das Feld ist Wasser wie jedes andere: Der leere Eimer schöpft dort.
- **Nachwachsen wie die Datteln:** Kokosnüsse und Seegras wachsen langsam nach, eine Stelle nach der anderen, je 4 Minuten Spielzeit am Tag (`FRUIT_REGROW`), nachts wartet die Schlange, der Stand übersteht das Neuladen (`packs.wasser.fruechte`, dieselbe `slowQueue` wie Äpfel und Datteln, getrennt von der Oase; `growShore` im Takt). 3D baut das Stück neu (`regrow` ohne `apple`).
- **Der Korb trägt eine Sorte** (wie bisher): Kokosnüsse, Seegras, Datteln, Feigen, Beeren, Äpfel und Pilze machen einander Platz (`fruit` im Zustand, nicht gespeichert, Typ `BasketFruit` in `src/data/games/mitwachsen-strand.ts`). Funken in Kokosbraun, Weiß und Meergrün (`STRAND_SPARKS`). Wasser trägt die Figur im Eimer wie auf der Lichtung.
- **Lage:** Tröge, Haus und Bett im Raster der Karte ans Bett gelegt (`HOMES.wasser`), Palmen und Seegras im Grundriss (`shore`, Art `palm`, Seegras als `grass` auf Feldern des Sees): außerhalb des Kreises des Zuhauses und außerhalb der Orte späterer Lieferungen. Der Plan-Test prüft in allen acht Lagen des Gangs, dass Rückwand, Unterstand und alle Dielen auf dem Land liegen und nie in der Mündung. Karte: Rückwand in Schilf, Dielen in Planken, Palmen grün, Tröge wie die Tröge der Lichtung, Seegras als Wasser (`WASSER_MAP`).

### Töne dieser Lieferung

Keine neuen Töne. Pflücken, Schöpfen, Füttern und Gießen klingen wie überall, je einmal beim Hineinlaufen; das Nachwachsen ist stumm, nichts klingt von selbst.

### Gemessen

**Seed-Verschiebung: keine.** Der Abdruck der Welt des Kindes ohne Schalter ist derselbe; mit Schalter liegen alle früheren Welten wie ohne die Wasserwelt (`mitwachsen-wasser-live.test.ts`). Im Grundriss ändern die Palmen nichts an Wegen, 80 Schritten und Sackgassen (Plan-Tests unverändert grün; zwei Palmen am schmalen Strand der Insel hätten Sackgassen gemacht, die der Grundriss zu Riff macht, darum stehen sie auf ihrer Wiese).

**Bildrate** mit `node scripts/measure-wasser.ts` (nur ohne Probe) am Bett, 2 CPUs (`taskset -c 0,1`), 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, zwei Läufe, vorher (origin/main mit W1) und nachher:

| Ansicht | vorher | nachher |
| --- | --- | --- |
| 3D am Bett, Bilder je s (`render`) | 45,5–45,7 (0,33–0,34 ms) | 36,2–36,3 (0,35–0,36 ms) |
| 2D am Bett, Bilder je s (`draw`) | 59,8–59,9 (1,68–1,7 ms) | 59,8–59,9 (1,55–1,66 ms) |

In 3D kostet das Dach (ohne Dach 41,5–42,6), wie das Zelt der Wüste (34 → 29), eine große durchscheinende Fläche; ohne Schattenwurf des Dachs ist es nicht schneller (gemessen 36,2–36,3, darum wirft es Schatten). Ein erster Stand mit Dielen als Quadern über dem Boden kam auf 31,2–31,3: Jetzt sind die Dielen in 3D der Boden selbst (Kachel aus Brettern über `View3D.ground`), in 2D ein flaches Brett je Feld (2D zeichnet den Haken `ground` auf Sand nicht). `render` bleibt unter 0,4 ms, die Zeit geht in die Füllrate der Software-Grafik.

### Paketzeile

- **Welt-Paket Wasser** 15,3 KB (15 620 Bytes, vorher 8,6 KB), über der Grenze 9,5 KB, nach der Regel gemessen + 10 % = 16,8 KB (`scripts/verify-bundles.ts`).
- **Kern** 303,6 KB von 316,9 KB: nicht angehoben. **Vorab gespeichert** ohne Three.js 1 641,0 KiB von 1 796,6 KiB: nicht angehoben (beides nach dem Rebase auf main mit #234 P11).

### Selbst entschieden (nächst am Issue)

1. **Seegras wächst im Wasser am Ufer** statt als Bündel am Strand („liegen morgens am Strand, drei am Tag“ im Konzept): Das Issue sagt „Kokosnüsse und Seegras, die langsam nachwachsen“. Seegras, das nachwächst, steht im Wasser; gepflückt bleibt dort nur Wasser, nie ein leeres Feld, das unsichtbar versperrt. Drei Büschel wie im Konzept.
2. **Eine Schlange für Kokosnüsse und Seegras,** eine Stelle nach der anderen, je 4 Minuten wie Datteln und Feigen; sieben Stellen sind nach knapp einer halben Stunde Spielzeit wieder voll.
3. **Das Haus steht eben,** „drei Stufen hoch“ nur im Bild (drei flache Stufen vor dem Haus, Pfähle an den Ecken): Bett, Plätze zum Aufwachen und Wiese bleiben auf einer Höhe (`clear`, wie jedes Zuhause), die Figur steigt nicht über eine Kante ins Bett.
4. **Im Raster der Karte wie das Zelt:** Das Haus steht immer hinter dem Bett, zur Kamera offen. Der lange Steg beginnt an der Bucht vor dem Haus; liegt die Welt gedreht (Seed 16), führt er seitlich vom Haus in den See.
5. **Wasser im Eimer** wie auf der Lichtung, keine Pumpe und keine eigene Kanne (Konzept: „wie heute“).

### Offen

- Bildrate in 3D am Bett (36 statt 46 Bilder je s im Container) auf Jonas' Gerät messen, mit Riff und Wasserbild (W3, W12; das Riff kostet im Container nichts, Abschnitt „W2“).
- Vorlieben der Arten für Seegras oder Kokosnüsse (die Seekuh mag Seegras) mit den Tieren (W5); Glitzi führt zu Palmen und Seegras mit den Orten (seit W6 gebaut); die Otter wohnen neben dem Pfahlhaus und die rosa Muschel liegt auf der Decke (W11); Licht im Pfahlhaus am Abend mit Abend und Gute Nacht.
- Mit Jonas ansehen, ob er Kokosnüsse und Seegras erkennt.

### Tests

`worlds/wasser/mitwachsen-wasser-home.test.ts` (Grundriss: vier Palmen, zwei auf der Insel, drei Büschel Seegras im Wasser am Ufer, außerhalb des Kreises des Zuhauses und der Orte, keine neue Sackgasse, je ein Feld Land daneben; gebaut in Seeds 1–20 im tiefen Lauf und 209, 660: Rückwand fest, Dielen begehbar und eben, Unterstand genau hinter dem Bett, Tröge, Palmen, Seegras, alles vom Bett erreichbar; Pflege: Kokosnüsse und Seegras in den Korb, der Korb trägt eine Sorte, gepflücktes Seegras ist Wasser, der Eimer schöpft dort, Trog mit Seegras oder Kokosnüssen und leer nach `REGROW`, Eimer in den Wassertrog; Nachwachsen eins nach dem anderen, nachts nichts, Neuladen, getrennt von der Oase; kaputter Spielstand; Schlafen im Bett; Bild: 2D und 3D gleich, nie rot, nie Gold, Dach nur über der hinteren Hälfte und durchscheinend, Pfähle, Stufen, Dielen als Boden, Palme und Seegras voll und gepflückt, Bett, Korb, Funken), `worlds/wasser/mitwachsen-wasser-plan.test.ts` (Pfahlhaus samt Dielen in allen Lagen auf dem Land), `worlds/wasser/mitwachsen-wasser.test.ts` (Zuhause in den Seeds, Farben der Karte), Browser-Test „Spiel: Welt wasser wird gezeichnet, ohne Fehler“ (2D und 3D: Pfahlhaus, Dielen, Palmen, Seegras, Tröge; an der Kokospalme Kokosnüsse in den Korb).

## W5: Tiere (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts`, Abdrücke unverändert). Zu sehen mit `?entwickler=wasser`: In der Wasserwelt wohnen 24 Tiere an Land, je vier von sechs Arten, und im See schwimmen je vier Seekühe und Delfine an festen Stellen, alle ab dem ersten Besuch (Konzept, „Tiere: 8 Arten zu je 4“). Muster war Aufgabe 4 der Wüste (docs/games/wuestenwelt.md): Arten im Kern, Modelle und Lieblingsorte im Paket, dieselben Tests. Die Schwimmer folgen den Lavaschwimmern der Lava-Welt (#137 Aufgabe 5).

### Die acht Arten

- **Kern** (`WASSER_SPECIES` in `src/data/games/mitwachsen-wasser.ts`, in `SpeciesId` und `SPECIES`; `WASSER_REGION.animals`, `herd` 4): Name, Ton, Gangart und Trick beim ersten Treffen, ohne Modell. Die Schwimmer (`WASSER_SWIMMERS`: Seekuh, Delfin) haben `herd` 0 wie die Lavaschwimmer: Kein Tier von ihnen läuft umher, ihr Paket zeichnet je vier. Die Otter, der Bote, kommen mit W11 und zählen nie in der Leiste.
- **Modelle** (`src/data/games/worlds/wasser/mitwachsen-wasser-models.ts`, vom Paket eingetragen; Farben nach dem Konzept): Reiher graublau mit weißem Hals, schwarzem Schopf und Augenstreif, langen Beinen und langem Schnabel (der höchste der acht); Pelikan weiß und rund mit grauen Flügeln und einem langen Schnabel mit Tasche in Pfirsich; Krabbe flach und breit in Apricot mit zwei runden Scheren wie Fäustlinge (nichts Spitzes, sie zwickt nie) und drei Beinchen je Seite; Seestern als flacher Stern mit fünf Armen in Pfirsich, hellen Tupfen und einem kleinen Gesicht in der Mitte; Zwergflusspferd schiefergrau mit breiter Schnauze in Altrosa, kleinen Ohren und Nasenlöchern obenauf, das Maul zu; Möwe weiß mit grauem Rücken und Flügeln und dunklen Flügelspitzen; Seekuh rund und grau wie ein Kissen mit Paddelschwanz, Flossen und dicker Schnauze mit Schnurrhaaren; Delfin blaugrau mit hellem Bauch, runder Rückenflosse, Fluke und Lächeln. Federn wie Fell bei den Vögeln, glatte Haut (Lack) bei den anderen; nichts leuchtet; kein Rot (Krabbe und Seestern in Apricot und Pfirsich, nie Korallenrot), kein Gold (ΔE ≥ 15 von jedem Gold, auch die Schnäbel), kein Lila (Test). Kein Modell ragt über das Fragezeichen und das Herz (`labelHeight`, Test).
- **Größe** (`scale`): Krabbe und Seestern 2,2 (klein, deutlich größer gezeichnet wie die Springmaus der Wüste), Möwe 1,8, Reiher 1,75, Pelikan und Zwergflusspferd 1,7, Seekuh 1,6, Delfin 1,5; im Spiel keins länger oder höher als 1,6 Felder (Test).
- **Tricks beim ersten Treffen** (Konzept, Spalte „Macht“, `greetPose` in `mitwachsen-greet.ts`, keine Funken): der Reiher wechselt langsam das Bein (er neigt sich zur einen Seite, hebt sich, neigt sich zur anderen, `stilt`), der Pelikan öffnet den Schnabel wie eine Tasche und nickt (`pouch`), die Krabbe läuft ein Stück seitwärts, winkt mit kleinen Hüpfern und läuft zurück (`sidle`), der Seestern streckt sich ganz sacht, als drehe er einen Arm (`twirl`), das Zwergflusspferd taucht ein wenig ab, bläst Blasen und taucht wieder auf (`bubble`), die Möwe fliegt eine kurze Schleife neben sich (`loop`). Nie auf das Kind zu. Die Schwimmer grüßen im Wasser (unten).
- **Gangarten:** Pelikan und Zwergflusspferd watscheln, die Krabbe trippelt (`huschen`), der Seestern robbt, die Möwe flattert, der Reiher stakst in kleinen Schritten (ohne Gangart); die Schwimmer laufen nie.

### Keine Art doppelt (über alle Gegenden)

Neu ist eine Prüfung über alle Gegenden statt einer Liste je Welt (`src/data/games/mitwachsen-arten.test.ts`, Konzept: „Die endgültige Prüfung auf doppelte Arten macht der Bau über alle Gegenden im Code“): Jede Art der Leiste gehört zu genau einer Gegend und steht in `SPECIES`, keine Gegend hat eine Art zweimal, kein Name kommt über die Arten aller Gegenden zweimal vor („Waldkauz-Küken“ zählt als Waldkauz). Ein Name, der in einem anderen steckt, steht in einer kurzen Liste, die bewusst so bleibt (Bär in Eisbär und Waschbär, Fuchs in Polarfuchs, neu Kuh in Seekuh: die Seekuh ist keine Kuh, entschieden am 23.12.2026); ein Bote heißt nie wie eine Art einer anderen Gegend (der alte Specht nur wie der Jungspecht seiner Welt). Der Reiher steht statt des Flamingos der Wolkenwelt (Test). Die Listen „gebaut und geplant“ in den Tests der Wüste bleiben, wie sie sind.

### Lieblingsorte

`WASSER.animals` in `src/data/games/worlds/wasser/mitwachsen-wasser.ts`, je Art an Land ein Ort aus dem Grundriss (W1) und ein Platz darin; das erste Tier jeder Art wohnt dort (`spawnsOf` in `worlds/wasser/mitwachsen-wasser-tiere.ts`, nächster Wohnplatz), die anderen drei verteilt der Seed über die ganze Welt (`findSpawns`, Salz der Wasserwelt). Reiher und Zwergflusspferd am Schilf der Lagune im Osten, Krabbe und Seestern am Gezeitenbecken im Westen, der Pelikan am Fuß der Plankenbrücke auf dem Strand (auf ihren Pfosten sitzt er später, W6), die Möwe auf der Insel neben dem Leuchtturm. Wohnplätze sind erreichbar, nicht die Wiese am Pfahlhaus, nichts darauf, nicht Steg oder Brücke, nicht der Sandweg vom Gang. Das flache Wasser der Becken (Reiher „im flachen Wasser“) kommt mit W6 und W7.

### Schwimmer an festen Stellen

`WASSER.swimmers`: je vier feste Stellen auf tiefem Wasser, die Seekühe zu beiden Seiten der Plankenbrücke, die Delfine vor der Nordspitze der Insel am Tauchsteg und am Ende des langen Stegs (Konzept). Jede liegt in Treffweite (`WASSER.swimReach`, 3,2 Felder von Mitte zu Mitte) eines Felds, auf dem man steht (Plan-Test: Ufer, Steg oder Brücke; die Seekühe an der Brücke, je zwei Delfine an Tauchsteg und langem Steg), nicht auf Planken oder Seegras, mindestens 3 Felder auseinander. So trifft ein Kind jede Art zu Fuß, auch ohne Boot. Beim Treiben bleibt jeder mit dem ganzen Körper über freiem Wasser (Test in den Seeds: sein Kreis, die Länge des Modells von der Schwanzspitze bis zur Schnauze, ein halbes Feld Rand, darunter nur See ohne Sand, Planken oder Seegras). Nach dem Review: Der Delfin am langen Steg liegt bei [7, −33] drei Felder vor dem Ende des Stegs (vorher [10, −35], 1,4 Felder vom Strand, sein Schwanz lag auf dem Sand), die beiden an der Inselspitze bei [1, −11] und [−2, −11] vor dem Ende des Tauchstegs (vorher [2, −13] und [−3, −13], sie streiften seine Planken). Seit W8 schwimmt der Delfin von [7, −33] bei [3, −38] westlich neben dem langen Steg (3 Felder von seinen Planken): An der alten Stelle lag er mitten in der Kurve, mit der das Glasbodenboot vor dem Ende des Stegs wendet (1,9 Felder vom Boot, Boot und Delfin hätten sich berührt).

**Lagen in Feldern** (`wasserField`): Die Abbildung [quer, nach Norden] in Felder dieser Welt steht im Paket nur einmal, in `worlds/wasser/mitwachsen-wasser-schwimmer.ts`; Orte, Fahrzeuge und Rutsche (W6 bis W8) importieren sie von dort. Sie baut auf `fieldOf(world, gate, from, at)` im gemeinsamen Modul der Pakete für den Bau ihrer Welt `mitwachsen-reach.ts` (dort, weil die Wasserwelt es schon lädt: in `mitwachsen-ride-kit.ts` hätte es das Paket um 4,5 KB wachsen lassen, gemessen); die Kopien der anderen Welten (`sandField`, `waldField`, `lavaField`, `wolkenField`) zieht #286 nach.

- **Treffen zu Fuß** (`swimShore` in `worlds/wasser/mitwachsen-wasser-schwimmer.ts`, im Paket als `rules.herald`, nach jedem Schritt und Takt): Steht die Figur in der Wasserwelt auf Ufer, Steg oder Brücke und ist ein Schwimmer einer Art, die sie noch nicht getroffen hat, in Treffweite, ist die Art getroffen (die Kennung des ersten Tiers, wie bei den Lavaschwimmern; gleich gespeichert), auch wenn sie stillsteht. Nicht im Fahrzeug, nicht im Schlaf. Ereignis `wesen` über dem Schwimmer: Herz und Funken in den Farben des Muscheltors (`SPARKS.wasser`, die Spielseite wählt sie nach der Gegend des Ereignisses), seine Stimme und der Klang des ersten Treffens (`wesenScore`).
- **Treffen vom Boot** (`swimPass`, der Haken `Vehicle.pass`, im Konzept „onTick“, wie der Lavawal am Topfboot): dieselbe Regel um das Feld, auf dem das Boot gerade ist. Vorbereitet für das Glasbodenboot (W8), das sie mit seiner Lage im Takt aufruft (`swimPass((s, world) => …)` als `pass`); getestet mit einem Boot, das neben einem Delfin vorbeikommt, ohne Fahrt und außerhalb der Wasserwelt nicht. Dafür darf ein Fahrzeug das Ereignis `wesen` ausgeben (`RideEvents` in mitwachsen-rider.ts).
- **Hinführen** (`SWIM_SIGHTS`): Glitzi (sonst der Funkelfreund) führt zu den Feldern am Ufer, auf Steg und Brücke, von denen aus man einen Schwimmer der Art trifft, bis sie getroffen ist; höchstens ein leiser Ruf je Spieltag mit ihrer eigenen Stimme.
- **Im Bild** (`mitwachsen-wasser-schwimmer-look.ts`, `View2D.bodies`, in 2D und 3D dieselben Körper, nur im Umkreis von 26 Feldern um die Figur): Rücken über der Wasserlinie (`WATER_TOP`), Bauch darunter. Die Seekuh treibt langsam auf einem kleinen Kreis um ihre Stelle (eine Runde in 40 s, je Tier versetzt) und wiegt sich sacht; der Delfin zieht Kreise (18 s) und springt ab und zu in einem ruhigen Bogen (`leapOf`: je Tier 16 bis 30 s auseinander aus einer festen Streuung, nie im Takt, nie alle vier zugleich, stumm). Beim Treffen grüßt der getroffene: Der Delfin springt, die Seekuh hebt den Kopf (`greetOf`, 2 s). Still bei reduzierter Bewegung und „Kamera bewegen: aus“.

### Treffen, Leiste, Begegnung

Die Tiere an Land werden nach der gebauten Regel getroffen: Hineinlaufen, das Tier singt einmal mit seinem Ton, zählt als getroffen (`met`), folgt stumm und zieht am Pfahlhaus ein. Die Leiste zeigt in der Wasserwelt ihre acht Arten, getroffen genügt zum Abhaken, auch für die Schwimmer. Glitzi führt zu jeder Art an Land, bis ein Tier von ihr getroffen ist (`MEET_SIGHTS`, je zum nächsten Tier der Art, wo es gerade ist), mit einem leisen Ruf in der Stimme der Art höchstens einmal je Spieltag. Kein Gold, kein Zeichen auf der Karte. Frühere Boten zählen die Arten der Wasserwelt nie (`OPENING`, Tests der Entwickler-Schalter um `wasser` ergänzt).

**Gemeinsam statt kopiert:** Die Begegnung (`meetSights`), der leise Ruf (`meetScoreOf`) und der Klang des ersten Treffens (`FRIEND_SCORE`) stehen seit W5 im gemeinsamen Modul für Pakete `src/scripts/games/mitwachsen-meet.ts` (Architektur-Regel `meet-is-for-packs`); die Wasserwelt nimmt sie von dort statt einer vierten Kopie. Lava-, Wald- und Wüstenwelt behalten ihre eigenen, bis der Umbau #286 sie auf das Modul zieht.

### Futter

Wie überall freuen sich alle Tiere zu Hause, wenn Futter in den Trog kommt. Neu nach dem Konzept (in W4 offen geblieben): Mit Kokosnüssen im Trog aus Treibholz schnappen Pelikan, Möwe und Reiher danach (`KOKOS_EATERS`), mit Seegras Zwergflusspferd, Seestern und Krabbe (`SEEGRAS_EATERS`; `snaps` in `mitwachsen-gait.ts`, je Frucht eine Liste wie Datteln und Feigen). Die Seekuh mag Seegras, wohnt als Schwimmer aber nie zu Hause; sie steht in keiner Liste.

### Töne dieser Lieferung

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Reiher beim Treffen | weiches, tiefes „krrk“ C4 (Dreieck, 0,16 s) | beim Hineinlaufen (gebaute Regel), Folgen und Wohnen stumm |
| Pelikan | tiefes „wopp“ D4 (Sinus, 0,18 s) | ebenso |
| Krabbe | zwei leise „klick“ E4 (Dreieck, je 0,04 s) | ebenso, einmal |
| Seestern | gläsernes „pling“ G4 (Sinus, 0,12 s) | ebenso |
| Zwergflusspferd | „blubb“ A4 (Sinus, 0,1 s) | ebenso |
| Möwe | kurzes „kiu“ C5 (Sinus, 0,08 s) | ebenso |
| Seekuh | Summen E5 (Dreieck, 0,3 s, leise) | einmal beim Treffen vom Ufer, von Steg, Brücke oder Boot, dazu der Klang des ersten Treffens |
| Delfin | freundlicher Pfiff G5 (Sinus, 0,14 s, leise) | ebenso |
| Begegnung einer ungetroffenen Art | dieselbe Stimme, Lautstärke höchstens 0,05 | höchstens einmal je Spieltag, wenn das Kind in Hörweite kommt (`Sight.once`) |

Alle aus der Pentatonik, aufsteigend wie im Konzept, ohne Gleiten, höchstens 0,4 s, je höher desto leiser; nichts wiederholt sich im Takt. Sprünge des Delfins, Treiben der Seekuh, Schnappen nach Futter, Wohnen und Folgen sind stumm. Keine weiteren neuen Töne.

### Gemessen

**Seed-Verschiebung: keine.** Die Lieblingsorte und Schwimmer liegen nur im Land der Wasserwelt; ohne Schalter ist der Abdruck der ganzen Welt des Kindes derselbe (Test), mit ihm liegen die früheren Welten wie ohne die Wasserwelt (Test).

**Paketzeile:** Welt-Paket Wasser 25,9 KB (26 570 Bytes, vorher 15,3 KB), über der Grenze 16,8 KB, nach der Regel gemessen + 10 % = 28,6 KB (`scripts/verify-bundles.ts`). Kern 305,5 KB von 316,9 KB (3,6 % Luft; die acht Arten im Kern sind nur Name, Ton und Trick), vorab gespeichert ohne Three.js 1 653,1 von 1 796,6 KiB (8 % Luft): beide nicht angehoben.

**Bildrate:** nicht neu gemessen; die Schwimmer sind acht kleine Körper, nur im Umkreis von 26 Feldern gezeichnet. Mit vielen Tieren im Bild misst W12 auf Jonas' Tablet (wie in der Wüste: 32 Tiere auf einmal kosteten dort in 3D ein Viertel der Bilder je s im Container).

**Bilder:** jede Art an Land in 2D und 3D ganz nah auf dem Strand (seitlich), alle sechs nebeneinander, die ersten an ihren Lieblingsorten, Seekühe an der Brücke und Delfine an Inselspitze und langem Steg, im Ordner der Bilder für den Pull Request. Nach dem ersten Ansehen nachgebessert: Reiher mit längeren Beinen und höherem Hals (von oben wirkte er gedrungen), die Möwe mit grauem Rücken (von oben sah sie aus wie ein kleiner Pelikan), alle Arten an Land etwas größer, die Seekuh hebt den Kopf ein Stück aus dem Wasser. Nach dem Review: Delfin am langen Steg und an der Inselspitze an neuen Stellen (oben), in 2D und 3D neu aufgenommen; Seekuh, Delfin und Pelikan in der Leiste nachgemessen (unten).

**Leiste:** Im Platz der Leiste zählt nur die Größe einer Art, nicht ihre Länge (`slot` in mitwachsen-album.ts: ein Feld des Modells ist `size · 1,15 / 0,9` breit, die Größe fällt heraus). Gemessen reichten Seekuh (0,61 des Platzes nach hinten), Delfin (0,64) und Pelikan (0,61 nach vorn, der Schnabel) über ihren Rahmen bis an den des Nachbarn (Platz höchstens 52 px, Rahmen 3 px: erlaubt 0,557). Jetzt reicht kein Tier der Wasserwelt weiter als `ICON_REACH` 0,436 Teile nach vorn oder hinten (Test): Seekuh und Delfin der Länge nach um 7 bzw. 6 % gestaucht und um ihre Mitte gerückt, der Pelikan nur gerückt (`ICON_FIT` in mitwachsen-wasser-models.ts). Kleiner machen (`scale`) hilft dort nicht, er fällt in der Leiste heraus.

### Selbst entschieden (nächst am Issue)

1. **Je vier Schwimmer, aber kein Tier, das umherläuft:** „8 × 4“ und „Schwimmer an festen Stellen“ zusammen: Seekuh und Delfin haben `herd` 0 wie die Lavaschwimmer (sie gehen nie an Land, folgen nie, wohnen nie am Pfahlhaus), das Paket zeichnet je vier an festen Stellen. Getroffen gilt die Art, sobald einer von ihnen in Treffweite ist.
2. **Treffweite 3,2 Felder** (von Mitte zu Mitte; die Lavawal-Regel nimmt 4,5 für einen Wal, der vorbeischwimmt): Die festen Stellen liegen 2 bis 3 Felder von Brücke und Stegen, so trifft man sie von dort, aber nicht vom halben See aus.
3. **„onTick“ ist der Haken `Vehicle.pass`:** Den gibt es schon (Topfboot, Dattelbahn); die Wasserwelt bekommt keine neue Art Haken, sondern die fertige Regel `swimPass`, die das Glasbodenboot (W8) nur noch einhängt.
4. **Begegnung aus einem gemeinsamen Modul:** Lava-, Wald- und Wüstenwelt hatten je eine Kopie; die vierte ist jetzt das gemeinsame Modul (`mitwachsen-meet.ts`). Die drei alten bleiben in dieser Lieferung unverändert, damit ihre Tests und Abdrücke nicht wackeln; der Umbau steht in #286 (dort auch die Kopien der Abbildung in Felder, `fieldOf`).
5. **Die Prüfung auf doppelte Arten als eigener Test im Kern** über `REGIONS` und `SPECIES` statt einer weiteren Namensliste in einem Paket-Test.
6. **Alle Tiere an Land auf dem Land:** Reiher und Zwergflusspferd stehen am Schilf, nicht im Wasser; das flache, begehbare Wasser bringen erst W6 (Gezeitenbecken, Lagune) und W7 (Planschbecken).

### Offen

- Mit Jonas ansehen, ob er jede Art erkennt (besonders Seestern und Krabbe von oben, Reiher und Möwe).
- Lava-, Wald- und Wüstenwelt auf das gemeinsame Modul der Begegnung und auf `fieldOf` ziehen (#286, reiner Umbau, ihre Tests bleiben grün).
- Der Pelikan auf den Pfosten der Brücke, der Reiher im flachen Wasser der Lagune, die Krabbe winkt am Gezeitenbecken, die Möwe landet auf dem Leuchtturm (W6); das Glasbodenboot hängt `swimPass` ein und zeigt die Seekuh im Fenster unter Wasser (W8); die Seekuh bekommt Seegras im See.
- Bildrate mit vielen Tieren und Schwimmern im Bild auf Jonas' Gerät messen (W12).

### Tests

`worlds/wasser/mitwachsen-wasser-tiere.test.ts` (Namen und Reihenfolge, Schwimmer mit `herd` 0, Töne, Gangarten, Tricks, Modelle fein mit Zusatzteilen in der Hülle, Farben ohne Rot, Gold und Lila, in der Leiste im eigenen Platz samt Rahmen, Aussehen je Art, Größe, Fragezeichen über dem Kopf; Lieblingsorte in ihren Orten, Seeds 1–20 im tiefen Lauf und 209, 660: alle 24 Tiere an Land auf eigenen erreichbaren Feldern, die ersten an ihrem Ort, die Möwe auf der Insel; jedes lässt sich treffen, singt einmal und folgt stumm; frei umher nie ins Wasser und nie aus der Welt; ohne Paket und ohne Schalter keine Wohnorte; Leiste samt Schwimmern; Begegnung; Glitzi führt hin; Ruf; Futter), `worlds/wasser/mitwachsen-wasser-schwimmer.test.ts` (Plan: tiefes Wasser, Treffweite von Brücke und Stegen, Abstand; gebaut in den Seeds an derselben Stelle auf Wasser, je ein erreichbares Ufer; Treffen zu Fuß einmal je Art, nicht im Fahrzeug, im Schlaf, von weit weg; im Spiel mit dem Paket; vom Boot über `Vehicle.pass`; beim Treiben mit dem ganzen Körper über freiem Wasser; Bild: über der Wasserlinie, nur nahe der Figur, still bei reduzierter Bewegung, Sprünge unregelmäßig, Gruß beim Treffen; Ton), `src/data/games/mitwachsen-arten.test.ts` (keine Art doppelt über alle Gegenden), `mitwachsen-greet.test.ts` (Tricks der Wasserwelt), `mitwachsen-wasser-live.test.ts` (Gegend mit ihren acht Arten, Abdrücke unverändert), `mitwachsen-dev.test.ts` und `mitwachsen-album.test.ts` (Wasserwelt mit Tieren), Browser-Test „Spiel: die acht Tierarten der Wasserwelt, an Land und im See, treffen, ohne Fehler“ (2D und 3D).

## W6: Orte, die antworten (#235, 27.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=wasser`. Konzept Teil B „Orte, die antworten“ (Tabelle der Orte: „Kein stummer Platz: Jeder Ort tut etwas, wenn Jonas hinkommt. Viele antworten nur mit Bewegung, damit die Welt ruhig klingt“) und die Liste „Alle Töne der Wasserwelt“. Muster waren die Orte der Wüste (Aufgabe 5, `worlds/sand/mitwachsen-sand-orte*.ts`): dieselbe Form (Antwort je Ort mit Dauer, einmal je Mal, Körper für das Bild, `orteScore`), eigener Code der Wasserwelt, weil Pakete einander nicht importieren.

### Gebaut

- **Regeln** (`worlds/wasser/mitwachsen-wasser-orte.ts`, Ereignis `wasserort` mit `ort` in `mitwachsen-pack-types.ts`): Der Leuchtturm antwortet auf Antippen und Dagegenlaufen (`rules.bump`, die Figur bleibt stehen); alles andere nach jedem Schritt (`ORTE_RULES` zusammen mit `SWIM_RULES` im `rules.herald` des Pakets), nur in der Wasserwelt, nie im Schlaf oder im Fahrzeug. Solange ein Ort antwortet (`ANSWER_TICKS`, 2 bis 9 s), antwortet er nicht noch einmal.
- **Leuchtturm** (Körper, `mitwachsen-wasser-orte-turm.ts`; alle Körper stellt `orteBodies` in `mitwachsen-wasser-orte-bild.ts` zusammen): auf den 3 × 3 Feldern der Insel ein Sockel aus hellem Stein (`towerBoxes` in `mitwachsen-wasser-look.ts`, statt des weißen Platzhalters aus W1), darauf der Turm als Wegzeichen (`landmark`: über dem Nebel zu sehen): weißer Schaft in sechs Lagen, jede zweite in Meertürkis, Tür und zwei Fenster zur Kamera, Umgang mit Geländer, Laterne mit Glas, Schieferdach in Stufen, gut 4,5 Blöcke hoch; durchscheinend, wenn die Figur dicht hinter ihm steht (`towerSheer`). Die **Lampe** leuchtet am Abend warmweiß (`#fff6dc`, `glow` und `halo`; ab `RideAt.evening` 0,5 wie die Laterne des Muschelboots) und wirft Licht auf den Umgang (so sieht man sie auch von oben in 3D), nie in Aktionsgold. Antwortet er, dreht sich ein Lichtstrahl aus fünf kleinen warmweißen Würfeln einmal langsam um die Lampe (32 Stellungen in 4,8 s), und eine Möwe gleitet herbei, landet auf dem Geländer und fliegt am Ende wieder auf (Konzept: „Licht dreht sich einmal langsam, Möwe landet“; W5 offen: „die Möwe landet auf dem Leuchtturm“). Still.
- **Wasserfall** (Körper, `mitwachsen-wasser-orte-fall.ts`): an der Klippe der Nordostbucht über der Nische aus W1 (`WASSER.orte.fall`) eine Felskante mit Wasser obenauf und davor der Vorhang aus fallendem Wasser, drei Felder breit, je Feld vier Streifen in zwei Blautönen vom Fels bis aufs Wasser bzw. den Boden, helle Streifen gleiten hinab (10 Stellungen, je Streifen eigene Phase), am Fuß Gischt. Steht die Figur davor oder dahinter, **teilt sich der Vorhang** um sie (die Streifen bei ihr fehlen). In der Nische dahinter ist es **heller**: ein warmweißer Schein am Boden und langsam steigende Lichtpünktchen; Vorhang und Felskante werden durchscheinend (`sheer`, der Vorhang mit `veil`). Gezeichnet nur, wenn die Figur höchstens 26 Felder entfernt ist. Ton: siehe unten.
- **Fischschwarm** (Körper, ebenda): Kommt die Figur ans Ende des langen Stegs, springen fünf silbrige Fische nacheinander in einem Bogen über die Planken (abwechselnd hin und her, 1,2 Blöcke hoch) und platschen mit vier Tropfen zurück. Einmal je Ankunft, still.
- **Gezeitenbecken** (`flachwasser`, `note` 0, `Cell.bath`; Bau `mitwachsen-wasser-orte-place.ts`): zwei Becken zu 2 × 2 Feldern im Westen um die Lieblingsorte von Krabbe und Seestern, knöcheltiefes, hell türkises Wasser auf Sand wie das Planschbecken (Saum aus nassem Sand), am Rand Kiesel und eine kleine Muschel (`mitwachsen-wasser-orte-look.ts`). Hineinlaufen: Spritzringe um die Füße (`splashBodies` gilt seit W6 für jedes flache Wasser der Wasserwelt), drei Blasen steigen; der nächste Seestern und die nächste Krabbe in 6 Feldern zeigen ihren Trick (Seestern dreht sich, Krabbe läuft seitwärts: `greets` am Ereignis, die Spielseite ruft `greet`; Konzept „Seestern dreht einen Arm, Krabbe winkt“). Nur die Tiertöne beim Treffen.
- **Schilf und Lagune**: im Osten eine kleine Lagune aus 2 × 3 Feldern flachem Wasser (`flachwasser`, `note` 1) mit Seerosenblättern, auf jedem zweiten Feld eine hellrosa Blüte; darum Schilf (`reed`, begehbar wie am Teich der Lichtung) im Kreis mit Halbmesser 4 auf etwa drei von fünf Feldern, nie auf einem Lieblingsort. Unten stehen je Feld drei Halme und zwei Blätter fest (Deko), die oberen Halme mit braunen Kolben sind Körper in der Nähe der Figur (16 Felder). Hineinlaufen: Eine **Welle** läuft von der Figur aus durch das Schilf, die Halme neigen sich von ihr weg (drei Stufen, acht Richtungen); in der Lagune taucht ein **Ohr des Zwergflusspferds** samt Augen auf, zwei Blasen steigen. Still.
- **Flaschenpost** (Körper `mitwachsen-wasser-orte-post.ts`; gespeichert in `packs.wasser.post`: ab welchem Tag die Nächte zählen, wie viele Karten gelesen): Beim ersten Schritt in der Wasserwelt beginnen die Nächte zu zählen. Nach **drei Nächten** (`WASSER.orte.nights`, `State.day`) liegt morgens eine Flasche am Strand südwestlich des Pfahlhauses (Glas in Meergrün, Korken, darin Papier). Läuft das Kind hinein, steigt eine **Postkarte** auf (Creme, Rand in Meertürkis, Briefmarke in Pfirsich), darauf ein Tier aus einer anderen Welt, das das Kind schon getroffen hat (der Reihe nach, ohne Arten der Wasserwelt; ohne eins der Hase der Lichtung), und sinkt nach 9 s wieder; dann zählen die Nächte neu. „Kommt nach Nächten, nicht nach Zufall“. Still.
- **Hinführen** (`ORTE_SIGHTS`, gefunden durch `WASSERORT_SIGHT` in `mitwachsen-wasserort-sight.ts`): Glitzi führt zu Leuchtturm, Wasserfall (hinter den Vorhang), Fischschwarm, Gezeitenbecken, Schilf, zur liegenden Flaschenpost und zu Kokospalmen und Seegras (W4 offen), je bis zum ersten Mal. Gerufen wird still, nur am Wasserfall sein Rauschen. Pflücken an Palme und Seegras meldet sie als gefunden.
- **Karte**: flaches Wasser hell türkis wie das Planschbecken (`WASSER_MAP.becken`).

### Töne dieser Lieferung

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Herankommen an den Wasserfall (in 5 Feldern, vorher weiter weg) | leises Rauschen ohne Tonhöhe und ohne Takt (`RAUSCH`: zwei weiche Rauschen, 1,8 s und 1,2 s, 0,014 und 0,008) | höchstens einmal je 30 s plus 0 bis 10 s Streuung aus Takt und Feld, sonst still |
| Leuchtturm, hinter dem Vorhang, Fischschwarm, Gezeitenbecken, Schilf, Flaschenpost, Palmen, Seegras | still (nur Bewegung); am Becken klingen nur die Tiere beim ersten Treffen wie immer | – |

Nichts klingt von selbst: 10 Minuten Stillstand am Bett und in der Nische hinter dem Wasserfall: kein Ort antwortet (Test).

### Gemessen

**Seed-Verschiebung: keine** außerhalb der Wasserwelt: Der Bau setzt Becken, Lagune und Schilf nur auf freies Land seiner Orte (`placeOrte` nach dem Boot, vor dem Zuhause); die Abdrücke ohne und mit Schalter bleiben (`mitwachsen-wasser-live.test.ts`), alle Tests der Wasserwelt (Grundriss, Tiere, Rutsche, Boote) unverändert grün.

**Paketzeile:** Welt-Paket Wasser 127,0 KB (vorher 107,9 KB gemessen, Grenze 118,7 KB): gut 19 KB für Regeln, Bau und Bild der sechs Orte. Nach der Regel gemessen + 10 % = 139,7 KB (`scripts/verify-bundles.ts`). Kern nicht berührt außer dem Ereignistyp, dem Ding `flachwasser`, seiner Kartenfarbe und dem Trick der Tiere am Becken (wenige Zeilen).

**Bildrate:** nicht gemessen (nur schnelle Prüfungen in dieser Lieferung); der Wasserfall zeichnet nur in 26 Feldern um die Figur (drei Felder zu je vier Streifen, Kante, Gischt), die oberen Halme nur in 16 Feldern. Messen mit W12 auf Jonas' Tablet.

**Bilder:** Leuchtturm bei Tag, beim Antippen mit Lichtstrahl und Möwe, am Abend; Wasserfall von vorn und hinter dem Vorhang; Fischschwarm am Stegende; Gezeitenbecken mit Spritzringen; Schilf mit Welle und Ohr in der Lagune; Flasche am Strand und Postkarte mit dem Fuchs, je in 2D und 3D (Seed 1).

### Selbst entschieden (nächst am Issue und Konzept)

1. **Wo die Orte liegen:** in den Orten des Grundrisses aus W1 (`WASSER.places`), neue Maße in `WASSER.orte`: die Becken am Gezeitenbecken um die Lieblingsorte von Krabbe und Seestern (beide bleiben frei), die Lagune in der Mitte des Schilfs, die Nische hinter dem Wasserfall dort, wo W1 Land unter der Klippe der Nordostbucht ließ, der Fischschwarm am Ende des langen Stegs (Konzept: „am Steg“), die Flaschenpost am Strand nahe dem Pfahlhaus (8 Felder vom Bett, das Kind findet sie morgens).
2. **Becken und Lagune als eigenes Ding** (`flachwasser` mit `Cell.bath`, wie das Planschbecken aus W7): begehbar, füllt den Eimer nie, in 2D und 3D dieselben Quader; Becken und Lagune trennt `note`.
3. **Leuchtturm, Wasserfall und Flaschenpost sind Körper, keine Felder:** So steht der Turm hoch über dem Nebel (`landmark`), der Vorhang teilt sich um die Figur und die Flasche liegt nur, wenn sie da ist; der Grundriss bleibt, wie er war.
4. **Krabbe „winkt“ mit ihrem Trick** (`sidle`, seitwärts) und der Seestern dreht sich (`twirl`): Die Tiere haben keine eigenen Arm-Animationen; ihr Trick beim ersten Treffen ist die nächste Geste, über `greets` am Ereignis (die Spielseite ruft `greet` wie beim Treffen).
5. **Das Ohr im Schilf gehört nicht zu einem Tier der Herde:** Es taucht aus der Lagune auf, auch wenn kein Zwergflusspferd in der Nähe ist (Konzept: „ein Zwergflusspferd-Ohr taucht auf“), und zählt nicht als Treffen.
6. **Flaschenpost nach drei Nächten**, gezählt ab dem ersten Schritt in der Wasserwelt bzw. ab der letzten Karte: Das Konzept sagt „nach ein paar Nächten“; drei ist die kleinste Zahl, die nicht jeden Morgen ist.
7. **Das Rauschen nur beim Herankommen** und höchstens alle 30 s mit Streuung (wie die singende Düne der Wüste), nie im Takt; ohne Rauschen bleibt der Ort still (kein Ersatzton).

### Offen

- Mit Jonas ansehen, ob er den Vorhang als Wasserfall erkennt und die Karte der Flaschenpost liest (Tier wiedererkannt?).
- Der Pelikan auf den Pfosten der Brücke und der Reiher im flachen Wasser der Lagune (W5 offen) sind nicht Teil von W6 (Issue nennt nur die sechs Orte): bleiben offen.
- Bildrate am Wasserfall und am Schilf auf Jonas' Tablet messen (W12).

### Tests

`worlds/wasser/mitwachsen-wasser-orte.test.ts` (neu: gebaut in Seeds 1–20 im tiefen Lauf, sonst 1, 2, 3, 16, und 209: Becken, Lagune, Schilf, Leuchtturm, Nische, Stegende, Platz der Flaschenpost da, begehbar und vom Bett erreichbar, Lieblingsorte frei; Leuchtturm antwortet beim Antippen, einmal je Mal; Wasserfall rauscht beim Herankommen, Nische antwortet; Rauschen höchstens alle 30 s mit Streuung; Fischschwarm einmal je Ankunft; Gezeitenbecken mit Trick von Seestern und Krabbe; Schilf als Ganzes; Flaschenpost nach drei Nächten, Karte der Reihe nach, gespeichert; nicht im Schlaf, nicht außerhalb; Gefundenes aus dem Pflücken; Hinführen; Töne; 10 Minuten Stille; Bild: Felder, Farben, 2D gleich 3D, Lampe am Abend, Antworten, still bei reduzierter Bewegung, kein Gold), angepasst: `worlds/wasser/mitwachsen-wasser-schwimmer.test.ts` (das Paket hängt die Schwimmer jetzt zusammen mit den Orten an), Listen der Pakettypen in `worlds/wald/mitwachsen-wald-toene.test.ts` und `worlds/sand/mitwachsen-sand-toene.test.ts`.

## W7: Muschelrutsche (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts` unverändert grün), auch der Abdruck der Lava-Welt (`Cell.bath` heißt weiter so, die Lava-Welt ist nicht angefasst). Zu sehen mit `?entwickler=wasser,fahrt` (die Fahr-Engine lädt sonst nach, sobald die Figur nah am Startplatz steht). Konzept Teil B „Die Muschelrutsche“ (Skizze 5: eine Spirale aus Muschelplatten um den Rutschfelsen am Weststrand, ein großer Platsch im Planschbecken, Jonas läuft heraus; Glitzi auf dem Schoß, größer als in der Dünenrutsche; Halbmesser mindestens 4 wie die Dünenrutsche, dasselbe Tempo). Muster war Aufgabe 6 der Wüste (Dünenrutsche): wiederverwendet, nicht kopiert.

### Gebaut

- **Gemeinsamer Weg der Rutschen** (`slideRun` in `src/scripts/games/mitwachsen-ride-slide.ts`, Architektur-Regel `ride-kit-is-for-packs`): Was die Dünenrutsche über ihre Fahrt wusste (Bahn prüfen, Höhe `profileAt`, Weg samt Höhe `seen`, Plätze zum Aussteigen am Fuß, Strecke mit `ease` und `depart`, Lage der Schale auf dem Bogen), ist aus `worlds/sand/mitwachsen-sand-rutsche.ts` in das gemeinsame Modul gezogen; jede Rutsche sagt nur, was sie unterscheidet (`SlideSpec`: Welt, Bahn, was auf ihren Feldern liegt, Höhe oben und unten, wo man aussteigen darf). Die Dünenrutsche fährt darauf wie vorher (ihre Tests unverändert grün), die Muschelrutsche ebenso.
- **Die Bahn** (`WASSER.slide`, `slideLaid` und `placeRutsche` in `worlds/wasser/mitwachsen-wasser-rutsche-place.ts`): vom Startplatz [−15, −55] nach Norden, dann einmal fast ganz links herum um den Rutschfelsen (Mitte [−20, −52]) bis in den Süden und gerade nach Osten ins Planschbecken. Jede Ecke ist ein Kreisbogen mit festem Halbmesser (`roundPath` aus dem gemeinsamen Bogen-Modul; von 4,6 auf 6 Felder wachsend, eine Spirale), die Felder darunter `cellsAlong`. Erst versucht wie die Dünenrutsche über eine Treppe aus Wegpunkten (`bendStair`): Das Glätten zieht einen Kreis zusammen und ließ Knicke von 1,8 Feldern stehen; mit festen Bögen ist der engste Halbmesser 4,6 (Guard 3, Konzept 4). 37 Felder Bogen, 46 Felder, in jeder Lage des Tors dieselbe Form. Der **Startplatz** (`muschelrutsche`, `note` 0, begehbar) liegt 4 Blöcke über dem Strand; die **Rinne** (`note` 1 …, fest) liegt auf einem Sims aus Fels: Jedes Feld ist so hoch, dass die Rinne mindestens `BED` darüber liegt (`fieldHeight`). Hinauf führt eine **Treppe aus vier Felsstufen** (`felsstufe`, begehbar, je Stufe eins tiefer) vom Feld hinter dem Startplatz nach Osten. Der **Rutschfelsen** (`rutschfels`, fest) ist der Kern um die Mitte und alles, was die Spirale umschließt (64 Felder): Säulen aus Stein bis `h` (der Boden trägt ihn, bis drei Stufen über dem Strand, mindestens 0,6 Blöcke Fels bleiben fürs Bild), Höhe im Bild in `note` (3,2 Blöcke in der Mitte, 1,8 am Rand, je Feld bis `WASSER.slide.bump` 0,7 höher, gestuft wie beim Riff: runde Felsen statt einer Fläche; der Startplatz liegt darüber, und die Spirale hinter dem Felsen bleibt zu sehen).
- **Das Planschbecken** (`planschbecken` mit `Cell.bath`, 23 Felder um [−9,5, −58,5]): flaches, begehbares Wasser auf dem Strand. Der Boden bleibt Sand, darum füllt es den Eimer nie („technisch ein Landfeld mit Badewasser wie das Bad in der Lavawelt“). Das Ende der Rutsche liegt darin. Vom Bett aus erreicht man jedes begehbare Feld rings um den Felsen, den Startplatz über die Treppe und das ganze Becken.
- **Fahren** (`worlds/wasser/mitwachsen-wasser-rutsche.ts`, `RIDES` `'muschelrutsche'`: `slide`, `perch`, `pace` 0,5 wie die Dünenrutsche, `ticks` 5 bis 180, nur für Ausreißer; `rules.more`): ein Schritt von der obersten Stufe in die Schale oder Antippen (bis 4 Felder) setzt das Kind hinein, ein gehaltener Pfeil stupst an, in der ersten Sekunde steigt ein Pfeil zurück wieder aus. Kein Aussteigen unterwegs. Unten steigt die Figur gerade weiter im Becken aus und läuft heraus (kein Schwimmen, kein „hol mich hier raus“), die Schale liegt wieder oben, die erste Fahrt ist gemerkt. Gegen die Rinne ein Hüpfer und ein Herz, still; ins Becken läuft man einfach hinein. Glitzi sitzt auf dem Schoß des Kinds (`SCHALE_SPARE`, Größe 0,6 statt 0,48 in der Dünenrutsche), landet nie auf dem Startplatz; er lockt bis zur ersten Fahrt zur Schale (`haltSight`).
- **Bild** (`worlds/wasser/mitwachsen-wasser-rutsche-look.ts`, Modell `src/data/games/worlds/wasser/mitwachsen-muschelrutsche-model.ts`), in 2D und 3D dieselben Quader je Feld: die Rinne als glatte Bänder genau längs des Bogens, Muschelplatten im Wechsel rosa und hell wie Perlmutt (je 0,86 Felder lang) mit schmalen Fugen (keine Mittellinie), zwei rosa Ränder, darunter je Feld ein Block aus Fels bis auf die Steinsäule des Felds, so groß wie der Boden der Rinne in diesem Feld und wo sie schräg läuft zur Mitte geschrumpft (`LEDGE`; Review: als fester Block je Feld stand er in Kurven als Sockel neben dem Band); der Startplatz eine helle Felsplatte, die Stufen dunkler Fels (gegen den Sand gut zu sehen); der Rutschfelsen aus Steinsäulen, darauf je Feld ein runder Fels des Riffs (`rockTiers` aus `mitwachsen-wasser-riff-look.ts`, drei Lagen wie tief im Riff, nach oben schmaler, je Feld versetzt, oben die helle Kuppe), durchscheinend (erst als einzelne Felsen des Riffs bis auf den Strand: ein Wald aus Säulen; dann als Quader je Feld: zu teuer in 3D; dann eine Platte je Feld auf fast gleicher Höhe: Im Review las sich das als gepflasterter Platz, unten); das Becken hell türkis mit einem Saum aus nassem Sand. Die **Muschelschale**: runder Boden, niedriger Rand, hinten die obere Schale aufgestellt wie ein Fächer mit hellen Rippen, bis zur ersten Fahrt mit goldenem Rand. Im Becken spritzen Ringe aus kleinen Tropfen um die Füße (langsam weiter und enger, bei reduzierter Bewegung still). Auf der Karte Rinne rosa, Fels warmgrau, Stufen dunkel, Becken hell türkis.

### Töne dieser Lieferung

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Ankommen im Becken | der Platsch: weiches Rauschen (0,45 s, 0,06), ein tiefes C4, das sinkt (0,25 s, 0,04), dann zwei leise Tropfen E5 und G5; dabei steigen einmal Blasen auf | einmal je Fahrt |
| Einsteigen, Losrutschen, unterwegs, Aussteigen, Anstoßen, ins Becken laufen | still (Hüpfer, Herz, Spritzringe) | – |

Das Signal in `RIDES` (C4 E5 G5) ist eigen und gleicht keinem Ruf eines Tiers; es sind die Töne des Platschs. Anders als die Dünenrutsche (ein Gleiten beim Losrutschen) klingt nur das Ende: Die Liste der Töne im Konzept nennt für die Rutsche nur „Platsch einmal am Ende jeder Rutschfahrt“.

### Gemessen

**Fahrt** (in jeder Lage gleich): 8,8 s gleiten (88 Takte), 10,8 s vom Einsteigen bis zum Aussteigen; 37 Felder Bogen samt 4 Blöcken hinab (Weg samt Höhe 37,3). Die Dünenrutsche gleitet 12 Felder in 3,7 s; das Tempo ist dasselbe, die Spirale ist dreimal so lang. Im Browser (Container) unten nach 9,6 s.

**Grundriss:** 64 Felder Fels, 46 Felder Bahn, 4 Stufen, 23 Felder Becken; Wohnplätze 2 348 statt gut 2 400 (Seed 1). Keine Seed-Verschiebung außerhalb der Wasserwelt: Der Bau setzt die Rutsche nur auf Felder ihres Grundrisses.

**Bildrate** mit `node scripts/measure-wasser.ts`, neu `SPOT=rutsche` (die Figur oben vor der Schale, sie rutscht immer wieder hinab; mit `STILL=1` im Stand; ohne Rutsche, im Bau davor, dieselbe Stelle aus dem Grundriss), 2 CPUs, 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s:

| Ansicht | vorher (Bau vor W7, dieselbe Stelle) | nachher, im Stand vor der Schale | nachher, beim Rutschen |
| --- | --- | --- | --- |
| 3D, Bilder je s (ms in `render`) | 46,3–46,5 (0,32–0,34) | 25,9–26,1 (0,42); nach dem Review 24,3 (0,42–0,45) | 25,8–26,1 (0,69–0,70); nach dem Review 24,0–24,3 (0,71–0,73) |
| 3D, Abstand der Bilder p50/p95 | 16,7 / 33,4 ms | 33,4 / 50,1 ms | 33,4 / 50,1 ms |
| 2D, Bilder je s (ms je Bild in `draw`) | 59,8–59,9 (1,28–1,34) | 59,8 (1,48–1,49); nach dem Review 59,9 (1,50–1,52) | 59,8–59,9 (1,91–1,95); nach dem Review 59,8 (1,99–2,00) |

Nach dem Review (runde Felsen des Riffs auf dem Rutschfelsen: drei Lagen je Feld statt zwei; Sims unter dem Band) kostet die Rutsche in 3D etwa 2 Bilder je s mehr.

In 3D kostet die Rutsche viel: JavaScript ist kaum beteiligt (`render` unter 1 ms; ein Profil zeigt den Hauptfaden fast nur wartend), es ist das Zeichnen in Software-WebGL. Die erste Fassung kam auf 21 Bilder je s; Teile weggelassen und gemessen (im Stand): ohne Felsen 28, ohne Rinne 26, ohne alles 41, ohne Schatten unverändert. Danach gebaut: der Felsen aus Steinsäulen des Bodens (nur sichtbare Seiten) statt Quadern je Feld (+3), unter der Rinne ein Block je Feld statt eines Bands längs des Bogens, die Platten doppelt so lang (zusammen 26). 2D bleibt bei 60 Bildern je s. Auf Jonas' Tablet messen (W12); reicht es nicht, wäre eine kürzere Spirale der nächste Schritt (eine halbe Drehung: etwa halb so viele Teile und eine kürzere Fahrt).

**Paketzeile:** Welt-Paket Wasser 62,1 KB (vorher 29,3 KB; nach dem Review 62,6 KB), über der Grenze 32,3 KB: Die Rutsche bringt wie die Dünenrutsche in Aufgabe 6 der Wüste das gemeinsame Bogen-Modul mit (bend, curve, bend-pose, band-fine, ribbon, sheet, glide-clock) und den gemeinsamen Weg der Rutschen. Nach der Regel gemessen + 10 % = 68,3 KB (`scripts/verify-bundles.ts`). Kern 306,4 KB von 316,9 KB und vorab gespeichert: nicht angehoben.

**Bilder:** Startplatz mit goldener Schale und Treppe, die Fahrt um den Felsen, Glitzi auf dem Schoß, unten im Becken, in 2D und 3D (Seed 1), im Bilder-Branch des Pull Requests.

### Selbst entschieden (nächst am Issue)

1. **Feste Bögen statt geglätteter Wegpunkte** (oben): nur so wird eine Spirale mit Halbmesser mindestens 4.
2. **Treppe aus Felsstufen statt Sprossen oder Leiter:** wie die Treppe der Dünenrutsche, vier Stufen, je eins.
3. **Der Rutschfelsen ist niedriger als der Startplatz:** Die Skizze zeigt oben eine Plattform; ein höherer Felsen verdeckte die Spirale hinter ihm in 2D.
4. **Nur der Platsch klingt** (siehe Töne).
5. **Das Planschbecken bekommt ein eigenes Ding** (`planschbecken`) zusätzlich zu `Cell.bath`: So zeichnet das Paket es in 2D und 3D wie alle Dinge; die Lava-Welt zeichnet ihr Becken weiter als Körper.
6. **Spritzringe nur um die Figur:** nicht um Tiere oder Glitzi (ruhiges Bild).

### Offen

- Mit Jonas ansehen, ob ihm 8,8 s Fahrt gefallen (die Spirale ist lang; kürzer wäre eine halbe Drehung um den Felsen).
- Den Schwimmring („in den See mit Schwimmring“) gibt es später, wenn Jonas mehr will.
- **Bildrate in 3D an der Rutsche** (im Container 24 statt 46 Bilder je s, oben): auf Jonas' Tablet messen (W12), sonst die Spirale kürzen.

### Tests

`worlds/wasser/mitwachsen-wasser-rutsche.test.ts` (neu: Eintrag, Signal, im Paket, Glitzi lockt; Farben, Gold nur am Rand der Schale, Karte; Lage in allen vier Lagen des Tors und 209: Startplatz, Rinne, Landeplatz im Becken, Treppe, Felsen; **begehbar ringsum**, die Treppe je Stufe eins; das Becken mit `bath` auf Sand; Bogen: Halbmesser mindestens 4,5, immer in dieselbe Richtung, mehr als drei Viertel einer Drehung, gerader Anfang; Form: oben auf der Platte, unten auf dem Wasser, nie bergauf, höchstens 30°, auf dem Sims; fahren in Seeds 1–8 auch bei Druck, ganz vom Bett über die Treppe und heraus an den Strand, Aussteigen in der ersten Sekunde, Antippen, unten still; Glitzi auf dem Schoß und nie auf dem Startplatz; **Bild für Bild** alle 25 ms ohne Sprung und Ruck, reduziert in festen Bildern, Schale oben und unterwegs, 2D gleich 3D je Feld, Platten im Wechsel; Spritzringe nur im Becken; Töne), `mitwachsen-ride-pillion.test.ts` (Glitzi in der Muschelschale von vorn, von der Seite und von hinten zu sehen, größer als in der Dünenrutsche); angepasst: `mitwachsen-bogen-guard.test.ts` (die Muschelrutsche als Fahrt mit sichtbarer Spur; der Schalter der Wasserwelt ist dort an), `worlds/wasser/mitwachsen-wasser.test.ts` (Felder der Rutsche, Wohnplätze, Farben der Karte), Listen der Fahrzeuge in `mitwachsen-ride.test.ts`, `mitwachsen-funkel.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-traktor.test.ts`. Browser-Test „Spiel: Muschelrutsche gleitet um den Rutschfelsen ins Planschbecken, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`). Messung `SPOT=rutsche` in `scripts/measure-wasser.ts`.

## W8: Glasbodenboot (#235, 26.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=wasser,fahrt` (die Fahr-Engine lädt sonst nach, sobald die Figur nah an einem Halt steht). Konzept Teil B „Boote: die Runde mit dem Glasbodenboot“ (Skizze 6: Fahrt mit Fenster unter Wasser, Halt am Steg) und die Entscheidung vom 23.12.2026: eine Schleife mit 3 Halten um den Möwenfelsen, sie kreuzt die Brücke nicht, ein „Fenster unter Wasser“ zeigt allen ab 3 den Blick nach unten. Muster war Aufgabe 8 der Wüste (Dattelbahn, die erste Schleife mit Halten) und das Topfboot der Lava-Welt (ein Boot auf dem See, `RideRoute.air`): wiederverwendet, nicht kopiert.

### Gebaut

- **Die Runde** (`WASSER.boot` in `src/data/games/worlds/wasser/mitwachsen-wasser.ts`; `bootLaid` in `worlds/wasser/mitwachsen-wasser-boot-place.ts`): durch zehn feste Wegpunkte, jede Ecke ein Kreisbogen mit Halbmesser 3 (gemeinsames Bogen-Modul, `roundPath`, `cellsAlong`), geschlossen ohne Knick am Halt am langen Steg, in jeder Lage des Tors dieselbe Form: **84 Felder** (68,9 Felder Bogen), engster Bogen 3,0. Vom Ende des langen Stegs nach Westen in einem Halbkreis um die Stelle vor dem Steg nach Norden, am Inselsteg vorbei, westlich um den Möwenfelsen, unter dem Buchtsteg nach Osten und am Ostufer zurück. Sie liegt ganz östlich der Insel und umschließt sie nicht: So kreuzt sie weder die Brücke noch einen anderen Weg auf die Insel. Jedes Feld darunter ist freies Wasser des Sees (kein Seegras, keine Planke, kein Fels); das Boot bleibt mindestens ein halbes Feld vom Ufer, unter 0,7 nur am Halt, wo es am Steg anlegt (Test über den Bogen alle 0,25 Felder). Die Felder bleiben Wasser: Der Bau setzt dort nichts.
- **Der Möwenfelsen** (`moewenfels`, `placeBoot`): 3 × 3 Felder fester Fels im See östlich der Insel (`WASSER.boot.rock`, im Ort `moewenfelsen` aus W1), der Grund bleibt Wasser; Höhe im Bild in `note` (`ROCK_H`), in der Mitte am höchsten (2 Blöcke über dem Grund, über den Seiten 1,55, über den Ecken 1,2).
- **Drei Halte** (`WASSER.boot.halts`, `bootStops`): der lange Steg vor dem Pfahlhaus (der erste), der Inselsteg und der Buchtsteg unter dem Wasserfall, je ein Sitz auf dem Wasser gleich neben der Planke am Ende des Stegs (dort legt das Boot an), 23, 23 und 38 Felder auseinander.
- **Fahren** (`worlds/wasser/mitwachsen-wasser-boot.ts`, `RIDES` `'glasboot'`: `loop`, `always`, `perch`, `pace` 0,8, `ticks` 20 bis 600; `rules.more`): eine Schleife mit Halten wie die Dattelbahn (`RideRoute.halts`, Fahrart aus Aufgabe 7 der Wüste, keine neue Fahrart): an jedem Halt einsteigen (vom Ende des Stegs in das Boot treten oder antippen; an einem anderen als dem, an dem es steht, kommt es leer herbei), an jedem anderen 3 s stehen, am Halt des Einsteigens wieder ankommen. Es schwimmt wie das Topfboot (`air`, `solo`: Die Figur steht in den Regeln auf dem Wasser darunter, die Höhe kennt nur das Bild). Tempo aus der Länge des Bogens (`paceOf`, sanft über 5 Felder an jedem Halt, in engen Bögen langsamer), keine feste Dauer. **Aussteigen nie ins Wasser:** an jedem Halt auf die Planken am Ende des Stegs (`Vehicle.exit`, `exitAt`, die nächste zuerst), auch per Antippen am Halt; per Antippen unterwegs fährt es bis zum nächsten Halt, denn die Runde hält überall ein halbes Feld vom Ufer und im See gibt es keinen Platz (gebaute Regel der Rundfahrten): Die Figur steigt dort auf die Planken des Stegs, vor der Abfahrt auf die des Halts, an dem es steht (Test an sechs Stellen der Runde in zwei Seeds). Glitzi lockt bis zur ersten Fahrt zum Boot (`haltSight`) und sitzt unterwegs oben auf dem Sonnendach.
- **Schwimmer vom Boot** (`swimPass` aus W5 als `Vehicle.pass`): Kommt das Boot an einem Delfin oder einer Seekuh in Treffweite vorbei, ist die Art getroffen wie vom Ufer. Auf der Runde ist das der Delfin vor dem langen Steg bei [3, −35] (2,3 Felder vom Boot, 4 vom Ende des Stegs).
- **Bild** (`worlds/wasser/mitwachsen-wasser-boot-look.ts`, Modell `src/data/games/worlds/wasser/mitwachsen-glasboot-model.ts`, 2D und 3D dieselben Körper): ein weißes Boot (Rumpf zum Bug hin gestuft rund, ein Streifen in Meertürkis wie die Decke des Betts), innen eine Bank aus Holz und vor ihr die Scheibe aus Glas im Boden, vier Pfosten und ein gestreiftes Sonnendach in Creme und Meertürkis; das Kind sitzt auf der Bank, Glitzi oben auf dem Dach (`BOOT_SPARE`). Bis zur ersten Fahrt eine goldene Leiste am Bord (Aktion). Am Halt, an dem es steht (`standOf`), sonst genau auf dem Bogen (`ridePos`, stufenloser Kurs in 3D), der Rumpf zur Hälfte im Wasser, sacht auf und ab nach der Zeit (still bei reduzierter Bewegung). Fährt das Kind mit, kommt das Sonnendach als eigener, durchscheinender Körper (wie bei der Dattelbahn). Der Möwenfelsen ist ein Fels über alle neun Felder, der sich zu einer Kuppel hebt (`ROCK_DOME`: vier Lagen als Achteck über den ganzen Felsen, je Feld das Stück darauf, zum Nachbarn ohne Spalt und im selben Ton), warmgrau (`moewe`, `moeweKuppe`: wärmer als die hellen Kuppen des Riffs, damit er sich auf dem See nicht weiß liest), auf einem nassen, dunklen Fuß, zum Wasser zurückgesetzt, mit weißen Schaumflocken.
- **Fenster unter Wasser** (`windowBodies`, nur mit dem Kind an Bord): Um das Boot öffnet sich in gut einer Sekunde ein weicher Kreis (Halbmesser 2,6 Felder) aus hellem, klarem Wasser über dem Sand des Grunds, am Ende der Fahrt geht er wieder zu. Innen je Feld des Sees ein Stück klares Wasser mit dem, was dort auf dem Grund liegt (Rippel, Kiesel, kleine Muscheln, Seegras; aus der Lage des Felds gewürfelt, gleich in jeder Fahrt: das Boot gleitet darüber, der Grund bleibt liegen); am Rand je Viertel eines Felds, dessen Mitte im Kreis liegt, so ist der Umriss rund (die Fläche weicht auf offenem See weniger als 15 % von der des Kreises ab, Test); nach außen in zwei Stufen durchscheinender (`levelOf`: bis 0,6 des Halbmessers klar, bis 0,82 ein Schleier, außen durchscheinend). Darin, was dort schwimmt: vier kleine Fischschwärme zu je drei Fischen an festen Stellen der Runde, die langsam kreisen; die Seekuh, die nordöstlich des Möwenfelsens am Grund liegt und Seegras frisst; an der Wasserfallbucht das freundliche, leuchtende Wesen, ein rundes Kügelchen in blassem Meerweiß mit kleinen Flossen, zwei Punkten als Augen und einem Lächeln, mit sanftem Schein (in 2D und 3D), das sacht schwebt; am Halt am Buchtsteg liegt es im Fenster. Alles flach knapp über der Wasserlinie (man schaut von oben hinein), nur über freiem Wasser (nie über Planken, Fels oder Ufer). Still bei reduzierter Bewegung und „Kamera bewegen: aus“.

### Töne dieser Lieferung

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Losfahren, Anstoßen | sein Signal, ein weiches, tiefes Tuten A3 → E4 → A4 (Dreieck, leise) | je Fahrt bzw. Anstoß (gedrosselt wie jede Rundfahrt) |
| Einsteigen, Ankommen am Halt des Einsteigens, Aussteigen | sanfte Töne aus seinem Signal | je Fahrt |
| leer am Halt angekommen, an dem das Kind wartet | **Glocke** E5 (Sinus, 0,04, klingt 0,9 s aus) | nur wenn das Kind es herbeiholt; nie am Halt unterwegs, nie im Takt der Runden |
| Halt unterwegs, Weiterfahren, Fenster unter Wasser, Fische, Wesen | still | – |
| Delfin oder Seekuh vom Boot getroffen | ihre Stimme und der Klang des ersten Treffens (aus W5) | einmal je Art |

Alle Töne aus der Pentatonik, höchstens 0,5 s, höchstens 0,05 laut. Das Signal ist eigen (kein Ruf eines Tiers, kein anderes Fahrzeug).

### Gemessen

**Fahrt** (in jeder Lage gleich, Kern-Test mit der echten Fahr-Engine): eine Runde ab dem langen Steg 32,7 s vom Einsteigen bis zum Ankommen, samt 2 s nach dem Einsteigen und zweimal 3 s an den Halten; zum Inselsteg 7,6 s, zum Buchtsteg 7,2 s, zurück 9,9 s. Bild für Bild (60 Bilder je s, glatte Uhr, jeder dritte Takt spät) ab jedem Halt: nie zurück, kein Ruck, kein Stillstand außer an den Halten, Drehung, Sprung und Einfahrt in den Grenzen des Bogen-Guards; im Browser (Test-Uhr, 2D und 3D) ebenso bis in den Halt am Inselsteg.

**Seed-Verschiebung: keine.** Der Bau setzt nur den Möwenfelsen auf Felder des Sees im Grundriss; die Runde ändert keine Felder. Ohne Schalter derselbe Abdruck, mit ihm die früheren Welten wie ohne die Wasserwelt (Tests unverändert grün); Wohnplätze der Tiere unverändert (der Fels liegt im Wasser).

**Bildrate** mit `node scripts/measure-wasser.ts`, neu `SPOT=boot` (die Figur auf der Planke am Ende des langen Stegs; ohne `STILL` fährt sie mit dem Boot immer wieder seine Runde, das Fenster offen), 2 CPUs, 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s, je zwei Läufe:

| Ansicht | vorher (Bau von W7, dieselbe Stelle) | nachher, im Stand neben dem Boot | nachher, unterwegs mit offenem Fenster |
| --- | --- | --- | --- |
| 3D, Bilder je s (ms in `render`) | 37,0 und 37,0 (0,37–0,40) | 35,3 und 35,7 (0,43–0,44) | 34,3 und 34,4 (0,50–0,51) |
| 3D, Abstand der Bilder p50 / p95 | 33,3 / 33,4 ms | 33,3 / 33,4 ms | 33,3 / 33,4 ms |
| 2D, Bilder je s (ms je Bild in `draw`) | 59,8 und 59,9 (0,93) | 59,8 und 59,9 (0,92–0,93) | 59,8 und 59,9 (1,19–1,25) |

Das Boot kostet in 3D im Stand gut 4 % der Bilder, mit dem Fenster unterwegs gut 7 % (bis gut 30 kleine, flache Körper je Bild); die Bilder hängen weiter am Takt von 33,3 ms. In 2D bleibt es bei 60 Bildern je s. Nach dem Review (runder Rand aus Vierteln der Felder, Halbmesser 2,6, gut doppelt so viele flache Körper) unterwegs neu gemessen: 3D 33,8 und 33,6 Bilder je s (0,59–0,61 ms in `render`), 2D 59,8 und 59,8 (1,23–1,27 ms); gut 2 % weniger als vorher in 3D. Auf Jonas' Tablet messen (W12).

**Paketzeile:** Welt-Paket Wasser 74,0 KB (75 793 Bytes, vorher 62,6 KB), über der Grenze 68,3 KB, nach der Regel gemessen + 10 % = 81,4 KB (`scripts/verify-bundles.ts`). Nach dem Review 75,5 KB (gemeinsames `mitwachsen-ride-loop.ts`, Viertel im Fenster, Kuppel des Felsens), unter der Grenze, nicht angehoben. Welt-Paket Fahrzeuge 24,1 von 26,4 KB, vorab gespeichert: nicht angehoben.

**Bilder:** am langen Steg mit goldener Leiste und Glitzi, unterwegs mit offenem Fenster, an jedem Halt (am Buchtsteg mit dem leuchtenden Wesen), am Möwenfelsen, die Seekuh im Fenster, in 2D und 3D (Seed 1), im Bilder-Branch des Pull Requests. Nach dem ersten Ansehen nachgebessert: Das Fenster war eine große, blasse Scheibe, die in 2D über dem Boot und den Planken lag; jetzt je Feld ein Stück klares Wasser im Raster der Karte, in 2D vor dem Boot gezeichnet und nie über Planken. Der Möwenfelsen las sich als Kreuz aus fünf Blöcken; jetzt 3 × 3, zum Wasser zurückgesetzt, in der Mitte am höchsten. Nach dem Review: Das Fenster war ein Kreuz aus ganzen Feldern, jetzt ein runder Rand aus Vierteln in zwei Stufen der Durchsicht; der Möwenfelsen las sich als neun helle Platten mit Fugen, jetzt eine warmgraue Kuppel ohne Fugen; das Bild am langen Steg zeigt das Boot mit der goldenen Leiste frei (Glitzi kommt erst danach dazu).

### Selbst entschieden (nächst am Issue)

1. **Halte vor den Enden der Stege, die Runde um den Möwenfelsen:** Jede geschlossene Runde, die den langen Steg und den Buchtsteg verbindet, muss zweimal östlich am Ende des Inselstegs vorbei (westlich liegen Insel und Brücke); darum fährt das Boot an der einen Seite am Inselsteg entlang (dort hält es) und an der anderen am Ostufer zurück, der Möwenfelsen liegt dazwischen. Am langen Steg wendet es in einem Halbkreis vor dem Ende des Stegs.
2. **Ein Delfin rückt** (W5: [7, −33] → [3, −38]): Er lag mitten in der Kurve vor dem langen Steg. Der andere Delfin dort ([3, −35]) bleibt und ist jetzt auch vom Boot aus zu treffen.
3. **Der Sitz am langen Steg liegt an der Ecke des Stegs:** Der Bogen beginnt 0,4 Felder neben der Mitte des Endes (sonst würde der Halbkreis enger als 3 oder streifte den Strand der Insel); das Boot liegt dort längs vor dem Ende, halb daneben.
4. **Die Seekuh im Fenster ist ein Bild am Grund, kein fünftes Tier:** Die vier Seekühe schwimmen an ihren Stellen an der Brücke (W5), weit weg von der Runde; im Fenster liegt eine Seekuh am Grund, wie es das Konzept beschreibt. Sie zählt nicht als Treffen (getroffen wird wie in W5 in Treffweite einer echten).
5. **Das leuchtende Wesen ohne Namen und ohne Ton:** ein rundes, helles Kügelchen mit Gesicht, nur Bild (Konzept: „nichts ist dunkel oder unbekannt im Glasbodenboot“); keine Art der Leiste.
6. **Das Fenster als Stücke im Raster der Karte** statt einer Scheibe ums Boot: In 2D liegt so jedes Stück in seiner Reihe (nie über Planken oder dem Boot), in 3D dieselben flachen Körper; den runden, weichen Rand machen Viertel der Felder in zwei Stufen der Durchsicht (nach dem Review: vorher ein Kreuz aus ganzen Feldern).
8. **Gemeinsam mit der Dattelbahn statt kopiert** (nach dem Review): Strecke, Halte, Warteplätze, Glocke am Halt und Bild der Ereignisse aus `src/scripts/games/mitwachsen-ride-loop.ts` (`haltLoop`, `perWorld`, `nearby`, `haltBell`, `loopFx`); die Halte im Bogen-Guard als eine Regel `haltStops` für beide, das Bild Bild für Bild als `haltLoopPicture`/`haltLoopProblems` in `test-bogen.ts`.
7. **Glocke E5 statt G4:** G4 ist die Glocke der Dattelbahn; E5 ist eigen.

### Offen

- Mit Jonas ansehen, ob er das Fenster als „Blick ins Wasser“ versteht, ob ihm die Runde (gut 30 s) und die 3 s am Halt passen.
- Bildrate in 3D mit offenem Fenster auf Jonas' Tablet messen (W12).
- Der Fischschwarm am Ende des langen Stegs (W6) kann das Fenster dort später mit seinem Schwarm füllen.

### Tests

`worlds/wasser/mitwachsen-wasser-boot.test.ts` (neu: Eintrag, Signal, im Paket, Glitzi lockt; Farben ohne Rot, Gold nur an der Leiste bis zur ersten Fahrt, Karte; Runde im Grundriss: um den Möwenfelsen, nicht um die Insel, nur über dem See, Abstand zum Ufer, Bögen mindestens 3, ganz östlich der Brücke; Halte an den Enden der Stege, 8 Felder auseinander; in den Seeds 1–20 (tief) und 209: Runde auf freiem Wasser, drei Halte, Planken zum Aussteigen, Warteplätze, Möwenfelsen; kein Schwimmer zu nah, ein Delfin in Treffweite; Bild am Halt, Leiste, Dach, Fenster nur über freiem Wasser mit weichem Rand, auf und zu, Seekuh und Wesen im Fenster, reduziert still und in festen Bildern; Möwenfelsen in 2D und 3D; Töne), `mitwachsen-glasboot.test.ts` (neu, im Kern: an jedem Halt einsteigen mit der echten Fahr-Engine, leer herbei mit Glocke, an jedem anderen 3 s, auf die Planken aussteigen; am Halt unterwegs aussteigen und wieder einsteigen; per Antippen unterwegs nie ins Wasser; den Delfin vom Boot treffen; **Bild für Bild** ab jedem Halt nach den Grenzen des Bogen-Guards; Glitzi auf dem Sonnendach); angepasst: `test-bogen-guard.ts` (Halte des Boots in `STOPS`, das Bild in `NO_TRACK`: schwimmt ohne Spur), Listen der Fahrzeuge in `mitwachsen-ride.test.ts`, `mitwachsen-funkel.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-traktor.test.ts`, `mitwachsen-wasser-rutsche.test.ts`. Browser-Test „Spiel: Glasbodenboot fährt vom langen Steg zum Inselsteg, Fenster unter Wasser, aussteigen auf den Steg, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`). Messung `SPOT=boot` in `scripts/measure-wasser.ts`.

## W10b: Muschelboot (#235, 27.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe (`mitwachsen-wasser-live.test.ts` unverändert grün). Zu sehen mit `?entwickler=wasser&tor=1` (das Muscheltor offen, die Fahr-Engine kommt mit; mit `,wolken` dazu Glitzi). Konzept „Das Fahrzeug: das Muschelboot“ und die Entscheidung vom 23.12.2026: eine rosa Schale auf vier Schaufelrädern, Glitzi oben auf der eingerollten Spitze, es fährt nur an Land wie Segler und Traktor. Muster war der Sandsegler der Wüste (Aufgabe 9): wiederverwendet, nicht kopiert. Die drei Otter, die das Boot am Morgen der Öffnung bringen, kommen mit W11 (Bote, `GATES`, `CARRIER`); hier fährt das Boot sein Pendel, und die Fahrt der Öffnung von allen sieben Betten ist als Weg gebaut und geprüft, wie beim Segler in Aufgabe 9.

### Gebaut

- **Gemeinsames Pendel für Pakete** (`src/scripts/games/mitwachsen-ride-pendel.ts`, `pendelOf` mit `PendelSpec`): Was der Segler bisher allein konnte (Halt am Portalstein nach der Regel der Stellplätze, Spuren durch das Tor neben der Torplatte, Warteplätze, Wahl der Strecke mit weiten Kurven), liegt jetzt dort; der Segler ist darauf umgezogen, seine Strecken sind in Seeds 1–30, 56, 87, 140, 320, 628, 2026, 123456, 233 und 3714646503 Feld für Feld dieselben (Pendel, Warteplätze, Tempo und alle Fahrten der Öffnung, vor und nach dem Umzug verglichen). Die Fahrzeuge auf der Lichtung meiden einander in der Reihenfolge ihrer Welten (`LICHTUNG_ORDER`: Traktor, Segler, Muschelboot): Jedes rechnet die Plätze der früheren nach ihrer Regel nach (`triesOf`) und meidet sie samt ihrer Linie zum Tor; ein früheres weiß nichts von einem späteren und rückt nie.
- **Halte** (`worlds/wasser/mitwachsen-muschelboot.ts`): am Strand seitlich neben dem Pfahlhaus (`haltSpots`, `strandOk`): im Kreis der Portale ums Bett (8,5 bis 11,5 Felder), höchstens 3 Reihen vor oder hinter dem Haus (`HOUSE_ROWS`, `HOUSE_GAP`), mehr als 3 Felder vom Weg von der Mündung zum Bett (`MOUTH`, `WAY_GAP`: dort stiege das Kind beim Vorbeigehen ein) vom Platz des Klangsteins des Muscheltors (W11) und vom Strand gleich hinter der Mündung (`LANDING` [-5, -66], der frühere Platz des Klangsteins, W11), ein Platz 3 × 3 auf Sand, eben, ohne Wasser, Wiese, Palme oder Haus daneben, nicht neben Rinne und Becken der Rutsche, Stegen und Brücke; auf der Lichtung am Portalstein der Wasserwelt nach dem gemeinsamen Pendel. Über allen Seeds liegt der Halt in der Wasserwelt dort, wo das Konzept ihn zeichnet: rechts oder links neben dem Pfahlhaus.
- **Strecke** (`mitwachsen-muschelboot-weg.ts`, `groundOf` aus W10a): nur an Land (Wasser, Stege, Brücke und Planschbecken sind nie befahrbar), durch den Gang und das Muscheltor neben der Torplatte vorbei, den Weltpfad entlang; geglättet und gerundet wie Segler und Traktor, Tempo `pace` 0,8 längs des Bogens, sanft an und gleichmäßig in den Halt (`ease` 8, `even`), in engen Kurven langsamer hin wie zurück, keine feste Dauer.
- **Fahren** (`mitwachsen-muschelboot-fahrt.ts`, `RIDES` `'muschelboot'`: Pendel, `out` `'bereit'`, `always`, `perch`, Wimpel `'muschel'`; `rules.vehicle`): nur bei offenem Muscheltor, vom ersten Besuch an an beiden Halten, Glitzi lockt bis zur ersten Fahrt (`haltSight`); aussteigen seitlich neben der Schale, quer zur Richtung, in der es steht, lieber nach Osten oder Westen (`besideOf`). Verbunden (`links`) ist die Wasserwelt bei offenem Tor (W11 wird das wie beim Segler an die Fahrt der Öffnung knüpfen).
- **Fahrt der Öffnung** (`mitwachsen-muschelboot-tor.ts`, `torOf` aus W10a, `muschelTor`): von allen sieben Betten vor der Wasserwelt (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett ab dem Fuß der Treppe, Waldbett, Zeltbett der Wüste) gleich neben dem Bett los, aus der Welt des Betts durch ihr Tor hinaus (aus der Grotte durch den Gang, aus der Wüste durch den Sandsteinbogen), über die Lichtung, Halt vor dem Muscheltor auf seiner Spur neben der Torplatte (`holdOf`; dort warten in W11 die Wellensteine), dann durch das Tor bis an den Halt am Strand. Eingebaut als Ereignis wird sie mit den Ottern in W11.
- **Bild** (`mitwachsen-muschelboot-look.ts`, Modell `src/data/games/worlds/wasser/mitwachsen-muschelboot-model.ts`, 2D und 3D dieselben Körper): eine rosa Muschelschale (das Rosa der Muschelrutsche) mit hellen Rippen und gewelltem Rand, innen dunkleres Rosa mit einem Sitz aus Perlmutt, hinten zu einer hohen, eingerollten Spitze gedreht (drei runde Windungen mit hellen Ringen, oben nach vorn eingerollt; dort sitzt Glitzi, `MUSCHELBOOT_SPARE`, so hoch wie im Ausguck-Korb des Seglers), vier Schaufelräder in Blau mit Schaufeln aus Holz, vorn ein türkiser Wimpel mit kleiner Muschel, abends eine kleine Laterne am Bug. Die Schaufeln drehen sich mit dem gefahrenen Weg (`turnAt`: je 0,2 Felder eine von drei Stellungen, langsamer als ein echtes Rad, so liest sich das Paddeln vorwärts und flimmert nicht; bei reduzierter Bewegung und am Halt stehen sie). Bis zur ersten Fahrt ein goldener Rand am Tritt vorn (Aktion), sonst kein Gold, nichts Rotes. An beiden Halten ein flacher Halteplatz aus Treibholz-Bohlen. Am Halt wendet es nach dem Ankommen auf der Stelle in die Richtung der nächsten Fahrt.

### Töne dieser Lieferung

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Anfahren | ein weiches Plätschern D4 → G4 (Sinus, 0,03) | je Fahrt einmal |
| Ankommen | ein einzelnes D5 (Sinus, 0,028) | je Fahrt einmal |
| Anstoßen, vor einem Tier warten | ein leises Blubb G4 (0,12 s) | je Anstoß |
| Gute Nacht am Lichtungsbett, wenn es in Sichtweite steht | das D5 ganz leise (0,014) | einmal je Nacht |
| Einsteigen, Aussteigen, unterwegs | still (beim Ein- und Aussteigen ein Herz) | – |

Alle Töne aus der Pentatonik, höchstens 0,035 laut, nichts im Takt. Das Signal D4 → G4 → D5 ist eigen (kein Ruf eines Tiers, kein anderes Fahrzeug).

### Mess- und Nachbesserungsrunde für enge Kurven

Gemessen über die Seeds 1–100 mit allen Paketen: das Pendel (100 Strecken) und die Fahrt der Öffnung von allen sieben Betten (700 Fahrten), je Strecke der engste Halbmesser (über 1,5 Felder gemessen wie `tightest`) und alles, was der Bogen-Guard prüft (Bild für Bild, nach seinen Grenzen).

| | erster Bau | heutiger Halt ohne Nachbesserung | nach der Nachbesserung |
| --- | --- | --- | --- |
| Pendel mit Strecke | 99 von 100 (Seed 9 ohne) | 100 von 100 | 100 von 100 |
| Fahrten der Öffnung mit Strecke | 693 von 700 (Seed 9 ohne) | 700 von 700 | 700 von 700 |
| Fahrten, die der Bogen-Guard ablehnt | 29 in 12 Seeds (Einfahrt in den Halt vor dem Muscheltor bis 184 Bilder langsamer als halbes Tempo, erlaubt 84) | 26 in 10 Seeds (bis 182 Bilder) | 0 |
| Pendel: engster Bogen, Median / unter 1 Feld / unter 2 Felder | 3,84 / 6 / – | 3,28 / 6 / 11 | 3,28 / 6 / 10 |
| Öffnung: engster Bogen, Median / unter 1 Feld / unter 1,5 Felder | 2,42 / 58 / – | 2,45 / 65 / 149 | 2,56 / 51 / 101 |

Die mittlere Spalte rechnet mit denselben Halten wie die rechte (Strand neben dem Pfahlhaus, Lichtung frei im Bild) und mit der Spur neben der Platte (sonst gäbe es in Seed 9 keine Strecke), nur ohne `straight` und `widen`: So zeigt der Vergleich mit rechts allein, was die Nachbesserung bringt. Dass der Median des Pendels von 3,84 auf 3,28 fiel, kommt vom Umzug des Halts am Strand (vom Riff vorn an die Seite des Pfahlhauses, siehe „Bilder“), nicht von der Nachbesserung: Mit und ohne sie ist er 3,28.

Länge (Felder): Pendel 106 bis 311, im Median 154; Fahrt der Öffnung 111 bis 556, im Median 266. Die engsten Bögen liegen fast alle auf der Lichtung vor dem Muscheltor: Dort liegen oft Teiche, Schilf und das Portal gleich neben der Spur durch das Tor.

Nachgebessert, je nur für das Muschelboot (der Segler fährt Feld für Feld wie vorher):

1. **Halt vor dem Muscheltor mit geradem Stück davor** (`TorSpec.straight`, beim Muschelboot `STRAIGHT` 5): Bisher hielt jedes Fahrzeug auf der ersten Reihe, auf der eine Spur ging (zwei Reihen vor der Platte), und kam dort oft aus einem engen Bogen um einen Teich und kroch hinein. Jetzt sucht es auf jeder Reihe (zwei, eine Reihe vor der Platte, neben ihr) und Seite das längste gerade Stück vor dem Halt (bis 5 Felder) und nimmt die Spur, die davon am meisten hat, dann die kürzere Fahrt. Vor allem zählt dabei, dass es nicht in den Halt kriecht: Je Spur rechnet es die Einfahrt nach, wie die Fahr-Engine fährt und der Bogen-Guard misst (`crawlOf`), und nimmt eine Spur, auf der es länger als `HOLD_CRAWL` (84 Bilder, die Grenze des Guards am Halt) langsamer als halbes Tempo hineinkäme, nur, wenn keine andere geht. Das nahm alle abgelehnten Einfahrten weg, auch Seed 29 vom Wolkenbett (vorher 114 Bilder nach einem engen Bogen kurz vor dem Halt; Seed 29 steht jetzt im Bogen-Guard und in der Wegsuche von jedem Bett). Die Grenzen des Guards sind dafür nicht gehoben.
2. **Spur neben der Platte, wenn es nicht an ihr vorbei geht** (im gemeinsamen Pendel und in der Fahrt der Öffnung, `HOLD_BESIDE`): In Seed 9 liegt zu beiden Seiten vor der Torplatte ein Teich, an das Tor kommt man nur von der Seite. Erst wenn auch über Schilf keine Spur an der Platte vorbei geht, endet die Spur neben der Platte (so ändert sich beim Segler nichts).
3. **Weitere Plätze am Portalstein bei engem Bogen** (`PendelSpec.widen`, beim Muschelboot `WIDEN` 2): Ist die Strecke zum ersten Platz am Portalstein enger als 2 Felder, versucht es die weiteren und nimmt die mit den weitesten Kurven. Das hilft nur in einzelnen Seeds (in 1–100 allein in Seed 80: 1,68 → 3,28): Meist liegt der Engpass nicht am Halt, sondern zwischen Portal, Teich und Tor.
4. **Halt auf der Lichtung frei im Bild** (`PendelSpec.open`, `underCrown`): Plätze am Portalstein, vor denen zur Kamera hin (2 Reihen, 2 Felder quer) ein Baum steht, versucht es erst nach allen anderen. In Seed 1 stand das Boot dort in 2D unter der Krone eines Kirschbaums.

Was bleibt: In 6 von 100 Seeds biegt das Pendel enger als 1 Feld (am engsten 0,42 in Seed 7: Portal und Teich gleich neben dem Tor); der Bogen-Guard lässt das zu (langsamer in der Kurve, nie enger als 0,3, kein Ruck), im Test als gemessene Grenze je Seed (`NARROW`). Abgelehnte Fahrten gibt es in den Seeds 1–100 keine mehr.

### Gemessen

**Seed-Verschiebung: keine.** Das Muschelboot ändert keine Felder (Halteplatz und Boot sind nur Bild); die Strecken aller anderen Fahrzeuge sind mit und ohne das Paket der Wasserwelt dieselben (Test in Seeds 1, 42, 209), der Segler fährt Feld für Feld wie vor dem Umzug ins gemeinsame Pendel.

**Paketzeile:** Welt-Paket Wasser 107,9 KB (vorher 77,2 KB mit W3): Das Boot selbst bringt rund 6 KB, den Rest die gemeinsamen Module der Bodenfahrzeuge (`mitwachsen-ride-ground.ts`, `-tor.ts`, `-pendel.ts`, `-sled.ts`), die die Wasserwelt erst jetzt braucht und mit der Wüste teilt. Über der Grenze von 81,4 KB, nach der Regel gemessen + 10 % = 118,7 KB (`scripts/verify-bundles.ts`). Welt-Paket Sand unverändert 226,3 KB (die gemeinsamen Module zählen schon dort).

**Bildrate** mit `RIDE=muschelboot NATURAL=1 node scripts/measure-ride.ts` (Seed 1, vom Halt am Strand durch das Muscheltor auf die Lichtung, 32 s; 2 CPUs, 960 × 540, Software-WebGL im Container, je zwei Fahrten): 3D im Stand 28,0 Bilder je s, beim Fahren 27,3 und 27,3 (0,79 bis 0,83 ms in `render`, Abstand p50 33,3 ms); 2D 60 im Stand und beim Fahren. Zum Vergleich der Sandsegler (Aufgabe 9): beim Fahren 26,6 bis 26,8. Auf Jonas' Tablet messen (W12).

**Bauzeit der Strecken** im Browser (Chromium, Vite-Entwicklungsserver, 2 CPUs, `performance.now`, je Welt einmal gerechnet und gemerkt; Segler zum Vergleich in derselben Welt):

| Seed | Pendel Muschelboot | Pendel Segler | Fahrt der Öffnung Muschelboot je Bett | Segler je Bett |
| --- | --- | --- | --- | --- |
| 1 | 0,27 s | 0,26 s | 0,17 bis 0,44 s | um 0,07 s |
| 7 | 3,1 s | 0,19 s | 0,04 bis 0,14 s (vorher 0,19 bis 0,89 s) | um 0,08 s |
| 9 | 0,54 s | 0,20 s | 0,53 bis 0,93 s | um 0,08 s |
| 29 | 0,24 s | 1,18 s | 0,11 bis 0,33 s (vorher 0,17 bis 0,49 s) | um 0,08 s |

Die Fahrt der Öffnung prüft mit `straight` jede Reihe und Seite; die Spuren mit dem längeren geraden Stück kommen jetzt zuerst, und eine Spur, die gegen eine schon gefundene ohne Kriechen nie gewinnen kann, sucht keinen Weg mehr (dieselbe Wahl, über Seeds 1–100 Feld für Feld verglichen). In Seed 9 (Teiche zu beiden Seiten der Torplatte, nur Spuren neben der Platte) bleibt es bei bis 0,9 s je Bett. Das Pendel braucht in Seed 7 3,1 s: Dort ist jede Strecke enger als 2 Felder, `widen` versucht alle sechs Plätze, und jeder Bogen um Portal und Teich ist teuer; in den anderen gemessenen Seeds liegt es beim Segler. Weil `widen` nur in Seed 80 hilft, die Kosten aber in Seed 7 so hoch sind, steht unter „Offen“, beides mit W11 in freie Zeit zu legen.

**Bilder:** am Strand neben dem Pfahlhaus mit goldenem Tritt, auf der Lichtung am Portalstein mit Glitzi auf der Spitze, unterwegs durch das Muscheltor und den Gang, angekommen am Strand, in 2D und 3D (Seed 1), im Bilder-Branch. Nach dem ersten Ansehen nachgebessert: Der Halt lag am Riff vorn bei der Mündung, weit vom Haus; jetzt seitlich neben dem Pfahlhaus. Die Schale las sich mit dem großen weißen Boden wie eine Wanne; jetzt innen dunkleres Rosa mit kleinem Sitz aus Perlmutt, gewelltem Rand, und die Spitze als drei runde Windungen mit hellen Ringen.

### Selbst entschieden (nächst am Issue)

1. **Die Otter erst mit W11:** Das Issue nennt in W10b Pendel und Öffnungsfahrt, die Otter stehen bei W11 (Bote). Das Boot fährt hier ohne sie; der Weg der Öffnung ist gebaut und geprüft, das Ereignis kommt mit den Ottern.
2. **Das Pendel ins gemeinsame Modul gezogen statt kopiert:** Halt am Portalstein, Spuren durchs Tor, Warteplätze und Wahl der Strecke waren nur im Segler; das Muschelboot hätte sie kopieren müssen (Review der Wüste: „sonst die dritte Kopie“). Der Segler fährt danach Feld für Feld gleich.
3. **Das Muschelboot meidet Traktor und Segler auf der Lichtung**, nicht umgekehrt: Es kommt zuletzt, so rückt kein Halt einer offenen Welt.
4. **Halt seitlich neben dem Pfahlhaus** statt irgendwo im Kreis der Portale (Konzept: „Sein Halt liegt am Strand neben dem Pfahlhaus“).
5. **Nachbesserung nur für das Muschelboot:** Gerades Stück vor dem Halt (`straight`) und weitere Plätze am Portalstein (`widen`) sind Schalter im gemeinsamen Modul; der Segler bekommt sie nicht, damit seine Fahrten, Tests und Messungen bleiben, wie sie abgenommen sind. Ob er sie auch bekommen soll, ist eine eigene Frage.
6. **Signal D4 → G4 → D5:** ein Plätschern beim Anfahren und ein einzelner Ton beim Ankommen; kein Glöckchen (das hat der Segler).

### Offen

- ~~W11: die Otter, die rosa Muschel auf der Decke, Ereignis und Halt vor dem Muscheltor mit den Wellensteinen, `links` erst nach der Fahrt der Öffnung.~~ Gebaut in W11 (unten).
- Bauzeit der Strecken (siehe „Gemessen“): Pendel in Seed 7 3,1 s, Fahrt der Öffnung in Seed 9 bis 0,9 s je Bett, deutlich über dem Segler. Seit W11 rechnet das Spiel die Fahrt der Öffnung zum ersten Mal in der Nacht, wenn die Muschel auf der Decke liegt (das Kind schläft); das Vorab-Bauen beim Build bleibt offen (W11, „Offen“).
- Bildrate beim Fahren auf Jonas' Tablet messen (W12; Messung im Container mit `RIDE=muschelboot` in `scripts/measure-ride.ts`).

### Tests

`worlds/wasser/mitwachsen-muschelboot.test.ts` (neu: Eintrag, Signal, im Paket, Farben ohne Rot, Rosa wie die Muschelrutsche und weit weg vom Gold, Gold nur am Tritt bis zur ersten Fahrt; Halt neben dem Pfahlhaus und am Portalstein, Strecke nur an Land in den Seeds 1–20 (tief), Stichprobe, 209, 660; nichts außerhalb rückt; Fahren hin und zurück mit der echten Fahr-Engine, seitlich aussteigen, nie ins Wasser; Bild: Halteplätze, goldener Tritt, Glitzi auf der Spitze, Schaufeln drehen sich, Laterne am Abend; Töne), `mitwachsen-muschelboot-lichtung.test.ts` (neu, im Kern, weil es die Pakete von Wald und Wüste braucht: Das Muschelboot rechnet die Plätze von Traktor und Segler nach wie ihre Pakete und meidet sie), `mitwachsen-muschelboot-tor.test.ts` (neu: Wegsuche von allen sieben Betten, Sonderfälle Wolken-, Grotten- und Zeltbett, Halt vor dem Muscheltor, Seed 9), Bogen-Guard `mitwachsen-bogen-guard-muschelboot.test.ts` (neu, eigener Teil des tiefen Laufs wie der des Seglers: Pendel `muschelboot` und Fahrt der Öffnung `muschelboot-tor` mit Halt). Angepasst: `test-bogen-guard.ts` (Fahrten des Muschelboots), die Listen der Fahrzeuge in `mitwachsen-abbau.test.ts`, `mitwachsen-ride.test.ts`, `mitwachsen-funkel.test.ts`, `mitwachsen-ballon.test.ts`, `mitwachsen-traktor.test.ts`, `mitwachsen-wasser-rutsche.test.ts`, `mitwachsen-wasser-boot.test.ts`, Entwickler-Schalter `&tor=1` in `mitwachsen-dev.test.ts`. Teile der Pipeline nach der Regel in vitest.config.ts: tiefer Lauf achtundzwanzig Teile (Guard und Wegsuche des Muschelboots je allein, im Container mit einem Worker 173 und 183 s), Lauf mit Abdeckung dreizehn (die Wasserwelt eigener Teil). Browser-Test „Spiel: Muschelboot fährt vom Strand auf die Lichtung und zurück, nur an Land, geschmeidig, ohne Fehler“ (2D und 3D, `e2e/smoke.spec.ts`). Messung `RIDE=muschelboot` in `scripts/measure-ride.ts`.

## W11: Öffnen (#235, 27.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` bleibt aus (W12 gehört dem Vater), ohne Schalter geht das Muscheltor nie auf (`GATES`: `never`), der Abdruck ist derselbe. Zu sehen mit `?entwickler=wasser&otter=1&bett=<bett>` (die Otter sind fällig, die Figur schläft in diesem Bett; Betten `lichtung`, `eis`, `hoehle`, `lava`, `wald`, `sand`, mit `,wolken` auch `wolken`; `&abend=1` schläft sie schon). Muster war die Öffnung der Wüste (Erdmännchen, Sandsegler, Ritual am Sandsteinbogen): wiederverwendet, nicht kopiert.

### Gebaut

- **Bote, Schalter, Träger** (`src/data/games/mitwachsen-wasser.ts`, `mitwachsen.ts`, `mitwachsen-abbau.ts`): Die Otter (`WASSER_BEINGS`, Ton G5/D6, nicht E5/A5 wie die Trage-Wölkchen, huschen) sind der Bote; sie zählen nie in der Leiste. `GATES` hat für `wasser` den Schlüssel `otter` nach `sand`, nur mit `WASSER_LIVE` (sonst `never`). `CARRIER.wasser` = `'otter'`. `OPENING.wasser`: alle acht Arten der Wüste getroffen.
- **Nacht** (`worlds/wasser/mitwachsen-otter.ts`, Spielstand `mitwachsen-otter-save.ts`): Sind alle Arten der Wüste getroffen und das Muscheltor zu, liegt beim Einschlafen in jedem Bett (alle sieben Bett-Arten) eine große rosa Muschel auf der Decke, mit leisem Schimmer. Das Bett merkt sich der Spielstand (`bett`); schläft das Kind woanders, wandert die Muschel mit.
- **Morgen**: Beim Aufwachen rauscht die Muschel einmal (Meeresrauschen, `rush`). Neben demselben Bett wartet das Muschelboot (`torOn` in `mitwachsen-muschelboot-fahrt.ts`, Fahrt der Öffnung `muschelTor` aus W10b), darin drei Otter: ein großer, zwei kleine. Sie rollen sich aus dem Boot (`MORNING`), wenden sich zum Kind, klatschen, der große pfeift einmal (G5 → D6) und hüpft zurück ins Boot. Einsteigen geht sofort; Glitzi lockt mit `torSight` (Gold nur am Tritt). Am Wolkenbett wartet das Boot am Fuß der Treppe (Glitzi fliegt das Kind hin, wie bei der Wüste).
- **Fahrt und Halt**: Das Boot fährt aus der Welt des Betts über die Lichtung bis vor das Muscheltor (`holdOf`), nie auf die Torplatte und nie in den Schatten seines Hauses (`TorSpec.avoid`, siehe „Review“). Dort hüpfen die Otter heraus.
- **Vier Wellensteine** (`mitwachsen-wellen-platz.ts`, `mitwachsen-wasser-ritual.ts`, Bild `mitwachsen-otter-look.ts`): ein Halbbogen aus vier flachen Steinen gleich neben dem Halt, auf ebenem Boden, nie auf der Strecke, der Torplatte oder einem Weg; liegt das Tor südlich, nicht im Schatten seines Hauses (`shaded`), damit die Kamera sie sieht. Ein Pfeil (oder Tippen) setzt das Kind auf einen Stein: Westen und Osten auf den Nachbarn, sonst auf den nächsten dunklen. Jeder Stein klingt einmal (C5, E5, G5, A5, je nach Stein, nicht nach Reihenfolge) und leuchtet. Jede Reihenfolge zählt, nichts geht schief, ein zweiter Tritt auf einen hellen Stein ist still. Steht das Kind still, tritt es nach 2,5 s von selbst auf den nächsten dunklen Stein (`STEP_ALONE`). Dunkle Steine haben einen goldenen Ring (Aktion) ganz außen um den Stein, helle nicht; ein heller Stein leuchtet mit heller Oberseite und weichem Schein. Die Otter sitzen neben den Steinen und klatschen bei jedem Klang.
- **Die Wasserwand sinkt**: Leuchten alle vier, spielt die Melodie der Wasserwelt (`WASSER_MELODY`, leise), das Tor geht auf (`openGates`), die Wasserwand sinkt in 3,5 s. Die Otter tauchen kurz (Spritzer), das Boot fährt mit dem Kind durch das Tor bis an den Halt am Strand. Erst danach ist die Wasserwelt verbunden (`links`), die Otter sind `offen`.
- **Zuhause**: Die Otter wohnen am Strand neben dem Halt des Muschelboots, abends rollen sie sich ein.
- **Neue Tor-Geschichte** (`mitwachsen-story-texts.ts`, `mitwachsen-stories.ts`): Otter statt Robbe, eine Insel; dazu der Text „Am offenen Muscheltor“ (`wasser-offen`) auf dem Geschichtenstein am Muscheltor.
- **Entwickler-Schalter** (`mitwachsen-dev.ts`): `&otter=1` mit `&bett=…` für alle sieben Betten, die Wüste dafür schon offen.

### Töne dieser Lieferung

| Wann | Ton | Wie oft |
| --- | --- | --- |
| Aufwachen mit der Muschel | Meeresrauschen, gefiltertes Rauschen (0,012, dann 0,007) | einmal |
| Otter am Morgen | ein Pfiff G5 → D6 (Sinus, 0,03) | einmal |
| Wellenstein | C5, E5, G5 oder A5 (Sinus, 0,04), je Stein | einmal je Stein (vier) |
| Alle vier hell | Melodie der Wasserwelt (×0,15) | einmal |
| sonst | nichts | – |

Alles pentatonisch, nichts im Takt.

### Gemessen

- Bundle-Gate (`scripts/verify-bundles.ts`): Paket der Wasserwelt 153,2 KB, Grenze nach der Regel gemessen + 10 % auf 168,5 KB (vorher 139,7 KB).
- Der Geschichtenstein am Muscheltor (`WASSER.gateStone`) liegt jetzt wirklich (vorher gab es keinen Text `wasser-offen`, er stand nur als Platz da). An der alten Stelle [-5, -66] drückte er die Strecke des Boots in allen Seeds in eine engere Kurve (enger als 2,25 Felder, Bogen-Guard rot); jetzt [10, -67], mehr als 7,5 Felder vom Bett und frei vom Weg.
- Halt des Pendels am Strand (`LANDING` in `mitwachsen-muschelboot.ts`): Mit dem versetzten Stein wurde der alte, bis dahin frei gehaltene Platz [-5, -66] gleich hinter der Mündung zum nächsten Halt am Bett. Von dort lief die Strecke am Strand in enge Bögen, das Boot fuhr gut die halbe Fahrt langsam; in Seed 1 sank das Reisetempo unter die Grenze des Browser-Tests (gemessen 5,9 Felder je s, verlangt mehr als 6). Der Halt bleibt jetzt auch von diesem Platz 3 Felder weg und liegt wieder, wo er seit W10b lag (Seed 1: [40, −168], 6,7 Felder je s, wie auf `main`).
- Bilder in 2D und 3D (Seed 7, Lichtung; nach dem Review neu): Muschel bei Nacht, Otter am Morgen, Steine im Bild, das Kind auf einem Stein, sinkende Wand, Otter am Strand; im Branch `img/235-wasser-11`.

### Review

- **Halt im Bild** (`TorSpec.avoid` in `mitwachsen-ride-tor.ts`, `shaded` jetzt in `worlds/wasser/mitwachsen-muscheltor-schatten.ts`, seit #298 PZ11 im Kern als `mitwachsen-gate-shade.ts`, auch für Schnirkel): Liegt die Wasserwelt nach Süden, hielt das Boot hinter dem Haus des Muscheltors (Seed 7 bei [-2, -2] vom Tor, die Kamera zeigte fast nur die Wand). Jetzt hält es auf seiner Spur weiter draußen, in der ersten Reihe außerhalb des Schattens (höchstens `HOLD_FAR` = 14 Reihen vor der Tür). Liegt dort ein Teich (Seeds 7, 9, 74 und 91 von 1–100 vom Bett der Lichtung), hält es auf dem Weg zur Spur am letzten Feld davor, das nicht im Schatten liegt (`backOf`, höchstens `HOLD_BACK` = 8 Felder). Gemessen über Seeds 1–100 vom Bett der Lichtung (71 davon mit der Wasserwelt im Süden, wo die Reihen des alten Halts immer im Schatten liegen): nirgends mehr ein Halt im Schatten. Der Sandsegler nutzt `avoid` nicht, seine Fahrt bleibt, wie sie war. Geprüft je Bett über die Seeds von `mitwachsen-muschelboot-tor.test.ts`, dort jetzt auch die Wellensteine (gefunden, vier freie Felder, nicht im Schatten, von Westen nach Osten).
- **Lage der Wellensteine** (`wellenOf`): Am liebsten liegt die Mitte gut im Bild (`FRAME`: quer höchstens 4 Felder vom Halt, 2 nach Norden, 3 nach Süden) und kein Stein hinter einer höheren Stufe gleich südlich (`stepped`); sonst wie bisher. Blumen und Farn dürfen unter einem Stein liegen (`FLAT`, nicht Pilze): Vor dem Muscheltor blüht fast jedes Feld, in Seed 7 lagen die Steine sonst nach dem neuen Halt weit oben unter Baum und Karte. Nur in Seed 123456 (Schneebett) und 221 (Kachelofen-Bett) der Stichprobe gibt es keinen solchen Platz, dort liegt ein Stein hinter einer Stufe.
- **Wellensteine** (`mitwachsen-otter-model.ts`): Der goldene Rand ist ein schmaler Ring ganz außerhalb des Steins und liegt in der Liste vor ihm (in 2D deckte die Goldplatte vorher den ganzen Stein zu). Ein heller Stein leuchtet: helle Oberseite, weiß-türkise Welle und ein weicher Schein (`halo`) wie die Mitte des Wach-Sterns.
- **Muschel der Nacht**: neu gebaut, mit Schloss und Ohren, gewölbtem Fächer, fünf Bögen am Rand und fünf hellen Rippen, 0,7 Felder breit (`SHELL_SCALE` 1,6; vorher 0,55 und flach).
- **Spielstand der Boten** (`mitwachsen-herald-save.ts`): `heraldSave` (Lesen, Schreiben, Bett, neuer Spieltag, „wartet wach“) und `heraldNights` (Abend, Einschlafen) aus den Erdmännchen gezogen; Erdmännchen und Otter nutzen beides, statt einer Kopie.

### Selbst entschieden (nächst am Issue)

1. **Rauschen beim Aufwachen:** Die Muschel rauscht einmal, wenn das Kind aufwacht; ein Tippen auf die Muschel hätte im Spiel kein Ziel.
2. **Steine neben dem Halt**, nicht zwischen Halt und Tor: So stehen sie immer auf freiem, ebenem Boden; liegt das Tor südlich, nicht hinter seinem Haus.
3. **Von selbst weiter nach 2,5 s:** wie die Güsse an der Wüste; so geht nichts schief, auch wenn das Kind nichts drückt.
4. **`heave` erweitert** um `lit` (welche Steine leuchten, Bits) und `on` (der Stein unter dem Kind); `n` zählt die hellen Steine wie die Güsse der Wüste.
5. **Geschichtenstein versetzt** (siehe „Gemessen“).
6. **Die Otter wohnen am Strand neben dem Halt** des Muschelboots (Konzept: „neben dem Pfahlhaus“); dort sieht das Kind sie nach jeder Fahrt.
7. **Gemeinsam statt doppelt:** `handsFree` und `torSightOf` liegen jetzt in `mitwachsen-ride-tor.ts`, Segler und Muschelboot nutzen sie.
8. **`WASSER_BEINGS`:** Die Otter sind eine Art des Kerns wie die Erdmännchen, aber nie in `WASSER_REGION.animals`.

### Offen

- Strecken vorab beim Build rechnen (heute in der Nacht vor der Öffnung, siehe W10b).
- Bildrate und Ablauf auf Jonas' Tablet messen (Vater, vorbereitet in W12); Schalter an (W12, erledigt).
- Text der Tor-Geschichte vom Vater freigeben lassen.

### Tests

`mitwachsen-otter.test.ts` (neu, im Kern: Schlüssel und Auslöser, Spielstand, je Bett-Art Nacht und Morgen, früh einsteigen, anderes Bett, spät und am Abend, nicht vor der Wüste, Wolkenbett, je Bett-Art die ganze Fahrt bis an den Halt am Strand, jede Reihenfolge der Steine, Ziel eines Pfeils, Neuladen mitten im Ritual, zu Fuß, Töne und Farben, Lage der Steine für alle Betten und nicht im Schatten des Tors). Angepasst: `mitwachsen-stories.test.ts`, `mitwachsen.test.ts`, `mitwachsen-wasser-live.test.ts` (Tor), `mitwachsen-dev.test.ts` (alle sieben Betten), `mitwachsen-wasser-tiere.test.ts` (Modelle der Otter), Listen der Töne in `sand-toene.test.ts` und `wald-toene.test.ts`.

## W12: Messen und Schalter an (#235, 28.12.2026)

Entscheidung des Vaters am 27.12.2026: „wasserwelt komplett bauen und anschalten“. Muster war Aufgabe 14 der Wüste ([wuestenwelt.md](wuestenwelt.md)). `WASSER_LIVE` ist an; die freie Fläche bleibt bei „mit“ (Standard).

### Gebaut

- **Schalter an** (`src/data/games/mitwachsen-live.ts`): Das Muscheltor öffnen die Otter nach der Wüste (`opens` als Getter: `{ key: 'otter', after: 'sand' }`), die Gegend `wasser` hat ihren Platz hinter dem Garten oben, vor der Grotte.
- **Alte Spielstände** ohne Migration und ohne neues Format: Wer nach der Wüste schon jede Art vor der Wasserwelt getroffen hat, bekommt das Paket der Wasserwelt schon vor dem Tor (`wasserWanted`) und die Otter beim nächsten Einschlafen in irgendeinem Bett (W11). Im Browser gesehen, 2D und 3D, Seed 1: Tor zu, rosa Muschel auf der Decke, morgens Otter und Muschelboot am Bett, Fahrt, Wellensteine, Wand sinkt, Ankunft am Strand, nach dem Neuladen bleibt das Tor offen; keine Fehler.
- **Tests, die die Wasserwelt als „aus“ nahmen**, nehmen dafür jetzt die Pilzwelt (Tor, das nie aufgeht) oder halten sie mit `withoutLive('wasser', …)` zurück (Vergleich ohne). `tryLive('wasser', false)` nimmt nur den Blick hinein zurück, schaltet eine freigeschaltete Welt aber nicht ab.

### Die Abdrücke (bewusst neu gesetzt)

Feld für Feld verglichen (Seeds 1, 2, 7, 16, 28, 42, 96, 123, 320, 339, 367, 588, 640, 861, Welt des Kindes und nackte Welt): Es ändern sich genau die **27 Felder Klippe am Ende des Gangs hinter dem Muscheltor** (im Land der Wasserwelt, wo ohne Paket der Rand liegt) und `World.worlds` bekommt `wasser`. Spawn, Steine, Portale, Wegsteine und Zuhause bleiben. In 15 Seeds (48, 125, 209, 408, 539, 566, 628, 660, 705, 745, 786, 788, 837, 851, 874) **rückt die Grotte** samt Gleis weiter hinaus (Grotten-Liste aus W1, Abschnitt oben); in 48 ändern sich so 1128 Felder, alle in der Wasserwelt (wo vorher die Grotte lag) oder in der Grotte und an ihrem Gleis. Keine andere Welt bewegt sich. Jeder neue Abdruck steht mit „#235 W12: Wasserwelt freigeschaltet …“ und dem alten Wert im Test. Die alten Abdrücke ohne Wasserwelt prüfen `mitwachsen-wasser-live.test.ts` und die Tests der Welt vor der Wüste weiter mit `withoutLive`.

Geprüft über 900 Seeds mit allen Paketen: Jede Grotte bleibt zu Fuß erreichbar und behält ihr Gleis bis Bahnhof Fledermaus; keine Lage stößt an eine andere.

### Gemessen

Bau im Container (`npm run build`, dann `verify:bundles` und `verify:pwa`):

| Was | gemessen | Grenze | Luft |
| --- | --- | --- | --- |
| Welt-Paket Wasser (samt 3D) | 153,4 KB | 168,5 KB | 9 % |
| Spiel beim Laden (`index.html`) | 309,1 KB | 339,1 KB | 9 % |
| vorab gespeichert ohne Three.js | 1855,0 KiB | 1919,1 KiB | 3,3 % |

Überall mehr als 3 % Luft: Nach der Regel (anheben erst unter 3 %, dann auf gemessen + 10 %) bleibt jede Grenze, wie sie ist.

**Messen auf Jonas' Tablet** ist vorbereitet und gehört dem Vater: Anleitung [wasserwelt-messen.md](wasserwelt-messen.md) (Adressen mit `&messen=1`, Stellen: Bett, See, Rutsche, Glasbodenboot, Muschelboot, Öffnung; Welt-Code gegen die Grotten-Liste). Die See-Probe (`&probe=glanz`) bleibt, bis dort gemessen ist.

### Selbst entschieden (nächst am Issue)

1. **Längere Wege zur Grotte** in den 15 Seeds: wie in W1 entschieden („so lassen“, Option 1); der Vater hat nichts anderes gesagt. Längster Boden-Weg in 1 bis 300: 95 Felder (Seed 209).
2. **Kein neues Format, keine Migration** (Spielstände dürfen verloren gehen, sie gehen aber nicht).

### Offen

- Messen auf Jonas' Tablet (Vater) nach [wasserwelt-messen.md](wasserwelt-messen.md); zeigt sich dort etwas, die Rückfälle aus W3 (tiefes Wasser undurchsichtig) und W7 (Spirale kürzen).
- Text der Tor-Geschichte vom Vater freigeben lassen (aus W11).
- Spieltest mit Jonas.

### Tests

`mitwachsen-wasser-live.test.ts` (umgebaut wie bei der Wüste: Schalter an, neue Abdrücke mit Schalter, alte ohne über `withoutLive`, Feld für Feld nur im Land der Wasserwelt oder an der Grotte), `mitwachsen-otter.test.ts` („Freigeschaltet: das Muscheltor geht für das Kind auf, über Schlaf, und bleibt gespeichert“, ohne Schalter), Browser-Test „Spiel: Wasserwelt für das Kind – nach der Wüste kommen die Otter beim Einschlafen, gespeichert, ohne Fehler“. Neue Abdrücke in den Tests der anderen Welten (`-live`, `stage`, `wegweiser`); `mitwachsen-abstand-ferne.test.ts` jetzt samt Wasserwelt, `mitwachsen-welten-ferne.test.ts` hält Wüste und Wasserwelt zurück. Angepasst: `behind`, `dev`, `guide`, `state`, `world`, `mitwachsen.test.ts`, `wasser-tiere`, `kessel` (Durchgänge samt Muscheltor).

## R3a: Tretboot, Teil 1 (#336, 29.12.2026)

Rückmeldung des Vaters vom 28.12.2026, Punkt 4 (Hub-Seite „Rückmeldung 28.12.“), entschieden am 29.12.2026: Der See reicht an einer Seite bis an die Klippe, man kommt zu Fuß nicht herum; das Land bleibt so, Jonas kommt mit einem Tretboot bis an die Klippe. Es ist die erste und einzige Ausnahme von „gelenkt wird nie“ (nur dieses Boot, nur auf dem Wasser, kein Scheitern), es fährt auch unter der Plankenbrücke hindurch. Teil 1 mit Platzhalter-Bild; Pelikankopf, Glitzi auf dem Kopf und der Name „Plitsch“ im Bild kommen mit R3b. Regeln und Tests: Spezifikation, Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“.

### Gebaut

- **Steg und Bogen** im Grundriss (`WASSER.tretboot`, `mitwachsen-wasser.ts`): ein Steg aus drei Planken am Weststrand links am Brückenkopf, an die Brücke gelegt; die Reihen v −32 und −31 der Brücke liegen eine Stufe höher, ohne Säule, darunter Wasser (`ARCH`, Bild `archBoxes` in `mitwachsen-wasser-look.ts`).
- **Regeln** `worlds/wasser/mitwachsen-tretboot.ts` (rein; Gebiet, Anstoßen und Weg allein in `mitwachsen-tretboot-gebiet.ts`, Spielstand in `mitwachsen-tretboot-stand.ts`): Gebiet, Einsteigen, Lenken mit den Pfeilen, sanft auslaufen, weich drehen, bremsen vor jedem Hindernis, sacht schaukeln beim Anstoßen, aussteigen am Steg (Antippen, Bettzeit) oder an Strand und Wiese, das leere Boot gleitet zurück; Seekuh und Delfin trifft man auch vom Boot. Als Haken `rules.herald` des Pakets (vor allen anderen), Stand in `packs.wasser.tretboot`.
- **Bild** `mitwachsen-tretboot-look.ts`, Modell `src/data/games/worlds/wasser/mitwachsen-tretboot-model.ts`: rundes Boot in Meertürkis und Creme, Schaufelrad, goldene Leiste bis zur ersten Fahrt, das Kind sitzt darin und dreht sich mit dem Bug; elf Bojen. Im Kern ein kleiner Schalter `RideBody.sits` (mit `carry`): Die Figur sitzt im Modell, der Kern zeichnet sie nicht noch einmal stehend (2D und 3D).
- **Glitzi** führt zum Boot, bis es einmal gefahren ist (`TRET_SIGHT`, still).

### Gemessen

- Weg vom Bett zum Steg: 35 Schritte, in allen vier Lagen des Tors gleich (Test je Seed; vor der Entscheidung vom 29.12.2026: 46, nach dem ersten Umzug 37).
- Gebiet: 474 Felder, in allen geprüften Seeds gleich; kein Feld näher als 2 Felder an der Runde des Glasbodenboots.
- Im Browser (Seed 1, 1024 × 768, über den Steg ins Boot, unter dem Bogen hindurch, nach Norden bis ans Ufer der Insel, das leere Boot zurück): je Takt der glatten Uhr höchstens 0,170 Drehung (Grenze `TURN_TICK` 0,17) und 0,64 Felder (Grenze 0,8); je Bild höchstens 0,12 Felder in 2D (60 Bilder je s) und 0,21 in 3D (Software-WebGL, bis 50 ms je Bild). In Wanduhr-Zeit schwanken Drehung und Tempo je Bild mit der gemeinsamen glatten Uhr (sie holt sanft auf, `PULL_MS`), wie bei jedem Fahrzeug.
- Bundle: Welt-Paket Wasser 167,3 KB (0,7 % Luft unter 168,5 KB), vorab gespeichert ohne Three.js 2 011,9 KiB (2,2 % Luft unter 2 057,9 KiB): beide nach der Regel auf gemessen + 10 % (184,0 KB und 2 213,1 KiB).
- Abdrücke der Welt des Kindes mit der Wasserwelt bewusst neu gesetzt (Steg und Bogen): `mitwachsen-wasser-live.test.ts`, `mitwachsen-pilz-live.test.ts`.

### Selbst entschieden (nächst am Issue)

1. **Steg am Brückenkopf, Seekuh versetzt** (Vater, 29.12.2026: „Näher, Seekuh versetzen“): Zuerst lag der Steg 46 Schritte vom Bett mitten an der Brücke gegenüber dem Bogen, weil die Seekuh [−9, −35] am Brückenkopf über einen Steg dort getrieben wäre. Jetzt treibt sie bei [−9, −27] an der Brücke (zu Fuß von der Brücke und vom Westufer der Insel zu treffen, vom Boot auch, Test), und der Steg liegt links am Brückenkopf, an die Brücke gelegt (u −8 … −7, v −38 … −37, drei Planken, das vierte Feld ist Strand), 35 Schritte vom Bett. Der Vater bat im PR #343 um „etwa 30 Schritte“: Das geht nicht, ohne das Land zu ändern, und das Land bleibt. Das Ufer des Sees liegt mindestens 23 Reihen vom Bett, das Ufer westlich des Brückenkopfs mindestens 34 Schritte, der Fuß der Brücke 31 bis 32. Darum liegt der Steg jetzt ohne Feld Wasser an der Brücke (vorher eins dazwischen, 37 Schritte).
2. **Abstand zu Seekuh und Delfin:** Das Gebiet hält 2 Felder (Mitte zu Mitte) von jeder festen Stelle eines Schwimmers, so streift das Boot keinen Körper; an der Seekuh vorbei bleibt westlich ein schmaler Streifen.
3. **Bogen statt hoher Brücke:** Nur zwei Reihen der Brücke heben sich um eine Stufe (eine Stufe hinauf und hinab für die Figur, wie jede Stufe); die übrigen Felder bleiben feste Pfeiler.
4. **Gegen das Ufer heißt aussteigen:** Wer den Pfeil zum Ufer hält, steigt aus, sobald das Boot anliegt (Strand, Wiese, eigener Steg; nie Brücke, Fels, Riff). So kommt das Kind auch an der Insel und an der Klippe an Land.
5. **Weg allein zum Steg probt wie das Fahren:** Mit dem neuen Steg blieb das leere Boot an der Ecke vor der Seekuh [−9, −30] hängen: Der Weg allein (`clear`) probte alle 0,1 Felder und sah die Ecke als frei, das Fahren (`freeAhead`) probt alle 0,05. Jetzt probt `clear` mit `freeAhead`, beide sehen dasselbe (Test „allein zum Steg von überall im Gebiet“ in allen Seeds).

### Offen

- R3b: das Aussehen (Pelikankopf, Glitzi auf dem Kopf, Name „Plitsch“) und ein leiser Ton beim Ein- und Aussteigen, falls gewünscht (heute still). Erledigt mit R3b (Abschnitt unten).
- Spieltest mit Jonas: Wie fühlt sich das Lenken an, ist das Auslaufen lang genug?

### Tests

`worlds/wasser/mitwachsen-tretboot.test.ts` (Steg und Gebiet in allen vier Lagen des Tors, Bojen, Bogen, Einsteigen zu Fuß und per Antippen, Lenken, Auslaufen, Tipp, Anstoßen still, Aussteigen am Steg, an Strand und Wiese, zur Bettzeit, allein zum Steg von überall, Zufallsfahrten, Bild für Bild, Bild, Laden), `mitwachsen-wasser-plan.test.ts` und `mitwachsen-wasser.test.ts` (Bogen eine Stufe höher, Bretter quer), Abdrücke in `mitwachsen-wasser-live.test.ts` und `mitwachsen-pilz-live.test.ts`.

## R3b: Tretboot, Teil 2 (#336, 30.12.2026)

Teil 2 des Tretboots nach der Hub-Seite „Rückmeldung 28.12.“, Punkt 4, Empfehlung A (vom Vater am 29.12.2026 so entschieden): das Aussehen und die Erlebnisse unterwegs. Regeln und Tests: Spezifikation, Abschnitt „Die Wasserwelt (#336 R3b: Tretboot, Teil 2)“.

### Gebaut

- **Pelikan-Boot** (Modell `mitwachsen-tretboot-model.ts`): vorn ein freundlicher Pelikankopf auf langem Hals (weiß, breit und flach, Augen und Bäckchen auch oben, so liest man ihn aus der Kamera von oben; langer, breiter Schnabel, daneben die Tasche in Pfirsich), Flügel an den Seiten, hinten das Schaufelrad in Meertürkis, das sich beim Fahren dreht. Eigene Grafik, anders als Muschelboot und Glasbodenboot, in 2D und 3D dieselben Teile. Goldene Leiste nur bis zur ersten Fahrt.
- **Unter dem Bogen duckt sich der Pelikan** (`poseAt` in `mitwachsen-tretboot-look.ts`), Stufe um Stufe nach dem Abstand zum Bogen (11 Stufen, je Bild höchstens eine, kein Sprung), so streifen Kopf und Glitzi nichts.
- **Glitzi sitzt auf dem Kopf**: neues Feld `State.perch` (nicht gespeichert), das Paket der Wasserwelt setzt es, solange das Kind im Boot sitzt; Glitzi sitzt dann mit (`perchIn` in `worlds/wolken/mitwachsen-drache.ts`), Platz im Körper über `RideBody.spare` (`tretSpare`): klein und längs hinten auf dem Kopf, Augen, Bäckchen und Schnabel bleiben frei.
- **Seerosenfeld** (`WASSER.tretboot.seerosen`, `worlds/wasser/mitwachsen-tretboot-see.ts`, Bild `mitwachsen-tretboot-see-look.ts`): zehn Knospen und acht Blätter im Westteil; hindurchfahren öffnet die Blüten, sie bleiben offen bis zum Abend (`packs.wasser.seerosen`), am Morgen wieder Knospen (`dawn` des Pakets). Fertig aufgegangene Blüten stehen als `OPENED` im Spielstand, so spielt ihr Aufgehen nach dem Laden nie wieder.
- **Klippe**: einmal je Ankunft tropft es vom Fels neben dem Boot ins Wasser, und drei Fische springen vor dem Bug, still (`cliffOf`, `cliffBodies`; die Fische aus `fishParts` des Wasserfalls).
- **Seekühe und Delfine aus der Nähe**: Die Seekuh hebt den Kopf, ein Delfin hinter den Bojen springt, je Tier einmal je Ankunft (`greetSwimmer` in `mitwachsen-wasser-schwimmer.ts`, jetzt mehrere Grüße zugleich).
- **Ton**: nur ein weiches „Plitsch“ beim Ein- und Aussteigen (`PLITSCH`, `tretScore`), sonst still.
- **Messung** `SPOT=tretboot` in `scripts/measure-wasser.ts`: auf dem Steg (mit `STILL=1`) oder im Boot hin und her im Westteil.

### Gemessen

- **Bildrate** mit `SPOT=tretboot PROBES= node scripts/measure-wasser.ts` (2 CPUs `taskset -c 0,1`, 960 × 540, Software-WebGL im Container, Seed 1, je Lauf 12 s): 3D am Steg 34,2 Bilder je s, unterwegs 32,0 (Abstand p50 33,3 ms, 0,39 und 0,40 ms in `render`); 2D am Steg 60,0, unterwegs 59,9 (1,18 und 1,57 ms in `draw`). Wie Muschelboot und Glasbodenboot; auf Jonas' Tablet nachmessen.
- **Bundle**: Welt-Paket Wasser 178,0 KB von 184,0 KB (3,3 % Luft, nach dem Review), Wolken 121,4 KB von 125,2 KB (3,0 %), Spiel 322,5 KB von 339,1 KB: keine Grenze angehoben.
- **Lint-Grenze** `mitwachsen-state.ts`: 633 Zeilen (ein Feld `perch` über der Grenze 632), nach der Regel auf gemessen + 5 % angehoben (665).

### Selbst entschieden (nächst am Issue)

1. **Kein Schriftzug „Plitsch“**: Jonas liest noch nicht, und kein Fahrzeug trägt im Bild einen Namen. Der Name steckt im Ton beim Ein- und Aussteigen und im Text.
2. **Langer Hals**: Ein Kopf auf Höhe des Bords verschwand von hinten ganz hinter dem Kopf des Kinds. Aufrecht ragt er jetzt darüber; unter dem Bogen duckt er sich (geduckt passt er samt Glitzi darunter, Test).
3. **Glitzi klein und längs hinten auf dem Kopf** (seit dem Review): Quer verdeckte er aus der Kamera von oben das ganze Gesicht. Längs und schmal (Maß 0,16) sitzt er hinten, Augen und Bäckchen liegen neben ihm; der Kopf senkt sich zuerst vorn, so ragt er nie in das Gesicht des Kinds (Test).
4. **Fische vor dem Bug, aber nie im Fels**: Zeigt der Bug zur Felswand, springen sie auf der Seite zum offenen Wasser.
5. **Seerosen schließen am Abend und im Schlaf**: „offen bis zum Abend“; am Morgen eines neuen Spieltags sind alle wieder Knospen.
6. **Gruß der Schwimmer nur im Bild**: Seekuh und Delfin grüßen das Boot ohne Ton (Ton nur „Plitsch“); treffen (Herz, Karte) wie bisher in R3a.

### Offen

- Spieltest mit Jonas: Findet er Seerosen, Klippe und Delfine? Ist der Pelikan freundlich genug?
- Bildrate auf Jonas' Tablet am Steg und unterwegs.

### Tests

`worlds/wasser/mitwachsen-tretboot-see.test.ts` (Pelikan-Boot, Haltungen am Bogen, Schaufelrad, Seerosen in allen Seeds, Aufgehen und Schließen, Bild, Klippe in allen Seeds, Seekühe, Delfine, Töne), Kern-Test `src/scripts/games/mitwachsen-tretboot-glitzi.test.ts` (Glitzi an Bord, Landung, Maß unter dem Bogen), angepasst `worlds/wasser/mitwachsen-tretboot.test.ts` (Ton beim Ein- und Aussteigen).
