# GrainLink KE — Buyer Marketplace PWA (Phase 1 MVP)

GrainLink KE connects grain shop owners in **Nyeri / Karatina** directly with farmers in
**Meru, Narok, Mwea and Nyeri** — no middlemen, clear prices, and a simple 10% deposit
via M-Pesa.

This repo is the **Phase 1 MVP**: a mobile-first React PWA that runs entirely on **mock
data** for KES 0. No real money moves, no API keys needed, no paid services.

> **Demo mode:** All data (listings, orders, ratings) is stored in the browser's
> `localStorage`. M-Pesa is a mock STK Push screen. Supabase schema and client are set up
> and ready for Phase 2 wiring.

---

## What is in Phase 1

- **Marketplace** — 8 sample listings (Maize from Narok, Beans + Green Grams from Meru,
  Pishori Rice from Mwea). Filter by grain + region, search, seller star ratings, and
  **price vs 7-day average** (calculated live from active listings).
- **Listing detail** — full info, quantity selector with quick presets, live deposit +
  escrow preview, seller rating.
- **Order flow** — creates an order with the exact escrow math, shows a **mock M-Pesa STK
  Push screen** (phone input + **Simulate Payment**). No Daraja call yet.
- **My Orders** — order statuses, payout breakdown, **Confirm Delivery**, and **1–5 star
  seller rating** after delivery (new ratings appear on all of that seller's listings).
- **Add Listing (seller simulation)** — Name / Grain / Qty kg / Price per kg / Location,
  matching the WhatsApp bot format from the business plan. New listings appear in the
  market immediately.
- **PWA** — installable on Android/iOS, works offline after first load, mobile-first UI,
  large tap targets, green `#1B5E20` branding, KES formatting with commas.
- **Supabase migration** — `supabase/migrations/0001_init.sql` with all 4 tables, RLS,
  rating trigger, reference code generator.

### Escrow math

```
total      = quantity_kg × price_per_kg
deposit    = 10% of total   (paid now via M-Pesa)
commission = 3% of total    (GrainLink fee)
payout     = total − commission = 97% of total  (released to farmer after delivery)
```

Example: **KES 55,000** order → **KES 5,500** deposit → **KES 1,650** commission →
**KES 53,350** farmer payout.

Implementation: `src/lib/pricing.js`.

---

## Quick start (local)

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). On a phone on the same Wi-Fi,
Vite prints a Network URL you can open too.

**No `.env` file is needed for Phase 1.** If you do not set Supabase env vars, the app
automatically runs in mock mode.

Other scripts:

```bash
npm run build    # production build -> dist/
npm run preview  # preview the production build (PWA service worker works here)
```

---

## 3-minute demo flow (Karatina shop owner)

1. **Market** — show 8 listings, filter **Maize → Narok**, point out the 7-day average
   badge and seller stars.
2. **Open a listing** — choose **100 kg** of Maize, show the live total, 10% deposit and
   farmer payout, tap **Order Now**.
3. **Confirm order** — phone number is pre-filled, tap **Continue to M-Pesa**, then
   **Simulate Payment**. Show the order reference `GL-XXXXXX`.
4. **My Orders** — tap **Confirm Delivery**, show the payout breakdown, then rate the
   farmer **5 stars**.
5. **Back to Market** — open a listing from the same farmer: the rating is updated.
6. **Add Listing** — post grain in the 5-field WhatsApp format; it appears instantly in
   the market.

`My Orders → Reset demo data` restores the 8 sample listings and clears demo orders.

---

