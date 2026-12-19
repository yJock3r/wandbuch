# Scheune

Die Boulder-App für unsere Wand in der Scheune: Boulder auf einem Foto der eigenen Wand erstellen, senden und abstempeln.

- Griffe antippen: Die KI (MobileSAM, läuft lokal im Browser) erkennt die Form des Griffs.
- Nochmal tippen ändert die Art: Griff → Tritt → Start → Top → abgewählt.
- Grade: Warm-Up (1 Punkt), Solid (3), Project (10) – mit Rangliste.
- Kein Login. Daten liegen auf dem Gerät und gleichen sich über eine Crew automatisch zwischen Geräten ab.

## Nutzen

Die App ist eine installierbare Web-App (PWA). Auf GitHub Pages öffnen und dann
„Zum Home-Bildschirm hinzufügen“ (iPhone: Teilen-Menü, Android: Browser-Menü).

## Synchronisation einrichten (einmalig)

1. Kostenloses Projekt auf https://supabase.com anlegen.
2. Im Projekt unter **SQL Editor** den Inhalt von [`server/supabase.sql`](server/supabase.sql) ausführen.
3. Unter **Project Settings → API** die *Project URL* und den *Publishable key* (bzw. *anon public*) in [`config.js`](config.js) eintragen.
4. In der App unter **Einstellungen (Zahnrad) → Crew starten** einen Einladungslink erzeugen und an alle schicken.

Der Crew-Code im Link ist der Schlüssel zu euren Daten: nur an die Crew weitergeben.

## Admin-Passwort vergessen

Das Admin-Passwort wird vor dem Löschen einer Person abgefragt und wenn beim Ersetzen des Wandfotos Boulder abgebaut würden. Zurücksetzen (Node 18 oder neuer):

```
node server/reset-admin.mjs "<Einladungslink>" "<neues Passwort>"
node server/reset-admin.mjs "<Einladungslink>" --loeschen
```

Mit `--loeschen` fragt die App beim nächsten Mal nach einem neuen Passwort. Die Geräte übernehmen die Änderung beim nächsten Sync.

## Lokal starten

```sh
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen. Kein Build-Schritt nötig.

Lizenzen der Fremdkomponenten: siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
