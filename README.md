# GrainLink KE — Buyer Marketplace PWA (Phase 2: Supabase Auth + live data)

GrainLink KE connects grain shop owners in **Nyeri / Karatina** directly with farmers in
**Meru, Karatina, Narok, Mwea and Nyeri** — clear prices, no middlemen, and a simple 10%
M-Pesa deposit.

Phase 2 wires the React/Vite PWA to **Supabase Auth + Postgres** while keeping the Phase 1
**mock demo mode** as a zero-setup fallback:

- **Mock mode** (no Supabase env vars): everything runs in the browser with local demo
  data and localStorage. No network calls, no keys, no paid services.
- **Live mode** (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` set): email OTP / magic
  link sign-in, real profiles, real listings/orders/ratings in Supabase with RLS, and the
  same mock M-Pesa STK screen (no real money moves yet).

> **Payments are still simulated in Phase 2.** The Daraja Sandbox STK Push integration is
> planned for Phase 3; the mock M-Pesa flow is intentionally unchanged.

---

## What is in Phase 2

- **Marketplace (public)** — active listings with seller profile + rating joined from
  Supabase; 8 seed listings (Maize from Narok, Beans + Green Grams from Meru, Pishori Rice
  from Mwea); filter by grain/region, search, seller stars, and **price vs 7-day
  average**. The Supabase query restricts to `status = 'active'` and joins the seller
  profile; grain/location/search refinements run instantly on that fetched active set.
  No login needed to browse.
- **Auth (Supabase)** — passwordless **email OTP / magic link** on `/login`.
- **Forced profile setup** — first sign-in lands on `/profile-setup`: full name, phone
  (`07...` for future M-Pesa), role **buyer / seller**, shop name (buyer), location
  (Nyeri / Karatina / Meru / Narok / Mwea). Saved to `public.profiles`. Incomplete profiles
  are redirected back to `/profile-setup` before using protected pages.
- **Protected routes** — `/order/:listingId`, `/orders`, `/add` (and `/profile-setup`)
  require sign-in in live mode; `/profile-setup` is the only page allowed while incomplete.
- **Real data layer** — `src/lib/data.jsx` exposes the same async action API in both modes:
  fetch active listings + seller + rating, create order, mock deposit confirmation,
  cancel order, confirm delivery, rate seller, add listing. Mock mode delegates to
  `src/lib/store.js`; live mode uses `@supabase/supabase-js` and refreshes after writes.
- **Seller listing creation** — signed-in **seller** accounts insert into `listings`; the
  listing appears in the market immediately. Buyer accounts are prompted to switch role
  in their profile first. RLS also enforces the seller/admin role.
- **Orders + escrow consistency** — `GL-XXXXXX` reference generated in Postgres; total,
  10% deposit, 3% commission and 97% payout are computed in DB (`orders_set_totals`
  trigger) and in the UI (`src/lib/pricing.js`) with identical rounding.
- **Confirm delivery + ratings** — buyer marks a confirmed order `delivered`; buyer rates
  the seller 1–5 stars; the `ratings_refresh_profile_rating` trigger updates
  `profiles.rating_avg` / `rating_count`, which shows on the seller's listings.
- **DB guards** — order amounts/parties are immutable, status transitions are restricted
  (`pending_deposit -> confirmed|cancelled`, `confirmed -> delivered`), stock is decremented
  atomically with `FOR UPDATE` when a deposit is confirmed and the listing flips to `sold`
  at zero stock. Profile self-updates cannot edit ratings or grant `admin`.
- **PWA** — installable, offline shell after first load, mobile-first UI, green
  `#1B5E20` branding, KES formatting with commas, large tap targets.
- **Vercel-ready** — `vercel.json` has SPA rewrites + service worker/manifest headers.

### Escrow math

```
total      = round(quantity_kg × price_per_kg)
deposit    = round(total × 10%)     (paid now via M-Pesa — simulated in Phase 2)
commission = round(total × 3%)      (GrainLink fee)
payout     = total − commission     (97% released to farmer after delivery)
```

Example: **KES 55,000** order → **KES 5,500** deposit → **KES 1,650** commission →
**KES 53,350** farmer payout. Same rule in `src/lib/pricing.js` and the
`set_order_totals` trigger in `supabase/migrations/0002_phase2_auth_orders.sql`.

---

## Quick start (mock mode, no backend)

Requirements: **Node.js 20+** (pinned by `@supabase/supabase-js@2.90.0`) and npm.

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). With no `.env.local`, the app
runs in **mock mode** with the Phase 1 localStorage demo.

