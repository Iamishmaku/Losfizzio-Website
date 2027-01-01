-- Database de Lo Sfizio su Supabase.
-- Da incollare una volta in Supabase → SQL Editor → New query → Run. Poi esegui seed.sql.
-- Chiunque può LEGGERE (il sito pubblico mostra menu e orari); solo gli indirizzi email
-- nella tabella "admins" possono MODIFICARE, e solo dopo aver fatto l'accesso.

-- ─── Tabelle ───────────────────────────────────────────────────────────────

-- Piatti: nomi, descrizioni e traduzioni restano nel codice del sito (src/data/menu.ts).
-- Qui ci sono le cose che il titolare cambia: prezzo, disponibilità, allergeni.
create table if not exists public.menu_items (
  id text primary key,
  price numeric(6, 2) check (price is null or (price >= 0 and price <= 500)), -- null = "prezzo su richiesta"
  available boolean not null default true,
  allergens text[] not null default '{}' check (
    allergens <@ array[
      'glutine', 'crostacei', 'uova', 'pesce', 'arachidi', 'soia', 'latte',
      'fruttaGuscio', 'sedano', 'senape', 'sesamo', 'solfiti', 'lupini', 'molluschi'
    ]::text[]
  ),
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Fasce orarie valide: [{"open":"11:30","close":"14:00"}, ...], al massimo 3, chiusura dopo apertura.
create or replace function public.valid_slots(s jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(s) = 'array'
    and jsonb_array_length(s) <= 3
    and not exists (
      select 1 from jsonb_array_elements(s) e
      where not (
        coalesce(e ->> 'open', '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and coalesce(e ->> 'close', '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and e ->> 'close' > e ->> 'open'
      )
    );
$$;

create table if not exists public.opening_hours (
  season text not null check (season in ('winter', 'summer')),
  day text not null check (day in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  slots jsonb not null default '[]' check (public.valid_slots(slots)), -- [] = chiuso
  primary key (season, day)
);

-- Chiusure straordinarie (ferie, feste…), date incluse.
create table if not exists public.closures (
  id bigint generated always as identity primary key,
  date_from date not null,
  date_to date not null,
  check (date_to >= date_from)
);

-- Impostazioni varie (una sola riga).
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  allergens_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Piatti aggiunti dal gestionale (prezzo, disponibilità e allergeni stanno in menu_items, come per gli altri).
create table if not exists public.custom_dishes (
  id text primary key check (id ~ '^x-[a-z0-9-]{1,60}$'),
  category text not null check (category in ('pizze', 'primi', 'insalate', 'piadine', 'extra')),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  ingredients text[] not null default '{}' check (cardinality(ingredients) <= 30),
  extra text not null default '' check (char_length(extra) <= 200),
  vegetarian boolean not null default false,
  spicy boolean not null default false,
  sort integer not null default 0
);

-- Schede delle attività amiche salvate dal gestionale (i valori di partenza sono in src/data/partners.ts).
create table if not exists public.partner_cards (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and length(data::text) <= 12000),
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Accessi "partner": ogni email può modificare solo la scheda indicata.
create table if not exists public.partner_editors (
  email text not null check (email = lower(email)),
  partner_id text not null,
  primary key (email, partner_id)
);

-- Chi può modificare: email degli account autorizzati.
create table if not exists public.admins (
  email text primary key check (email = lower(email))
);

-- ─── Sicurezza (Row Level Security) ───────────────────────────────────────

-- Chi ha attivato la verifica in due passaggi può modificare solo dopo aver inserito il codice.
create or replace function public.mfa_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified');
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.mfa_ok() and exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.menu_items enable row level security;
alter table public.opening_hours enable row level security;
alter table public.closures enable row level security;
alter table public.settings enable row level security;
alter table public.admins enable row level security;
alter table public.custom_dishes enable row level security;

drop policy if exists "lettura pubblica" on public.menu_items;
drop policy if exists "lettura pubblica" on public.opening_hours;
drop policy if exists "lettura pubblica" on public.closures;
drop policy if exists "lettura pubblica" on public.settings;
drop policy if exists "lettura pubblica" on public.custom_dishes;
create policy "lettura pubblica" on public.custom_dishes for select to anon, authenticated using (true);
create policy "lettura pubblica" on public.menu_items for select to anon, authenticated using (true);
create policy "lettura pubblica" on public.opening_hours for select to anon, authenticated using (true);
create policy "lettura pubblica" on public.closures for select to anon, authenticated using (true);
create policy "lettura pubblica" on public.settings for select to anon, authenticated using (true);

drop policy if exists "modifica admin" on public.menu_items;
drop policy if exists "modifica admin" on public.opening_hours;
drop policy if exists "modifica admin" on public.closures;
drop policy if exists "modifica admin" on public.settings;
drop policy if exists "modifica admin" on public.custom_dishes;
create policy "modifica admin" on public.custom_dishes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "modifica admin" on public.menu_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "modifica admin" on public.opening_hours for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "modifica admin" on public.closures for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "modifica admin" on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Permessi minimi: lettura per tutti, scrittura solo per chi ha fatto l'accesso (e poi filtrata dalle regole qui sopra).
revoke all on public.menu_items, public.opening_hours, public.closures, public.settings, public.admins,
  public.custom_dishes from anon, authenticated;
grant select on public.menu_items, public.opening_hours, public.closures, public.settings, public.custom_dishes
  to anon, authenticated;
grant insert, update, delete on public.menu_items, public.opening_hours, public.closures, public.settings,
  public.custom_dishes to authenticated;
grant select on public.admins to authenticated;

-- Ognuno vede solo se stesso nella lista admin (serve alla pagina per sapere se puoi modificare).
drop policy if exists "vedo me stesso" on public.admins;
create policy "vedo me stesso" on public.admins for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ─── Schede dei partner ───────────────────────────────────────────────────

create or replace function public.can_edit_partner(p text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or (public.mfa_ok() and exists (
    select 1 from public.partner_editors e
    where e.partner_id = p and e.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  ));
$$;

-- Solo un amministratore può nascondere o rimettere una scheda.
create or replace function public.guard_partner_card()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_admin() then
    new.visible := case when tg_op = 'UPDATE' then old.visible else true end;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists guard_partner_card on public.partner_cards;
create trigger guard_partner_card before insert or update on public.partner_cards
  for each row execute function public.guard_partner_card();

alter table public.partner_cards enable row level security;
alter table public.partner_editors enable row level security;

drop policy if exists "lettura pubblica" on public.partner_cards;
create policy "lettura pubblica" on public.partner_cards for select to anon, authenticated using (true);
drop policy if exists "nuova scheda" on public.partner_cards;
create policy "nuova scheda" on public.partner_cards for insert to authenticated
  with check (public.can_edit_partner(id));
drop policy if exists "modifica scheda" on public.partner_cards;
create policy "modifica scheda" on public.partner_cards for update to authenticated
  using (public.can_edit_partner(id)) with check (public.can_edit_partner(id));
drop policy if exists "vedo i miei accessi" on public.partner_editors;
create policy "vedo i miei accessi" on public.partner_editors for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

revoke all on public.partner_cards, public.partner_editors from anon, authenticated;
grant select on public.partner_cards to anon, authenticated;
grant insert, update on public.partner_cards to authenticated;
grant select on public.partner_editors to authenticated;

-- ─── Salvataggio dalla pagina /gestionale (tutto insieme, o niente) ─────────
-- p = { items: [{id, price, available, allergens}], hours: {winter: {mon: [...]}, summer: {...}},
--       closures: [{from, to}], allergensVerified: bool }

create or replace function public.save_gestione(p jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Non autorizzato' using errcode = '42501';
  end if;

  insert into public.menu_items as m (id, price, available, allergens, updated_at)
  select
    x ->> 'id',
    nullif(x ->> 'price', '')::numeric,
    coalesce((x ->> 'available')::boolean, true),
    coalesce(array(select jsonb_array_elements_text(x -> 'allergens')), '{}'),
    now()
  from jsonb_array_elements(coalesce(p -> 'items', '[]')) x
  on conflict (id) do update set
    price = excluded.price,
    available = excluded.available,
    allergens = excluded.allergens,
    updated_at = now()
  where (m.price, m.available, m.allergens) is distinct from (excluded.price, excluded.available, excluded.allergens);

  insert into public.opening_hours (season, day, slots)
  select s.key, d.key, d.value
  from jsonb_each(coalesce(p -> 'hours', '{}')) s, jsonb_each(s.value) d
  on conflict (season, day) do update set slots = excluded.slots;

  -- Piatti aggiunti: solo se la pagina li ha inviati
  if p ? 'dishes' then
    delete from public.custom_dishes where id is not null;
    insert into public.custom_dishes (id, category, name, ingredients, extra, vegetarian, spicy, sort)
    select
      x ->> 'id',
      x ->> 'category',
      x ->> 'name',
      coalesce(array(select jsonb_array_elements_text(x -> 'ingredients')), '{}'),
      coalesce(x ->> 'extra', ''),
      coalesce((x ->> 'vegetarian')::boolean, false),
      coalesce((x ->> 'spicy')::boolean, false),
      n::integer
    from jsonb_array_elements(p -> 'dishes') with ordinality as t(x, n);
    -- via prezzo e allergeni dei piatti eliminati
    delete from public.menu_items m
    where m.id like 'x-%' and not exists (select 1 from public.custom_dishes d where d.id = m.id);
  end if;

  delete from public.closures where id > 0;
  insert into public.closures (date_from, date_to)
  select (c ->> 'from')::date, (c ->> 'to')::date
  from jsonb_array_elements(coalesce(p -> 'closures', '[]')) c;

  insert into public.settings (id, allergens_verified, updated_at)
  values (1, coalesce((p ->> 'allergensVerified')::boolean, false), now())
  on conflict (id) do update set allergens_verified = excluded.allergens_verified, updated_at = now();
end;
$$;

revoke all on function public.save_gestione(jsonb) from public, anon;
grant execute on function public.save_gestione(jsonb) to authenticated;
