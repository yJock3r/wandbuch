-- Wandbuch: Synchronisation zwischen Geräten
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen.
--
-- Prinzip: Jede Crew hat einen langen, zufälligen Crew-Code (steht im Einladungslink).
-- Wer den Code kennt, kann die Daten der Crew lesen und schreiben. Die Tabelle selbst
-- ist für die App gesperrt; Zugriff gibt es nur über die zwei Funktionen unten.

create table if not exists public.wandbuch_rows (
  crew text   not null,
  k    text   not null,              -- z. B. "boulder:abc123", "user:…", "send:…", "wall"
  data jsonb,
  upd  bigint not null,              -- Zeitpunkt der Änderung (ms), neuere gewinnt
  del  boolean not null default false,
  seq  bigint not null,              -- fortlaufende Nummer zum Abholen von Änderungen
  primary key (crew, k)
);
create sequence if not exists public.wandbuch_seq;
create index if not exists wandbuch_rows_crew_seq on public.wandbuch_rows (crew, seq);

alter table public.wandbuch_rows enable row level security;
revoke all on public.wandbuch_rows from anon, authenticated;

-- Änderungen hochladen: [{k, data, upd, del}, …]
create or replace function public.wandbuch_push(p_crew text, p_rows jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if length(p_crew) < 16 or length(p_crew) > 64 then raise exception 'invalid crew'; end if;
  insert into wandbuch_rows (crew, k, data, upd, del, seq)
  select p_crew, r->>'k', r->'data', (r->>'upd')::bigint, coalesce((r->>'del')::boolean, false), nextval('wandbuch_seq')
  from jsonb_array_elements(p_rows) r
  on conflict (crew, k) do update
    set data = excluded.data, upd = excluded.upd, del = excluded.del, seq = excluded.seq
    where excluded.upd >= wandbuch_rows.upd;
end $$;

-- Änderungen abholen, die nach p_since hinzugekommen sind
create or replace function public.wandbuch_pull(p_crew text, p_since bigint, p_limit int default 200)
returns table (k text, data jsonb, upd bigint, del boolean, seq bigint)
language sql stable security definer set search_path = public as $$
  select r.k, r.data, r.upd, r.del, r.seq from wandbuch_rows r
  where r.crew = p_crew and r.seq > p_since
  order by r.seq limit least(greatest(p_limit, 1), 500);
$$;

revoke all on function public.wandbuch_push(text, jsonb) from public;
revoke all on function public.wandbuch_pull(text, bigint, int) from public;
grant execute on function public.wandbuch_push(text, jsonb) to anon, authenticated;
grant execute on function public.wandbuch_pull(text, bigint, int) to anon, authenticated;
