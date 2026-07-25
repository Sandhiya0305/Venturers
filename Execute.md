# Execute — Setup & Run Guide

Complete walkthrough to get Tableside running locally.

---

## Prerequisites

| Tool | Version | Check |
|------|---------|-------|
| Node.js | ≥ 18 | `node -v` |
| npm | ≥ 9 | `npm -v` |
| Supabase account | Free tier works | [supabase.com](https://supabase.com) |

---

## 1. Clone & Install

```bash
git clone <your-repo-url> tableside
cd tableside
npm install
```

---

## 2. Create Supabase Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New Project**
2. Set a project name (e.g. `tableside`), set a database password
3. Pick a region close to you
4. Wait for the project to initialize (~1 minute)
5. Copy two values from **Settings → API**:
   - **Project URL** — looks like `https://xxxx.supabase.co`
   - **Anon public key** — starts with `eyJ...`

---

## 3. Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and paste your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 4. Database Setup

### 4a. Run the schema migration

Go to your Supabase dashboard → **SQL Editor** (left sidebar).

1. Click **New Query**
2. Open `supabase/migrations/001_initial_schema.sql` from this repo
3. Copy the entire contents into the SQL Editor
4. Click **Run** (or press Ctrl+Enter)
5. You should see `Success. No rows returned` — this means all 12 tables, indexes, and RLS policies were created

### 4b. Seed the database

1. Click **New Query** again
2. Open `supabase/seed.sql` from this repo
3. Copy the entire contents into the SQL Editor
4. Click **Run**
5. This creates 10 restaurant tables and 21 menu items across 4 categories

### 4c. Verify

Run this quick check in SQL Editor:

```sql
SELECT 'tables' as tbl, count(*) FROM tables
UNION ALL
SELECT 'menu_items', count(*) FROM menu_items;
```

You should see:

| tbl | count |
|-----|-------|
| tables | 10 |
| menu_items | 21 |

---

## 5. Create Admin Account

The admin account cannot self-register (by design). You create it directly in Supabase.

### Step 1: Create the auth user

Go to **Authentication → Users** in Supabase dashboard → **Add user**.

- **Email**: `admin@tableside.app` (or any email you want)
- **Password**: choose a strong password
- **Auto Confirm User**: toggle ON (skips email verification in dev)

Click **Create User**. Copy the user's UUID from the users list.

### Step 2: Set role metadata

Go back to **SQL Editor** and run (replace `USER_UUID` with the actual UUID):

```sql
UPDATE auth.users
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin", "name": "Admin"}'::jsonb
WHERE id = 'USER_UUID';
```

### Step 3: Create the profile record

```sql
INSERT INTO users (id, email, name, role)
VALUES ('USER_UUID', 'admin@tableside.app', 'Admin', 'admin');
```

### Step 4: Verify login works

Once the dev server is running (next step), go to `http://localhost:3000/login`, select **Management**, and sign in with the credentials you just created.

---

## 6. Run the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You should see the login page with three role tabs.

---

## 7. Test Each Role

### Admin

1. Go to `/login` → select **Management** tab
2. Sign in with the admin credentials
3. You land on the **Admin Dashboard** with KPI cards
4. Test the sidebar: Menu, Staff, Charts, AI Insights, QR Codes
5. **Menu page**: add items, toggle availability, delete items
6. **Staff page**: invite a staff member (note the invite token generated)
7. **QR Codes page**: see generated QR codes for all 10 tables, download them

### Reception

Create a reception staff account first:

```sql
-- In Supabase Auth → Add user
-- Email: reception@tableside.app, Password: <your password>, Auto Confirm: ON

-- Then in SQL Editor:
INSERT INTO users (id, email, name, role, department)
VALUES ('RECEPTION_USER_UUID', 'reception@tableside.app', 'Reception Desk', 'reception', 'reception');
```

1. Login as reception → lands on **Floor Plan**
2. See all 10 tables with booking + housekeeping status
3. Click table cards to cycle through `available → occupied → reserved`
4. Toggle housekeeping: `clean ↔ needs_cleaning`

### Serving Staff (Floor)

```sql
-- Create auth user in Supabase
INSERT INTO users (id, email, name, role, department)
VALUES ('STAFF_USER_UUID', 'waiter@tableside.app', 'Alex', 'staff', 'floor');
```

1. Login → lands on **My Tables**
2. Shows only tables with `booking_status = occupied` and active sessions
3. Displays live orders per table with status badges
4. Click **Mark Served** on ready orders

### Kitchen

```sql
-- Create auth user in Supabase, then:
INSERT INTO users (id, email, name, role, department, is_shared)
VALUES ('KITCHEN_USER_UUID', 'kitchen@tableside.app', 'Kitchen Station', 'kitchen', 'kitchen', true);
```

1. Login → lands on **Kitchen Kanban** (single screen, no sidebar nav)
2. Three columns: Pending Acceptance → In Progress → Ready to Serve
3. Click **Accept Order** on placed orders
4. Click **Mark Ready** when food is done

### Customer (QR Flow)

No account needed. Test with a direct URL using one of the QR tokens from the database:

```sql
-- Get a QR token:
SELECT qr_token, table_number FROM tables LIMIT 1;
```

Then open in browser: `http://localhost:3000/t/<qr_token>`

1. **Entry page**: enter name + party size → session opens
2. **Menu page**: browse items by category, add to cart, place order
3. **Track Order page**: see order status with progress bar, updates in real-time
4. **Bill & Split page**: view itemized bill, split evenly (slider) or by dish
5. **Review page**: star ratings for food + staff, optional suggestions

---

## 8. Full End-to-End Flow

To test the complete restaurant workflow:

1. **Admin** logs in, adds menu items, generates QR codes
2. **Customer** scans QR → enters name + party size → session opens
3. **Customer** browses menu → adds items to cart → places order
4. **Kitchen** sees the order appear in Pending Acceptance → clicks Accept
5. **Kitchen** prepares food → clicks Mark Ready
6. **Staff** sees order ready on their table card → picks up → clicks Mark Served
7. **Customer** tracks order through each stage on their phone
8. **Customer** opens Bill tab → reviews total → splits bill → marks as paid
9. Table flips to `available` + `needs_cleaning`
10. **Reception** sees table status update on Floor Plan
11. **Customer** leaves a review → Admin sees it in Today's Reviews

---

## 9. Build for Production

```bash
npm run build
npm start
```

The app will run on port 3000 by default.

---

## 10. Deploy to Vercel

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
# NEXT_PUBLIC_APP_URL (your Vercel URL)
```

Or connect your GitHub repo to Vercel for automatic deployments:
1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your repository
3. Vercel auto-detects Next.js — no config needed
4. Add the three environment variables in **Settings → Environment Variables**
5. Deploy

---

## 11. Supabase CLI (Optional)

If you prefer managing the database via CLI instead of the dashboard:

```bash
# Install Supabase CLI
npm i -g supabase

# Link to your project (find your project ref in Settings → General)
supabase link --project-ref YOUR_PROJECT_REF

# Push schema
supabase db push

# Seed data
supabase db seed
```

---

## 12. Troubleshooting

| Problem | Fix |
|---------|-----|
| `Invalid login credentials` | Check email/password in Supabase → Authentication → Users |
| `JWT role not found` | Run the `UPDATE auth.users SET raw_user_meta_data...` SQL from step 5 |
| Tables show "Loading..." forever | Check `.env.local` has correct Supabase URL and anon key |
| Customer QR page says "Invalid QR code" | Run `seed.sql` — tables need `qr_token` values |
| RLS policy error in console | Re-run `001_initial_schema.sql` — policies may not have been applied |
| `npm install` hangs | Try `npm install --prefer-offline` or check network connectivity |

---

## File Reference

```
supabase/
├── migrations/001_initial_schema.sql   ← Run in SQL Editor first
├── seed.sql                            ← Run in SQL Editor second
└── config.toml                         ← For Supabase CLI users

.env.local                              ← Your Supabase credentials (not committed)
.env.example                            ← Template to copy from
```
