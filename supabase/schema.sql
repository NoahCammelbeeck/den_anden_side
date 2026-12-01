-- =========================================================
-- Den Anden Side – database til hjemmesiden (Supabase)
--
-- Sådan bruges filen:
--   Supabase → SQL Editor → New query → indsæt HELE filen → Run
--
-- Filen kan køres flere gange uden at noget går tabt:
-- den opretter kun tabeller, kolonner og eksempler, der mangler.
--
-- Tabeller:
--   events       – klubaftener (forside, eventside, event-singleview)
--   products     – merch (shop + merch-singleview)
--   market_days  – Clubbemarked-dage (booking af boder)
--
-- Indhold rettes bagefter i Table Editor, som et regneark.
-- =========================================================


-- =========================================================
-- 1. EVENTS
-- =========================================================
create table if not exists public.events (
  id           bigint generated always as identity primary key,
  title        text        not null,                 -- fx "Whipped #7 with Matrixxman"
  date         date        not null,                 -- datoen eventet starter
  start_time   time        not null default '23:00',
  end_time     time,                                 -- fx 06:00 (næste morgen)
  lineup       text[]      not null default '{}',    -- DJ'er; de to første bruges som overskrift på singleview
  description  text,
  ticket_url   text,                                 -- link til eksternt billetsalg (valgfrit)
  published    boolean     not null default false,   -- kun publicerede vises på siden
  created_at   timestamptz not null default now()
);

-- Felter til eventside og singleview (tilføjes, hvis tabellen er ældre)
alter table public.events
  add column if not exists poster_url text,                          -- plakat: fuldt link eller fx 'assets/events/x.jpg'
  add column if not exists city       text default 'Copenhagen',
  add column if not exists venue      text default 'Den anden side',
  add column if not exists price      numeric,                       -- "Tickets from" (tom = TBA)
  add column if not exists old_price  numeric;                       -- overstreget pris (valgfri)

create index if not exists events_date_idx on public.events (date);


-- =========================================================
-- 2. PRODUCTS (merch)
-- id skal matche id'et i js/products.js – det er sådan,
-- darkshop ved, hvor tøjet ligger gemt i mørket.
-- =========================================================
create table if not exists public.products (
  id          text primary key,                 -- fx 'owh'
  name        text not null,
  description text,
  image_url   text,                             -- tom = billedet fra assets/shop bruges
  price       numeric,                          -- tom = "TBA"
  old_price   numeric,
  colors      jsonb  not null default '[]'::jsonb,   -- [{"name":"White","hex":"#FFFFFF"}]
  sizes       text[] not null default '{}',          -- {"S","M","L","XL"} – tom = intet størrelsesvalg
  sold_out    boolean not null default false,
  published   boolean not null default true,
  sort        int not null default 0             -- rækkefølge i shoppen
);


-- =========================================================
-- 3. MARKET_DAYS (Clubbemarked)
-- =========================================================
create table if not exists public.market_days (
  id          bigint generated always as identity primary key,
  title       text not null default 'Clubbemarked',
  date        date not null,
  start_time  time,
  end_time    time,
  description text,
  venue       text default 'Den anden side',
  image_url   text,                             -- tom = plakat lavet i CSS
  price       numeric,                          -- pris pr. bod
  old_price   numeric,
  stalls_left int,                              -- maks. antal boder man kan vælge
  published   boolean not null default true
);


-- =========================================================
-- 4. SIKKERHED (Row Level Security)
-- Hjemmesiden bruger den offentlige nøgle i js/config.js.
-- Den må KUN læse publicerede rækker – aldrig rette eller slette.
-- Alt redigeres i Supabase-dashboardet.
-- =========================================================
alter table public.events      enable row level security;
alter table public.products    enable row level security;
alter table public.market_days enable row level security;

drop policy if exists "Offentlig kan læse publicerede events" on public.events;
create policy "Offentlig kan læse publicerede events"
  on public.events for select to anon, authenticated
  using (published = true);

drop policy if exists "Alle kan læse publicerede produkter" on public.products;
create policy "Alle kan læse publicerede produkter"
  on public.products for select to anon, authenticated
  using (published = true);

