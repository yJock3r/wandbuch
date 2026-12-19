-- Scheune: Accounts (Name + Passwort) und Rechte
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen (nach supabase.sql). Mehrfaches Ausführen schadet nicht.
--
-- Danach gilt:
--  * Lesen und Schreiben nur noch mit Anmeldung. Wer sich zuerst in einer Crew registriert, ist Admin.
--  * Jeder ändert nur seine eigene Person, seine Boulder und seine Sends. Stempel verschieben darf jeder.
--  * Wandfoto, Einstellungen und Personen löschen: nur der Admin.
--  * Passwörter liegen nur als bcrypt-Hash in der Datenbank.
--
-- Notfall (nur hier im SQL Editor möglich, nicht aus der App):
--   select wandbuch_set_password('Name', 'neues Passwort');   -- Passwort eines Accounts setzen
--   select wandbuch_set_admin('Name');                         -- Account zum Admin machen

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.wandbuch_accounts (
  id uuid primary key default gen_random_uuid(),
  crew text not null,
  name text not null,
  name_key text not null,              -- lower(name), eindeutig pro Crew
  pw text not null,                    -- bcrypt-Hash
  person text not null,                -- Person (user:<id>), die zu diesem Account gehört
  admin boolean not null default false,
  fails int not null default 0,
  locked_until timestamptz,
  created timestamptz not null default now(),
  unique (crew, name_key),
  unique (crew, person)
);
create table if not exists public.wandbuch_sessions (
  token_hash text primary key,
  account uuid not null references public.wandbuch_accounts(id) on delete cascade,
  expires timestamptz not null,
  long boolean not null default false
);
alter table public.wandbuch_sessions add column if not exists seen timestamptz not null default now();
alter table public.wandbuch_rows add column if not exists owner uuid;

alter table public.wandbuch_accounts enable row level security;
alter table public.wandbuch_sessions enable row level security;
revoke all on public.wandbuch_accounts, public.wandbuch_sessions from anon, authenticated;

-- ---------- interne Hilfen (nicht aus der App aufrufbar) ----------
create or replace function public.wb_session(p_token text) returns public.wandbuch_accounts
language plpgsql security definer set search_path = public, extensions as $$
declare s wandbuch_sessions; a wandbuch_accounts;
begin
  select * into s from wandbuch_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and expires > now();
  if not found then raise exception 'auth'; end if;
  select * into a from wandbuch_accounts where id = s.account;
  if not found then raise exception 'auth'; end if;
  -- „Angemeldet bleiben“: läuft erst nach 120 Tagen ohne Nutzung ab (etwa wenn die App gelöscht wurde)
  if s.seen < now() - interval '1 hour' then
    update wandbuch_sessions set seen = now(), expires = case when s.long then now() + interval '120 days' else s.expires end
    where token_hash = s.token_hash;
  end if;
  return a;
end $$;

create or replace function public.wb_new_session(p_acc uuid, p_long boolean) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
  delete from wandbuch_sessions where expires < now();
  insert into wandbuch_sessions (token_hash, account, expires, long)
  values (encode(digest(t, 'sha256'), 'hex'), p_acc, now() + case when p_long then interval '120 days' else interval '2 days' end, coalesce(p_long, false));
  return t;
end $$;

create or replace function public.wb_info(a public.wandbuch_accounts) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', a.name, 'person', a.person, 'admin', a.admin, 'crew', a.crew);
$$;

-- ---------- aus der App aufrufbar ----------
create or replace function public.wandbuch_version() returns int language sql immutable as $$ select 3 $$;

-- Vor der Registrierung: gibt es die Crew, und welche Personen haben noch keinen Account?
create or replace function public.wandbuch_crew_info(p_crew text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'exists', exists (select 1 from wandbuch_rows r where r.crew = p_crew) or exists (select 1 from wandbuch_accounts a where a.crew = p_crew),
    'accounts', (select count(*) from wandbuch_accounts a where a.crew = p_crew),
    'persons', coalesce((select jsonb_agg(jsonb_build_object('id', substr(r.k, 6), 'name', r.data->>'name', 'color', r.data->>'color', 'icon', r.data->>'icon') order by r.data->>'name')
      from wandbuch_rows r where r.crew = p_crew and r.k like 'user:%' and not r.del
        and not exists (select 1 from wandbuch_accounts a where a.crew = p_crew and a.person = substr(r.k, 6))), '[]'::jsonb),
    'taken', coalesce((select jsonb_agg(jsonb_build_object('id', substr(r.k, 6), 'name', r.data->>'name', 'color', r.data->>'color', 'icon', r.data->>'icon') order by r.data->>'name')
      from wandbuch_rows r where r.crew = p_crew and r.k like 'user:%' and not r.del
        and exists (select 1 from wandbuch_accounts a where a.crew = p_crew and a.person = substr(r.k, 6))), '[]'::jsonb));
