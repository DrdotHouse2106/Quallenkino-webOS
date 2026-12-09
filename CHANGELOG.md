# Änderungen – Quallenkino für webOS

## 1.25.0 – noch nicht veröffentlicht

Neu:
- **Dein Kinojahr** (Plugin Local Recommendations ab 12.66): Jahresrückblick wie in der Fernseh-App und im Web – Stunden, Filme, Folgen und Serien, deine Top-Titel, Genres, Besetzung des Jahres und „Außerdem“ (stärkster Monat, meiste Tage am Stück, erster Titel des Jahres). Im Dezember und Januar steht ein Hinweis auf der Startseite direkt nach „Weiterschauen“/„Als Nächstes“; das ganze Jahr über führt „Dein Kinojahr“ in den Einstellungen dorthin. Gibt es noch zu wenig Gesehenes, steht das dort; mit älterem Plugin erscheint nichts.
- **Einschlaf-Timer** im Player (neuer Knopf in der Leiste, wie in der Fernseh-App): 15, 30, 45, 60 oder 90 Minuten oder „Bis zum Ende der Folge“. Eine Minute vor dem Anhalten fragt ein Hinweis „Weiterschauen“ oder „Jetzt anhalten“; danach hält die Wiedergabe an. „Bis zum Ende der Folge“ spielt die laufende Folge zu Ende und startet keine weitere. Der Timer gilt über Folgen hinweg.
- **Englische Fassung:** Steht der Fernseher auf Englisch, zeigt die App ihre Oberfläche auf Englisch; sonst bleibt sie deutsch. Ton- und Untertitelwahl, Texte aus Jellyseerr und die Trailer-Auswahl richten sich weiter nach Deutsch.

Wiedergabe:
- **Hänger werden erkannt:** Steht das Bild, obwohl die Wiedergabe läuft (8 Sekunden ohne Fortschritt bzw. 20 Sekunden Puffern ohne Nachschub), setzt der Player einmal an derselben Stelle neu an – beim direkten Abspielen über die Umrechnung des Servers, sonst durch Neuladen. Hängt es danach wieder (oder bei Live-TV), steht ein Hinweis statt eines stehenden Bildes: „Die Wiedergabe hängt. Mit „Zurück“ beenden und neu starten.“ Der Vorfall steht im Client-Log des Servers.
- **VP9 nur, wenn der Fernseher es kann:** Auf LG fragt die App den Fernseher, ob er VP9 abspielt (wie der offizielle Web-Client); H.264, HEVC und AV1 gelten auf webOS weiter als vorhanden. WebM wird nur noch mit den Codecs angeboten, die das Gerät kann.
- **Gewählte Ton- und Untertitelspur kommt beim Server an:** Musste der Server umrechnen (z. B. DTS-Ton, Bild-Untertitel, Fernseher ohne Umschalten der Tonspur), nahm er bisher seine eigene Vorgabe – etwa Englisch, obwohl die App Deutsch gewählt und angezeigt hat – und brannte gewählte Bild-Untertitel (PGS, DVD, ASS) nicht ein. Ursache: Jellyfin beachtet die Spuren in der Anfrage nur zusammen mit der Datei (`MediaSourceId`), die fehlte. Es fiel nur auf, wenn die Vorgabe des Servers von der Wahl in der App abwich.
- **Version wählen:** Hat ein Titel mehrere Dateien (z. B. 4K und 1080p), zeigt „Ton & Untertitel“ eine dritte Spalte „Version“. Der Wechsel läuft an derselben Stelle weiter; Ton und Untertitel werden für die neue Datei nach den Einstellungen gewählt.
- **Max. Streaming-Bitrate** in den Einstellungen (120, 40, 20 oder 10 Mbit/s, benannt wie auf Android TV; bisher fest 120): Was darüber liegt, rechnet der Server herunter – für langsame Verbindungen von unterwegs.
- **Wiedergabe wird nach einem Stream-Wechsel wieder gemeldet:** Nach Tonspurwechsel, eingebrannten Untertiteln oder dem Rückfall auf Umrechnung ging kein „gestartet“ mehr an den Server, obwohl der neue Stream eine neue Sitzung hat.
- **HDR auf LG:** Die App fragt jetzt zuerst den Fernseher selbst, ob er HDR zeigen kann. Der Browser von webOS bis 23 kennt die Abfrage nicht, HDR galt dort immer als vorhanden – auf einem Gerät ohne HDR war das Bild dann zu dunkel und blass. Ohne Antwort des Fernsehers bleibt alles wie bisher.
- **Abspielfehler im Server-Protokoll:** Scheitert die Wiedergabe endgültig, stehen Fehlercode, Abspielart, Container, Codecs, Spuren und Stelle im Client-Log des Servers (ohne Titel; abschaltbar wie bisher unter „Fehlerhinweise an den Server senden“).

Technik:
- Player aufgeteilt, soweit es Hänger-Erkennung und Einschlaf-Timer brauchen (`stall.ts`, `sleepTimer.ts`, `SleepDialogs.tsx`, `OsdButton.tsx`); Texte in zwei Tabellen (`src/i18n.ts`), neue Texte immer in beiden eintragen.
- ESLint mit kleiner Konfiguration (nur Regeln, die echte Fehler melden) läuft im Build vor den Tests; Dependabot für npm und Actions; Build-Runner fest auf `ubuntu-24.04`.

## 1.24.2 – 2026-11-18

Sicherheit:
- Unter Einstellungen → „Über“ steht ein Hinweis, wenn die Verbindung zum Server unverschlüsselt ist (http); README mit Hinweisen zu https und zum Protokoll eines Reverse-Proxys.
- Build: Tests und Bauen laufen nur noch mit Leserecht, nur der Release-Schritt darf schreiben.

## 1.24.1 – 2026-11-18

Sicherheit: Auch Bilder, Untertitel, der Kalender-QR-Code und Fehlerhinweise ans Server-Protokoll folgen keinen Weiterleitungen mehr (`redirect: 'error'` wie bei allen anderen Anfragen) – ältere webOS-Browser schicken die Anmeldung sonst an das Weiterleitungsziel mit.

## 1.24.0 – 2026-11-18

- **Genre-Zeilen zum Weiterscrollen** (wie auf Android TV): Unter „Kürzlich hinzugefügt“ folgen bis zu 12 Genres (z. B. Action, Komödie, Anime) mit je 30 zufälligen Filmen und Serien. Die Titel werden bei jedem Öffnen neu gemischt, die Auswahl der Genres bleibt 30 Minuten gleich.
- **„Alle Titel durchstöbern“** ganz unten auf der Startseite: alle Filme und Serien als Banner-Karten, der große Infobereich oben zeigt den ausgewählten Titel. Filter Filme/Serien, Sortierung A–Z, neu hinzugefügt, Erscheinungsjahr oder Bewertung; weitere Titel laden beim Scrollen nach.

## 1.23.1 – 2026-11-05