drop policy if exists "Alle kan læse publicerede markedsdage" on public.market_days;
create policy "Alle kan læse publicerede markedsdage"
  on public.market_days for select to anon, authenticated
  using (published = true);


-- =========================================================
-- 5. INDHOLD (ret eller slet i Table Editor)
-- Events: titler, datoer, tider og line-ups fra Den Anden Sides
-- eventliste på Resident Advisor (nov. 2026). Plakater fra designet.
-- Merch: priser og beskrivelser fra denandenside.com/shop, hvor de findes.
-- =========================================================

-- Fjern de gamle "EKSEMPEL"-events fra den første version af filen
delete from public.events where title like 'EKSEMPEL:%';

-- Fjern titler fra første version, som er rettet til de rigtige titler fra RA
delete from public.events where title = 'Order of the Magnitude: V.A.L.I.S. RECORDS';

-- Events (fra Den Anden Sides eventliste på RA – indsættes kun, hvis samme titel + dato ikke findes)
insert into public.events (title, date, start_time, end_time, lineup, description, city, venue, poster_url, price, ticket_url, published)
select v.title, v.date::date, v.start_time::time, v.end_time::time, v.lineup::text[], v.description, 'Copenhagen', v.venue, v.poster_url, v.price::numeric, v.ticket_url, true
from (values
  ('One Dragon Service with CEM & DJ TOOL', '2026-11-27', '23:59', null, '{"CEM","DJ TOOL"}',
     'One Dragon Service is DJ TOOL''s intimate club night about storytelling through sound. This time DJ TOOL is joined by CEM from Berlin''s Herrensauna.',
     'Den anden side', 'assets/events/one-dragon-service.jpg', null, null),
  ('Søstre i Trance - Soup of the Night', '2026-11-28', '23:59', null, '{"Filen","Signe Alarcón","Asta Fugazi","My Gander"}',
     'Søstre i Trance serves another Soup of the Night: forest trance and dark goa with local live acts and back-to-backs all night.',
     'Den anden side', 'assets/events/sostre-i-trance.jpg', null, null),
  ('BAUGRUPPE90 x Lisa Korver & MORE', '2026-12-04', '23:30', null, '{"BAUGRUPPE90","Lisa Korver","SUE SIX"}',
     'Escapism presents BAUGRUPPE90 (extended set) featuring Lisa Korver and Shaan. Room two is hosted by MWAH with DJ Følsom b2b Sue Six b2b SNU all night.',
     'Den anden side', 'assets/events/baugruppe90.jpg', null, null),
  ('Group Therapy presents: The WAD Gala', '2026-12-05', '20:00', '09:00', '{"Midland","Shanti Celeste","Britney Speed","Cockwhore & Macho","Frederik Tollund","Khôra","Lucky Lube","Selma","steamboi"}',
     'The WAD Gala show opens the night at 20:00, hosted by Proxy and Kenneth Cockwhore. The party starts at 23:59 and runs until the bitter end. If you cannot afford entry, write to grouptherapy.cph@gmail.com before Friday 4 December at 20:00.',
     'Den anden side', 'assets/events/wad-gala.jpg', 190, 'https://ra.co/events/2579342'),
  ('Order of Magnitude: V.A.L.I.S Records', '2026-12-11', '23:59', '08:00', '{"Professor Trelawney","Scano","Lund&Rønde","Lasse Vind"}',
     'Order of Magnitude and V.A.L.I.S Records present a night of groovy, nighttime psytrance with Professor Trelawney (producer set) and Scano (live), supported by label founders Lund&Rønde and Lasse Vind.',
     'Den anden side', 'assets/events/order-of-the-magnitude.jpg', null, 'https://ra.co/events/2588901'),
  ('Whipped #7 with Matrixxman', '2026-12-12', '23:59', null, '{"Matrixxman","Pamela Svart","zamara","Ctrls"}',
     'Whipped returns for its seventh edition with Matrixxman, supported by Pamela Svart, zamara and Ctrls.',
     'Den anden side', 'assets/events/whipped-7.jpg', null, null),
  ('Postyr and Friends: Ponygirl', '2026-12-18', '23:59', '08:00', '{"Ponygirl","Milo Makua","Tino","Miss Puppy","PAVI","Disk jockey samson"}',
     'For the first time, Postyr hosts a full club takeover with lineups on both floors: techno and hypnotic techno to see out the year around the winter solstice.',
     'Den anden side', 'assets/events/postyr.jpg', null, 'https://ra.co/events/2590840'),
  ('Club 27 Silvester: A 25 hour New Year Celebration', '2026-12-31', '23:00', null, '{}',
     'A 25-hour New Year session together with Pumpehuset: 19 DJs across 4 floors and 2 venues. DAS opens at 23:00 on New Year’s Eve for 12 hours, then the party moves to all three rooms of Pumpehuset.',
     'Den anden side & Pumpehuset', 'assets/events/club-27-silvester.jpg', null, 'https://ra.co/events/2584063')
) as v(title, date, start_time, end_time, lineup, description, venue, poster_url, price, ticket_url)
where not exists (
  select 1 from public.events e where e.title = v.title and e.date = v.date::date
);

