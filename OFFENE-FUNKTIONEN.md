# Offene Funktionen und ehrlicher Teststatus

## Tatsächlich ausgeführte Prüfungen
- ✅ `npm test`: 22 automatische Tests (Datum, Mengenumrechnung, Rezeptberechnung, 1RM/Rekorde, Wochenstatistik, Hinweise, Diagramme, Migration, Speichern/Backup/Beschädigung, Import/Export, Manifest, Pfade, Importe, Service-Worker-Liste, Aktionen) – alle bestanden.
- ✅ Oberflächen-Rauchtest in **jsdom** (simulierter Browser): 33 Abläufe – Start mit Altdaten-Übernahme, alle 6 Tabs, Lebensmittel/Rezept/manuell eintragen, Löschen, Workout inkl. Pause und Speichern, Plan duplizieren/ändern, eigene Übung, Messungen, Diagramme, Zielwerte, Tageswechsel, keine JS-Fehler – alle bestanden.
- ✅ Syntaxprüfung `sw.js`; alle Module laden fehlerfrei.

## NICHT geprüft (nicht möglich in dieser Umgebung)
- ❌ Darstellung und Bedienung auf einem echten iPhone/iPad (Safari, Home-Bildschirm-App, Safe Areas, Tastatur). **Bitte nach dem Hochladen selbst testen** und Auffälligkeiten melden.
- ❌ Service Worker, Offline-Betrieb und Update-Hinweis im echten Browser (nur Code-Prüfung und Dateilisten-Test).
- ❌ Veröffentlichung auf GitHub Pages und Lighthouse-/PWA-Audit.
- ❌ Teilen-Menü beim Export auf iOS.

## Noch offen / bewusste Grenzen
- Cloud-Synchronisierung, Benutzerkonten (Supabase) – Datenmodell ist vorbereitet, aber nicht angebunden.
- Externe Lebensmitteldatenbank (z. B. Open Food Facts), Barcode-Scanner.
- Eingebaute Lebensmittel sind nur Richtwerte (≈ 24 Einträge); eigene Werte nach Verpackung eintragen.
- Rezeptbilder (aktuell Platzhalter), Trainingsvideos nur als Link.
- Aufwärmsätze, Supersätze, RPE, Zeit-/Cardio-Übungen.
- Importmodus „zusammenführen“ (aktuell: komplett ersetzen mit Auto-Backup).
- Erinnerungen/Push, Apple Health.
- Mehrsprachigkeit: Grundstruktur in `i18n.js`, viele Texte stehen noch in den UI-Dateien.
- Bei sehr vielen Daten (mehrere Jahre) wäre IndexedDB statt localStorage sinnvoll.
- Die Alt-Daten-Übernahme ordnet Muskelgruppen nicht zu (alte Sätze hatten keine) – sie zählen im Volumen, aber nicht in „Sätze je Muskelgruppe“.
- Kalorienverbrauch/Grundumsatz-Rechner ist bewusst nicht enthalten (keine medizinischen Schätzungen als Fakten).
