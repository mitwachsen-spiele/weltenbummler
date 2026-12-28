# Der Pilzwald: Plan

Im Repo seit PZ0 (Tracking #298). **Status: im Bau hinter `PILZ_LIVE` (aus). PZ0 (Platz und Schalter) und PZ1 (Grundriss) gebaut.** Die achte und letzte Welt, nach der Wasserwelt. Konzept mit Skizzen im Hub-Artefakt „larmic.de und Mitwachsen“, Seite „Pilzwelt öffnen“ (`pilzwelt.html`, Planung vom 25.12.2026). Am 27.12.2026 entschieden: alles wie empfohlen. Im Code heißt die Gegend `pilze` wie ihr Tor, im Spiel „Pilzwald“; im Text für die Eltern beides.

## Kurz gesagt

Hinter dem Pilztor liegt ein heller, weicher Wald aus Riesenpilzen auf lila Moos, mit roten, blauen und orangen Hüten. Keine Bäume: Die Pilze sind die Bäume. In der Mitte steht der Weltenpilz mit einer Rampe außen um den Stiel, ein Ringweg aus hellem Erdpfad führt um ihn herum, das Bett steht unter einem großen Schirmpilz. Ringsum schließt ein Pilzwall mit Moosbank die Welt ab. Hat das Kind alle Arten der Wasserwelt getroffen und schläft, sitzt nachts eine kleine Schnecke mit glimmendem Haus auf der Decke; am Morgen wartet **Schnecke Schnirkel** mit dem **Blattwägelchen** am selben Bett. Weil mit dem Pilzwald die Reise durch alle Welten fertig ist, kommt etwas Besonderes dazu: der Rückblick auf dem Weltenpilz und das Fest auf der Lichtung.

## Entscheidungen (27.12.2026, alles wie empfohlen, aus #298)

- **Reihenfolge:** achte und letzte Welt, nach der Wasserwelt. Eine neunte Welt ist nicht geplant.
- **Öffnen über Schlaf:** alle Arten der Wasserwelt getroffen, dann Schlaf in irgendeinem Bett. Nachts eine kleine Schnecke mit glimmendem Haus auf der Decke; am Morgen wartet Schnirkel mit dem Blattwägelchen am selben Bett, Glitzi oben auf ihrem Haus. Tempo wie Zug und Schlitten. Am Tor tritt das Kind auf den blauen Pilzhut, Schnirkel rollt mit den Fühlern die Ranken auf.
- **Name des Fahrzeugs:** „Schnirkel“ (im Plan vorher „Mo“; Regel: keine Namen, die wie echte Vornamen klingen).
- **Tiere (8 × 4):** Kristallschnecke, Spitzmaus, Marienkäfer, Rotkehlchen, Kröte, Hirschkäfer und die zwei eigenen Wesen Hütchen und Pustling. Schnirkel ist Bote und steht nicht in der Leiste.
- **Futter:** Walderdbeeren, nie Pilze.
- **Rot:** Fliegenpilzrot nur auf Hüten und beim Marienkäfer, kein Feuer.
- **Weltenpilz** mit Rampe, begehbarem Hut und **Hutrutsche** ins Moospolster; **Pilzkarussell** im Tanzkreis als ruhige Rundfahrt.
- **Das Besondere (Variante A):** Beim ersten Aufstieg auf den Weltenpilz leuchtet an jeder Kurve eine Welt der Reise auf. Hat das Kind alle Pilz-Arten getroffen und geschlafen, holt Glitzi es am Morgen zum Fest auf die Lichtung: Die Boten aller Welten sitzen einen Tag dort und gehen abends heim, die Wimpelkette der acht Welten bleibt für immer über dem Bett, einmal erzählt der Gute-Nacht-Stein die ganze Reise. Ruhig, ohne Fanfare.
- **Geheimort Lichternetz (X7):** unter dem Wald, Hutklappe am Fuß des Weltenpilzes, achter und letzter Ort der Tür-Kette; Wesen Glimmer, Knollos und die Schleierdame; `FERNE` wächst um eine Spalte nach Osten.
- **Bauen:** nach der Wasserwelt; höchstens zwei Bau-Agenten; der Geheimort nach dem Biberbau (#255 X6).

### Feste Regeln für jede Lieferung

- Für das Kind ändert sich nichts, solange `PILZ_LIVE` aus ist (Abdruck-Test `mitwachsen-pilz-live.test.ts`). Freigeschaltet wird zuletzt (PZ15), nur nach dem Wort des Vaters.
- Fahrten so geschmeidig wie Zug und Schlitten, ruhiger Ton, nichts im Takt, Gold nur für Aktionen, eigene Grafik (nichts aus Minecraft oder Hytale), 2D und 3D. Sichtbares wird im echten Spiel geprüft.
- Keine Namen, die wie echte Vornamen klingen: Neues bekommt erfundene Wörter.
- Je Lieferung ein Branch `feat/298-pilz-<k>`, PRs „Teil von #298 (PZk)“; Gate ist die Pipeline auf GitHub, lokal nur die schnellen Prüfungen. Höchstens zwei Bau-Agenten gleichzeitig.

## Lieferungen

| Nr. | Lieferung | Inhalt | nach |
| --- | --- | --- | --- |
| PZ0 | Platz und Schalter (**gebaut**, unten) | Gegend, `PILZ_LIVE` aus, Abdruck-Test, Messung der gerückten Welten über Seeds 1–900, Abstands-Tests der Geheimorte, Pilz-Probe für die Bildrate | #235 W0 |
| PZ1 | Grundriss `pilzPlan` (**gebaut**, unten) | Vorplatz, Ringweg, Mitte, Zonen, Teich; alles zu Fuß, höchstens 80 Schritte; dazu die offenen Punkte aus PZ0 | PZ0 |
| PZ2 | Rand Pilzwall | mit Moosbank, 2D, 3D und Kontrast | PZ1 |
| PZ3 | Zuhause | Pilzbett unter dem Schirmpilz, Tröge, Walderdbeeren, Durchsicht des Huts | PZ1 |
| PZ4 | Pilze und Füllung | Riesenpilze in drei Farben, kleine Pilze, Hüte durchsichtig über der Figur, Bildrate | PZ1 |
| PZ5 | Weltenpilz | Rampe, Hut begehbar, acht Flecken (noch ohne Rückblick) | PZ4 |
| PZ6 | Tiere | 8 × 4 mit Tönen, Begrüßung, Lieblingsorten, Prüfung auf Dopplung | PZ1 |
| PZ7 | Orte, die antworten | Hüpfhüte, Pustepilze, Tanzkreis, Tauteich, Krötenstein, Glitzerspur, Pilze sprießen | PZ3, PZ6 |
| PZ8 | Hutrutsche | vom Weltenpilz ins Moospolster | PZ5 |
| PZ9 | Pilzkarussell | Fahrart „drehen am Ort“, Glätte-Test, Aussteigen per Tippen | PZ7 |
| PZ10 | Schnirkel und Blattwägelchen | Modell, Pendel Lichtung ↔ Pilzbett, Glitzis Platz, Tempo wie Zug und Schlitten, Mess- und Nachbesserungsrunde für enge Kurven; der gemeinsame Weg-Baustein aus #235 W10a | PZ3 |
| PZ11 | Öffnen | Nachtschnecke, Schnirkel am Bett, Öffnungsfahrt von allen acht Bett-Arten, Ritual am Pilztor, `GATES`, `CARRIER`, Tor-Geschichte | PZ10 |
| PZ12 | Tag, Abend, Nacht | Tau, Nieselregen mit Unterstand, Glimmen am Abend, Leuchten in der Nacht, Sporen | PZ4, PZ7 |
| PZ13 | Das Besondere | Rückblick auf dem Weltenpilz, Fest auf der Lichtung mit Boten, Wimpelkette, Reise-Geschichte; Messung Ladezeit und Bildrate | PZ5, PZ11, PZ12 |
| PZ14 | Review der ganzen Welt | mit Bildern (2D und 3D), Nachbesserungen | alle davor |
| PZ15 | Messen und Schalter an | Messen auf Jonas' Tablet, Spec und Doku, `PILZ_LIVE` an; nur nach dem Wort des Vaters | PZ14, `WASSER_LIVE` an |
| X7 | Lichternetz | Geheimort, eigenes Paket, eigener Schalter: Platz in `FERNE` erweitern, Hutklappe, vier Zonen, drei Wesen, Geschichte, Moosnest, Geheimweg, Andenken, Schild am Wegweiser; in Schritten a–f wie in #255 | #255 X6, PZ5 |

## PZ0: Platz und Schalter (#298, 28.12.2026)

Für das Kind ändert sich nichts: `PILZ_LIVE` ist aus, das Pilztor geht nie auf, und die Welt des Kindes ist Feld für Feld dieselbe wie auf `main` (Abdruck-Test). Muster war W0 der Wasserwelt (#235): Schalter, Gegend, Raum und Tests wie dort, mit denselben Hilfen der Tests (`roomFrame`, `roomFields` in `test-worlds.ts`).

### Schalter und Gegend

- `src/data/games/mitwachsen-live.ts`: `LIVE_IDS` = `wolken`, `lava`, `wald`, `sand`, `wasser`, `pilze`; `PILZ_LIVE` ist aus (bis PZ15). `liveOn('pilze')`, `tryLive('pilze')` wie bei den anderen Welten. `WASSER_LIVE`, `SAND_LIVE` und die Schalter der Geheimorte bleiben, wie sie sind.
- Entwickler-Schalter `?entwickler=pilze`: schaltet `PILZ_LIVE` nur für diese Seite an (`livesIn`), holt das Paket des Pilzwalds (`LOADERS.pilze`, `worlds/pilze/`) und speichert nichts. Bis PZ1 hat der Pilzwald keine Welt und bis PZ3 kein Pilzbett: Die Figur wacht im Bett der Lichtung auf, hinter dem Pilztor liegt sein Platz (am Ende des Gangs eine Klippe), das Tor bleibt zu, auch mit `&tor=1`.
- Gegend `pilze` in `REGION_IDS`/`REGIONS` hinter der Wasserwelt und vor `hoehle` (`PILZE_REGION` in `src/data/games/mitwachsen-pilze.ts`): die Gegend mit `bend` bleibt die letzte. Name „Pilzwald“, noch ohne Tiere (die acht Arten kommen mit PZ6), `herd` 4, `live: 'pilze'`, `aside` 5, `asideFrom` 4, `yields`, `wayClear` und `rescues` wie die Wasserwelt seit W1: Die früheren Welten rücken seinetwegen nicht, er meidet Wald, Wüste und Wasserwelt; findet er so keine Lage, rückt er trotzdem, und die Grotte rückt. Platzhalter für das Zuhause (`HOMES.pilze`: Tröge bei (−4, 3) und (4, 3), der Hut des Schirmpilzes hinter dem Bett als Unterstand), Verteilung der Tiere (`SCATTER`, `SPREAD`, Salz 90); PZ3 baut das Zuhause.
- `BED_ORDER` (mitwachsen-bedside.ts): `pilze` zuletzt, nach `wasser`. Schnirkel (PZ11) wartet an allen acht Bett-Arten davor; die Fahrzeuge davor (Traktor, Segler, Muschelboot) behalten ihre Betten.
- `OPENING`: Kein früherer Bote fragt nach Arten des Pilzwalds (`pilze` steht in jeder Liste); für Schnirkel zählt jede Welt außer dem Pilzwald (`OPENING.pilze` = `['pilze']`). Die genaue Bedingung („alle Arten der Wasserwelt getroffen“) bringt PZ11.
- Funken beim Einzug eines Tiers (`SPARKS`): Der Schlüssel `pilze` gehört heute dem Futter der Grotte (Pilze in der Pilzschale); bevor PZ6 die Tiere einziehen lässt, braucht der Pilzwald einen eigenen Eintrag ohne diesen Zusammenstoß.

### Raum (`PILZE_ROOM`, `src/data/games/worlds/pilze/mitwachsen-pilze.ts`)

Lagen [quer, nach Norden] relativ zur Mitte des Raums, das Tor im Süden:

- **Fläche:** Ellipse 32 × 37 (Halbachsen) um (0, −1): 3 720 Felder; der Tauteich (geplant 11 × 8, knapp 280 Felder, nicht begehbar) geht davon ab, es bleiben gut 3 440 Felder zum Laufen, so viel wie in der Wüste (Konzept: 3 000 bis 3 500). Wo der Teich liegt, legt PZ1 fest.
- **Pilzwall mit Moosbank** ringsum: im Süden am Tor 3 Felder, an den Seiten 4, im Norden 5 (dort überlappen die Hüte). Der Südrand liegt gleich am Rand des Raums, der Boden beginnt 5 Reihen dahinter (`aside` 5, Test).
- **Keine freie Fläche:** Der Geheimort Lichternetz (X7) liegt an der Stelle weit weg (`FERNE`), nicht im Raum der Welt.
- **Platz:** Die Ellipse um alles (`Region.room`) hat die Halbachsen **37 × 42** mit Abstand 2 (`PILZE_ROOM`, ein Test hält ihn gleich `PILZE_REGION.room`). Damit ist der Pilzwald kleiner als Wüste und Wasserwelt.

### Gemessen: was der Pilzwald mit Schalter verschiebt

Seeds 1 bis 900 (Messung `node scripts/measure-pilze-platz.ts`, kein Gate; im Container in sechs Teilen zu je 150 Seeds, gut 35 Minuten Rechenzeit; gemessen am 28.12.2026 auf origin/main 4849910, nachgeprüft nach dem Rebase auf 5f4db55 mit dem Biberbau, #255 X6b), je Seed die ganze Welt des Kindes mit Eis-Welt, Grotte, Bahn mit Ausbau 2, Wolken-, Lava-, Wald-, Wüsten- und Wasserwelt (samt Paketen), einmal ohne und einmal mit `?entwickler=pilze` (Raum 37 × 42; das Paket hat noch keine Welt). Verglichen: alle Betten, die Felder der Lichtung (± 70 um die Mitte), der Weg zu Fuß vom Ende des Höhlengangs bis neben das Höhlenbett, Felder anderer Welten im Land des Pilzwalds (jedes zweite), die Lage und der Weg vom Ende des Gangs bis zum Südrand des Pilzwalls.

| Was | Seeds 1 bis 900 |
| --- | --- |
| Betten anderer Gegenden als der Grotte | 0 von 900 |
| Grotte (Höhlenbett, Felder quer plus längs) | 21 von 900: 2, 9, 11, 29, 61, 114, 133, 155, 176, 230, 284, 309, 336, 354, 407, 422, 676, 729, 795, 805, 892; im Median um 71 Felder; am weitesten 309 (218), 729 (207), 676 (184), 155 (153) |
| Weg vom Gang bis neben das Höhlenbett (Schritte, ohne → mit Schalter) | 2: 85 → 164, 9: 84 → 157, 11: 36 → 102, 29: 44 → 97, 61: 44 → 98, 114: 45 → 53, 133: 45 → 53, 155: 87 → 168, 176: 37 → 52, 230: 41 → 54, 284: 36 → 108, 309: 36 → 200, 336: 44 → 63, 354: 36 → 53, 407: 35 → 57, 422: 86 → 96, 676: 43 → 161, 729: 45 → 192, 795: 44 → 74, 805: 45 → 52, 892: 44 → 102 |
| **Grotte ohne Weg zu Fuß** | 0 von 900 |
| Felder um die Mitte der Lichtung (± 70), Zahl der Felder | 22 von 900: 9 (1), 11 (56), 29 (34), 39 (9), 61 (16), 114 (78), 133 (79), 155 (1), 176 (69), 230 (69), 284 (51), 309 (25), 336 (32), 354 (75), 374 (9), 407 (53), 422 (2), 676 (11), 729 (60), 795 (8), 805 (78), 892 (13) |
| Irgendetwas davon anders | 23 von 900 |
| **Fälle ohne Platz** (`Aside.touches` oder Felder anderer Welten im Land, jedes zweite gezählt) | 4 von 900: 592 (0, touches), 672 (130, touches), 700 (144, touches), 706 (18, touches) |
| Lage | gerade hinter dem Gang in 81, daneben in 819 |
| Weg vom Ende des Gangs bis zum Südrand des Pilzwalls (Felder) | im Median 30, länger als 20 in 680, länger als 40 in 213, höchstens 228 |

**Ergebnis:** Mit dem Pilzwald rückt **nur die Grotte**, in **21 von 900** Seeds (2,3 %, bei der Wasserwelt waren es 12 in W0 und 15 nach W1): Lichtung, Eis-, Wolken-, Lava-, Wald-, Wüsten- und Wasserwelt bleiben überall, wo sie sind (`Region.yields`). Die Grotte bleibt in allen 21 zu Fuß erreichbar; am weitesten rückt sie in 309 (218 Felder, 36 → 200 Schritte vom Gang) und 729 (207 Felder, 45 → 192 Schritte). Das Gleis der Höhlenbahn (Ausbau 2) rückt mit ihr; deshalb ändern sich in 20 der 21 Seeds auch Felder um die Mitte der Lichtung. In 2 weiteren Seeds (39 und 374, je 9 Felder) steht nur hinter dem geschlossenen Pilztor die Klippe am Ende des Gangs, wie hinter jedem Tor, dessen Welt Platz, aber noch kein Paket mit Welt hat. **In 877 von 900 Welten bleibt alles, wie es ist**, auch in den Seeds 1, 7 und 861 der Tests (in Seed 2 rückt die Grotte).

**Fälle ohne Platz: 4 von 900** (592, 672, 700, 706). Dort findet der Pilzwald weder gerade hinter noch neben seinem Gang eine Lage fern der früheren Welten, auch nicht mit der Rettung (`Region.rescues`): Er liegt gerade hinter dem Gang, weit draußen (gut 200 Reihen hinter dem Ende des Gangs), und sein Land führt durch die Eis-Welt (672: 130 Felder, 700: 144, 706: 18, jedes zweite gezählt); in 592 berührt nur sein Abstand eine frühere Welt (`Aside.touches`, kein Feld im Land). Eingeschaltet änderte das eine Welt, die das Kind kennt: Darum stehen 672, 700 und 706 im Abdruck-Test als `it.fails`, bis PZ1 (Grundriss) eine Lage sucht, wie W1 der Wasserwelt es für 209, 745 und 851 tat; vor dem Freischalten (PZ15) muss es grün sein.

**Weg vom Gang:** Der Pilzwald liegt meist neben seinem Gang (819 von 900), der Weg bis zum Südrand des Pilzwalls ist im Median 30 Felder lang (länger als 20 in 680 Seeds, länger als 40 in 213, höchstens 228). Wie bei Wald, Wüste und Wasserwelt fährt diesen Weg später das Fahrzeug (Schnirkel, PZ10); das Pilzbett liegt 8 bis 12 Schritte hinter der Mündung (PZ1, PZ3).

**Die Welt des Kindes:** Ob Jonas' Welt zu den 23 von 900 gehört, die sich mit dem Pilzwald ändern, zeigt ihr Welt-Code im Menü: vor dem Freischalten (PZ15) prüfen.

### Abstand zur Stelle weit weg (Geheimorte)

Der Pilzwald steht im Abstands-Test der Welt des Kindes (`mitwachsen-abstand-ferne-pilze.test.ts`, Regel „Neue Welten“ in [geheimorte.md](geheimorte.md)): mit seinem Schalter nur im Test an, sein ganzer Raum samt Weg vom Gang (`roomCells`, `stegPlace`) und die Grotte, die er rücken kann; bis PZ1 hat sein Paket keine Welt, darum zählt der ganze Raum. Die früheren Welten rücken seinetwegen nicht (Messung oben), sie prüft der Test schon. `mitwachsen-welten-ferne.test.ts` (die Welt vor der Wüste) hält ihn vorsorglich zurück, wie die Wasserwelt. Gemessen über die Seeds 1 bis 900 mit dem Schalter: Kein Feld des Raums, seines Wegs oder der Grotte kommt der Stelle näher als 148 Felder (Seed 367, die Grotte; derselbe Abstand wie ohne den Pilzwald, `FAR_CLEAR` 100). Im tiefen Lauf kostet der Durchgang im Container gut 2 Minuten mit einem Worker, auf dem Runner bis 250 s. Zuerst stand er in derselben Datei; am Stück brauchte sie auf dem Runner 462 s statt 274 s, und Teil 1 riss seine 8 min (erster Lauf von #320). Darum steht er in eigener Datei `mitwachsen-abstand-ferne-pilze.test.ts`, mit einem Schnitt vor `mitwachsen-abstand-ferne.test` (`DEEP_CUTS`, vitest.config.ts; Regel dort: einen weiteren Teil anlegen): Teil 1 endet mit dem Pilzwald, Teil 2 beginnt mit dem Abstands-Test der Welt des Kindes, neunundzwanzig Teile.

### Paketzeile

Nach dem Build (28.12.2026, PZ0): `welt-pilze` 2 001 Bytes, `welt-pilze-3d` 66 Bytes, zusammen 2,0 KB (nur die Pilz-Probe und die leeren Ansichten). Grenze in `scripts/verify-bundles.ts` („Welt-Paket Pilze“) nach der Regel für neue Pakete: gemessen + 10 %, also 2,3 KB; sie wächst mit jeder Lieferung nach derselben Regel. Vorab gespeichert (`scripts/verify-pwa.ts`): ohne Three.js 1 910,6 KiB von 2 057,9 KiB (nach dem Rebase auf 8e33080 mit dem Biberbau, #255 X6c), die Grenze bleibt. Der Kern ändert sich nur um die Listen (`LOADERS`, `BED_ORDER`, `OPENING`, die Gegend); keine Kern-Grenze musste steigen.

### Pilz-Probe: Bildrate vieler Riesenpilze

`node scripts/measure-pilze.ts` nach dem Build (kein Gate; Muster `scripts/measure-wasser.ts`, Messung im Stand mit `scripts/measure-still-kit.ts`): die Figur steht am Bett der Lichtung, ohne Eingabe, je Probe 8 Sekunden, Chromium im Container mit SwiftShader auf zwei Kernen (`taskset -c 0,1`), 960 × 540. „zelt“ ist die Wüste (`?entwickler=sand`, Zeltbett) als Maß einer Welt, die das Kind schon hat; „ohne“ der Pilzwald ohne Probe; „pilze“ der Hain mit einem Riesenpilz auf etwa 36 Feldern; „dicht“ einer auf etwa 16 Feldern, dazu kleine Pilze.

| Ansicht | Probe | Bilder/s | p50 ms | p95 ms | Zeichnen ms (Mittel / höchstens) |
| --- | --- | --- | --- | --- | --- |
| 3D | zelt | 29,0 | 33,3 | 50,0 | 0,46 / 3,5 |
| 3D | ohne | 26,8 | 33,4 | 50,1 | 0,50 / 2,1 |
| 3D | pilze | 21,8 | 50,0 | 50,1 | 0,55 / 4,4 |
| 3D | dicht | 18,3 | 50,0 | 66,7 | 0,73 / 3,9 |
| 2D | zelt | 59,9 | 16,7 | 16,7 | 1,94 / 6,0 |
| 2D | ohne | 59,9 | 16,7 | 16,7 | 10,11 / 38,9 |
| 2D | pilze | 59,6 | 16,7 | 16,8 | 10,05 / 17,7 |
| 2D | dicht | 54,9 | 16,7 | 33,3 | 10,42 / 19,1 |

**Was daraus folgt:** In 2D trägt der Hain die Bildrate (59,6 Bilder/s bei der gewählten Dichte, 54,9 bei der dichten). In 3D kostet er im Container gut ein Fünftel (26,8 → 21,8), der dichte gut ein Drittel (→ 18,3); die Zeit geht nicht ins Zeichnen der Körper (unter 1 ms im Mittel), sondern in die Pixel der großen Hüte, die SwiftShader auf der CPU füllt. Auf dem Tablet des Kindes (echte Grafik) ist das kleiner; es bleibt eine Obergrenze, weil die Probe nur Körper zeichnet, keine Geländeteile. Für PZ4 heißt das: die gewählte Dichte (ein Riesenpilz auf etwa 36 Feldern) bleibt, nicht dichter; die Hüte als wenige große Flächen, kleine Pilze nur als Füllung und sparsam; die Messung in PZ4 mit echtem Gelände wiederholen, Maß ist die Wüste („zelt“).

Bilder der Probe (2D und 3D, je ohne, pilze, dicht und zelt) liegen außerhalb des Repos neben dem Worktree (`pilz-pz0-bilder/`); sie zeigen rote, blaue und orange Hüte in drei Lagen um das Bett der Lichtung, kein Gold.

### Tests

- `src/scripts/games/mitwachsen-pilz-live.test.ts`: Schalter aus, Gegend und Platz, Tor zu, `OPENING`; Abdrücke der ganzen Welt des Kindes ohne Schalter (auf origin/main gemessen); mit Schalter liegen die früheren Welten samt Wasserwelt wie ohne, nichts anderes liegt im Platz; die Grotte bleibt zu Fuß erreichbar (Seeds 2, 309, 729); Fälle ohne Platz (672, 700, 706) als `it.fails` für PZ1, 592 meldet `Aside.touches`.
- `src/data/games/worlds/pilze/mitwachsen-pilze.test.ts`: Raum, Fläche, Pilzwall.
- `src/scripts/games/worlds/pilze/mitwachsen-pilze-probe.test.ts`: Pilz-Probe nur mit dem Schalter, Dichte, wenige Modelle, kein Gold, nichts bewegt sich.
- `mitwachsen-abstand-ferne-pilze.test.ts` (mit dem Pilzwald), `mitwachsen-abstand-ferne.test.ts` und `mitwachsen-welten-ferne.test.ts` (ohne ihn).
- `mitwachsen-dev.test.ts` (`?entwickler=pilze`), `mitwachsen-bedside.test.ts` (`BED_ORDER`), Listen in den Tests von Lava, Wald, Wüste, Wasserwelt, Pyramide, Paketen, Zuhause und Flug um `pilze` ergänzt.

### Nebenbei

- Der Testname „Mo“ in `mitwachsen-save.test.ts` heißt jetzt „Fluppo“ (erfundenes Wort; Regel: keine Namen, die wie echte Vornamen klingen).
- Hinweis für Eltern (`MitwachsenParentInfo.astro`): „in der Datenschutzerklärung“ hatte im Bild kein Leerzeichen („in derDatenschutzerklärung“, der Zeilenumbruch vor dem Link fiel beim Bauen weg); jetzt steht es ausdrücklich da (`{' '}`), geprüft in `e2e/site.spec.ts`.

## PZ1: Grundriss (#298, 28.12.2026)

Für das Kind ändert sich nichts: `PILZ_LIVE` bleibt aus, ohne Schalter ist der Abdruck derselbe, auch mit dem Paket des Pilzwalds (`mitwachsen-pilz-live.test.ts`). Zu sehen mit `?entwickler=pilze`: Die Figur wacht im Pilzbett am Vorplatz auf, der Pilzwald ist in 2D und 3D lila Moos mit Wegen aus hellem Erdpfad, dem Tauteich und Platzhaltern (Pilzwall als dunkle Moosbank mit hellem Stiel und blauem Hut, der Stiel des Weltenpilzes als heller, hoher Block; nichts Rotes, nichts Goldenes). Das Aussehen kommt mit den späteren Lieferungen (Pilzwall PZ2, Zuhause PZ3, Riesenpilze PZ4, Weltenpilz PZ5). Muster war W1 der Wasserwelt (#235): Grundriss unabhängig vom Seed, gebaut in die Lage, die der Kern ihm gibt, mit den gemeinsamen Bausteinen für den Weg vom Gang (`arrivalOf`) und das Erreichbare (`reachOf`); Tests des Grundrisses, der gebauten Welt und des Wegs vom Gang.

### Grundriss (`pilzPlan`, unabhängig vom Seed)

Alle Lagen [quer, nach Norden] relativ zur Mitte des Raums (`PILZE` in `src/data/games/worlds/pilze/mitwachsen-pilze.ts`), das Tor im Süden, die Mitte der Fläche bei (0, −1). Der Bau steht in `src/scripts/games/worlds/pilze/mitwachsen-pilze.ts`, angelehnt an Skizze 5 des Plans („Plan von oben“).

- **Fläche:** Ellipse 32 × 37 (aus PZ0), die hinteren Ecken abgeschnitten wie in Wüste und Wasserwelt, um die Lage des Betts: |quer + 5| + (Norden − Mitte) ≤ 46 (`PILZE.corner`). Weiter lägen Felder über 80 Schritte vom Bett. Was abgeschnitten ist, wird Pilzwall; ringsum der **Pilzwall** (`pilzwall`, fest, Gegend `border`), bis PZ2 ein Platzhalter.
- **Vorplatz** zwischen Mündung und Ringweg: links des Hauptwegs das **Pilzbett** bei (−5, −32) (bis PZ3 Bett, Moos und zwei Tröge, `HOMES.pilze`), rechts **Schnirkels Halt** (Platz `halt` um (6, −31), PZ10), am Hauptweg gleich hinter der Mündung der Platz des **Klangsteins** des Pilztors (4, −35; PZ11). Unten links und rechts die zwei Plätze der **Walderdbeeren** (PZ3).
- **Hauptweg** aus Erdpfad (`path`), zwei Felder breit (quer 0 und 1), von der Mündung über den Vorplatz und den Ringweg bis an den Fuß des Weltenpilzes (Reihe −7); dort der Platz der **Hutklappe** (X7).
- **Ringweg** aus Erdpfad um die Mitte: zwischen den Ellipsen 18 × 20 und 20 × 22 um (0, 2), zwei Felder breit, ein geschlossener Ring (252 Felder). Wer von der Mitte zum Pilzwall läuft, kreuzt ihn (Test).
- **Mitte:** der **Stiel des Weltenpilzes** (Kreis mit Halbmesser 2,5 um (0, 2), 21 Felder, fest; bis PZ5 ein heller Block), ringsum Moos im Platz `mitte` (Halbmesser 7) für die Rampe.
- **Zonen** (`PlanCell.zone`): Vorplatz, Hauptweg, Ringweg, Mitte, innen (zwischen Mitte und Ringweg), außen (zwischen Ringweg und Pilzwall). Die **Plätze** der späteren Lieferungen (`PILZE.places`, Kreise) liegen wie in der Skizze: Hüpfhutwiese links innen am Ring (PZ7), Moospolster rechts unten innen am Ring als Ende der Hutrutsche (PZ8), Pustepilzhain oben links außen (PZ7), Tanzkreis mit dem Pilzkarussell oben außen (PZ7, PZ9), dazu Mitte, Hutklappe, Halt und Walderdbeeren. Der Grundriss hält sie frei: Moos und Weg bleiben, kein Wasser und kein Pilzwall (Test).
- **Tauteich:** Ellipse 5 × 8 um (25, 1), rechts gleich außen am Ringweg (der Ring führt an seinem Westufer entlang), eine Stufe tiefer, nie begehbar, 119 Felder. Ringsum Ufer aus Moos, auch zwischen Teich und Pilzwall: Man kommt um ihn herum.
- **Eben:** Moos und Erdpfad auf einer Höhe, der Teich eine Stufe tiefer; keine Stufe höher als eins. Schmale Spitzen (Felder mit weniger als zwei begehbaren Nachbarn) werden Pilzwall: keine Sackgasse.

### Gemessen (Grundriss)

| Prüfung (Konzept) | gemessen |
| --- | --- |
| begehbar „etwa so viel wie die Wüste (3 000 bis 3 500)“ | 3 432 Felder (Moos und Erdpfad) |
| längster Weg zu Fuß „etwa 80 Schritte“ | 78 von der ungünstigsten Seite des Betts (Ostufer des Tauteichs); zwei Schritte Luft für die Stiele der Riesenpilze (PZ4). In der gebauten Welt in den Seeds 1–20, 309 und 729 höchstens 80 |
| Bett „8 bis 12 Schritte gerade hinter dem Gang, höchstens 20“ | von der Mündung 9 Schritte bis neben das Bett; vom Ende des Gangs 17 bis 20, wo der Pilzwald gleich hinter dem Gang beginnt (unten) |
| alles erreichbar, keine Sackgasse | ja: jedes begehbare Feld hat mindestens zwei begehbare Nachbarn |
| Tauteich | 119 Felder Wasser an einem Stück, ringsum Ufer |

### Weg vom Gang zum Bett (Seeds 1–900)

Gezählt zu Fuß vom Ende des Gangs bis ins Bett, im Pilzwald samt Erdpfad (`kesselBuild`, im Test geprüft: derselbe Weg wie in der ganzen Welt). Gemessen am 28.12.2026, alle 900 Seeds in knapp 2 Minuten.

| Lage | Seeds | Schritte vom Ende des Gangs ins Bett |
| --- | --- | --- |
| gerade hinter dem Gang, Platz gleich dort | 57 | 17 bis 20 (44-mal 17; Grenze 20 gehalten; das Ziel 8 bis 12 geht nicht: Der Boden beginnt 5 Reihen hinter dem Rand des Raums, `aside` 5, gerade dahinter sind es 6 bis 9 Reihen Erdpfad) |
| gerade hinter dem Gang, weiter draußen (daneben kein Platz) | 20 | 21 bis 153: 9: 21, 11: 146, 19: 63, 29: 62, 60: 65, 77: 72, 114: 31, 133: 59, 230: 140, 336: 63, 354: 153, 375: 63, 407: 63, 432: 78, 572: 72, 692: 76, 795: 65, 805: 59, 812: 68, 839: 66. In 11 davon (9, 11, 29, 114, 133, 230, 336, 354, 407, 795, 805) liegt er, wo ohne ihn die Grotte läge, und die Grotte rückt (Messung in PZ0). Seed 9 liegt einen Schritt über der Grenze (10 Reihen Erdpfad). Im Test als gemessene Liste (`LONG_STRAIGHT`), wie bei Wüste und Wasserwelt |
| gerade hinter dem Gang, Fall ohne Platz (unten) | 4 | 592: 181, 672: 164, 700: 165, 706: 183 (`NO_ROOM`) |
| neben dem Gang | 819 | der Erdpfad bis zur Mündung plus 1 bis 11 (der erste Schritt auf den Erdpfad und von der Mündung 10 ins Bett) |

Von der Mündung ins Bett sind es in allen 900 Seeds 10 Schritte.

### Die Fälle ohne Platz aus PZ0 (592, 672, 700, 706): weiter offen

PZ0 ließ sie für PZ1 offen („PZ1 sucht dort eine Lage, wie W1 der Wasserwelt es für 209, 745 und 851 tat“). Nachgemessen in PZ1 (Seed 672 Feld für Feld, die anderen über die Suche): Der Gang des Pilzwalds endet in einer schmalen Lücke zwischen der Eis-Welt und der Hülle der Wasserwelt (ihr Raum samt Abstand, auch wo sie noch frei ist). Diese Lücke ist in 672 sechs Felder breit, in 700 an der engsten Stelle eins; ein Weg samt Rand braucht sieben. Die Rettung (`Region.rescues`, `rescueOf`) findet keine Lage: über 57 000 Lagen bis 400 Felder Weg und 80 quer, und auch mit der Reichweite verdoppelt (quer bis 200, Weg bis 700, im Test nicht gebaut) keine einzige, weil schon der Weg mit einer Ecke (`turnOf`) nirgends aus der Lücke kommt. Mehr Suche hilft also nicht; es braucht eine Entscheidung. **Darum bleiben sie `it.fails`** (`mitwachsen-pilz-live.test.ts`) und im Weg-Test als gemessene Liste (`NO_ROOM`). Möglich sind (für den Vater, vor PZ15):

1. **Pilztor in diesen vier Welten zu lassen:** Hinter dem Pilztor stünde dort die Klippe wie ohne Paket, der Pilzwald fehlte in diesen Welten (für Jonas nur, wenn seine Welt dazugehört). Klein im Bau.
2. **Der Weg darf durch den Abstand der Hüllen** (nicht durch Felder anderer Welten): Das hilft in 672 (sechs Felder Lücke), nicht in 700 (eines).
3. **Ein Weg mit zwei Ecken** oder ein schmaler Weg ohne Rand durch die Lücke: neue Regeln im Kern, die alle späteren Welten mittragen.
4. **So lassen** wie gebaut: Das Land des Pilzwalds läge dort in der Eis-Welt (672, 700, 706; in 592 berührt nur sein Abstand eine frühere Welt). Das änderte eine Welt, die das Kind kennt.

Empfehlung: 1, weil es nichts an den früheren Welten ändert und nur 4 von 900 Welten trifft; vorher Jonas' Welt-Code prüfen (offen aus PZ0).

### Selbst entschieden (nächst am Konzept)

- **Tauteich kleiner als in PZ0 gerechnet:** PZ0 rechnete grob mit 11 × 8 Halbachsen (knapp 280 Felder). So groß passt er zwischen Ringweg und Pilzwall nicht, ohne den Ring zu schneiden oder das Ufer zum Pilzwall zu verlieren; die Skizze zeigt ihn ohnehin klein (etwa 10 × 13 Felder). Gebaut: 5 × 8, 119 Felder. Der Test des Raums prüft darum nicht mehr „Fläche ohne Teich höchstens 3 500“, sondern der Grundriss zählt das Begehbare (3 432).
- **Hauptweg zwei Felder breit, rechts der Mitte** (quer 0 und 1): So stehen die Tröge am Bett in jeder Lage des Gangs auf dem Moos und das Bett liegt nah an der Mündung (9 Schritte). Breiter oder mittig rückte das Bett eine Spalte weiter weg, und gerade hinter dem Gang wären es bis 21 Schritte statt höchstens 20.
- **Stiel des Weltenpilzes schon in PZ1:** Er steht im Grundriss (fest), damit die Tests von Anfang an mit ihm rechnen; Rampe und Hut kommen mit PZ5 (wie der Sockel des Leuchtturms in W1).
- **Hutklappe weiter vom Bett als in der Skizze:** Die Skizze („Hinein“ im Lichternetz) legt die Hutklappe an die Seite des Pilzbetts, etwa 15 Schritte vom Bett. Hier liegt sie am Fuß des Weltenpilzes (Platz `hutklappe`, quer 0, nach Norden −6), gemessen 30 Schritte zu Fuß von neben dem Bett (Test des Grundrisses), denn der Weltenpilz steht in der Mitte und das Bett gleich an der Mündung. X7 (Lichternetz, „Tür von jedem Bett nah“) nimmt die 30 Schritte hin oder rückt die Klappe an die Seite der Rampe, die zum Vorplatz zeigt.
- **Zonen als Feld-Merkmal** (`zone`) statt eigener Flächen: Vorplatz, Hauptweg, Ringweg, Mitte, innen und außen ergeben sich aus Ringweg und Mitte; die späteren Lieferungen legen ihre Dinge in die Plätze (`place`).

### Paketzeile

- **Welt-Paket Pilze** (`welt-pilze` samt `welt-pilze-3d`): gemessen 7,9 KB (8 047 Bytes; PZ0: 2,0 KB), über der Grenze 2,3 KB, darum nach der Regel gemessen + 10 % = 8,7 KB (`scripts/verify-bundles.ts`).
- **Vorab gespeichert** ohne Three.js 1 932,0 KiB von 2 057,9 KiB (6,1 % Luft): nicht angehoben.
- **Kern:** nicht angehoben (Grundriss und Bau liegen im Paket; im Kern nur zwei neue Namen für `Deco` und die Farben der Karte).

### Tests

- `worlds/pilze/mitwachsen-pilze-plan.test.ts` (Grundriss einmal, schnell: Platz, Größe, alles erreichbar ohne Sackgasse, höchstens 78 Schritte von jeder Seite des Betts, Bett nah an der Mündung, eben, Hauptweg bis zur Hutklappe, Ringweg geschlossen um die Mitte, Vorplatz mit Bett, Halt und Klangstein, Stiel des Weltenpilzes, Tauteich an einem Stück mit Ufer, Zuhause in jeder Lage des Gangs samt Platz für den Schirmpilz, Plätze und Zonen).
- `worlds/pilze/mitwachsen-pilze.test.ts` (gebaute Welt, Seeds 1–20 im tiefen Lauf und 309, 729: Grundriss steht so, Moos und Erdpfad, Tauteich und Weltenpilz nie begehbar, alles erreichbar, höchstens 80 Schritte, Zuhause, Erdpfad vom Gang mit Pilzwall, Wohnplätze; Paket, Entwickler-Schalter, Platzhalter in 2D und 3D gleich, kein Rot, kein Gold, Farben der Karte).
- `worlds/pilze/mitwachsen-pilze-weg.test.ts` (Weg vom Gang zum Bett samt den 20 gemessenen Ausnahmen und den 4 Fällen ohne Platz; tief über alle Seeds 1–900).
- `mitwachsen-pilz-live.test.ts` (Abdrücke auch mit dem Paket des Pilzwalds; mit Schalter samt Paket: frühere Welten wie ohne ihn, Grotte zu Fuß erreichbar; die Fälle ohne Platz weiter `it.fails`).
- `mitwachsen-dev.test.ts` (`?entwickler=pilze` weckt im Pilzbett), Browser-Test „Spiel: Welt pilze wird gezeichnet, ohne Fehler“ (2D und 3D: Bett, Tröge, Pilzwall, Weltenpilz, Moos, Erdpfad, Tauteich; gegen Tauteich, Weltenpilz und Pilzwall bleibt die Figur stehen; gespeichert wird nichts).