$$;

create or replace function public.wandbuch_register(p_crew text, p_name text, p_pw text, p_person text, p_long boolean default true) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a wandbuch_accounts; n int; nm text := btrim(coalesce(p_name, ''));
begin
  if length(p_crew) < 16 or length(p_crew) > 64 or p_crew !~ '^[a-z0-9]+$' then raise exception 'crew'; end if;
  if length(nm) < 2 or length(nm) > 40 then raise exception 'name'; end if;
  if length(coalesce(p_pw, '')) < 4 then raise exception 'pw'; end if;
  if coalesce(p_person, '') !~ '^[A-Za-z0-9_-]{4,40}$' then raise exception 'person'; end if;
  perform pg_advisory_xact_lock(hashtext('wandbuch:' || p_crew));
  if exists (select 1 from wandbuch_accounts where crew = p_crew and name_key = lower(nm)) then raise exception 'name_taken'; end if;
  if exists (select 1 from wandbuch_accounts where crew = p_crew and person = p_person) then raise exception 'person_taken'; end if;
  select count(*) into n from wandbuch_accounts where crew = p_crew;
  insert into wandbuch_accounts (crew, name, name_key, pw, person, admin)
  values (p_crew, nm, lower(nm), crypt(p_pw, gen_salt('bf', 10)), p_person, n = 0) returning * into a;
  -- bisherige Daten dieser Person gehören ab jetzt dem Account
  update wandbuch_rows set owner = a.id where crew = p_crew and owner is null and (
    k = 'user:' || p_person or (k like 'boulder:%' and data->>'setter' = p_person) or (k like 'send:%' and data->>'userId' = p_person));
  -- das alte, nur in der App geprüfte Admin-Passwort hat ausgedient
  if n = 0 then
    update wandbuch_rows set del = true, data = null, upd = (extract(epoch from clock_timestamp()) * 1000)::bigint, seq = nextval('wandbuch_seq')
    where crew = p_crew and k = 'cfg:admin' and not del;
  end if;
  return wb_info(a) || jsonb_build_object('token', wb_new_session(a.id, p_long));
end $$;

create or replace function public.wandbuch_login(p_name text, p_pw text, p_long boolean default true, p_crew text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a wandbuch_accounts; hit wandbuch_accounts; locked boolean := false;
begin
  for a in select * from wandbuch_accounts where name_key = lower(btrim(coalesce(p_name, ''))) and (p_crew is null or crew = p_crew) loop
    if a.locked_until > now() then locked := true; continue; end if;
    if a.pw = crypt(coalesce(p_pw, ''), a.pw) then
      if hit.id is not null then return jsonb_build_object('error', 'ambiguous'); end if;
      hit := a; update wandbuch_accounts set fails = 0, locked_until = null where id = a.id;
    else
      -- 5 Fehlversuche → 5 Minuten gesperrt; nach Ablauf der Sperre wird neu gezählt
      update wandbuch_accounts set fails = case when locked_until is not null then 1 else fails + 1 end,
        locked_until = case when locked_until is null and fails + 1 >= 5 then now() + interval '5 minutes' end where id = a.id;
    end if;
  end loop;
  -- kein raise: sonst wären auch die gezählten Fehlversuche wieder weg
  if hit.id is null then perform pg_sleep(0.4); return jsonb_build_object('error', case when locked then 'locked' else 'login' end); end if;
  return wb_info(hit) || jsonb_build_object('token', wb_new_session(hit.id, p_long));
end $$;

create or replace function public.wandbuch_me(p_token text) returns jsonb
language sql security definer set search_path = public as $$ select wb_info(wb_session(p_token)); $$;

create or replace function public.wandbuch_logout(p_token text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from wandbuch_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

create or replace function public.wandbuch_password(p_token text, p_old text, p_new text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare a wandbuch_accounts := wb_session(p_token);
begin
  if a.pw <> crypt(coalesce(p_old, ''), a.pw) then perform pg_sleep(0.4); raise exception 'login'; end if;
  if length(coalesce(p_new, '')) < 4 then raise exception 'pw'; end if;
  update wandbuch_accounts set pw = crypt(p_new, gen_salt('bf', 10)) where id = a.id;
end $$;

-- Wer hat in der Crew einen Account?
create or replace function public.wandbuch_members(p_token text) returns jsonb
language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', m.name, 'person', m.person, 'admin', m.admin,
      'devices', (select count(*) from wandbuch_sessions x where x.account = m.id and x.expires > now()),
      'seen', (select (extract(epoch from max(x.seen)) * 1000)::bigint from wandbuch_sessions x where x.account = m.id and x.expires > now())) order by m.name_key), '[]'::jsonb)
  from wandbuch_accounts m where m.crew = (wb_session(p_token)).crew;
