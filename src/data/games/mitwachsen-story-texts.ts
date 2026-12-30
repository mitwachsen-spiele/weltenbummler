// Titel und Texte der Geschichten von Mitwachsen, zum Einsprechen der Aufnahmen und zum Vorlesen. Das Spiel lädt sie
// nicht (es spielt nur Melodie und Aufnahme, mitwachsen-stories.ts), so bleibt die Spielseite schlank. Die Texte stehen
// auch in docs/games/mitwachsen.md (Abschnitt „Klangsteine und Geschichten“); ein Test hält beide gleich.

import type { StoryId } from './mitwachsen-stories';

export const STORY_TEXTS: Record<StoryId, { title: string; text: string }> = {
  bett: {
    title: 'Am Bett',
    text: 'Guten Morgen! Du bist auf der Lichtung aufgewacht, und da steht dein Bett. Gestern haben die Tiere Verstecken gespielt. Dabei sind sie so weit weggelaufen, dass sie den Weg nach Hause nicht mehr finden. Jetzt sitzen sie irgendwo und warten, dass jemand kommt. Wenn du eins siehst, lauf einfach zu ihm hin. Es freut sich so sehr, dass es mit dir mitkommt. Und hier bei deinem Bett gibt es Futter und frisches Wasser für alle.',
  },
  eis: {
    title: 'Tor zur Eiswelt',
    text: 'Hinter diesem Tor ist es so kalt, dass sogar das Wasser zu Eis wird. Dort wohnt ein kleiner Pinguin, der den ganzen Tag auf dem Bauch übers Eis rutscht. Manchmal rutscht er bis ans Tor und schaut zu dir herüber. Noch ist das Tor zu. Aber wenn alle Tiere hier auf der Wiese zu Hause sind, kommt er vielleicht und zeigt dir den Weg.',
  },
  'eis-offen': {
    title: 'Am Schneebett',
    text: 'Hinter diesem Tor ist es so kalt, dass sogar das Wasser zu Eis wird. Jetzt ist das Tor offen, und der kleine Pinguin ist wieder zu Hause. Folge einfach seiner glänzenden Rutschspur, dann kommst du zum Iglu mit dem Schneebett. Dort warten das Eisbärkind, die Robbe und all die anderen Eis-Tiere schon auf dich. Und wenn der Pustewind kommt, kuscheln sich alle ins Iglu.',
  },
  sand: {
    title: 'Tor zur Sandwelt',
    text: 'Hinter diesem Tor liegt Sand, so weit du gucken kannst, ganz warm von der Sonne. Dort wohnt ein Kamel, das schon lange unterwegs ist und nicht mehr weiß, wo die Wasserstelle war. Hörst du, wie der Wind über die Sandhügel pfeift? Das Tor bleibt noch ein Weilchen zu. Irgendwann machen wir es auf und helfen dem Kamel beim Suchen.',
  },
  'sand-offen': {
    title: 'Am offenen Sandsteinbogen',
    text: 'Hinter diesem Tor liegt Sand, so weit du gucken kannst, ganz warm von der Sonne. Jetzt ist das Tor offen. Du hast Wasser in die Mulde gegossen, und das Kamel hat getrunken. Nun weiß es wieder, wo die Wasserstelle ist: in der kleinen Oase bei deinem Zeltbett. Die Erdmännchen wohnen gleich nebenan, und hinten am Horizont steht eine große Pyramide.',
  },
  wasser: {
    title: 'Tor zur Wasserwelt',
    text: 'Hinter diesem Tor ist überall Wasser: ein großer See mit einer Insel in der Mitte. Die Fische spielen dort gern Fangen, und ein Otter klatscht dazu mit den Pfoten. Wenn du ganz leise bist, kannst du die Wellen hören. Das Tor ist noch zu, aber der Otter wartet schon auf dich.',
  },
  'wasser-offen': {
    title: 'Am offenen Muscheltor',
    text: 'Hinter diesem Tor ist überall Wasser: ein großer See mit einer Insel in der Mitte. Jetzt ist das Tor offen. Du bist auf die vier Wellensteine getreten, und die Wasserwand ist ins Becken gesunken. Die Otter wohnen jetzt am Strand neben deinem Pfahlhaus. Über die Brücke kommst du zur Insel mit dem Leuchtturm, und am langen Steg spielen die Fische Fangen.',
  },
  lava: {
    title: 'Tor zu den Lavabergen',
    text: 'Hinter diesem Tor sind hohe Berge, und ganz oben dampft es ein bisschen, so wie bei einem Kochtopf. Das sieht wilder aus, als es ist. Dort leben Salamander mit leuchtend orangen Punkten, die sich gern auf die warmen Steine legen und blinzeln. Wenn das Tor einmal aufgeht, bleiben wir auf den Wegen, dann kann gar nichts passieren.',
  },
  hoehle: {
    title: 'Tor zur Höhlenwelt',
    text: 'Hinter diesem Tor geht es unter die Erde, in eine große Höhle. Dunkel ist es dort nur ein bisschen, und die Laterne macht es hell. An den Wänden wachsen Kristalle, die in allen Farben glitzern. Eine Fledermaus wohnt da. Sie schläft am Tag mit dem Kopf nach unten und wacht erst auf, wenn du ins Bett gehst. Vielleicht weckst du sie später einmal.',
  },
  'hoehle-offen': {
    title: 'Am Höhlenbett',
    text: 'Hinter diesem Tor geht es unter die Erde, in eine große Höhle. Und jetzt ist sie offen, weil du mit Tok zusammen den großen Stein weggeschoben hast: Hau – ruck! Die Kristalle leuchten lila, türkis und rosa, und durch die Löcher oben scheint die Sonne herein. Eine Fledermaus ist kurz aufgewacht und hat dir zugewinkt. Jetzt schläft sie wieder im Kristallbogen. Wenn du heute Abend ins Bett gehst, wacht sie auf und fliegt eine Runde für dich.',
  },
  lichtgeister: {
    title: 'Bei den Lichtgeistern',
    text: 'In der Grotte wohnen kleine Lichtgeister. Sie spielen so gern Verstecken. Hast du die Laterne dabei, kannst du sie sehen. Hörst du sie kichern?',
  },
  lokschuppen: {
    title: 'Bei Tok',
    text: 'Tok hat eine Spitzhacke, aber er haut damit nichts kaputt. Er klopft nur die Nägel in die Schienen: pink, pink, pink. Sein bester Freund ist der Maulwurf. Der sitzt immer oben auf Toks Helm und zeigt, wo es langgeht, denn unter der Erde kennt er sich aus. Abends hält die kleine Bahn am Bahnhof, und der Siebenschläfer schläft schon im Wagen.',
  },
  bahnhof: {
    title: 'Am Bahnhof Bär',
    text: 'Hier ist der Bahnhof beim Bären. Hörst du, wie es pfeift? Die kleine lila Bahn fährt unter die Erde, zu den Kristallen. Lauf einfach hinein.',
  },
  grube: {
    title: 'Am Grubenhalt',
    text: 'Der Maulwurf hat einen ganz schmalen Glitzergang gegraben. Der ist so eng, da passen keine Füße hinein, nur das kleine Bähnchen. Vorne und hinten steht ein Klingeltor. Kommt das Bähnchen, singt es. Drinnen funkeln die Kristalle, und ein kleiner Wasserfall rauscht. Nur für Züge! Steig ein, dann fahren wir zusammen durch.',
  },
  wolkenbett: {
    title: 'Am Wolkenbett',
    text: 'Hier oben schlafen die Wolken. Wenn du müde bist, deckt dich das Wolkenbett zu, und die Sterne sagen Gute Nacht.',
  },
  'lava-offen': {
    title: 'Am offenen Lavator',
    text: 'Hinter diesem Tor sind hohe Berge, und ganz oben dampft es ein bisschen, so wie bei einem Kochtopf. Jetzt ist das Tor offen, weil Pünktchen angeklopft hat: tock, tock. Über den Damm kommst du zum Kachelofen-Bett. Ein Weg führt rund um den Lava-See und immer wieder nach Hause. Mit dem Topfboot schwimmst du um die Insel, und der Kran hebt dich auf den Berg.',
  },
  lavabett: {
    title: 'Am Kachelofen-Bett',
    text: 'Hier im Dampftal ist es warm wie an einem Kachelofen. Dein Bett steht auf einer warmen Steinbank. Hinter dem Dampftal leuchtet der Glutsee. Die Lava ist warm wie eine Laterne. Wir schauen sie nur an. Im Beet wachsen runde Kürbisse, und die Quelle hat warmes Wasser, für alle Tiere der Lava-Welt.',
  },
  wald: {
    title: 'Tor zum Wald',
    text: 'Hinter diesem Tor stehen so viele Bäume, dass die Sonne nur in kleinen Flecken bis auf den Boden kommt. Dort wohnen ein Reh und ein Specht, der den ganzen Tag an die Bäume klopft: tock, tock, tock. Das Tor ist noch zu. Aber der Specht klopft schon mal an, damit es bald aufgeht.',
  },
  'wald-offen': {
    title: 'Am offenen Spechtbaum',
    text: 'Das Tor im Spechtbaum ist offen. Der Specht hat es aufgeklopft: tock, tock, tock. Dahinter steht ein Riesenbaum, so hoch wie ein Haus mit vielen Stockwerken. Rund um ihn wohnen das Reh, der Frischling, der Biber und noch mehr Waldtiere. Und über den Bäumen schwebt eine kleine Eichel-Gondel.',
  },
  wolken: {
    title: 'Tor zur Wolkenwelt',
    text: 'Hinter diesem Tor geht es hinauf bis zu den Wolken. Die sind dort so dick und weich, dass man darauf hüpfen kann wie auf einem Trampolin. Ein kleiner Drache fliegt da oben herum. Er ist ganz lieb und hat vor nichts Angst, nur vor Gewitter. Wenn du größer bist, darfst du mit ihm fliegen.',
  },
  'wolken-offen': {
    title: 'Auf der Ankunftswolke',
    text: 'Hinter diesem Tor geht es hinauf bis zu den Wolken. Die sind dort so dick und weich, dass man darauf hüpfen kann wie auf einem Trampolin. Jetzt bist du groß genug: Der kleine Drache hat dich hinaufgetragen, und du darfst mit ihm fliegen, so oft du willst.',
  },
  pilze: {
    title: 'Tor zum Pilzwald',
    text: 'Hinter diesem Tor wachsen Pilze, so groß wie der bei deinem Bett, und nachts leuchten sie ein bisschen, blau und lila. Dort wohnen Schnecken, die ihr Haus immer mitnehmen und überhaupt keine Eile haben. Eine heißt Schnirkel. Das Tor ist noch zu. Aber Schnirkel sagt, sie wartet gern.',
  },
  'pilze-offen': {
    title: 'Am offenen Pilztor',
    text: 'Hinter diesem Tor wachsen Pilze, so groß wie der bei deinem Bett, und nachts leuchten sie ein bisschen, blau und lila. Jetzt ist das Tor offen. Du bist auf den blauen Pilzhut getreten, und Schnirkel hat mit ihren Fühlern die Ranken aufgerollt. Sie hat gern auf dich gewartet. Jetzt fährt sie dich im Blattwägelchen bis an dein Bett unter dem großen Schirmpilz.',
  },
  reise: {
    title: 'Die ganze Reise',
    text: 'Weißt du noch, wie alles anfing? Der kleine Pinguin hat dich ins Eis geholt, und du bist übers Eis gerutscht. Tok hat dich im Zug in die Kristallgrotte mitgenommen, wo alles funkelt. Glitzi hat dich hinauf zu den Wolken getragen. Pünktchen hat dir den warmen Weg in die Lava-Welt gezeigt. Der alte Specht hat das Tor im Baum aufgeklopft. In der Sandwelt hast du Wasser in die Mulde gegossen, und das Kamel hat getrunken. Die Otter haben dich übers Wasser zur Insel gebracht. Und Schnirkel hat dir den Pilzwald gezeigt, wo nachts die Hüte leuchten. Du warst in allen Welten. Jetzt hängen ihre Wimpel über deinem Bett. Gute Nacht.',
  },
};
