# Lichternetz

Der Geheimort des Pilzwalds, X7 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“ (aus #298 dorthin umgezogen), der achte und letzte Ort der Kette. Konzept mit Skizzen: Hub-Seite „Pilzwelt öffnen“ (`pilzwelt.html` im Artefakt „larmic.de und Mitwachsen“), Teil H „Das Lichternetz“ (Skizzen 8 und 9). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Die Welt darüber: [pilzwelt.md](pilzwelt.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234) und die gebauten Orte, zuletzt der Biberbau ([biberbau.md](biberbau.md), X6).

**Status:** Schritt a gebaut (Pläne mit Prüfungen und der Platz weit weg), Schritt b gebaut (Hutklappe am Weltenpilz, Gegend, Schalter `LICHTERNETZ_LIVE` aus, Paket, Zone 1 mit Glimmer, erste Messung), Schritt c gebaut (Knollenkeller mit den Knollos und Lamellensaal, offene Löcher `U` und `V`, Glimmer je Zone), Schritt d gebaut (das Herz mit Fadenknoten und Schleierdame, die Geschichte, der Fadenvorhang mit dem Wegweiser, das Andenken draußen). Für Jonas ändert sich nur eins: Am Fuß des Weltenpilzes liegt die Hutklappe, verschlossen, mit dem Stein davor, wie jede Tür seit #327 (#330). Es folgen e und f wie bei allen Orten.

## Aus der Hub-Seite

- Drinnen Stufe 4, XL, über die Schulter, Moosnest drinnen, der achte Ort der Kette. Unter dem Pilzwald liegt ein Netz aus feinen, leuchtenden Fäden; durch sie sagen sich die Pilze Gute Nacht. Heute sind die Fäden dunkel, weil das Herz des Netzes schläft. Jonas folgt einem kleinen Licht und weckt das Netz Knoten für Knoten.
- Hinein: am Fuß des Weltenpilzes, an der Seite vom Pilzbett, eine runde Hutklappe im Boden. Wach hebt sie sich ein Stück, davor ein goldener Trittstein, darüber der weiße Stern wie bei allen Orten.
- Vier Zonen (Skizze 8), dazwischen ein Übergang mit kurzem Abblenden: 1 Fadengänge (Treppe hinab (1), lange Gänge zwischen Erdwänden mit Wurzeln und dunklen Fäden (2), der erste schlafende Knoten (3); warmes Erdbraun), 2 Knollenkeller (runde Kammern, in denen die Knollos dösen (4), der zweite Knoten zwischen ihnen (5); Rosa-Grau), 3 Lamellensaal (hohe, dünne Wände wie die Lamellen unter einem Pilzhut, durch die Licht in Streifen fällt (6), der dritte Knoten (7); Creme), 4 Herz des Netzes (ein Gang (8) und der runde Schlussraum (9) mit dem großen Fadenknoten und der alten Schleierdame).
- Nebenräume: Wurzelkammer (B) mit einem Schneckenhaus, Knollenlager (C), Lichtfenster (D), durch das man den Tauteich von unten sieht, Sporenkammer (E) mit schwebenden Sporen.
- Bett und Rast: gleich hinter dem Eingang ein Moosnest (A). Mond-Knopf, Aufwachen und Neustart dort.
- Geheimweg (F), genau einer: Im Herz rollt sich ein Vorhang aus Fäden zur Seite, dahinter führt eine kurze Fadenröhre zurück zur Hutklappe. Am Anfang steht derselbe Wegweiser wie auf der Lichtung, mit dem Bild des Betts.
- Die Geschichte: Glimmer hüpft auf einem Faden voraus, Jonas folgt ihm zu drei schlafenden Knoten und läuft hinein. Jeder Knoten wacht auf, ein Faden leuchtet bis ins Herz. Beim dritten öffnet die Schleierdame ihren Schleier wie einen Vorhang, das Herz leuchtet, alle Fäden glimmen. Keine Reihenfolge, kein Zeitdruck; ein Besuch 5 bis 10 Minuten, der ganze Ort 3 bis 5 Besuche.
- Wesen, drei, die es nur hier gibt: Glimmer (eine kleine, warme Lichtperle mit Augen, hüpft voraus und wartet, Jonas folgt ihm, nie umgekehrt), die Knollos (runde, braune Knollen-Wesen, dösen in ihren Kammern, rollen sich um, wenn Jonas vorbeigeht, und kichern), die Schleierdame (ein großer, alter Pilz mit einem Schleier aus feinen Fäden, nickt, gähnt, bleibt immer an ihrem Platz). Die Tiere des Pilzwalds und Schnirkel bleiben draußen an der Klappe; drinnen hilft Glitzi.
- Licht: dämmrig, nie dunkel um Jonas; die Fäden geben Licht, mehr mit jedem geweckten Knoten. Über die Schulter, keine Decke, Wände vorn durchsichtig.
- Andenken draußen: Ist das Herz wach, liegt ein Ring aus leuchtenden Fäden im Moos um den Fuß des Weltenpilzes; er glimmt jede Nacht. Kein Gold.
- Platz: `FERNE` wächst nach Osten um eine Spalte (x 1390 bis 1509), dann ist auch ein achter Platz frei. Nach Westen rückt nichts, kein Tal wird kürzer.
- Größe: XL, vier Zonen, zusammen etwa 1 800 bis 2 400 begehbare Felder, neun Räume am Hauptweg, vier Nebenräume; etwa 55 bis 90 KB im eigenen Paket.

## Schritt d: Zone 4 mit der Geschichte (#255 X7d)

Gebaut am 02.01.2027. Spec: docs/specs/mitwachsen.md, Abschnitt „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“.

- **Herz** (Zone 4): Das Loch `W` aus dem Lamellensaal ist offen (in beiden Zonen, zwölf Treppen-Felder). Von der Ankunft führt der Gang (8) durch einen Block aus Erde hinauf in den runden Schlussraum (9). Wände in dämmrigem Lila, ein Viertel höher gehoben (`LICHTERNETZ_LIFT` 0,25). In der Mitte der große Fadenknoten (`G`, 4 × 4, fest auf der Höhe des Raums): eine Kuppel aus Fäden mit drei Ringen, schräg rechts dahinter die Schleierdame (`Q`, 2 × 2, fest), so dass man sie vom Gang aus am Knoten vorbei sieht (genau dahinter verdeckte er sie ganz). Im Nebenraum Sporenkammer (E) schweben neun Sporen langsam auf (still: ein festes Bild).
- **Die Geschichte** (`-geschichte.ts`, Bild und Ton `-geschichte-look.ts`): In jeder der ersten drei Zonen schläft ein Knoten; von ihm läuft ein matter Faden am Boden bis zum Loch tiefer hinein. Läuft Jonas in einen Knoten, wacht er auf (leuchtet, „pling“), dann leuchtet sein Faden Feld für Feld bis zum Loch (in 3 s, nach 1,5 s Aufwachen). Im Herz kommt je wachen Knoten einer der drei Fäden von der Ankunft bis an den Fadenknoten an, und ein Ring des Knotens leuchtet. Keine Reihenfolge, kein Zeitdruck; ein wacher Knoten tut nichts mehr. Nach dem dritten wartet die Geschichte, bis Jonas im Herz steht: Dann öffnet die Schleierdame ihren Schleier wie einen Vorhang, der Fadenknoten leuchtet ganz, acht Fäden laufen nacheinander vom Knoten zu den Wänden, ein leiser Aufklang. Gespeichert in `packs.lichternetz.geschichte` (`knoten`, `fertig`, `herz`); nach dem Laden läuft nichts noch einmal ab (`lichternetzSettle`).
- **Schleierdame** (`-dame-look.ts`, Wesen `schleierdame` in `LICHTERNETZ_WESEN`): ein großer, alter Pilz mit Fuß aus Moos, hellem Stiel und Gesicht, einem breiten Hut in altem Rosé mit hellen Tupfen und Lamellen und einem Schleier ringsum wie ein Fransensaum: feine, helle Fäden, verschieden lang und leicht gewellt, weit über dem Boden zu Ende, vorn vor dem Gesicht eine Lücke (lange gerade Fäden bis zum Boden sahen über der Schulter aus wie ein Käfig). Sie döst (Augen zu), gähnt, wenn Jonas näher kommt (`DAME_NAH` 5, stumm), nickt und summt „hmm“, wenn er zu ihr läuft, und bleibt immer an ihrem Platz. Nach der Geschichte bleibt der Schleier vorn offen und leuchtet.
- **Geheimweg** (F): Im Herz am Westende der Fadenvorhang (`FADENVORHANG`, über das Neutrale `geheimWalls`): Läuft Jonas hinein, rollen sich die Fäden zur Seite, dahinter die kurze Fadenröhre mit dem Licht der Klappe am Ende; hindurch steht er in den Fadengängen gleich am Raum an der Klappe, nah am Moosnest. Davor steht derselbe Wegweiser wie auf der Lichtung, mit dem Bild des Betts (hinter `WEGWEISER_LIVE`). Immer offen, wie die Hintertür im Biberbau.
- **Andenken draußen** (Paket des Pilzwalds, `ringBodies` in `worlds/pilze/mitwachsen-lichternetz-tuer-look.ts`): Ist das Herz wach, liegt ein Ring aus Fäden im Moos um den Fuß des Weltenpilzes (um Hut und Rampe), nicht auf Klappe und Feld davor. Tags blass, fast weiß; abends, nachts und im Schlaf leuchtend lila, auf jedem zweiten Feld ein kleiner Knoten mit Schein. Kein Gold, kein Ton. Nur mit `LICHTERNETZ_LIVE`.
- **Kein neues Tier:** Glimmer geht auch im Herz voraus (von der Ankunft den Gang hinauf zum Schlussraum), sonst nur die Schleierdame.

### Wo der Plan offen war, nächstliegend gewählt (Schritt d)

- **Das Herz wacht, wenn Jonas es sieht:** „Beim dritten öffnet die Schleierdame ihren Schleier“: Der dritte Knoten liegt in einer anderen Zone als das Herz, jede Zone ist eine eigene Karte. Der dritte Knoten macht die Geschichte bereit (`fertig`); Schleier, Licht und Andenken kommen, sobald Jonas danach im Herz steht, sonst verpasste er den Moment.
- **Mehr Licht mit jedem Knoten über Körper:** „Die Fäden geben Licht, mehr mit jedem geweckten Knoten“: Die Helligkeit einer Zone (`lift`) hängt nicht am Spielstand. Das Licht kommt darum von den Körpern: wache Knoten, leuchtende Fäden und Ringe glimmen (Schein, Lichtinsel von oben).
- **„Alle Fäden glimmen“** als die acht Fäden vom Knoten zu den Wänden, die drei Fäden von der Ankunft, der ganz leuchtende Knoten und der leuchtende Schleier; die Fäden der ersten drei Zonen leuchten schon seit ihrem Knoten.
- **Matte Fäden vorher:** Damit Jonas sieht, wohin ein Knoten führt, liegt jeder Faden schon matt am Boden, bevor sein Knoten wacht.
- **Farbe des Herzens:** Die Hub-Seite nennt keine Wandfarbe. Dämmriges Lila, wie das Licht der Fäden, dunkler als der Lamellensaal.
- **Der Ring liegt um Hut und Rampe:** „Im Moos um den Fuß des Weltenpilzes“: Gleich neben dem Hut liegt die Rampe aus Erdpfad; dort läge der Ring unter ihr und wäre in keinem Bild zu sehen (geprüft). Er liegt darum auf dem Moos rund um Hut und Rampe. Tags blass rosa-lila, heller als das Moos (ein lila Faden verschwand darauf) und doch anders als die weißen Kanten des Wegs (fast weiß sah er aus wie sie), breit und hoch genug, um als Ring zu lesen; nachts leuchtend; weil in 3D nur kleine Stücke einen Schein bekommen, trägt er nachts auf jedem Feld einen kleinen Knoten.
- **Der Vorhang ist immer offen:** wie die Hintertür im Biberbau; kein Teil der Geschichte, damit der kurze Weg zurück nie fehlt.

### Messung Schritt d

Kein Gate, wie in b und c: Chromium mit Software-WebGL, Seed 1, `taskset -c 0,1`, im caige-Container am 02.01.2027.

`ORT=lichternetz SPOTS=herz,saal STORY=1 node scripts/measure-inside.ts` (3D über der Schulter, feine Wände):

| Stelle | fps Stand | fps Gehen | Aufrufe je Bild |
| --- | --- | --- | --- |
| Herz vor dem Fadenknoten, Geschichte erzählt | 8,0 | 8,4 | 49 (höchstens 122) |
| Herz vor dem Fadenknoten, ohne Geschichte | 12,7 | 8,1 | 33 (88) |
| Lamellensaal (zum Vergleich, Geschichte erzählt) | 17,2 | 8,2 | 30 (88) |

Gleichauf mit dem Lamellensaal aus Schritt c (7,9 / 7,0) und dem Biberbau. In 2D (`TWO_D=1`) im Herz mit erzählter Geschichte 57,1 / 59,9 fps, 1,7 bis 2,1 ms je Bild.

Nach dem Review (Schleierdame schräg hinter dem Knoten, Schleier als Fransensaum) gemessen; `STORY=1` wirkt im Herz erst, wenn vorher eine andere Stelle gemessen wurde (`SPOTS=herz,saal`), mit `SPOTS=herz` allein stehen die Zahlen ohne Geschichte da.

Der Pilzwald am Weltenpilz (`PROBES=weltenpilz RUNS=2 node scripts/measure-pilze.ts`, 3D, Schalter aus), auf dem Stand mit Schneckenbahn und Schirmchenflug (#368): vorher (feat/255-lichternetz-c) 24,7 und 24,7 fps, nachher 24,7 und 24,7 fps, p95 jeweils 50 ms; unverändert (ohne Schalter gibt es keinen Ring).

Der Ring, wie Jonas ihn sehen wird (`PROBES=weltenpilz,ring RUNS=2`: Schalter an, Geschichte erzählt, Nacht, die Figur schläft auf der Rampe, der Ring leuchtet mit einem Knoten auf jedem Feld): 24,0 und 24,1 fps, p95 50 ms. Dieselbe Nacht ohne Ring 24,7 und 24,5 fps; der Ring kostet also gut ein halbes Bild je Sekunde. Mit einem Knoten nur auf jedem zweiten Feld 24,3 und 24,2 fps, kaum mehr; das Review wollte mehr Knoten, darum auf jedem Feld.

Bundle: „Welt-Paket Lichternetz“ 95,4 KB, über der Grenze von 87,5 KB; nach der Regel gemessen + 10 %: 105,0 KB (Plan: 55 bis 90 KB; das Herz, die Geschichte und die Schleierdame brauchen gut 16 KB; nach dem Review 95,6 KB). „Welt-Paket Pilze“ mit dem Ring 199,6 KB unter der Grenze von 216,8 KB (8 % Luft), nichts angehoben.

## Schritt c: Zonen 2 und 3 (#255 X7c)

Gebaut am 01.01.2027. Spec: docs/specs/mitwachsen.md, Abschnitt „Lichternetz: Zonen 2 und 3 (#255 X7c)“.

- **Löcher:** `U` (Fadengänge ↔ Knollenkeller) und `V` (Knollenkeller ↔ Lamellensaal) sind offen, in beiden Zonen ein dunkles rundes Loch mit Fäden am Rand. `W` hinab zum Herz bleibt zu bis Schritt d.
- **Knollenkeller** (Zone 2): Wände Rosa-Grau, zwei runde Kammern mit je drei Mulden in der Nordwand, darin dösen die Knollos (4); der zweite Knoten schläft in der Kammer zwischen ihnen (5). Nebenraum Knollenlager (C): ein Haufen Knollen.
- **Lamellensaal** (Zone 3): Wände Creme, die Lamellen als hohe, dünne, helle Wände, zwischen ihnen Streifen aus Licht am Boden (6), der dritte Knoten im Hutraum (7). Keine Decke, nur am Rand über den Wänden die Kante des Huts. Nebenraum Lichtfenster (D): am Ende des kurzen Gangs ein Erker nach Norden, in seiner Nordwand ein runder Rahmen aus Wurzeln mit dem Tauteich von unten (in der Nordwand, damit man es auch von oben in 2D sieht).
- **Glimmer:** je Zone einer, der vorausgeht (Knollenkeller 4 → 5, Lamellensaal 6 → 7).
- **Knollos:** sechs runde, braune Knollen-Wesen mit Keim. Sie dösen in ihren Mulden und atmen; geht Jonas vorbei (4 Schritte), rollt sich der Knollo einmal je Besuch um (stumm). Läuft Jonas in die Mulde, kichert er „hihi“, wackelt und blinzelt.
- **Neutral:** Fläche an der Wand, Wände neben einem Feld und zusammenhängende Stücke (`mitwachsen-inside-stuecke.ts`), aus dem Biberbau gezogen.

### Wo der Plan offen war, nächstliegend gewählt (Schritt c)

- **Mulden nur in der Nordwand:** Der Plan aus Schritt a hatte Mulden auch in den Seiten- und Südwänden der Kammern. In 2D verdeckt eine Wand, was bis zu zwei Reihen nördlich von ihr liegt (Regel für Wesen drinnen); ein Knollo in einer Süd- oder Seitenwand wäre von oben nicht zu sehen. Die sechs Mulden liegen jetzt nebeneinander in der Nordwand beider Kammern, drei je Kammer.
- **Kichern nur als Antwort:** „rollen sich um, wenn Jonas vorbeigeht, und kichern“: das Umrollen kommt beim Vorbeigehen (stumm), das Kichern erst, wenn Jonas zu einem Knollo läuft. Sonst klänge es beim bloßen Durchgehen sechsmal (Regel: nichts spricht hörbar von selbst, wenige sanfte Töne).
- **Stufe im Saal bleibt:** Der Plan hebt die Lamellen eine Stufe über den breiten Saal. Die Kante der Stufe hat den Ton des Saals (nicht dunkel wie die Erde der Fadengänge); in 3D liegt sie trotzdem im Schatten.
- **Hutrand nur außen:** „Der Hut ist nur am Rand angedeutet“: eine Kante nur auf den Randwänden nördlich des Fußes der Lamellen, nie auf den Lamellen selbst, damit die Streifen aus Licht frei bleiben.
- **Höhe je Zone:** Fadengänge 0, Knollenkeller 0,2, Lamellensaal 0,3 Felder höhere Wände (`LICHTERNETZ_LIFT`): hohe Lamellen, aber die Kamera über der Schulter sieht noch über die Wände.

### Messung Schritt c

Kein Gate, wie in Schritt b: Chromium mit Software-WebGL, Seed 1, `taskset -c 0,1`, im caige-Container am 01.01.2027 (ein zweiter Agent baute nebenher, die Zahlen rauschen).

`ORT=lichternetz SPOTS=keller,kammer,saal,lamellen node scripts/measure-inside.ts` (3D über der Schulter, feine Wände):

| Stelle | fps Stand | fps Gehen | Aufrufe je Bild |
| --- | --- | --- | --- |
| Keller vor den Kammern (Zone 2) | 19,3 | 8,1 | 37 (höchstens 88) |
| linke Kammer mit drei Knollos | 10,5 | 8,8 | 80 (116) |
| Lamellensaal (Zone 3) | 7,9 | 7,0 | 63 (63) |
| zwischen den Lamellen | 6,7 | 7,6 | 43 (43) |

Gleichauf mit Zone 1 (7,8 bis 16,0 fps) und dem Biberbau. Der Pilzwald ändert sich nicht: Mit dem Schalter aus ist das Lichternetz drinnen nicht gebaut.

Bundle: „Welt-Paket Lichternetz“ 79,5 KB, über der Grenze von 78,5 KB; nach der Regel neu gemessen + 10 %: 87,5 KB (Plan: das ganze Lichternetz 55 bis 90 KB, Herz und Schleierdame kommen noch).

## Schritt b: Tür und Zone 1 (#255 X7b)

Gebaut am 31.12.2026. Spec: docs/specs/mitwachsen.md, Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“.

- **Draußen:** die Hutklappe am Fuß des Weltenpilzes (`worlds/pilze/mitwachsen-lichternetz-tuer.ts`, Bild in `-tuer-look.ts`): zwei Felder auf dem Platz `hutklappe` des Grundrisses, gleich hinter dem Ende des Hauptwegs, davor die zwei letzten Felder des Wegs. Ein flacher, runder Pilzhut in warmem Braun mit hellen Tupfen in einem Kranz aus dunklerem Moos, unter dem Rand matte Fäden. Ohne Schalter verschlossen (Regel des Vaters, #327): flach, kein Gold, kein Licht, kein Ton, davor der Stein, die Kamera dreht in 3D zur Klappe. Wach hebt sie sich vorn, darunter leuchtet das Netz lila, davor der goldene Trittstein, darüber der Wach-Stern. Von oben in 2D bleibt die wache Klappe flach liegen (gehoben stünde sie dort als hoher Zapfen im Bild); wach zeigt sie dort ein lila Ring rund um den Hut, mit leuchtenden Fäden, Trittstein und Stern. Der Körper der Klappe ist je Welt und Bild-Art gemerkt, je Bild entstehen nur Trittstein und Wach-Stern neu.
- **Gegend, Schalter, Kette:** Gegend `lichternetz` (in `pilze`, weit weg), `LICHTERNETZ_LIVE` aus, achter Ort in `GEHEIMORT_IDS`, `INSIDE_IDS` und `STAGE_PLACES` (Stufe 4; im Menü für Eltern „noch im Bau“), Schild am Wegweiser (Pilz mit Knoten und Fäden).
- **Paket** `worlds/lichternetz/` (`index.ts`, `view-3d.ts`, `-bau.ts`, `-look.ts`, `-wesen.ts`, `-wesen-look.ts`): die Fadengänge mit Moosnest, Klappe von innen, dem Loch hinab (zu, ein Netz aus Fäden darüber), dem Ende der Fadenröhre, der Wurzelkammer mit dem Schneckenhaus und dem ersten schlafenden Knoten. Wände aus warmer Erde mit Wurzeln (Skizze 9), am Fuß ein Band aus dunklen Fäden, Knäuel aus Fäden glimmen lila als Lichtinseln; dämmrig, nie dunkel um Jonas.
- **Glimmer:** wartet am Raum an der Klappe (1). Kommt Jonas auf 3 Schritte heran, hüpft er in vier kleinen Bögen zum nächsten Raum am Hauptweg (2, dann 3) und wartet; nie zurück, nie auf Jonas zu. Läuft Jonas zu ihm, blinzelt er und macht „pling“. Nach dem Besuch wartet er wieder an der Klappe. Neu und neutral dafür: `BeingKind.lead` (mitwachsen-inside-wesen.ts).
- **Blick hinein:** `?entwickler=pilze&innen=1`.

### Wo der Plan offen war, nächstliegend gewählt (Schritt b)

- **Die Klappe auf ihrem Platz am Weltenpilz, nicht 15 Schritte vom Bett:** Der Grundriss hält seit PZ1 den Platz `hutklappe` am Fuß des Weltenpilzes frei (30 Schritte vom Bett, [pilzwelt.md](pilzwelt.md)). „Am Fuß des Weltenpilzes“ wiegt schwerer als die Schrittzahl; den Weg dorthin nimmt Jonas die Tür-Kette ab (Glitzi bringt ihn morgens nah an die wache Tür).
- **Braun statt Lila:** Ein Hut in Pflaume verschwand auf dem lila Moos (Bild geprüft); warmes Braun wie die Erde darunter hebt sich ab und passt zu „Unter dem Wald“.
- **Glimmer hüpft erst bei 3 Schritten:** Bei 4 spränge er schon, wenn Jonas durch die Klappe kommt; so sieht Jonas ihn zuerst warten.
- **Abdrücke ohne Türen neu gemessen:** `withoutTueren` nimmt alle Türen weg, nicht nur die Klappe; die Abdrücke dafür sind auf feat/255-lichternetz-a gemessen und mit der Klappe gleich.

### Alle Töne im Lichternetz

| Ton | Wann | Klang |
| --- | --- | --- |
| Glimmer „pling“ | Jonas läuft zu ihm (Antwort) | G5 kurz, gleich darauf leiser C6, Sinus, zusammen unter 0,3 s |
| Knollo „hihi“ (seit Schritt c) | Jonas läuft in seine Mulde (Antwort) | E5 zweimal kurz, das zweite leiser, Sinus, zusammen unter 0,2 s |
| Knoten wacht (seit Schritt d) | Jonas läuft in einen schlafenden Knoten (Antwort) | E5 kurz mit leisem E4 darunter, gleich darauf A5, Sinus, zusammen unter 0,5 s |
| Herz wacht (seit Schritt d) | Jonas steht nach dem dritten Knoten im Herz, einmal | weiches Rauschen, darauf C5, E5, G5, A5 nacheinander, leise, zusammen unter 1,4 s |
| Fadenvorhang (seit Schritt d) | Jonas läuft in den Vorhang (Antwort) | leises Rauschen, darauf G4, zusammen unter 0,5 s |
| Schleierdame „hmm“ (seit Schritt d) | Jonas läuft zu ihr (Antwort) | G3, gleich darauf C4, Sinus, tief und leise, zusammen unter 0,7 s |

Das Hüpfen zum nächsten Halt, das Umrollen der Knollos, das Gähnen der Schleierdame und das Leuchten der Fäden sind stumm. Nichts im Takt. Die Klappe selbst ist stumm; was beim Hineingehen klingt, spielt der Kern wie an jeder Tür.

### Messung Schritt b

Kein Gate. Chromium mit Software-WebGL wie in der Pipeline, Seed 1, 1024 × 768, `taskset -c 0,1` (2 CPUs wie gates:ci), im caige-Container am 31.12.2026. Die echten Zahlen kommen vom Tablet.

`ORT=lichternetz node scripts/measure-inside.ts` (3D über der Schulter, feine Wände; je 10 s im Stand und im Gehen):

| Stelle | fps Stand | fps Gehen | Aufrufe je Bild |
| --- | --- | --- | --- |
| Raum an der Klappe | 14,0 | 9,1 | 48 (höchstens 55) |
| Nische mit Moosnest | 8,3 | 10,3 | 34 (49) |
| langer Gang | 7,8 | 10,8 | 39 (39) |
| Raum mit dem Knoten | 16,0 | 12,4 | 24 (79) |

Zum Vergleich gleich danach im selben Container der Biberbau (Zone 1): Raum am Eingang 12,6 / 9,7, Tunnel 7,1 / 7,7 fps. Das Lichternetz liegt also gleichauf. In 2D (`TWO_D=1`) überall 59,8 bis 59,9 fps, 1,1 bis 1,4 ms je Bild.

Der Pilzwald am Weltenpilz mit der Klappe (`PROBES=weltenpilz RUNS=2 node scripts/measure-pilze.ts`, 3D): vorher (feat/255-lichternetz-a) 26,4 und 26,4 fps, nachher 25,9 und 25,9 fps, p95 jeweils 50 ms; im Rauschen.

Bundle: „Welt-Paket Lichternetz“ 71,4 KB (Grenze gemessen + 10 %: 78,5 KB); der Pilzwald mit der Klappe 164,7 KB von 174,9 KB.

## Schritt a: Pläne mit Prüfungen und der Platz weit weg

### Der Platz weit weg

Die Stelle weit weg (`FERNE` in `src/data/games/mitwachsen-geheimorte.ts`) hatte genau sechs Plätze, alle vergeben. Sie wächst um eine vierte Spalte nach Osten: x 1000 bis **1509** (vorher 1379), y −110 bis 109 wie bisher. Die sechs Plätze von K0 bleiben, wo sie sind (`areaOf` legt die ersten sechs wie bisher in drei Spalten und zwei Reihen, ab dem siebten in die vierte Spalte).

| Platz | Ort | Welt mit der Tür | x | y |
| --- | --- | --- | --- | --- |
| 7 (`FAR_SLOTS.lichternetz`) | Lichternetz | Pilzwald (`pilze`) | 1390–1509 | −105 bis −6 |
| 8 (`areaOf(7)`) | frei | – | 1390–1509 | 5 bis 104 |

Der Platz hat eine Kennung `lichternetz` in `FAR_IDS` (alle Plätze, Typ `FarId`), noch nicht in `GEHEIMORT_IDS` (die Tür-Kette): In die Kette, die Liste der Schalter (`INSIDE_IDS`) und die Orte im Elternmenü (`STAGE_PLACES`) kommt das Lichternetz mit seiner Tür und seinem Schalter in Schritt b. So ändert Schritt a auch für die Eltern nichts. `farSlot` nimmt jeden Platz (`FarId`).

**Gemessen: keine Welt rückt** (`scripts/measure-ferne.ts`, 31.12.2026). Je Seed die Lage der Welt des Kindes, ohne sie zu bauen: jedes Feld der acht Tore, jede Welt mit eigenem Paket (Eis, Grotte, Wolken, Lava, Wald, Wüste, Wasserwelt, Pilzwald) samt Bett und Steg, als Abdruck; einmal vor der Änderung (auf main), einmal danach.

| Was | Seeds 1 bis 900 |
| --- | --- |
| Seeds verglichen | 900 (je 8 Welten samt Toren, Stegen und Betten) |
| **Seeds, in denen etwas rückt** (Abdruck der Lage anders) | **0** |
| Luft bis zur Stelle vorher | mindestens 148 (Seed 367) |
| Luft bis zur Stelle nachher | mindestens 148 (Seed 367) |

Die Stelle wächst nur nach Osten, fort von allen Welten (die am weitesten draußen liegt bei x 852); die Luft zur Stelle misst sich an ihrem Westrand und bleibt gleich. Die Abstands-Tests (`mitwachsen-welten-ferne.test.ts`, `mitwachsen-abstand-ferne.test.ts`, `mitwachsen-abstand-ferne-pilze.test.ts`) prüfen weiter über die Seeds 1–900, mit der größeren Stelle; der Pilzwald steht dort seit PZ0. `FAR_CLEAR` bleibt 100.

### Die vier Zonen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/lichternetz/`: Zeichen, Löcher, Knoten, Glimmers Halte, Funde, Geheimweg und Wesen in `mitwachsen-lichternetz.ts`, die vier Text-Pläne in `mitwachsen-lichternetz-zonen.ts`, Tests in `mitwachsen-lichternetz.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts`, `mitwachsen-inside-zonen.ts` und dem Werkzeug `src/scripts/games/test-inside-plans.ts`, ohne Kopie; nichts musste neu verallgemeinert werden.

Lage im Platz des Lichternetzes (`FAR_SLOTS.lichternetz`, 120 × 100) wie Skizze 8, mindestens 3 Felder dazwischen (`LICHTERNETZ_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Fadengänge (`fadengaenge`), unten links | 26 × 32 | [2, 2] | 323 | 1, 0 | 1 der breite Raum an der Hutklappe mit der breiten Treppe hinab, 2 der lange Gang (genau 2 breit, 8 Reihen), 3 der Raum mit dem ersten Knoten | Moosnest (A, Bett `B`) in der Nische rechts neben der Klappe, Wurzelkammer mit dem Schneckenhaus `S` (B) |
| 2 Knollenkeller (`knollenkeller`), unten rechts | 40 × 31 | [31, 2] | 556 | 1, 0 | 4 der Raum zwischen den zwei runden Kammern (breit offen, je drei Mulden der Knollos), 5 die dritte Kammer mit dem zweiten Knoten | Knollenlager `C` (C) am Vorraum |
| 3 Lamellensaal (`lamellensaal`), oben rechts | 39 × 32 | [42, 37] | 660 | 0, 1 | 6 der breite Saal, 7 hinter den Lamellen der Raum mit dem dritten Knoten | Lichtfenster `D` (D) |
| 4 Herz des Netzes (`herz`), oben links | 37 × 29 | [2, 37] | 575 | 0, 1 | 8 der Gang in einem Block unter der Mitte (genau 2 breit, eine Stufe hinauf), 9 der runde Schlussraum mit dem großen Fadenknoten frei in der Mitte | Sporenkammer `E` (E), Fadenvorhang (F) |

Zusammen **2 114 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite: etwa 1 800 bis 2 400; geprüft wird beides zugleich, 2 000 bis 2 400).

Zeichen, begehbar: `.` Boden, `T` Innenseite der Hutklappe, `U`, `V`, `W` die Löcher zwischen den Zonen (kurzes Abblenden), `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), `k` ein schlafender Knoten (`KNOTEN`, 2 × 2 Boden, Jonas läuft hinein), die Funde `S`, `C`, `D`, `E` (die Buchstaben der Skizze, nur die Wurzelkammer heißt `S` wie ihr Schneckenhaus, weil `B` das Bett ist), `B` das Moosnest (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Erde, `o` eine Mulde in der Wand, in der ein Knollo döst (`MULDE`), `l` eine Lamelle (`LAMELLE`, dünne Wand frei im Saal), `G` der große Fadenknoten (`HERZKNOTEN`), `Q` die Schleierdame (`SCHLEIERDAME`), `F` der Fadenvorhang und `f` drüben an der Hutklappe das Ende der Fadenröhre (`VORHANG`).

Weitere Daten für die späteren Schritte: `KNOTEN_RAUM` (in welchem Raum jeder Zone ein Knoten liegt: 3, 5, 7), `GLIMMER_HALTE` (wo Glimmer je Zone wartet), `HAUPTWEG_STUFEN` (je Zone eine Stufe hinab oder hinauf), `WESEN` (Glimmer folgt man, die Knollos und die Schleierdame bleiben an ihrem Platz).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Hutklappe oder Loch zurück) erreichbar (`stepsBack`) |
| Größe | zusammen 2 000 bis 2 400 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 250, die gemessenen Zahlen je Zone stehen im Test |
| Lage | die vier Zonen in der Größe ihres Platzes, ringsum Erde, nur bekannte Zeichen, mit 3 Feldern Abstand im Platz (`fitProblems`), angeordnet wie Skizze 8 |
| Gänge 2 breit | jedes begehbare Feld in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`), das Bett zählt als fest; dazu liegen je zwei begehbare Nachbarn in einem gemeinsamen Quadrat 2 × 2, so fällt auch ein schräg versetzter Durchschlupf 1 breit auf, den `narrowSpots` nicht sieht. Der lange Gang (2) und der Gang ins Herz (8) genau 2 breit (Skizze 9); die Räume 1, 3, 4, 5, 6, 7, 9 mindestens 6 |
| Langer Gang | der Gang (2) ist über mindestens 8 Reihen genau 2 breit, geradeaus vom Raum an der Klappe zum Raum mit dem ersten Knoten, breiter nur in den 2 Reihen der Mündung der Wurzelkammer |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`), gemessen 30 in jeder Zone; darum werden die Räume nach außen schmaler, und das Loch ins Herz kommt in einem Block unter der Mitte an |
| Stufen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Stufe zwischen zwei ebenen Stücken (`rampProblems`), jedes begehbare Feld und das Bett mit seiner Ziffer (`missingLevels`) |
| Erst hinab, dann hinauf | auf dem Hauptweg jeder Zone genau eine Stufe (`levelMoves`): die Treppe hinab hinter der Hutklappe, hinab in den Keller, hinauf unter den Hut, hinauf ins Herz (`HAUPTWEG_STUFEN`) |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Klappe, Löcher, Moosnest, die 9) höchstens 6 Felder tief und mit ihrem Fund; je Zone einer: Wurzelkammer, Knollenlager, Lichtfenster, Sporenkammer; jeder Nebenraum mit Fund auch Feld für Feld eine Sackgasse (genau ein Eingang, 2 Felder breit; `pockets` rechnet in Quadraten, die Figur geht Feld für Feld); höchstens eine Abzweigung je Raum (`branchesPerRoom`) |
| Übergänge | Paare `U` Fadengänge–Knollenkeller, `V` Knollenkeller–Lamellensaal, `W` Lamellensaal–Herz, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal, 1–3, 4–5, 6–7, 8–9, in jeder Zone weiter weg vom Übergang zurück; vom Absatz jedes Eingangs das nächste Ziel in Sicht (das Loch tiefer hinein, im Herz die 9, `inSight`) |
| Moosnest | genau ein Bett, in den Fadengängen; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz des Lichternetzes (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum Boden (`ringOf`), höchstens 5 Schritte hinter der Klappe (gemessen 5), der Hauptweg nie durch den Ring; in einer Nische (an drei Seiten Erde, als Ziel keine Abzweigung) |
| Hutklappe und Raus | die Klappe nur in den Fadengängen, 2 Felder am Rand, dahinter fest, der Raum (1) höchstens 8 Schritte weit; jede Zone hängt über ihr Loch zurück an der Klappe (`wayBack`), der Weg drinnen kennt Klappe und alle Löcher in beide Richtungen |
| Geheimweg | genau einer: der Fadenvorhang `F` in der geraden Westwand des Herzens, 2 Felder, davor je ein Feld Boden, an beiden Enden Erde, höchstens 30 Schritte von der Ankunft. Drüben steht Jonas im Raum an der Klappe vor dem Ende der Röhre `f` gleich links neben der Klappe, den Blick nach Norden, höchstens 10 Schritte zur Klappe und 15 zum Moosnest. Er spart über 90 Schritte zurück durch alle Zonen; daneben Boden für den Wegweiser mit dem Bett (#255 K3). Gemessen mit `secretWay` |
| Knoten | drei, je 2 × 2 Boden, in den Räumen 3, 5 und 7: höchstens 4 Felder vom Merkfeld, von ihm aus zu sehen, höchstens 4 Felder neben dem Hauptweg (Jonas geht hin und läuft hinein); im Herz keiner, dort der große Fadenknoten |
| Glimmer | wartet an jedem Raum des Hauptwegs (`GLIMMER_HALTE`), der Reihe nach weiter weg; vom Absatz jedes Eingangs sieht Jonas den ersten Halt, von jedem Halt den nächsten (höchstens 16 Schritte weiter), vom letzten das Loch tiefer hinein. So ist Glimmer immer in Sicht, und Jonas kann ihm folgen |
| Knollos | sechs Mulden `o` in der Wand der zwei runden Kammern, je drei, jede nur von einer Seite mit Boden davor (`inWallProblems`), mindestens 6 Felder neben dem Hauptweg: Jonas geht an den Knollos vorbei |
| Lamellen | acht dünne Wände (1 breit, mindestens 4 lang) frei im Saal (`leansOnWall` nein), nebeneinander je 2 Felder Gang dazwischen, in der Mitte 4 (dort der Weg geradeaus von 6 zu 7), nach außen kürzer, links und rechts gleich |
| Herz | der große Fadenknoten 4 × 4 frei im Raum, die 9 gleich davor, vom Absatz des Lochs zu sehen; die Schleierdame 2 × 2 frei schräg dahinter, nah am Knoten, vom Gang (8) aus am Knoten vorbei zu sehen |
| Wesen | drei (`WESEN`: Glimmer, die Knollos, die Schleierdame), jedes mit seinen Plätzen im Plan; nur Glimmer folgt man |

### Wo der Plan offen war, nächstliegend gewählt

- **Größe 2 000 bis 2 400:** Das Issue sagt für alle Orte 2 000 bis 3 000, die Hub-Seite für das Lichternetz etwa 1 800 bis 2 400. Geprüft wird, was beide erlauben.
- **Der Platz in der vierten Spalte oben:** Die Hub-Seite schlägt die neue Spalte x 1390 bis 1509 vor. Das Lichternetz liegt oben, wie die ersten drei Orte der Kette; der achte Platz darunter bleibt frei.
- **Kennung nur bei den Plätzen, noch nicht in der Kette:** Mit `lichternetz` in `GEHEIMORT_IDS` müsste es gleich einen Schalter, einen Eintrag im Elternmenü („noch im Bau“) und ein Schild am Wegweiser geben. Das gehört zu Schritt b (Tür und Schalter). Bis dahin kennt nur `FAR_IDS` den Platz; Schritt b nimmt ihn in die Kette auf.
- **Löcher zwischen den Zonen:** Skizze 8 zeigt Pfeile mit kurzem Abblenden. Für die Pläne ist das dasselbe wie die Treppen und Rampen der anderen Orte (2 Felder, Absatz); wie die Löcher im Netz aussehen, kommt mit Schritt b und c.
- **Erst hinab, dann hinauf:** Die Hub-Seite nennt nur die „Treppe hinab (1)“. Im Plan geht es in jeder Zone genau eine Stufe: hinter der Hutklappe die breite Treppe hinab unter den Wald, hinab in den Keller, hinauf unter den Hut des Lamellensaals und hinauf ins Herz.
- **Die Treppe hinab im Raum an der Klappe:** Raum 1 ist zugleich die Treppe: oben an der Klappe Höhe 1, nach Norden die ganze Breite eine Stufe hinab. So geht es nie eine schmale Treppe hinunter.
- **Das Moosnest in einer Nische:** wie das Blätterbett des Biberbaus: rechts neben der Klappe, innen 5 × 5, an drei Seiten Erde, ihr Mund (2 breit) gleich am Absatz vor der Klappe; ringsum Boden für das Aufwachen in jeder Drehung, 5 Schritte von der Klappe.
- **Knoten als Boden neben dem Weg:** „Jonas folgt ihm zu drei schlafenden Knoten und läuft hinein“: Ein Knoten ist 2 × 2 Boden, auf den Jonas tritt, nah am Merkfeld seines Raums und ein paar Felder neben dem Hauptweg, damit er bewusst hingeht.
- **Glimmer wartet an den Räumen:** Die Hub-Seite lässt Glimmer „voraus hüpfen und warten“. Seine Halte sind die Merkfelder am Hauptweg; die Pläne sind so gerade, dass Jonas von jedem Halt den nächsten sieht. Wie Glimmer hüpft, kommt mit Schritt b.
- **Die Knollos in Mulden der Wand:** „runde Kammern, in denen die Knollos dösen“: zwei runde Kammern links und rechts, breit offen zum Raum (4), je drei Mulden in ihrer Wand; der Knoten (5) liegt in einer dritten, kleineren Kammer „zwischen ihnen“ im Norden. So liegen die Knollos nicht im Weg und rollen sich um, wenn Jonas vorbeigeht.
- **Die Lamellen als Reihe:** „hohe, dünne Wände wie die Lamellen unter einem Pilzhut“: acht Lamellen nebeneinander, je 2 Felder Gang dazwischen, in der Mitte ein breiterer Weg geradeaus, nach außen kürzer wie der Rand eines Huts. Strahlenförmig ginge auf dem Raster nur in Stufen, und schräge Wände sperren Gänge von 2 Feldern.
- **Das Herz um einen Block:** Ein runder Raum, in den man vom Rand kommt, hält in 30 Schritten nur etwa 400 Felder. Wie im Wohnkessel des Biberbaus kommt das Loch `W` darum in einem Block unter der Mitte an; der Gang (8) führt aus dem Block gerade auf den großen Fadenknoten zu, der Raum liegt rings um den Block.
- **Die Schleierdame hinter dem Knoten:** „mit dem großen Fadenknoten und der alten Schleierdame“, „bleibt immer an ihrem Platz“: frei im Raum schräg nördlich hinter dem Knoten, vom Gang aus an ihm vorbei zu sehen.
- **Der Fadenvorhang in der geraden Westwand:** Ein Stück in der Wand braucht eine gerade Wand mit Boden davor; die Westwand des Herzens ist dafür ein Stück gerade. Die Röhre endet „zurück zur Hutklappe“ wörtlich gleich links neben der Klappe.
- **Das Lichtfenster als Fund:** Im Plan ist es das Ende eines kurzen Gangs; dass man durch es den Tauteich von unten sieht, ist Bild (Schritt c).
- **Die Hutklappe draußen:** Wo sie am Weltenpilz liegt, entscheidet Schritt b (entschieden: auf dem Platz `hutklappe`, siehe oben). Der Grundriss des Pilzwalds hat dafür schon einen Platz (`hutklappe`, 30 Schritte vom Bett, siehe [pilzwelt.md](pilzwelt.md), „Hutklappe weiter vom Bett als in der Skizze“).