Sicherheit (Nachtrag zum Prüfdurchgang):
- **Fehlerhinweise ans Server-Protokoll** lassen sich abschalten (Einstellungen → „Fehlerhinweise an den Server senden“); Titel in Anführungszeichen werden durch „…“ ersetzt, Zugangsdaten geschwärzt. Datenschutzerklärung ergänzt.
- Trailer-Ids aus Entdecken und Jellyseerr werden geprüft (nur echte YouTube-Ids); Bilder zu Entdecken-Titeln nur von TMDb bzw. dem eigenen Server.
- **Samsung:** Die Inhaltsrichtlinie erlaubt jetzt die Geräte-APIs des Fernsehers (`webapis.js`), damit die HDR-Erkennung greifen kann.

## 1.23.0 – 2026-11-05

- **Welten mit Abschnitten** wie bei Disney+ (Quallenkino ab 12.61, z. B. Animation, Realverfilmungen, Familienfilme): Sie ersetzen die Reihen „Filme“ und „Serien“. Jeder Abschnitt zeigt die eigenen Titel (neueste zuerst) und dahinter – mit Jellyseerr – die fehlenden.
- **Fehlende Titel persönlich sortiert** statt nach Jahr, mit Grund unter der Karte und im Entdecken-Fenster (z. B. „Weil du „Halloween“ gesehen hast“). Wenig bekannte erst nach „Alle anzeigen (n weitere)“. Die Chronologie bleibt in Handlungszeit-Reihenfolge.

## 1.22.0 – 2026-11-04

- **Welten zeigen fehlende Filme und Serien** (Quallenkino ab 12.60, nur mit verknüpftem Jellyseerr): Im Kopf steht „x Titel · y fehlen“, am Ende die Reihe „Noch nicht in der Bibliothek“ mit abgedunkelten Plakaten und „Fehlt“. In der Ansicht „Chronologisch“ stehen sie an ihrer Stelle. OK öffnet das Entdecken-Fenster (Im Abo, Kinotermin, „Anfragen …“, Trailer im Vollbild mit Untertitel-Regel) – angefragt wird erst dort per Knopf. Die Liste lädt im Hintergrund.

## 1.21.2 – 2026-11-04

Sicherheit (zweiter Prüfdurchgang):
- **Samsung:** Navigation nur noch zur Player-Seite und zu YouTube statt zu beliebigen Adressen; ungenutztes Recht `network.public` entfernt; die Samsung-Geräte-APIs (`webapis.js`) werden geladen, damit die HDR-Erkennung greifen kann.
- **YouTube-Player** laufen in einem eingeschränkten iframe (`sandbox="allow-scripts allow-same-origin"`, keine Navigation der App-Seite, keine Pop-ups). Die Player-Seite nimmt Befehle nur noch von der App an, die sie eingebettet hat.
- Das gemerkte Banner eines Profils wird beim Abmelden bzw. Serverwechsel gelöscht.

## 1.21.1 – 2026-11-02

- **Filmreihen mit Lücke:** Ist ein späterer Teil gesehen, ein früherer aber nicht, steht jetzt „Teil n fehlt noch“ (Text vom Server, ab Quallenkino 12.58.2) und der Knopf heißt „Teil n nachholen“ statt „Weiter mit Teil n“.

## 1.21.0 – 2026-11-01

- **„Heute im TV für dich“: Seltener vorschlagen.** Langer OK-Druck auf eine Sendung (oder die Info-Taste) öffnet ein Menü mit „Seltener vorschlagen“, „Weniger <Genre>“ und „Nie mehr vorschlagen“; dieselben Einträge gibt es auf der Sendungsseite. Die Karte verschwindet sofort, ein kurzer Hinweis bietet „Rückgängig“. Die Rückmeldung geht an den Server (Quallenkino ab 12.58) und gilt damit auch im Web und auf anderen Geräten.

## 1.20.4 – 2026-11-01

- **Untertitel nur bei fremdsprachigen Trailern:** YouTube-Trailer mit deutschem Ton (und OmU, dort sind sie meist eingebrannt) laufen ohne Untertitel; englische und andere fremdsprachige mit deutschen Untertiteln. Die Sprache kommt aus Entdecken (`TrailerLanguage`, ab Quallenkino 12.57) bzw. aus Jellyseerr.
- **„Trailer ansehen (EN)“ / „(OmU)“** auch bei „Demnächst“ in Entdecken, wie im Web.

## 1.20.3 – 2026-11-01

- **Kein Bildschirmschoner, solange ein Video läuft:** Auch Banner-Trailer und die YouTube-Vorschau auf Detail- und Anfrage-Seiten halten ihn jetzt zurück – vorher konnte er mit eigenem Trailer-Ton dazwischenstarten.

## 1.20.2 – 2026-11-01

- **Anfrage-Seite mit den Begriffen aus dem Web:** „Schon vorhanden“, „Teilweise vorhanden“, „Schon angefragt“; Knöpfe „Anfragen“ (Film), „Serie anfragen“ bzw. „Fehlende Staffeln anfragen“.

## 1.20.1 – 2026-11-01

- **Entdecken: „Anfragen …“** in allen drei Reihen (auch „Demnächst im Kino“), sofern Jellyseerr eingerichtet ist. Der Knopf öffnet die Anfrage-Seite mit Status („Angefragt“/„Verfügbar“) – angefragt wird erst dort. Bei Kinofilmen vor dem Start: „Kommt nach dem Kinostart, sobald er digital verfügbar ist.“

## 1.20.0 – 2026-10-31

- **Vorschaubilder beim Spulen** wie im Web: Beim Vor- und Zurückspulen erscheint über der Leiste das Bild an der neuen Stelle mit Uhrzeit (Trickplay vom Server, falls dort erzeugt).

## 1.19.1 – 2026-10-29

Fehlerbehebungen nach einer Durchsicht:

- **Anmeldung bleibt bei Server-Neustart erhalten:** Die gespeicherte Anmeldung wird nur noch verworfen, wenn der Server sie ablehnt – nicht mehr bei Zeitüberschreitung oder Neustart (z. B. nach einem Plugin-Update).
- **Abspielfehler:** Klappt das direkte Abspielen nicht, rechnet der Server einmal um, statt nur eine Fehlermeldung zu zeigen.
- **LG mit webOS 6 (2021):** Abstände zwischen Knöpfen und Karten fehlten dort, weil Chromium 79 `gap` in Flexbox nicht kennt – der Ersatz, den bisher nur Samsung bekam, gilt jetzt auch für LG. (Die Angabe „LG unverändert“ zu 1.9.2 stimmte für webOS 6 nicht.)
- **HDR-Ausschluss** im Geräteprofil wie in Jellyfin Web über die erlaubten Arten („EqualsAny“) – der bisherige Vergleich griff nur zufällig.
- **Player:** Beim Spurwechsel wird die richtige Position gemeldet (statt etwa 0); ein nie angelaufener Live-Stream gibt den Tuner frei; das Video wird beim Verlassen entladen.
- Prüfungen, ob Plugin-Funktionen (Verhaltenssignale, Banner, Erinnerungen, Profilbilder, Jellyseerr) verfügbar sind, merken sich einen Aussetzer nicht mehr bis zum Neustart.

## 1.19.0 – 2026-10-27

- **Welten chronologisch** (Plugin ab 12.55): Hat eine Welt eine Reihenfolge nach Handlungszeit (z. B. Star Trek), erscheinen oben die Knöpfe „Erscheinungsjahr“ und „Chronologisch (Handlungszeit)“. Chronologisch stehen die Titel in Abschnitten, unter jeder Karte die Handlungszeit und bei Serien die Staffeln, z. B. „2256–2258 · Staffel 1–2“. Standard bleibt das Erscheinungsjahr.