```bash
npm run build    # production build -> dist/ (works with AND without Supabase env vars)
npm run preview  # preview production build (service worker active)
```

`npm run build` has been verified both with no env vars (mock mode) and with
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` set (live build).

---

## Supabase setup (free, ~5 minutes)

> Only the **Project URL** and **anon public key** go in the frontend. Never put the
> `service_role` key in a Vite env var or commit `.env.local`. The anon key is safe to
> expose because Row Level Security is enabled on every table.

### 1. Create the project

1. Go to [supabase.com](https://supabase.com) → **New Project**.
2. Name: `grainlink-ke`. Region: **EU West / Frankfurt** is usually fastest from Kenya.
3. Wait for the database to finish provisioning.

### 2. Run the SQL (in this exact order)

Supabase Dashboard → **SQL Editor** → **New query** → paste the whole file → **Run**:

1. `supabase/migrations/0001_init.sql` — tables, indexes, reference code generator,
   rating trigger, RLS, grants.
2. `supabase/migrations/0002_phase2_auth_orders.sql` — `full_name`, Karatina, seed-safe
   profile FK drop, order escrow trigger, order immutability + status transitions, atomic
   stock decrement, tighter order RLS, profile rating/admin protection.
3. `supabase/seed.sql` — demo buyer + 6 seller profiles, the 8 active listings, 18
   delivered orders + ratings (populates seller averages). Safe to re-run.

> If you use the Supabase CLI instead of the SQL Editor:
> `supabase link --project-ref <ref>` then `supabase db push` applies the two migrations.
> Run `seed.sql` once via SQL Editor or `psql "$DATABASE_URL" -f supabase/seed.sql`.

### 3. Configure Auth URLs

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL**:
  - local: `http://localhost:5173`
  - production: `https://<your-vercel-domain>`
- **Redirect URLs** (add all that apply):
  - `http://localhost:5173/**`
  - `http://127.0.0.1:5173/**` (if you open the Vite network URL)
  - `https://<your-vercel-domain>/**`

The login page sends `emailRedirectTo: window.location.origin + '/'`.

### 4. Email OTP / magic-link template

Authentication → **Email Templates** → **Magic Link**.

- The default template contains `{{ .ConfirmationURL }}` — clicking the link signs the
  user in automatically and redirects to the app.
- To also support entering the **6-digit code** on `/login` (the `verifyOtp` flow), add
  the token to the template, for example:

```html
<h2>Sign in to GrainLink KE</h2>
<p>Click the link below to sign in:</p>
<p><a href="{{ .ConfirmationURL }}">Sign in to GrainLink</a></p>
<p>Or enter this 6-digit code in the app: <strong>{{ .Token }}</strong></p>
```

> Supabase's built-in email sender is rate-limited and intended for testing. For a real
> launch, configure custom SMTP under **Project Settings → Auth → SMTP** (e.g. Resend,
> Brevo) so sign-in emails are reliable. SMS/phone OTP is a paid add-on, so Phase 2 uses
> email only; the profile phone number is collected for Phase 3 M-Pesa.

### 5. Local env vars

Copy `.env.example` → `.env.local` and fill in **Project Settings → API**:

```bash
cp .env.example .env.local
```

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Restart `npm run dev`. The header pill changes from **Demo** to your signed-in account /
**Sign in**, and data now comes from Supabase. `.env.local` is gitignored.

> Vite only reads env vars at dev-server start / build time — restart after changing them.

### 6. First live test

1. Open `/` while logged out — the 8 seed listings should appear with seller stars.
2. Go to `/login`, enter your email, send the code/link, verify.
3. First sign-in forces `/profile-setup`; fill full name, phone (`07...`), role, location.
4. As a **buyer**: open a listing, order ≤ available stock, continue to the mock M-Pesa
   screen, **Simulate Payment** → order becomes `confirmed`, stock decreases.
5. `/orders` → **Confirm Delivery** → status `delivered`; rate the seller 1–5 stars.
6. Back to `/` → that seller's rating average/count should update.
7. To test **Add Listing**, open `/profile-setup`, switch role to **Seller**, save, then
   `/add` → post a listing → it appears at the top of the market.

Seed seller profiles are demo data without auth logins; your real signed-in user starts
fresh and can become a seller from `/profile-setup`.

---

## What happens with RLS (and how errors surface)

All four tables have RLS enabled (`0001_init.sql` + tightened in `0002`):

