# GymPT 3.0 – Training, Ernährung & Fortschritt

Installierbare Web-App (PWA) für iPhone und iPad. Dunkles Design in Anthrazit/Grün mit Limetten-Akzent.
Alle Daten bleiben **auf deinem Gerät** (kein Konto, keine Cloud). Die Seite ist **ohne Build-Schritt** lauffähig:
Dateien hochladen, GitHub Pages aktiv lassen – fertig.

Adresse nach der Veröffentlichung: **https://masterdisaster67.github.io/GymPT/**

## Funktionen
- **Home:** Tagesziele, nächstes Training, Wochenübersicht, Hinweise aus deinen echten Daten, Backup-Erinnerung.
- **Training:** Pläne (erstellen, bearbeiten, löschen, duplizieren, Reihenfolge ändern), Übungsdatenbank mit 24 Übungen und eigenen Übungen, Workout mit Sätzen, vorherigen Leistungen, Pausentimer, Pause/Weiter, Notiz, Verlauf (bearbeiten/löschen).
- **Ernährung:** Tagebuch je Tag und Mahlzeit, Lebensmittel mit Mengenumrechnung (150 g → Werte × 1,5), eigene Lebensmittel, Rezepte und manuelle Einträge, Bearbeiten/Löschen, verbleibende Tagesziele.
- **Rezepte:** 4 Beispielrezepte und eigene Rezepte – Nährwerte werden immer aus den Zutaten berechnet.
- **Fortschritt:** Diagramme für Gewicht, Körperfett und Körpermaße, Wochenvolumen, geschätztes 1RM, Rekorde (gemessen vs. geschätzt getrennt), Sätze je Muskelgruppe, Kalorien-/Proteinverlauf, Makroverteilung.
- **Profil:** persönliche Daten, änderbare Tagesziele, Export/Import (JSON), Update-Prüfung.

## Installation: Dateien auf GitHub hochladen
1. ZIP-Datei **entpacken**. Im entpackten Ordner liegen direkt `index.html`, `sw.js`, `manifest.webmanifest`, `README.md` sowie die Ordner `js`, `css`, `icons`, `tests`, `docs`.
2. Öffne https://github.com/masterdisaster67/GymPT → **Add file → Upload files**.
3. Markiere **alles im entpackten Ordner** (nicht den Ordner selbst!) und ziehe es in das Browserfenster. `index.html` muss danach direkt auf oberster Ebene des Repositories liegen. Die Ordner werden mit hochgeladen.
4. Unten **Commit changes** (Branch `main`). Gleichnamige Dateien (`index.html`, `sw.js`, `manifest.webmanifest`, `README.md`, Icons) werden dabei ersetzt.
5. Die alten Dateien `icons/gympt-192.svg` und `icons/gympt-512.svg` werden nicht mehr benutzt, du kannst sie lassen.

> Wichtig: Wenn beim Hochladen ein Fehler wegen vieler Dateien erscheint, lade zuerst `index.html`, `sw.js`, `manifest.webmanifest` und die Ordner `css` und `icons` hoch und danach `js` (inklusive `js/ui`).

## GitHub Pages
Die Einstellung bleibt wie bisher: **Settings → Pages → Deploy from a branch → Branch `main`, Ordner `/(root)`**. Es ist nichts umzustellen, weil es keinen Build gibt. Nach 1–2 Minuten ist die Seite aktualisiert (unter *Actions* siehst du den Fortschritt).

## Auf dem iPhone installieren / aktualisieren
- **Installieren:** Adresse in **Safari** öffnen → Teilen → **Zum Home-Bildschirm**.
- **Update:** Die App prüft beim Öffnen automatisch. Gibt es eine neue Version, erscheint oben der Hinweis „Jetzt aktualisieren“. Alternativ: Profil → *Nach Updates suchen*.
- **Deine alten Daten:** Die Vorversion speicherte unter `gympt-v2`. GymPT 3 übernimmt diese Daten beim ersten Start automatisch (Trainingssätze werden pro Tag und Einheit zu Trainings gruppiert, Gewichte und Tageswerte werden übernommen). Die Originaldaten werden nicht verändert. Das klappt, wenn du die App **in derselben Adresse/derselben installierten App** öffnest. Sicherheitshalber vorher in der alten Version exportieren.

## Datensicherheit
- Backup vor jedem Schreibvorgang, beschädigte Daten werden gesichert statt überschrieben, Daten werden beim Laden validiert, Datumswerte sind ISO-8601.
- **Bitte regelmäßig exportieren** (Profil → Sicherung exportieren). Safari kann Websitedaten löschen, wenn die App lange nicht genutzt wird oder du den Verlauf leerst.
- Das Repository ist öffentlich: keine privaten Daten oder Schlüssel hochladen.

## Lokal ausprobieren und testen (optional)
- Nur Node.js nötig: `npm test` – Logik-, Daten- und Konfigurationstests (22 Tests, keine Pakete erforderlich).
- Oberflächentest: `npm install` und `npm run test:ui` (simuliert die App mit jsdom).
- Lokaler Server: `npm start`, dann http://localhost:8080 öffnen (Service Worker funktioniert auf `localhost`).

## Projektstruktur
```
index.html · manifest.webmanifest · sw.js
css/app.css
js/   app.js (Start, Navigation, Dialoge, Service-Worker-Anmeldung)
      dates · nutrition · workout · insights · charts   (reine Berechnungen, getestet)
      migrate · storage                                    (Datenmodell, Validierung, Migration, Backup)
      data · i18n · id
js/ui/ home · training · nutrition · recipes · progress · profile · util
icons/ · tests/ · docs/
```

## Weitere Dokumente
- [Technische Entscheidungen](docs/ARCHITEKTUR.md)
- [Bericht über behobene Fehler](docs/FEHLERBERICHT.md)
- [Offene Funktionen & ehrlicher Teststatus](docs/OFFENE-FUNKTIONEN.md)

*Hinweis: Nährwerte, Zielwerte und 1RM-Angaben sind Schätzungen und ersetzen keine ärztliche oder ernährungsberatende Beratung.*