## 1.18.0 – 2026-10-25

- **Trailer-Vorschau auch in den Reihen:** Bleibt die Auswahl etwa 3 Sekunden auf einem Film oder einer Serie stehen, läuft oben der Trailer – wie beim Banner und im Web. Jeder Fokuswechsel stoppt ihn sofort. Gleiche Auswahl wie bei Android: nur echte Trailer, nichts unter 15 Sekunden, „Trailer“ vor „Teaser“ (gilt jetzt auch für Banner und Detailseite).
- Ohne Trailer bleibt das Bild; einmal je Titel steht im Client-Log des Servers, in welcher Reihe und warum.
- Abschaltbar: Einstellungen → „Trailer-Vorschau in Reihen“ (Standard an).

## 1.17.0 – 2026-10-25

- **Entdecken-Reihen wie im Web** (Plugin ab 12.54): „Demnächst im Kino“, „Neu dieses Jahr – Filme“ und „Neu dieses Jahr – Serien“ nach „Demnächst“, mit Termin unter der Karte. Titel in der Bibliothek tragen „In der Bibliothek“ und öffnen ihre Detailseite; die anderen zeigen Termin, Genres · FSK · Laufzeit, „Im Abo bei …“, Beschreibung und „Trailer ansehen“. Es wird nie automatisch etwas angefragt.
- Altersfreigabe einheitlich als „FSK 12“ (statt „12“ bzw. „FSK-16“).

## 1.16.0 – 2026-10-25

- **HDR nur, wenn der Fernseher es kann:** Die App fragt beim Start jeder Wiedergabe, ob der Bildschirm HDR zeigt (Browser-Abfrage „dynamic-range“, bei Samsung die AVInfo-Schnittstelle, sofern verfügbar) und ob der Decoder Dolby Vision kann. Was nicht geht, wandelt der Server mit Tonemapping nach SDR um. Gibt das Gerät keine Auskunft, gilt HDR10/HLG wie bisher als vorhanden.
- **Einstellung „HDR“:** Automatisch (Standard), Immer umwandeln, Immer direkt.

## 1.15.1 – 2026-10-24

- **Sendezeiten richtig umgerechnet** (Plugin ab 12.52.2): Die App schickt die Zeitzone des Fernsehers mit; die Uhrzeit kommt fertig vom Server (z. B. „15:30 Uhr MEZ“). Termine ohne Zonenangabe gelten als UTC.
- **„Danach: S03E06 am So. 01.11.“** statt nur „Dazu 1 weitere neue Folge“ in der Folgen-Ansicht von „Demnächst“.

## 1.15.0 – 2026-10-23

- **Kommende Folgen auf der Serienseite** wie im Web (Plugin Local Recommendations ab 12.52, mit Sonarr): unter den Eckdaten ein grüner Hinweis „Neu: S02E05“, wenn heute eine Folge erschienen ist, und ein blauer mit der nächsten Folge, z. B. „Staffelstart morgen · 19:00 Uhr · Paramount+ · S03E01 Der Anfang · +2 weitere bis 07.11.“.
- Heute erschienene Folgen tragen in der Folgenliste „NEU“ und einen grünen Rand.

## 1.14.1 – 2026-10-23

- **Jahreszeit-Zeile zuverlässiger** (z. B. „Halloween“): Sie wird jetzt auch abgefragt, wenn der Server den Schalter nicht eigens meldet – ob gerade eine Saison läuft, sagt der Endpunkt selbst. Fällt die Abfrage der Server-Einstellungen beim Start einmal aus, versucht die App es beim nächsten Laden erneut, statt bis zum Neustart ohne Filmreihen, Momente, Demnächst und Jahreszeit-Zeile zu bleiben.

## 1.14.0 – 2026-10-23

- **Demnächst wie im Web** (Plugin ab 12.49): Karten im Querformat mit Termin als Untertitel, Reihenfolge wie vom Server.
- **Folgen-Ansicht:** Ein Klick auf eine neue Folge zeigt „S02E01 · Folgentitel“, Tag, Uhrzeit (in deiner Zeitzone) und Sender, die Beschreibung der Folge, den Hinweis auf weitere neue Folgen und den Knopf „Zur Serie“.
- **Filme:** Titel, Jahr, Termin und Beschreibung.

## 1.13.0 – 2026-10-23

- **Demnächst** (Plugin Local Recommendations ab 12.48, mit Sonarr/Radarr): neue Folgen und Filme, die bald kommen, mit Untertitel wie im Web (z. B. Termin, Staffel/Folge). Eine Folge öffnet die Serie; ein Film zeigt Titel, Jahr und Beschreibung (es wird nichts angefragt).
- **Zeilentitel wie im Web:** Die Titel der Empfehlungszeilen („Empfohlene Filme/Serien“, „Heute im TV für dich“) und ob die Live-TV-Zeile erscheint, stellt jetzt der Server ein.

## 1.12.0 – 2026-10-22

Filmreihen und Momente wie in Jellyfin Web (LG und Samsung):

- **Filmreihen-Karte:** Bild der Reihe (sonst des nächsten Teils), Name, Fortschrittsbalken und darunter „1 von 3 gesehen · Weiter mit Teil 2“ bzw. „4 Teile“.
- **Reihen-Seite:** Ein Klick auf die Karte zeigt alle Teile in Erscheinungsreihenfolge (gesehene mit Haken) und oben den Knopf „Weiter mit Teil n“, der direkt abspielt bzw. fortsetzt; sind alle gesehen, „Von vorn (Teil 1)“.
- **Momente:** Die Begründung (z. B. „Heute 20:15 auf ZDF – hier ohne Werbung“) steht jetzt als Untertitel unter der Karte.
- Gesehene Titel tragen auf Plakat-Karten einen Haken.

## 1.11.0 – 2026-10-22

- **Momente** (Plugin Local Recommendations ab 12.46, LG und Samsung): zeitabhängige Zeilen vom Server – „Läuft heute im TV – hier ohne Werbung“, „Neu diese Woche“, „Vor dem Kinostart: Hol die Reihe nach“, „Heute vor X Jahren“, „Vor einem Jahr hast du …“. Welche Zeilen erscheinen und in welcher Reihenfolge, bestimmt der Server; die Begründung (z. B. „Heute 20:15 auf ZDF – hier ohne Werbung“) steht im Infobereich.

## 1.10.0 – 2026-10-22

Neue Abschnitte aus dem Plugin Local Recommendations (ab 12.45), auf LG und Samsung:

- **Filmreihen für dich:** Zeile mit dem jeweils nächsten Teil einer Filmreihe; im Infobereich steht „Weiter mit Teil 3“ bzw. „4 Teile“. Auf der Detailseite eines Films zeigt „Weitere Teile der Reihe“ alle Teile in Erscheinungsreihenfolge.
- **Saison-Zeile:** Zur passenden Zeit erscheint direkt nach „Als Nächstes“ z. B. „Weihnachtsfilme“, „Halloween“ oder „Ostern“ – sonst nicht.

## 1.9.5 – 2026-10-22