- Listings/profiles/ratings are readable by everyone (`anon` + `authenticated`).
- A user can insert/update only their own profile; rating fields and `admin` role are
  protected by the `profiles_protect_fields` trigger.
- Only `seller` / `admin` profiles can insert listings, and only for themselves.
- Orders: only the buyer can insert (for themselves, with a **complete profile** and on
  someone else's active listing), and only the buyer can update their own order. Status
  transitions and immutable amounts are enforced by triggers; confirming a deposit
  decrements listing stock atomically.
- Ratings: insert only after a `delivered` order, and only between the order's buyer and
  the listing's seller.

The UI shows Supabase errors (including `42501` permission / RLS failures) in the data
layer and as a banner/card, e.g. `Permission check failed (Supabase RLS): ...`.

Common live-mode gotchas:

| Symptom | Fix |
| --- | --- |
| Order insert fails with RLS `42501` | Profile incomplete — set full name, `07...` phone and location on `/profile-setup`; also make sure you are not ordering your own listing. |
| Add Listing fails with RLS `42501` | Your profile role is `buyer` — switch to **Seller** on `/profile-setup`. |
| Sign-in email never arrives | Check spam, Supabase Auth logs, built-in email rate limits; configure custom SMTP. |
| Magic link redirects to localhost in production | Add the Vercel domain to Auth → URL Configuration (Site URL + Redirect URLs). |
| Invalid status change when paying/confirming | Run `0002_phase2_auth_orders.sql`; it defines the allowed transitions and triggers. |
| `Could not reach Supabase` | Check `.env.local` values and restart Vite; the project URL must be `https://<ref>.supabase.co`. |

---

## Deploy to Vercel (free tier)

1. Push this repo to GitHub (Phase 1 is already pushed; Phase 2 changes need committing).
2. In [vercel.com](https://vercel.com) → **Add New Project** → import the repo.
3. Framework preset: **Vite**. Build command `npm run build`, output directory `dist`.
4. **Settings → Environment Variables** (Production, and Preview if you want):
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
5. Deploy. `vercel.json` already rewrites all routes to `index.html` for React Router and
   sets no-cache on `/sw.js` plus the manifest content type.
6. After the first deploy, copy the `https://<project>.vercel.app` domain into Supabase
   **Authentication → URL Configuration** (Site URL + Redirect URLs), then redeploy if you
   change env vars (Vite inlines them at build time).

> `vercel.json` and the build work with or without env vars: if they are missing on
> Vercel, the deployed app still works in mock mode.

---

## Project structure

```
.
├── index.html
├── vite.config.js              # Vite + React + PWA manifest / service worker
├── tailwind.config.js          # Brand green #1B5E20, harvest accents
├── vercel.json                 # SPA rewrites + PWA headers
├── .env.example                # Supabase env template (copy to .env.local)
├── public/
│   ├── favicon.svg
│   └── icons/                  # PWA icons (192, 512, maskable, apple-touch)
├── supabase/
│   ├── migrations/
│   │   ├── 0001_init.sql       # profiles, listings, orders, ratings + RLS + triggers
│   │   └── 0002_phase2_auth_orders.sql  # full_name, Karatina, order guards, tighter RLS
│   └── seed.sql                # 6 demo sellers + buyer, 8 listings, delivered orders + ratings
└── src/
    ├── main.jsx                # AuthProvider + DataProvider + Router
    ├── App.jsx                 # Routes + RequireAuth wrappers
    ├── index.css               # Tailwind + shared component classes
    ├── components/
    │   ├── Layout.jsx          # Header/account, footer, mobile nav, profile gate
    │   ├── RequireAuth.jsx     # Protected-route gate (passes through in mock mode)
    │   ├── AsyncState.jsx      # LoadingCard / ErrorCard
    │   ├── ListingCard.jsx
    │   ├── PriceVsAverage.jsx
    │   ├── StarRating.jsx
    │   └── Icons.jsx
    ├── lib/
    │   ├── constants.js        # Grains, locations, status meta, sellerDisplayName
    │   ├── format.js           # KES formatting, phone validation (local 07...), dates
    │   ├── pricing.js          # Escrow math + 7-day average
    │   ├── mockData.js         # 8 seed listings + demo sellers (mock mode)
    │   ├── store.js            # Mock-mode engine (localStorage)
    │   ├── supabase.js         # Supabase client (created only when env vars are real)
    │   ├── auth.jsx            # AuthProvider: session, profile load/save, completion rules
    │   └── data.jsx            # DataProvider: live queries/actions + mock fallback
    └── pages/
        ├── Marketplace.jsx
        ├── ListingDetail.jsx
        ├── OrderFlow.jsx       # Mock M-Pesa STK screen + Phase 3 Daraja TODOs
        ├── MyOrders.jsx
        ├── AddListing.jsx
        ├── Login.jsx           # Email OTP / magic link
        └── ProfileSetup.jsx    # Forced profile completion + edit
```

### Data model (matches the SQL migrations)

- `profiles` — id, full_name, phone, role (`buyer` / `seller` / `admin`), shop_name,
  location, rating_avg, rating_count, created_at
- `listings` — id, seller_id, grain_type, quantity_kg, price_per_kg, location, status
  (`active` / `sold`), created_at
- `orders` — id, listing_id, buyer_id, quantity_kg, total_kes, deposit_kes (10%),
  commission_kes (3%), farmer_payout_kes (97%), status
  (`pending_deposit` / `confirmed` / `delivered` / `cancelled`), reference_code
  (`GL-XXXXXX`), created_at
- `ratings` — id, order_id, rater_id, rated_id, stars (1–5), created_at

Locations: `Nyeri`, `Karatina`, `Meru`, `Narok`, `Mwea`.

---

## 3-minute demo flow (Karatina shop owner)

Works with no setup in mock mode; in live mode sign in first as a buyer.

1. **Market** — show the 8 listings, filter **Maize → Narok**, point out the 7-day average
   badge and seller stars.
2. **Open a listing** — choose **100 kg**, show the live total, 10% deposit and farmer
   payout, tap **Order Now**.
3. **Confirm order** — phone is pre-filled, tap **Continue to M-Pesa**, then
   **Simulate Payment**. Show `GL-XXXXXX`.
4. **My Orders** — tap **Confirm Delivery**, show the payout breakdown (in live mode stock
   is decremented and the status saved in Supabase), then rate the farmer **5 stars**.
5. **Back to Market** — open a listing from that farmer: the rating count/average updated.
6. **Add Listing** — in mock mode type any name; in live mode switch profile to **Seller**
   first, then post grain in the 5-field WhatsApp format; it appears instantly.

Mock mode: `My Orders → Reset demo data` restores the 8 sample listings and clears demo
orders. That button is hidden in live mode (use SQL / Supabase dashboard for resets).

---

## Phase 3 TODOs

- [ ] **Daraja Sandbox STK Push (real integration)** — replace the mock confirmation in
      `src/pages/OrderFlow.jsx` (+ `simulateDeposit` in `src/lib/data.jsx`) with a
      Supabase Edge Function that calls Safaricom **Daraja Sandbox** STK Push
      (`/mpesa/stkpush/v1/processrequest`) using `orders.reference_code` and the buyer's
      `07...` phone, and handles the callback. Mark `orders.status = 'confirmed'` only after
      a verified callback, then run the existing stock-decrement trigger. Keep Daraja
      consumer key/secret, passkey and callback validation secrets in Edge Function
      secrets — never in Vite env vars.
- [ ] **Lock down order confirmation** — once the callback Edge Function exists, revoke
      direct client `UPDATE` on `orders.status` / move transitions into service-role RPCs
      so buyers can no longer self-confirm deposits.
- [ ] **Africa's Talking WhatsApp bot** — farmers send the 5-line listing format
      (`Name / Grain / Qty kg / Price per kg / Location`) to a WhatsApp number; webhook
      parses the message and inserts into `listings`. Requires paid Africa's Talking
      credits/WhatsApp channel.
- [ ] **Phone OTP / SMS notifications** — paid add-on; profile phone is already collected.
- [ ] **Delivery details & notifications** — pickup/delivery notes, SMS/WhatsApp updates.
- [ ] **Real photos for listings** — Supabase Storage upload + photo field.
- [ ] **Admin dashboard** — manage users, listings, disputes.
- [ ] **Tests + monitoring** — smoke/E2E tests for escrow math, RLS policies and the live
      order flow, plus error tracking.

---

## Important notes

- **No real money moves in Phase 2.** The M-Pesa screen is a simulation; the live DB
  marks orders `confirmed` via the buyer's "Simulate Payment" action, guarded by RLS +
  triggers. Real payments are Phase 3.
- **Never commit `.env.local`** or expose the Supabase `service_role` key in the frontend.
- Seed profiles and historical orders/ratings are demo data for the marketplace demo.
- Built for low-end phones: system fonts, small bundle, large buttons, PWA offline shell.