## Supabase env vars (Phase 2 prep)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/migrations/0001_init.sql` in **Supabase Dashboard → SQL Editor** (or use
   the Supabase CLI: `supabase link` then `supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in the values from
   **Project Settings → API**:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

The client is ready in `src/lib/supabase.js`. It only creates a client when real values
are present. Phase 1 pages still use the mock data layer in `src/lib/store.js`; Phase 2
swaps those actions for Supabase queries + Auth.

> Never put the Supabase **service_role** key in the frontend. Only use the public anon
> key.

---

## Deploy to Vercel (free tier)

1. Push this repo to GitHub.
2. In [vercel.com](https://vercel.com) → **Add New Project** → import the repo.
3. Framework preset: **Vite**. Build command `npm run build`, output directory `dist`.
4. (Phase 2) Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under
   **Settings → Environment Variables**.
5. Deploy. `vercel.json` already rewrites all routes to `index.html` for React Router.

---

## Project structure

```
.
├── index.html
├── vite.config.js              # Vite + React + PWA manifest / service worker
├── tailwind.config.js          # Brand green #1B5E20, harvest accents
├── vercel.json                 # SPA rewrites
├── public/
│   ├── favicon.svg
│   └── icons/                  # PWA icons (192, 512, maskable, apple-touch)
├── supabase/
│   └── migrations/
│       └── 0001_init.sql       # profiles, listings, orders, ratings + RLS + triggers
└── src/
    ├── main.jsx
    ├── App.jsx                 # Routes
    ├── index.css               # Tailwind + shared component classes
    ├── components/
    │   ├── Layout.jsx          # Header, footer, mobile bottom nav
    │   ├── ListingCard.jsx
    │   ├── PriceVsAverage.jsx
    │   ├── StarRating.jsx
    │   └── Icons.jsx
    ├── lib/
    │   ├── constants.js        # Grain types, locations, order status meta
    │   ├── format.js           # KES formatting, phone validation, dates
    │   ├── pricing.js          # Escrow math + 7-day average
    │   ├── mockData.js         # 8 seed listings + demo sellers
    │   ├── store.js            # Mock-mode actions (localStorage) — swap in Phase 2
    │   └── supabase.js         # Supabase client (enabled when env vars are set)
    └── pages/
        ├── Marketplace.jsx
        ├── ListingDetail.jsx
        ├── OrderFlow.jsx
        ├── MyOrders.jsx
        └── AddListing.jsx
```

### Data model (matches the SQL migration)

- `profiles` — id, phone, role (`buyer` / `seller` / `admin`), shop_name, location,
  rating_avg, rating_count
- `listings` — id, seller_id, grain_type, quantity_kg, price_per_kg, location, status
  (`active` / `sold`), created_at
- `orders` — id, listing_id, buyer_id, quantity_kg, total_kes, deposit_kes (10%),
  commission_kes (3%), farmer_payout_kes (97%), status
  (`pending_deposit` / `confirmed` / `delivered` / `cancelled`), reference_code
  (`GL-XXXXXX`), created_at
- `ratings` — id, order_id, rater_id, rated_id, stars (1–5), created_at

---

## Phase 2 TODOs

- [ ] **Supabase Auth + real database wiring** — phone/OTP or email login, replace mock
      actions in `src/lib/store.js` with Supabase queries, keep RLS enabled.
- [ ] **Africa's Talking WhatsApp bot** — farmers send the 5-line listing format
      (`Name / Grain / Qty kg / Price per kg / Location`) to a WhatsApp number; webhook
      parses the message and inserts into `listings`. Requires paid Africa's Talking
      credits/WhatsApp channel (not in Phase 1).
- [ ] **Daraja STK Push (real integration)** — replace the mock screen in
      `src/pages/OrderFlow.jsx` with a Supabase Edge Function that calls Safaricom
      **Daraja Sandbox** STK Push (`/mpesa/stkpush/v1/processrequest`) and handles the
      callback. Mark `orders.status = 'confirmed'` only after a verified callback, and
      decrement listing stock atomically. Never expose Daraja consumer key/secret or
      passkey in the frontend.
- [ ] **Secure order transitions** — move status changes (`confirmed`, `delivered`,
      stock decrement) into RPC/Edge Functions so RLS policies can be tightened.
- [ ] **Delivery details & notifications** — pickup/delivery notes, SMS/WhatsApp updates.
- [ ] **Admin dashboard** — manage users, listings, disputes.
- [ ] **Real photos for listings** — Supabase Storage upload (the Add Listing form will
      also need a photo field).
- [ ] **Tests + monitoring** — smoke tests for escrow math and order flow, error tracking.

---

## Important notes

- This MVP uses **mock data only** — no real money, no real API keys, no paid services.
- The Daraja STK Push screen is a simulation. Do not use it for real payments.
- Reference codes (`GL-XXXXXX`) and the mock database are local to the browser.
- Built for low-end phones: system fonts, small bundle, large buttons, works offline
  after the PWA is installed.