- **Samsung: YouTube-Trailer in der YouTube-App.** Der eingebettete YouTube-Player ruckelt auf Samsung-Fernsehern (der Browser dekodiert ohne Hardware). „Trailer“ öffnet dort jetzt die YouTube-App des Fernsehers mit dem Video; mit „Zurück“ geht es zu Quallenkino. Nur wenn die App nicht startet, kommt der eingebettete Player. Die automatische YouTube-Vorschau auf Detail- und Anfrageseiten ist auf Samsung aus. Trailer aus der eigenen Bibliothek (z. B. von Trailarr) haben wie bisher Vorrang und laufen direkt.

## 1.9.4 – 2026-10-22

- **Bild-Untertitel (DVD, PGS, ASS) werden angezeigt:** Ist eine solche Spur gewählt – beim Start oder während der Wiedergabe –, startet die App den Stream jetzt mit eingebrannten Untertiteln neu. Bisher blieb sie bei direkter Wiedergabe, weil der Server die Datei trotzdem als direkt abspielbar meldet; die Untertitel fehlten dann (LG und Samsung). Zurück zu Text-Untertiteln oder „Aus“ wird wieder direkt abgespielt.

## 1.9.3 – 2026-10-22

- **Samsung: Startbildschirm ohne Gestaltung behoben.** Ohne eigene Angabe verbietet Tizen eingebettete Styles – dadurch fehlte das komplette Aussehen (riesiges Logo, ungestaltetes Eingabefeld, Überschrift und Knopf unsichtbar). Die Tizen-Fassung bringt jetzt ihre Sicherheitsrichtlinie in `config.xml` mit und lädt das CSS zusätzlich als eigene Datei.
- **Samsung: Fehler auf dem Bildschirm.** Skriptfehler erscheinen unten als rote Meldung (dort gibt es keine einfach erreichbare Konsole) – hilft bei Rückmeldungen.
- **Samsung: scharfes App-Symbol.** Die Tizen-Fassung bringt jetzt ein Symbol mit 512 × 512 Pixeln mit (bisher 80 × 80 – auf der großen Kachel verpixelt). Die LG-Symbole (80 und 130 Pixel) entsprechen den webOS-Vorgaben und bleiben.

## 1.9.2 – 2026-10-22

- **Samsung 2020/2021 (Tizen 5.5/6.0):** Abstände zwischen Karten, Knöpfen und Menüpunkten stimmen jetzt auch dort – der ältere Browser kennt Flexbox-Abstände (`gap`) nicht, der Tizen-Build rechnet sie deshalb in Ränder um. LG ist unverändert.
- README „Häufige Probleme“: Samsung-Entwicklermodus („1 2 3 4 5“ auf der Apps-Seite).

## 1.9.1 – 2026-10-22

- **Erzwungene Untertitel auch ohne Markierung:** Eine Spur mit „Forced“, „erzwungen“ oder „nur fremdsprachige“ im Namen gilt als erzwungen, auch wenn die Datei sie nicht so markiert. „Intelligent“ wählt sie bei deutschem Ton automatisch; im Menü steht „(erzwungen)“ dabei.

## 1.9.0 – 2026-10-21

- **Neu: Quallenkino für Samsung-Fernseher (Tizen, Modelle ab 2020).** Dieselbe App aus demselben Code, als `quallenkino-tizen.wgt` bei jedem Release. Fernbedienung mit Samsung-Tasten (Zurück, Play/Pause, Spulen, Farbtasten), Abspielprofil je nach Modell (H.264, HEVC, VP9, AV1 werden am Fernseher geprüft; DTS/TrueHD rechnet der Server in Dolby Digital um), Update-Hinweis mit Anleitung statt Homebrew. Installation mit eigenem Samsung-Zertifikat über den Entwicklermodus – Anleitung im README. Noch nicht auf einem Samsung-Gerät getestet.

## 1.8.1 – 2026-10-21

- **Personenseite übersichtlicher:** Oben „In deiner Bibliothek“, darunter „Weitere Filme“ und „Weitere Serien“ nur mit den Titeln, die noch nicht auf dem Server sind (zum Anfragen). Bisher standen die vorhandenen Titel doppelt da.

## 1.8.0 – 2026-10-21

- **Banner vom Server** (Plugin Local Recommendations ab 12.41): Täglich neue Auswahl, gemischt mit gerade Passendem – angefangene Serien und Filme, neue Folgen. Ein Hinweis wie „Weiterschauen“ oder „Neue Folgen“ steht über dem Titel. Ohne neues Plugin wechselt das Banner wie bisher täglich aus den Empfehlungen.
- **„Später“ im Banner:** Der Titel verschwindet für drei Wochen aus dem Banner, ohne als Ablehnung zu zählen. In den Einstellungen unter „Aus dem Banner weggelegt“ lässt er sich wieder zeigen.
- **Ton-Umwandlung behält 5.1:** Muss der Server den Ton umrechnen (z. B. DTS), erzeugt er zuerst Dolby Digital statt AAC – so kommt 5.1 auch über Soundbar oder AV-Receiver an.

## 1.7.3 – 2026-10-21

- **Banner wechselt täglich:** Statt immer der obersten Empfehlungen zieht die App jeden Tag eine neue Auswahl aus den ersten 30 Empfehlungen je Typ. Vordere Empfehlungen kommen öfter dran, aber nicht immer. Am selben Tag bleibt die Auswahl gleich.

## 1.7.2 – 2026-10-21

- **„Trailer abspielen“ mit voller Lautstärke:** Selbst gestartete Trailer (vom Server oder YouTube) laufen jetzt laut wie normal. Automatisch laufende Vorschauen (Banner, Detailseite, Bildschirmschoner) bleiben leiser.

## 1.7.1 – 2026-10-21

Leistung auf schwachen Fernsehern (zweite Nachprüfung):

- **Bilder erst kurz vor dem Sichtbarwerden laden:** Statt `loading="lazy"` (lädt auf dem alten Chromium der Fernseher fast alle Karten) sieht die App je Reihe nur knapp über den Rand.
- **Höchstens 6 Seiten übereinander:** Bei sehr tiefer Navigation fällt die älteste Seite heraus, „Zurück“ führt dann früher zur Startseite.
- **Weniger Grafiklast:** Reihen springen ohne weiche Scroll-Animation, die Welt-Karten haben keinen Schatten-Filter mehr auf dem Logo.
- **Kleinere Abfragen:** „Für dich“ unter Entdecken lädt nicht mehr die ganze Bibliothek (Jellyseerr meldet selbst, was schon da ist); Sammlungen der Welten und Episodenlisten sind begrenzt.

## 1.7.0 – 2026-10-21

Nacharbeiten aus dem Sicherheits- und Performance-Bericht:

- Neuer Schalter in den Einstellungen: **„Beim Öffnen nach Updates suchen“** (An/Aus). Aus = die App fragt GitHub nicht mehr von selbst.
- **Keine Weiterleitungen mit Anmeldung:** Anfragen mit Anmeldung folgen keinen Weiterleitungen mehr, damit der Token nie an eine fremde Adresse geht.
- **Schnellerer Start der Wiedergabe:** Titel- und Abspiel-Infos werden parallel geladen.
- **Content-Security-Policy:** Die App lädt Skripte nur aus sich selbst; eingebettet werden nur die Kalender-Seite und der YouTube-Player.
- Die Build-Aktionen sind auf feste Versionen (Commit-Hashes) gepinnt.