-- Merch (alle 9 fra shoppen – "TODO" = mangler rigtigt navn/pris)
insert into public.products (id, name, description, price, old_price, colors, sizes, sold_out, sort) values
  ('owh', 'DAS - CUTE Oversized Washed Hoodie',
     'Acid-washed hoodie in an oversized cut with dropped shoulders and no pocket for a lighter fit. Silkscreen print on front and back with Den Anden Side logo elements. 100% cotton terry, 300 gsm.',
     400, null, '[{"name":"White","hex":"#FFFFFF"}]', '{"S","M","L","XL"}', false, 1),
  ('ffan', 'DAS - Fan',
     null,
     null, null, '[]', '{}', false, 2),
  ('free', 'DAS - Free Palestine T-Shirt',
     null,
     null, null, '[]', '{"S","M","L","XL"}', false, 3),
  ('door', 'DAS - Door Mat',
     'Industrial door mat with Den Anden Side logo print. 74 × 45 cm.',
     175, null, '[]', '{}', false, 4),
  ('loong', 'DAS - Longsleeve',
     null,
     null, null, '[]', '{"S","M","L","XL"}', false, 5),
  ('tote', 'DAS - CUTE Shopper',
     'Get 50 kr off the CUTE Shopper when you buy it together with any other item.',
     100, 150, '[{"name":"Grey blue","hex":"#A9BCCB"},{"name":"Pink","hex":"#C7A4C4"},{"name":"Black","hex":"#000000"},{"name":"Lilac","hex":"#9D8FC2"}]', '{}', false, 6),
  ('cts', 'DAS - CUTE T-Shirt',
     'A classic, round neck, short sleeved T-shirt in a regular fit. The silkscreen print on the front, back features signature Den Anden Side ''CUTE'' stamp graphic and Den Anden Side logo. 100% ring-spun cotton, 203 gsm.',
     250, null, '[{"name":"Grey blue","hex":"#A9BCCB"},{"name":"Pink","hex":"#C7A4C4"},{"name":"Black","hex":"#000000"},{"name":"Lilac","hex":"#9D8FC2"}]', '{"S","M","L","XL"}', true, 7),
  ('cho', 'DAS - Hoodie',
     null,
     null, null, '[]', '{"S","M","L","XL"}', false, 8),
  ('cts2', 'DAS - CUTE T-Shirt 2',
     'A classic, round neck, short sleeved T-shirt in a regular fit. The silkscreen print on the front, back features signature Den Anden Side ''CUTE'' stamp graphic and Den Anden Side logo.',
     null, null, '[]', '{"S","M","L","XL"}', false, 9)
on conflict (id) do nothing;

-- Clubbemarked (én eksempeldag – denandenside.com har ingen kommende datoer eller pris lige nu)
insert into public.market_days (date, start_time, end_time, description, price, stalls_left)
select '2026-12-13', '12:00', '17:00',
       'A market in the club outside normal opening hours – sell anything from clothes, records and art to services like flash tattoos or repairs. Sellers handle their own payments and bring their own hangers and display furniture. Questions: denise@denandenside.com',
       150, 20
where not exists (select 1 from public.market_days);