$$;

-- nur Admin: Passwort eines Mitglieds neu setzen (meldet es überall ab)
create or replace function public.wandbuch_admin_reset(p_token text, p_person text, p_new text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare a wandbuch_accounts := wb_session(p_token);
begin
  if not a.admin then raise exception 'forbidden'; end if;
  if length(coalesce(p_new, '')) < 4 then raise exception 'pw'; end if;
  update wandbuch_accounts set pw = crypt(p_new, gen_salt('bf', 10)), fails = 0, locked_until = null where crew = a.crew and person = p_person;
  if not found then raise exception 'unknown'; end if;
  delete from wandbuch_sessions where account = (select id from wandbuch_accounts where crew = a.crew and person = p_person);
end $$;

-- nur Admin: Account einer gelöschten Person entfernen
create or replace function public.wandbuch_admin_remove(p_token text, p_person text) returns void
language plpgsql security definer set search_path = public as $$
declare a wandbuch_accounts := wb_session(p_token);
begin
  if not a.admin then raise exception 'forbidden'; end if;
  if p_person = a.person then raise exception 'self'; end if;
  delete from wandbuch_accounts where crew = a.crew and person = p_person;
end $$;

-- nur Admin: ein Mitglied auf allen Geräten abmelden (Login bleibt, Anmelden geht wieder)
create or replace function public.wandbuch_admin_logout(p_token text, p_person text) returns void
language plpgsql security definer set search_path = public as $$
declare a wandbuch_accounts := wb_session(p_token);
begin
  if not a.admin then raise exception 'forbidden'; end if;
  if not exists (select 1 from wandbuch_accounts where crew = a.crew and person = p_person) then raise exception 'unknown'; end if;
  delete from wandbuch_sessions where account = (select id from wandbuch_accounts where crew = a.crew and person = p_person);
end $$;

-- nur Admin: Login eines Mitglieds entfernen. Person, Boulder und Stempel bleiben; die Person kann sich neu registrieren
create or replace function public.wandbuch_admin_unlink(p_token text, p_person text) returns void
language plpgsql security definer set search_path = public as $$
declare a wandbuch_accounts := wb_session(p_token); m uuid;
begin
  if not a.admin then raise exception 'forbidden'; end if;
  if p_person = a.person then raise exception 'self'; end if;
  delete from wandbuch_accounts where crew = a.crew and person = p_person returning id into m;
  if m is null then raise exception 'unknown'; end if;
  update wandbuch_rows set owner = null where crew = a.crew and owner = m;
end $$;

-- Änderungen hochladen. Antwort: Schlüssel, die abgelehnt wurden (fehlende Rechte)
create or replace function public.wandbuch_push2(p_token text, p_rows jsonb) returns text[]
language plpgsql security definer set search_path = public as $$
declare
  a wandbuch_accounts := wb_session(p_token);
  adm boolean := a.admin;
  r jsonb; vk text; kind text; d jsonb; isdel boolean; e wandbuch_rows; has boolean; ok boolean; own uuid; rej text[] := '{}';
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    vk := r->>'k'; kind := split_part(vk, ':', 1); d := r->'data'; isdel := coalesce((r->>'del')::boolean, false);
    e := null;
    select * into e from wandbuch_rows w where w.crew = a.crew and w.k = vk;
    has := e.k is not null and not e.del;
    if adm then ok := true;
    elsif kind = 'user' then ok := vk = 'user:' || a.person and not isdel;
    elsif kind = 'boulder' then
      ok := case when not has then not isdel and d->>'setter' = a.person
                 else e.owner = a.id and (isdel or d->>'setter' = a.person) end;
    elsif kind = 'send' then
      if not has then ok := not isdel and d->>'userId' = a.person;
      elsif e.owner = a.id then ok := isdel or d->>'userId' = a.person;
      elsif isdel then -- Sends anderer verschwinden mit dem eigenen Boulder
        ok := exists (select 1 from wandbuch_rows b where b.crew = a.crew and b.k = 'boulder:' || (e.data->>'boulderId') and (b.owner = a.id or b.del));
      else ok := (d - 'pos') = (e.data - 'pos'); -- Stempel verschieben darf jeder
      end if;
    else ok := false; -- Wandfoto, Einstellungen: nur Admin
    end if;
    if not coalesce(ok, false) then rej := rej || vk; continue; end if;
    own := case when has and e.owner is not null then e.owner else (
      select m.id from wandbuch_accounts m where m.crew = a.crew and m.person =
        case kind when 'user' then substr(vk, 6) when 'boulder' then d->>'setter' when 'send' then d->>'userId' end) end;
    insert into wandbuch_rows (crew, k, data, upd, del, seq, owner)
    values (a.crew, vk, d, (r->>'upd')::bigint, isdel, nextval('wandbuch_seq'), own)
    on conflict (crew, k) do update
      set data = excluded.data, upd = excluded.upd, del = excluded.del, seq = excluded.seq,
          owner = case when wandbuch_rows.del then excluded.owner else coalesce(wandbuch_rows.owner, excluded.owner) end
      where excluded.upd >= wandbuch_rows.upd;
  end loop;
  return rej;
end $$;

create or replace function public.wandbuch_pull2(p_token text, p_since bigint, p_limit int default 200)
returns table (k text, data jsonb, upd bigint, del boolean, seq bigint)
language plpgsql security definer set search_path = public as $$
declare a wandbuch_accounts := wb_session(p_token);
begin
  return query select r.k, r.data, r.upd, r.del, r.seq from wandbuch_rows r
    where r.crew = a.crew and r.seq > p_since order by r.seq limit least(greatest(p_limit, 1), 500);
end $$;

-- aktuellen Stand einzelner Datensätze holen (nach abgelehnten Änderungen)
create or replace function public.wandbuch_get(p_token text, p_keys text[])
returns table (k text, data jsonb, upd bigint, del boolean, seq bigint)
language plpgsql security definer set search_path = public as $$
declare a wandbuch_accounts := wb_session(p_token);
begin
  return query select r.k, r.data, r.upd, r.del, r.seq from wandbuch_rows r where r.crew = a.crew and r.k = any(p_keys);
end $$;

-- ---------- Notfall: nur im SQL Editor ----------
create or replace function public.wandbuch_set_password(p_name text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  update wandbuch_accounts set pw = crypt(p_new, gen_salt('bf', 10)), fails = 0, locked_until = null where name_key = lower(btrim(p_name));
  get diagnostics n = row_count;
  return n || ' Account(s) geändert';
end $$;
create or replace function public.wandbuch_set_admin(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update wandbuch_accounts set admin = true where name_key = lower(btrim(p_name));
  get diagnostics n = row_count;
  return n || ' Account(s) sind jetzt Admin';
end $$;
-- ---------- Rechte ----------
do $$
declare f text;
begin
  -- alles in diesem Skript erst einmal sperren …
  foreach f in array array[
    'wb_session(text)', 'wb_new_session(uuid,boolean)', 'wb_info(public.wandbuch_accounts)',
    'wandbuch_set_password(text,text)', 'wandbuch_set_admin(text)',
    'wandbuch_version()', 'wandbuch_crew_info(text)', 'wandbuch_register(text,text,text,text,boolean)', 'wandbuch_login(text,text,boolean,text)',
    'wandbuch_me(text)', 'wandbuch_logout(text)', 'wandbuch_password(text,text,text)', 'wandbuch_members(text)',
    'wandbuch_admin_reset(text,text,text)', 'wandbuch_admin_remove(text,text)', 'wandbuch_admin_logout(text,text)', 'wandbuch_admin_unlink(text,text)',
    'wandbuch_push2(text,jsonb)', 'wandbuch_pull2(text,bigint,int)', 'wandbuch_get(text,text[])',
    -- … auch die alten Funktionen ohne Anmeldung
    'wandbuch_push(text,jsonb)', 'wandbuch_pull(text,bigint,int)']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  -- … und nur die App-Funktionen wieder freigeben
  foreach f in array array[
    'wandbuch_version()', 'wandbuch_crew_info(text)', 'wandbuch_register(text,text,text,text,boolean)', 'wandbuch_login(text,text,boolean,text)',
    'wandbuch_me(text)', 'wandbuch_logout(text)', 'wandbuch_password(text,text,text)', 'wandbuch_members(text)',
    'wandbuch_admin_reset(text,text,text)', 'wandbuch_admin_remove(text,text)', 'wandbuch_admin_logout(text,text)', 'wandbuch_admin_unlink(text,text)',
    'wandbuch_push2(text,jsonb)', 'wandbuch_pull2(text,bigint,int)', 'wandbuch_get(text,text[])']
  loop
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