## 1.6.0 – 2026-10-21

- **Empfehlungen nach Tageszeit** (Plugin Local Recommendations ab 12.36): Die Vorschläge berücksichtigen die Uhrzeit, und die Zeilen „Empfohlene Filme/Serien“ und „Heute im TV für dich“ ordnen sich je nach Tageszeit um.
- **Suchen und angesehene Titel** fließen in die Empfehlungen ein („Weil du nach … gesucht hast“): Suchbegriffe nach 2,5 s Tipp-Pause, Detailseiten von Filmen und Serien beim Öffnen. Gespeichert wird nur auf dem eigenen Server.
- In den Einstellungen: **„Suchen und angesehene Titel für Empfehlungen nutzen“** (An/Aus) mit der Speicherdauer vom Server und „Gespeicherte Suchen und Ansichten löschen“.

## 1.5.0 – 2026-10-21

Sicherheit und Tempo (aus dem Sicherheits- und Performance-Bericht):

- **Abmelden widerruft die Anmeldung beim Server** (nicht nur auf dem Fernseher) – ebenso für alle Profile beim Wechsel auf einen anderen Server.
- **Kein stilles http mehr:** Bei Servernamen verbindet sich die App nur noch per https. Unverschlüsselt nur bei IP-Adressen oder ausdrücklich eingegebenem „http://“ – dann zeigt die Anmeldung einen Hinweis, dass das Passwort unverschlüsselt übertragen wird.
- **Profilwechsel:** „Für dich“ unter Entdecken und der Abgleich mit der Bibliothek gelten jetzt pro Profil (vorher konnte ein anderes Profil die Vorschläge des vorigen sehen).
- **Untertitel und Welten-Logos** werden mit der Anmeldung im Header geladen, ohne Token in der Adresse.
- **Schnellere Startseite:** Der Infobereich wechselt erst nach 300 ms Ruhe (beim schnellen Durchblättern keine Bilderflut), das nächste Bannerbild wird vorgeladen, Reihen und Karten zeichnen sich nur bei Änderungen neu, doppelte Abfragen von Empfehlungen und Begründungen werden zusammengelegt.
- Die Update-Prüfung fragt GitHub höchstens alle 20 Stunden (in den Datenschutzhinweisen ergänzt).

## 1.4.1 – 2026-10-20

- „Erinnerungen aufs Handy“: Mit LocalRecs ab 12.23 führt ein einziger QR-Code auf eine Abo-Seite, die auf iPhone und Android funktioniert (die iPhone-Kamera öffnet webcal-Links direkt nicht). Die Auswahl iPhone/andere entfällt dann.

## 1.4.0 – 2026-10-20

- **Profilbild selbst wählen:** Eine Figur und eine Hintergrundfarbe aussuchen – daraus erzeugt der Server ein rundes Profilbild und setzt es als Jellyfin-Profilbild. Erreichbar in „Wer schaut?“ unter dem Profil („Profilbild wählen“, für auf diesem Fernseher angemeldete Profile) und in den Einstellungen unter Konto. Braucht das Plugin Local Recommendations ab 12.22; die Figuren kommen aus dessen Katalog.

## 1.3.1 – 2026-10-20

- Eine Wiedergabe, die länger als 30 Minuten pausiert ist, wird beendet und beim Server abgemeldet – damit keine Jellyfin-Sitzung die ganze Nacht offen bleibt, wenn nur der Fernseher ausgeschaltet wurde.

## 1.3.0 – 2026-10-20

- **„Wer schaut?“ auch nach einer Pause:** Beim Start erscheint wie bisher immer die Profilauswahl (keine automatische Anmeldung). Neu: Auch nach mehr als 10 Minuten im Hintergrund wird wieder gefragt – nicht während einer Wiedergabe. Gespeicherte Anmeldungen gelten weiter per Klick aufs Profilbild, ohne PIN.

## 1.2.1 – 2026-10-19

- Links mit Anmeldung (Wiedergabe, Untertitel, Trailer, Teaser, Welten) verwenden jetzt „ApiKey=“ statt „api_key=“. Neuere Jellyfin-Versionen nehmen nur noch diese Schreibweise an.

## 1.2.0 – 2026-10-19

- **Live-TV-Sendungen merken:** Auf der Seite einer Sendung (aus „Heute im TV für dich“ und dem Programmführer) gibt es „Merken“, bei Serien auch „Serie merken“. Gemerkte Sendungen zeigen „Gemerkt“. Braucht das Plugin Local Recommendations ab 12.20 – ohne erscheinen die Knöpfe nicht.
- **Erinnerungen aufs Handy:** In den Einstellungen zeigt „Erinnerungen aufs Handy“ einen QR-Code (iPhone oder Android/andere), mit dem man den Kalender mit allen gemerkten Sendungen abonniert. „Neuen Link erzeugen“ macht den alten Link ungültig.

## 1.1.0 – 2026-10-19

- **Update-Hinweis:** Gibt es eine neue Version, fragt Quallenkino gleich beim Öffnen („Im Homebrew Channel aktualisieren“ / „Später“ – dann einen Tag Ruhe). Links in der Navigation erscheint unter den Einstellungen ein grüner Knopf „Update x.y.z“, der den Homebrew Channel öffnet. In den Einstellungen unter **„Updates“** lässt sich auch von Hand suchen.
- **Homebrew-Channel-Quelle:** Unter `https://drdothouse2106.github.io/Quallenkino-webOS/homebrew/apps.json` liegt eine Paketquelle für den Homebrew Channel, die bei jedem Release automatisch erneuert wird. Damit lässt sich Quallenkino dort mit einem Klick aktualisieren.
- **Entwicklermodus verlängern:** `scripts/devmode-refresh.sh` verlängert die Developer-Mode-Sitzung und zeigt die Restlaufzeit – gedacht für einen täglichen Aufruf auf einem Rechner im Heimnetz (Anleitung im README).

## 1.0.5 – 2026-10-19

- **Richtige Tonspur beim Start:** Ist die gewählte Spur (z. B. Deutsch) nicht die Standardspur der Datei und kann der Fernseher die Spur nicht selbst umschalten, rechnet der Server den Ton gleich beim Start um. Vorher lief dann die Standardspur der Datei (z. B. Englisch bei „Deadpool & Wolverine“).
- Lässt sich die Spur im Fernseher nicht einschalten oder ist sie nach einer Sekunde nicht aktiv, öffnet Quallenkino den Film an derselben Stelle mit Umrechnung neu.

## 1.0.4 – 2026-10-18

- **Kürzlich hinzugefügt:** Ist von einer Serie nur eine Folge neu, erscheint die Folge selbst. Der Infobereich zeigt dann „S3:F5 · Folgentitel“ und die Beschreibung der Folge. Die Karte behält das Bild der Serie. Bei mehreren neuen Folgen bleibt es bei der Serie.

## 1.0.3 – 2026-10-18

- **Staffelkarten öffnen die Serie** mit dieser Staffel vorausgewählt; BACK führt zur Serie zurück.
- **Beschreibung bei Staffeln und Folgen ohne Text:** Der Infobereich zeigt die Beschreibung der Serie; über „Staffel 3“ steht der Serienname.

