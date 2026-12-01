# Database (Supabase)

Hjemmesidens indhold – events, merch og Clubbemarked – hentes fra Supabase
via `js/api.js`. Er Supabase ikke sat op, bruges eksempeldata fra
`js/products.js` og `js/demo-data.js`.

## Opsætning

1. Opret et gratis projekt på supabase.com.
2. Gå til **SQL Editor → New query**, indsæt hele `schema.sql` og tryk **Run**.
   Det opretter tabellerne, sikkerhedsreglerne og indholdet fra designet
   (8 events, 9 produkter, 1 markedsdag). Filen kan køres igen uden at noget går tabt.
3. Gå til **Project Settings → API Keys** og kopiér ind i `js/config.js`:
   - *Project URL* → `SUPABASE_URL`
   - *Publishable key* (`sb_publishable_…`) eller den gamle *anon* key → `SUPABASE_ANON_KEY`
4. Genindlæs siden (⌘⇧R). Nu kommer indholdet fra databasen.

Brug aldrig *secret*- eller *service_role*-nøglen på hjemmesiden.

## Rette indhold

Alt rettes i **Table Editor**. Kun rækker med `published = true` vises.

### events
| Felt          | Eksempel                                   |
|---------------|--------------------------------------------|
| `title`       | Whipped #7 with Matrixxman                 |
| `date`        | 2026-12-12                                 |
| `start_time`  | 23:00                                      |
| `lineup`      | `{"BAUGRUPPE90+","Lisa Korver"}` (valgfri) |
| `description` | Tekst til singleview                       |
| `city`/`venue`| Copenhagen / Den anden side                |
| `poster_url`  | `assets/events/x.jpg` eller et fuldt link  |
| `price`       | 100 (tom = TBA)                            |

Eventsiden finder selv den næste fredag og lørdag ud fra `date`.

### products
`id` skal være det samme som i `js/products.js` (fx `owh`) – darkshop bruger det
til at placere tøjet i mørket. `colors` skrives som
`[{"name":"Black","hex":"#000000"}]`, `sizes` som `{"S","M","L","XL"}`.

### market_days
Én række pr. Clubbemarked-dag: `date`, tider, `price` (pr. bod) og `stalls_left`.

## Billeder
Læg nye plakater/billeder i **Storage** i en *public* bucket og kopiér linket
ind i `poster_url` / `image_url` – eller læg dem i projektets `assets`-mappe.
