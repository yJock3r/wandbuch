# Scheune

Die Boulder-App für unsere Wand in der Scheune: Boulder auf einem Foto der eigenen Wand erstellen, senden und abstempeln.

- Griffe antippen: Die KI (MobileSAM, läuft lokal im Browser) erkennt die Form des Griffs.
- Nochmal tippen ändert die Art: Griff → Tritt → Start → Top → abgewählt.
- Grade: Warm-Up (1 Punkt), Solid (3), Project (10) – mit Rangliste.
- Login mit Name und Passwort (mit „Angemeldet bleiben“, auf dem iPhone per Face ID aus dem Schlüsselbund). Jeder ändert nur seine eigenen Sachen, der Admin alles.
- Daten liegen auf dem Gerät und gleichen sich über die Crew automatisch zwischen Geräten ab.

## Nutzen

Die App ist eine installierbare Web-App (PWA). Auf GitHub Pages öffnen und dann
„Zum Home-Bildschirm hinzufügen“ (iPhone: Teilen-Menü, Android: Browser-Menü).

## Synchronisation und Accounts einrichten (einmalig)

1. Kostenloses Projekt auf https://supabase.com anlegen.
2. Im Projekt unter **SQL Editor** den Inhalt von [`server/supabase.sql`](server/supabase.sql) ausführen,
   danach den Inhalt von [`server/accounts.sql`](server/accounts.sql).
3. Unter **Project Settings → API** die *Project URL* und den *Publishable key* (bzw. *anon public*) in [`config.js`](config.js) eintragen.
4. In der App registrieren: Wer sich in einer Crew als Erster registriert, ist **Admin**.
   Über **Einstellungen (Zahnrad) → Einladungslink teilen** kommen die anderen dazu und wählen sich beim Registrieren aus.

## Rechte

- Jeder bearbeitet nur seine eigene Person, seine eigenen Boulder und seine eigenen Sends. Stempel verschieben darf jeder.
- Der Admin darf alles: alle Boulder und Personen bearbeiten, Personen löschen, das Wandfoto ersetzen und unter **Einstellungen → Logins verwalten** andere abmelden, Passwörter zurücksetzen oder einen Login freigeben (die Person kann sich dann neu registrieren).
- „Angemeldet bleiben“ gilt, solange das Gerät die App mindestens alle 120 Tage öffnet. Wird die App gelöscht, ist sie auf dem Gerät sofort abgemeldet; die alte Sitzung läuft auf dem Server nach 120 Tagen ab.
- Der Server prüft das (in `wandbuch_push2`), nicht nur die App.

## Passwort vergessen

- Mitglied: Der Admin setzt es in der App neu (**Einstellungen → Logins verwalten**).
- Admin selbst: Im Supabase-Dashboard unter **SQL Editor** ausführen:

```sql
select wandbuch_set_password('Name', 'neues Passwort');
select wandbuch_set_admin('Name');   -- falls jemand anderes Admin werden soll
```

## Lokal starten

```sh
python3 -m http.server 8000
```

Dann http://localhost:8000 öffnen. Kein Build-Schritt nötig.

Lizenzen der Fremdkomponenten: siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