## 1.0.2 – 2026-10-18

- „Top 10 bei euch“ zählt jetzt die letzten 180 Tage statt 60 (wie die Android-App).

## 1.0.1 – 2026-10-18

- **Lange Beschriftungen enden mit „…“** statt hart abgeschnitten zu werden (z. B. lange Tonspur-Namen in „Ton & Untertitel“, Knöpfe, Profilnamen) – Vorgabe der LG-Prüfung („Correct Text“).

## 1.0.0 – 2026-10-18

- **Erste Version für den LG Content Store.** Inhaltlich wie 0.7.5; der LG Content Store verlangt eine Versionsnummer ab 1.0.0.

## 0.7.5 – 2026-10-18

- **„Als Nächstes“ doppelt nicht mehr „Weiterschauen“:** angefangene Folgen kommen nicht mehr mit (`enableResumable=false`, wie in der Android-App), und Serien, die schon in „Weiterschauen“ stehen, fallen weg.
- **Abmelden über das Profil:** Der Profil-Eintrag in der Navigation öffnet eine Auswahl „Profil wechseln“ / „Abmelden“. Bei „Wer schaut gerade?“ steht unter jedem auf diesem Fernseher angemeldeten Profil „Abmelden“ („Runter“ von der Kachel).
- **Bildschirmschoner ohne schwarzen Moment:** Er erscheint erst, wenn das erste Bild geladen ist; bis dahin bleibt die Seite stehen.

## 0.7.4 – 2026-10-18

- Bildschirmschoner kommt ab Werk nach **2 Minuten** (vorher 5). Wer die Zeit in den Einstellungen selbst gewählt hat, behält sie.

## 0.7.3 – 2026-10-18

- **LG-Bildschirmschoner überdeckt Quallenkino nicht mehr:** Solange die App im Vordergrund ist und „Bildschirmschoner nach“ eingeschaltet ist, hält Quallenkino den Schoner des Fernsehers zurück (Anfrage über `com.webos.service.tvpower`, Antwort `ack:false`). Steht der eigene Schoner auf „Aus“, darf der LG-Schoner wie gewohnt kommen.

## 0.7.2 – 2026-10-18

- **Ton der Teaser im Bildschirmschoner** als Einstellung: Stumm (Standard), Leise oder Normal.
- Bildschirmschoner: Bild und Logo erscheinen erst, wenn das Hintergrundbild geladen ist; das nächste Bild wird vorgeladen (kein fast schwarzes erstes Bild mehr).

## 0.7.1 – 2026-10-18

- **Teaser im Bildschirmschoner wie in der Android-App:** eigene Einstellung „Teaser im Bildschirmschoner“ (ab Werk aus). Gewählt wird ein **Teaser** vom Server – Video mit „Teaser“ im Namen bzw. Pfad, sonst das kürzeste Video bis 100 Sekunden (Trailer und Extras), sonst der erste Trailer. Der Titel bleibt so lange stehen wie der Teaser plus 3 Sekunden, höchstens 3 Minuten; Ton wie bei der Trailer-Vorschau.
- Lange Einstellungsseite scrollt mit dem Fokus mit.

## 0.7.0 – 2026-10-18

Etappe 7 – damit sind alle geplanten Etappen fertig.

- **Bildschirmschoner (wie Android):** nach einigen Minuten ohne Tastendruck (Einstellungen: 2, 5 oder 10 Minuten oder aus; Standard 5, ab 0.7.4: 2) persönliche Titel – Empfehlungen und angefangene Filme – als Hintergrundbild mit langsamer Kamerafahrt, Logo bzw. Titel und Uhr. Liegt ein Trailer auf dem Server, läuft er ohne Ton. OK öffnet den gezeigten Titel, jede andere Taste beendet. Während der Wiedergabe kommt er nie; Trailer im Hintergrund pausieren, solange er läuft.
- **„Quallenkino beenden?“:** „Zurück“ auf der Startseite fragt jetzt (Beenden, Profil wechseln, Abbrechen) statt direkt zur Profilauswahl zu springen – so verlangt es LG für Apps im Store.

## 0.6.6 – 2026-10-18

- **Personenseiten mit ganzer Filmografie (wie Android):** Für alle Personen – aus Detailseiten, Suche und Live-TV – zeigt die Seite mit Jellyseerr und bekannter TMDB-Id alle Filme und Serien. Jedes Plakat zeigt den Stand: **Verfügbar**, **Teilweise**, **Angefragt**. Oben die Reihe **„In deiner Bibliothek“** (verfügbare zuerst).
- OK auf einen Titel, der schon auf dem Server liegt, öffnet dessen Jellyfin-Detailseite; sonst die Jellyseerr-Detailseite zum Anfragen. Ohne Jellyseerr oder TMDB-Id bleibt es bei der Personenseite des Servers.

## 0.6.5 – 2026-10-18

- **YouTube auf dem LG:** Der Fernseher führt die App unter `file://` aus; YouTube bettet dort nicht ein (Fehler 153, fehlende Herkunft). Der offizielle Player liegt deshalb auf einer kleinen Seite bei GitHub Pages (`site/yt.html`), die Quallenkino einbettet – für die Vorschau oben rechts und das Vollbild-Fenster. Die Seite zeigt nur den Player und meldet bereit/läuft/Ende/Fehler an die App.

## 0.6.4 – 2026-10-18

- **YouTube-Trailer wie in der Android-App:** Auf Detailseiten ohne Trailer auf dem Server (Jellyfin-Titel mit YouTube-Trailer in den Metadaten, Entdecken-Titel aus Jellyseerr) startet der Trailer nach 2 s **automatisch oben rechts** – als freies 16:9-Rechteck mit dem offiziellen Player, nichts liegt darüber, die Sprache steht darunter („EN“, „OmU“). Bei Fehlern oder am Ende verschwindet er. Abschaltbar mit „Trailer-Vorschau“ in den Einstellungen.
- **Vollbild nur auf Wunsch:** Das eigene Trailer-Fenster öffnet sich nur mit dem Knopf „Trailer“.
- Entdecken-Titel, die schon auf dem Server liegen, zeigen deren Trailer automatisch im Hintergrund.

## 0.6.3 – 2026-10-18

- **YouTube-Trailer in Quallenkino:** statt in die YouTube-App zu wechseln, läuft der Trailer im eigenen Fenster mit dem offiziellen YouTube-Player (bildschirmfüllend, nichts darüber, Ton bei 75 %). OK bzw. Play/Pause hält an, „Zurück“ schließt, am Ende geht es von selbst zurück. Nur wenn der Player nicht geht (nicht einbettbar, keine Verbindung), öffnet sich die YouTube-App.
- **Trailer auf der Detailseite:** Gibt es keinen Trailer auf dem Server, läuft der YouTube-Trailer aus den Metadaten im selben Fenster.
- **Navigation:** „Rechts“ aus der Navigation führt zurück in den Bereich, aus dem man mit „Links“ gekommen ist (z. B. Entdecken).
- Startfokus auf Detailseiten wird bei Bedarf ein zweites Mal gesetzt (nach schnellem Tastendruck war er manchmal weg).

## 0.6.2 – 2026-10-18

