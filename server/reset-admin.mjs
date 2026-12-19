#!/usr/bin/env node
// Admin-Passwort der Crew zurücksetzen, z. B. wenn es vergessen wurde.
//
//   node server/reset-admin.mjs "<Einladungslink oder Crew-Code>" "<neues Passwort>"
//   node server/reset-admin.mjs "<Einladungslink oder Crew-Code>" --loeschen
//
// Mit neuem Passwort: es gilt nach dem nächsten Sync auf allen Geräten.
// Mit --loeschen: das Passwort wird entfernt; beim nächsten Mal, wenn es gebraucht wird,
// legt die App ein neues fest (dann muss das neue Passwort nirgends aufgeschrieben werden).
//
// Server-Adresse und Schlüssel kommen aus config.js (nur der öffentliche "Publishable key").
// Zum Testen gegen einen anderen Server: WANDBUCH_URL und WANDBUCH_KEY setzen.
// Läuft mit Node 18 oder neuer, ohne weitere Pakete.

import { readFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const [arg, pw] = process.argv.slice(2);
const crew = (arg || '').match(/(?:crew=)?([a-z0-9]{16,64})\s*$/)?.[1];
if (!crew || !pw) {
  console.error('Aufruf: node server/reset-admin.mjs "<Einladungslink oder Crew-Code>" "<neues Passwort>" | --loeschen');
  process.exit(1);
}
const del = pw === '--loeschen';
if (!del && pw.length < 4) { console.error('Das Passwort braucht mindestens 4 Zeichen.'); process.exit(1); }

const conf = readFileSync(new URL('../config.js', import.meta.url), 'utf8');
const url = (process.env.WANDBUCH_URL || conf.match(/url:\s*'([^']+)'/)?.[1] || '').replace(/\/$/, '');
const key = process.env.WANDBUCH_KEY || conf.match(/key:\s*'([^']+)'/)?.[1];
if (!url || !key) { console.error('Kein Sync-Server in config.js eingetragen.'); process.exit(1); }

async function rpc(fn, body) {
  const h = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key;
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`Server antwortet mit ${r.status}: ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

// Gleiche Berechnung wie pwHash() in app.js
const b64 = buf => Buffer.from(buf).toString('base64');
async function pwHash(pass, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(salt, 'base64'), iterations: 150000 }, k, 256);
  return b64(bits);
}

// Bestehenden Stand holen: prüft, dass die Crew existiert, und liefert den Zeitstempel des alten Passworts
let since = 0, rows = 0, old = null;
for (;;) {
  const page = await rpc('wandbuch_pull', { p_crew: crew, p_since: since, p_limit: 500 });
  rows += page.length;
  for (const r of page) if (r.k === 'cfg:admin') old = r;
  if (page.length) since = page[page.length - 1].seq;
  if (page.length < 500) break;
}
if (!rows) { console.error('Unter diesem Crew-Code liegen keine Daten. Stimmt der Einladungslink?'); process.exit(1); }

const upd = Math.max(Date.now(), (old?.upd || 0) + 1);
let row;
if (del) {
  if (!old || old.del) { console.log('Es ist kein Admin-Passwort gesetzt – nichts zu tun.'); process.exit(0); }
  row = { k: 'cfg:admin', data: null, del: true, upd };
} else {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  row = { k: 'cfg:admin', data: { salt, hash: await pwHash(pw, salt), set: upd }, upd };
}
await rpc('wandbuch_push', { p_crew: crew, p_rows: [row] });
console.log(del
  ? 'Admin-Passwort entfernt. Beim nächsten Mal, wenn es gebraucht wird, fragt die App nach einem neuen.'
  : 'Neues Admin-Passwort gespeichert. Es gilt auf jedem Gerät nach dem nächsten Sync (App öffnen).');
