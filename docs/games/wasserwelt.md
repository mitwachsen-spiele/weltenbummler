# Die Wasserwelt: Plan

Im Repo seit W0 (Tracking #235). **Status: im Bau hinter `WASSER_LIVE` (aus). W0 gebaut (Platz und Schalter).** Die achte Welt, nach der Wüste. Konzept mit Skizzen im Hub-Artefakt „larmic.de und Mitwachsen“, Seite „Wasserwelt öffnen“ (`wasserwelt-oeffnen.html`, ersetzt den alten Entwurf „Wasser-Welt öffnen“ vom 20.11.2026). Am 23.12.2026 entschieden: alles wie empfohlen. Der Vater sagte am 24.12.2026 „Wasserwelt starten“. Im Code heißt die Gegend `wasser`, im Spiel „Wasserwelt“.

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

- Für das Kind ändert sich nichts, solange `WASSER_LIVE` aus ist (Abdruck-Test `mitwachsen-wasser-live.test.ts`). Freigeschaltet wird zuletzt (W12), erst wenn `SAND_LIVE` an ist (seit 25.12.2026).
- Fahrten so geschmeidig wie Zug und Schlitten, ruhiger Ton, nichts im Takt, Gold nur für Aktionen, eigene Grafik, 2D und 3D. Sichtbares wird im echten Spiel geprüft.
- Je Lieferung ein Branch `feat/235-wasser-<n>`; Gate ist die Pipeline auf GitHub, lokal nur die schnellen Prüfungen. Höchstens zwei Bau-Agenten gleichzeitig.

## Lieferungen

| Nr. | Lieferung | Inhalt | nach |
| --- | --- | --- | --- |
| W0 | Platz und Schalter (**gebaut**, unten) | Gegend, Schalter und Raum mit freier Fläche, Abdruck-Test; Grotten-Verschiebungen über Seeds 1–900 mit und ohne Fläche; See-Probe für die Bildrate | Wüste Aufgabe 10, P3a |
| W1 | Grundriss | See, Insel, Strand, Stege (`'steg'`), Brücke und Bettplatz; alles zu Fuß erreichbar, höchstens 80 Schritte, keine Sackgassen; dazu die offenen Punkte aus W0 (Fälle ohne Platz, Grotte in 660) | W0 |
| W2 | Riff als Rand | 2D, 3D und Kontrast | W1 |
| W3 | Wasserbild | Schimmern, Schaum, Glanz in 2D, Bildrate am Bett und über dem See (nur, wenn die Probe aus W0 gut war) | W1 |
| W4 | Zuhause | Pfahlhaus mit Bett, Tröge, Kokosnüsse und Seegras, die langsam nachwachsen | W1 |
| W5 | Tiere | 8 × 4; Schwimmer an festen Stellen in Treffweite vom Ufer, Treffen vom Boot über `onTick`; Prüfung auf doppelte Arten über alle Gegenden | W1 |
| W6 | Orte, die antworten | Leuchtturm, Wasserfall, Fischschwarm, Gezeitenbecken, Schilf, Flaschenpost | W4, W5 |
| W7 | Muschelrutsche | ins Planschbecken; `bath` wird nicht umbenannt, der Abdruck der Lava-Welt bleibt | W1 |
| W8 | Glasbodenboot | Schleife mit Halten an den Stegenden, Aussteigen nie ins Wasser, Fenster unter Wasser in 3D und 2D | W1 |
| W10a | Umbau | Weg und Öffnungsfahrt des Seglers allgemein ins gemeinsame Modul für Pakete; Segler-Tests bleiben grün | Wüste Aufgabe 10 |
| W10b | Muschelboot | Pendel und Öffnungsfahrt von 7 Bett-Arten, Mess- und Nachbesserungsrunde für enge Kurven | W10a, W1 |
| W11 | Öffnen | Otter, `GATES`, `CARRIER`, `OPENING`; Muschel auf der Decke, Wellensteine, neue Tor-Geschichte | W10b |
| W12 | Messen und Schalter an | Messen auf Jonas' Tablet, Spec und Doku, `WASSER_LIVE` an | alle, `SAND_LIVE` an |

## W0: Platz und Schalter (#235, 25.12.2026)

Für das Kind ändert sich nichts: `WASSER_LIVE` ist aus, das Muscheltor geht nie auf, und die Welt des Kindes ist Feld für Feld dieselbe wie auf `main` (Abdruck-Test). Muster war die Aufgabe 0 der Wüste (#217): Schalter, Gegend, Raum und Tests wie dort, die Hilfen der Tests gemeinsam (`roomFrame`, `roomFields` in `test-worlds.ts`, auch vom Test der Wüste genutzt).

### Schalter und Gegend

- `src/data/games/mitwachsen-live.ts`: `LIVE_IDS` = `wolken`, `lava`, `wald`, `sand`, `wasser`; `WASSER_LIVE` ist aus (bis W12). `liveOn('wasser')`, `tryLive('wasser')` wie bei den anderen Welten.
- Entwickler-Schalter `?entwickler=wasser`: schaltet `WASSER_LIVE` nur für diese Seite an (`livesIn`), holt das Paket der Wasserwelt (`LOADERS.wasser`, `worlds/wasser/`) und speichert nichts. Bis W1 hat die Wasserwelt keine Welt und kein Pfahlhaus: Die Figur wacht im Bett der Lichtung auf, hinter dem Muscheltor liegt ihr Platz (am Ende des Gangs eine Klippe), das Tor bleibt zu, auch mit `&tor=1`.
- Gegend `wasser` in `REGION_IDS`/`REGIONS` hinter dem Garten oben (#255 X1b) und vor `hoehle` (`WASSER_REGION` in `src/data/games/mitwachsen-wasser.ts`): zwischen Wüste und Höhle, wie das Konzept es will; Pyramide und Garten (Gegenden in einer Gegend ohne eigenen Platz) bleiben davor. Name „Wasserwelt“, noch ohne Tiere (die acht Arten kommen mit W5), `live: 'wasser'`, `aside` 5, `asideFrom` 4, `yields` und `wayClear` wie die Wüste. Platzhalter für das Zuhause (`HOMES.wasser`, Tröge bei (−4, 3) und (4, 3), Unterstand hinter dem Bett), Verteilung der Tiere (`SCATTER`, `SPREAD`) und Funken (`SPARKS.wasser`: Glanz, Weiß und Muschelrosa aus den Farben des Muscheltors, kein Gold); W4 baut das Zuhause.
- `OPENING`: Kein früherer Bote fragt nach Arten der Wasserwelt (`wasser` steht in jeder Liste); für die Otter zählt jede Welt außer ihr (`OPENING.wasser` = `['wasser']`). Die genaue Bedingung („alle Arten der Wüste getroffen“) bringt W11.
- Der Geheimort Riff (#255, `STAGE_PLACES`) hängt seit W0 am Schalter seiner Welt (`world: 'wasser'`), wie die Pyramide an der Wüste; `RIFF_LIVE` bleibt aus.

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

**Offen für W1:** In den 3 Seeds ohne Platz (209, 745, 851) eine Lage suchen, deren Weg frei bleibt (wie Aufgabe 2 der Wüste für 140, 320 und 628, etwa mit größerer Suche `WAY_REACH`/`WAY_SIDE` oder einem schmalen Steg); in 660 die Grotte erreichbar halten, falls die freie Fläche bleibt. Den Weg vom Gang zum Pfahlhaus messen (Konzept: 8 bis 10 Schritte, höchstens 20): Der Steg ist wie bei Wald und Wüste oft länger als 20 Reihen; das Muschelboot fährt ihn (wie der Segler).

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