- **Personen aus der Live-TV-Besetzung:** Gibt es die Person auf dem Server (ohne eigene Titel), wird ihre TMDB-Id genutzt und direkt die passende Jellyseerr-Seite geöffnet – auch wenn mehrere Personen gleich heißen. Ohne Server-Eintrag gewinnt bei gleichen Namen die Schauspielerin bzw. der Schauspieler mit der größten Bekanntheit.

## 0.6.1 – 2026-10-18

Korrekturen nach dem LG-Test von 0.6.0:

- **Personen aus der Live-TV-Besetzung:** Hat die Person auf dem Server keine Titel, öffnet sich ihre Seite aus Jellyseerr mit ganzer Filmografie (anfragbar).
- **Entdecken:** „Hoch“ aus der ersten Reihe führt ins Suchfeld. „Links“ am linken Rand führt in die Navigation – ebenso in Suche, Programmführer und Einstellungen (wie Android).
- **Fokus nach „Zurück“** wird zuverlässig auf die vorher gewählte Karte gesetzt (auf langsamen Fernsehern ein zweiter Versuch).
- **„Heute im TV für dich“:** Karten mit Titel und „Heute 20:15 · Sender“ bzw. „Läuft“ und Fortschritt; im Infobereich das Bild der Sendung.
- **Trailer auf der Entdecken-Detailseite:** vom eigenen Server, sonst in der YouTube-App des Fernsehers (deutsche zuerst, sonst gekennzeichnet, z. B. „Trailer (OmU)“).

## 0.6.0 – 2026-10-18

Etappen 5 und 6 – die Navigation links ist jetzt wie in der Android-App: Profil, Suche, Startseite, Live-TV, Entdecken, Einstellungen.

- **Live-TV (Etappe 5):** Reihe **„Heute im TV für dich“** auf der Startseite (Plugin Local Recommendations), Zeit und Sender im Infobereich („Heute 20:15–21:45 · in 2 Stunden · Das Erste“).
- **Programmführer:** Sender untereinander, Sendungen als Zeitleiste ab jetzt (12 Stunden, Linie für „jetzt“), Filter Alle, Favoriten, Filme, Serien, Nachrichten, Kinder, Sport. Oben die ausgewählte Sendung mit **Regie und Darstellern** aus den Programmdaten. Auch bei vielen Sendern flüssig (nur sichtbare Zeilen, Sendungen werden nachgeladen).
- **Sendungs-Details:** Zeit, Sender, Beschreibung, „Regie: …“ und „Mit: …“, Darsteller und Crew als Kreise; OK auf eine Person öffnet ihre Seite (auf dem Server oder aus Jellyseerr). Knöpfe **Einschalten** und **Lieblingssender**.
- **Sender im Player:** Leiste mit LIVE, laufender Sendung und Fortschritt; der Server rechnet als HLS um, es wird nur ein Live-Stream geöffnet und beim Beenden wieder geschlossen.
- **Welten (Etappe 6):** Reihe „Welten“ mit Kacheln (Hintergrund, Logo vom eigenen Server, Name); im Infobereich Logo und Zahl der Titel, nach 3 s der Trailer der Welt. Welt-Seite mit „Für dich in dieser Welt“, „Neu dazugekommen“, den Filmreihen, „Filme“ und „Serien aus der Welt von …“.
- **Entdecken & Anfragen (Jellyseerr über Jellyfin Enhanced):** „Für dich“ (Empfehlungen zu Favoriten und zuletzt Gesehenem, ohne Titel, die schon da oder angefragt sind; neueste zuerst) und Suche (Jahreszahl am Ende filtert). Plakate mit Stand **Verfügbar / Teilweise / Angefragt**. Detailseite mit Eckdaten, FSK, Regie bzw. Idee, Staffeln mit Stand, Besetzung, Ähnlichem; **Anfragen**, bei Serien **Alle Staffeln anfragen** oder **Staffeln wählen**; „In Jellyfin öffnen“, wenn der Titel schon da ist. Der Punkt „Entdecken“ erscheint nur, wenn Jellyseerr erreichbar ist.
- **Einstellungen:** Untertitel beim Start (Intelligent, Immer deutsche, Aus), Ton beim Start (Deutsch bevorzugen, Originalton), Trailer-Vorschau an/aus, Profil wechseln, Abmelden, Server wechseln, Über mit Version und TMDB-Hinweis. „Über“ ist aus der Navigation in die Einstellungen gewandert.

## 0.4.6 – 2026-10-18

- **Überspringen (Intro, Rückblick, Abspann): lieber etwas zu früh als Inhalt verpassen.** Der LG kann nur auf Schlüsselbilder springen; die App fragt das Ende des Abschnitts an und bleibt beim Schlüsselbild davor (die letzten Sekunden des Intros sind noch zu sehen). Nur wenn das mehr als 8 s zu früh ist, wird einmal knapp hinter dem Ziel nachgefragt – schießt das mehr als 1 s darüber hinaus, geht es zurück zur ersten Landung. 0.4.5 konnte einige Sekunden der Folge verschlucken.

## 0.4.5 – 2026-10-18

- **Intro überspringen auf dem LG:** Der Fernseher meldet nach einem Sprung zunächst die angefragte Zeit, läuft aber vom vorigen Schlüsselbild weiter. Die App misst jetzt gut eine Sekunde nach dem Wiederanlauf, wo sie wirklich steht, und springt um den Fehlbetrag weiter.

## 0.4.4 – 2026-10-18

- **Deutsche Tonspur ohne Umrechnung:** Hat ein Film mehrere deutsche Spuren (z. B. DTS und AC3), wählt die App die, die der Fernseher selbst kann; danach die Vorgabe des Servers. Vorher konnte die deutsche DTS-Spur gewinnen, und der Server rechnete um.
- **Intro überspringen** gleicht den Sprung des Fernsehers zum vorigen Schlüsselbild aus: Landet er zu früh, fragt die App um den Fehlbetrag weiter an.
- In der Konsole steht beim Start, welche Spur und welche Abspielart gewählt wurden (Fehlersuche).

## 0.4.3 – 2026-10-18

- **Intro überspringen** landet genau am Ende des Intros. Springt der Fernseher zu früh (Schlüsselbild bzw. HLS-Abschnitt), setzt die App nach.
- **Abspann mit nächster Folge:** Statt „Überspringen“ (5 s) erscheint gleich die Karte „Nächste Folge“ mit sichtbarem 10-Sekunden-Countdown. Nach „Zurück“ bleibt „Abspann überspringen“.
- **Trailer auf der Detailseite** erscheint erst, wenn wirklich Bilder laufen. Kann der Fernseher den Trailer nicht abspielen, bleibt das Hintergrundbild (kein schwarzes Feld mehr).

## 0.4.2 – 2026-10-18

- **AC3/E-AC3 wieder direkt:** In 0.4.1 wurde ein Film mit Dolby-Digital-Ton umgerechnet, wenn er weitere Tonspuren hatte. Umgerechnet wird jetzt nur noch, wenn die gewählte Spur DTS oder TrueHD ist oder beim Wechsel auf eine andere Spur das Umschalten im Fernseher nicht geht.
- **Untertitel:** Die App lädt immer die ganze Untertitel-Datei als WebVTT ab Anfang (vorher teils SRT ab der Startposition, nur wenige Zeilen). SRT-Zeiten werden ebenfalls gelesen.

