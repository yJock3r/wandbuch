# Wandbuch

Boulderwand Scheune – Boulder auf einem Foto der eigenen Wand erstellen, senden und abstempeln.

- Griffe antippen: Die KI (MobileSAM, läuft lokal im Browser) erkennt die Form des Griffs.
- Nochmal tippen ändert die Art: Griff → Tritt → Start → Top → abgewählt.
- Grade: Warm-Up (1 Punkt), Solid (3), Project (10) – mit Rangliste.
- Kein Login. Daten liegen lokal auf dem Gerät; Austausch per JSON-Export/-Import.

## Nutzen

Die App ist eine installierbare Web-App (PWA). Auf GitHub Pages öffnen und dann
„Zum Home-Bildschirm hinzufügen“ (iPhone: Teilen-Menü, Android: Browser-Menü).

## Lokal starten

```sh
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen. Kein Build-Schritt nötig.

Lizenzen der Fremdkomponenten: siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