## 0.4.1 – 2026-10-18

Korrekturen nach dem ersten Test auf einem LG-Fernseher:

- **Server-Suche schneller:** Alle Adressen werden gleichzeitig probiert (höchstens ~3 s statt bis zu 20 s). Bei einer IP-Adresse kommt `http://…:8096` zuerst.
- **Versteckte Profile:** Zeigt der Server keine Profile, öffnet sich gleich die Anmeldung (Passwort oder Quick Connect). Auf diesem Fernseher angemeldete Profile erscheinen bei „Wer schaut gerade?“, auch wenn der Server sie versteckt.
- **Tonspur wechseln** wirkt jetzt auch beim direkten Abspielen (Umschalten im Fernseher, ohne Neustart). Kann der Fernseher die Spur nicht (DTS, TrueHD), rechnet der Server nur den Ton um.
- **SRT-Untertitel in MKV-Dateien** werden angezeigt (der Server liefert sie als WebVTT).
- **OK pausiert** auch bei ausgeblendeter Leiste; das Symbol zeigt, was OK bewirkt (läuft → Pause).
- **Gefällt mir / Nichts für mich** im Player (Folgen über ihre Serie).
- Symbole im Material-Stil (Navigation, Banner, Detailseite, Player).
- Fotos, die nicht laden, zeigen Initialen statt eines leeren Kreises; Poster den Titel.
- Helle Hintergrundbilder oben abgedunkelt (die Uhr bleibt lesbar).
- Hinweis: „Links“ auf „Abspielen“ im Banner geht zum vorigen Vorschlag – wie in der Android-App; beim ersten Vorschlag öffnet es die Navigation.

## 0.4.0 – 2026-10-18

- **Player (Etappe 4):** Abspielen und Fortsetzen von Filmen und Folgen. Der Server spielt direkt ab, wenn der Fernseher die Datei kann (H.264, HEVC, VP9, AV1; AAC, AC3/E-AC3, FLAC, Opus …). Sonst rechnet er nur das Nötige um (z. B. DTS-Ton) und schickt es als HLS.
- Bei Serien startet „Abspielen“ die nächste Folge. Ist ein Titel angefangen, gibt es „Fortsetzen“ und „Von vorne“.
- **Intelligente Untertitel** wie in der Android-App: Bei deutschem Ton nur erzwungene Untertitel, bei fremdem Ton deutsche. Text-Untertitel zeigt die App selbst an (gut lesbar, rücken bei eingeblendeter Leiste nach oben), Bild-Untertitel rechnet der Server ins Bild.
- **Ton & Untertitel in einem Fenster** (zwei Spalten), Wechsel an derselben Stelle.
- **Intro, Rückblick und Abspann überspringen** (Intro Skipper/Media Segments): Der Knopf füllt sich in 5 Sekunden und springt dann; OK springt sofort, „Zurück“ bricht ab.
- **Nächste Folge** beim Abspann bzw. 30 Sekunden vor Schluss, mit 10-Sekunden-Countdown; OK sofort, „Zurück“ bleibt bei der Folge.
- Bedienung: Pfeile oder OK blenden die Leiste ein. „Links“/„Rechts“ auf der Zeitleiste springt 10 s, OK pausiert. Play/Pause, Vor/Zurück (30 s) und Stopp auf der Fernbedienung funktionieren. „Zurück“ blendet die Leiste aus bzw. beendet die Wiedergabe.
- Fortschritt wird an den Server gemeldet (Weiterschauen, Gesehen, Anzeige im Dashboard).

## 0.3.0 – 2026-10-18

- **Detailseite (Etappe 3):** Hintergrundbild mit Logo bzw. Titel, Begründung, Eckdaten, Beschreibung und Tagline. Nach zwei Sekunden läuft der Trailer vom Server im Hintergrund, abgedunkelt und mit Ton bei 75 %.
- Knöpfe: Abspielen bzw. Fortsetzen (Wiedergabe folgt in Etappe 4), Trailer (Vollbild, „Zurück“ beendet), **Gefällt mir / Nichts für mich**. Folgen werden über ihre Serie bewertet, wie in der Android-App.
- Serien: Staffel-Auswahl und Folgen der gewählten Staffel. Dazu die Reihen „Darsteller und Crew“ (Foto oder Initialen, Rolle) und „Das könnte dir auch gefallen“.
- **Personenseite:** Foto, Geburtstag und -ort, Biografie, Filme und Serien auf dem Server (neueste zuerst).
- **Suche** (Navigation links): Ergebnisse schon beim Tippen, getrennt nach Filmen, Serien und Personen. „Runter“ bzw. „Zurück“ nach dem Tippen führt zu den Treffern.
- „Mehr Infos“ im Banner und OK auf eine Karte öffnen die Detailseite. „Zurück“ kehrt dorthin zurück, wo man war, mit derselben Auswahl.

## 0.2.0 – 2026-10-18

- **Startseite (Etappe 2):** großer Infobereich mit Logo bzw. Titel, Begründung der Empfehlung („Weil du … geschaut hast“), Eckdaten und Beschreibung; Bild oben rechts, nach links und unten in Schwarz auslaufend.
- **Banner** mit wechselnden Vorschlägen (Empfehlungen, sonst die neuesten Titel) und den Knöpfen Abspielen / Mehr Infos / Trailer. Nach dem Anmelden ist „Abspielen“ ausgewählt. „Links“ auf „Abspielen“ bzw. „Rechts“ auf „Trailer“ blättert. Die Knöpfe sind nur sichtbar, solange das Banner ausgewählt ist.
- **Trailer-Vorschau:** Nach drei Sekunden im Banner läuft der Trailer vom Server, mit Ton bei 75 %. Der Verlauf liegt auch über dem Video, Logo und Text bleiben lesbar. Das Banner wechselt erst nach dem Trailer weiter.
- **Reihen:** Weiterschauen (mit Fortschritt), Als Nächstes, Empfohlene Filme/Serien für dich, Top 10 bei euch (große Zahlen), Kürzlich hinzugefügt. Die ausgewählte Reihe steht oben, der Infobereich zeigt die ausgewählte Karte. Fehlt eine Beschreibung, wird sie nachgeladen.
- Alle Reihen laden gleichzeitig; das Banner vom letzten Start ist sofort da.
- Navigation am linken Rand (Profil, Startseite, Über) und Uhr oben rechts.
- Noch ohne Funktion: „Abspielen“ und „Mehr Infos“ (Etappen 3 und 4).

## 0.1.0 – 2026-10-18

- Erste Etappe: Grundgerüst mit Quallenkino-Erscheinungsbild (Symbol, Startbild, Farben) und Bedienung mit der Fernbedienung (Pfeiltasten, OK, Zurück, Magic-Remote-Zeiger).
- Server verbinden: Adresse ohne „https://“ eingeben, die App probiert https, http und die Standard-Ports selbst aus.
- „Wer schaut gerade?“ mit Profil-Kacheln; Anmeldung per Passwort oder Quick Connect; die Anmeldung wird pro Profil gemerkt.
- „Über“ mit Version, Server und TMDB-Hinweis.
- Installationspaket (IPK) per GitHub Actions.
