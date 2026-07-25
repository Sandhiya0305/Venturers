# Tableside — Plan
**VibeAthon 6.0 — Smart Restaurant Management System**

---

## PART 1 

### 1: One canonical order status (replaces 3 conflicting vocabularies)

Single enum, stored once, on the `orders` table:

```
placed → accepted → preparing → ready → served → closed
```

Each role's screen filters/relabels this same field — it never invents its own status list:

| Stage | Customer sees | Kitchen sees | Staff sees |
|---|---|---|---|
| `placed` | "Order Received" | **Pending Acceptance** | "Received" |
| `accepted` | "Preparing" | **In Progress** | "In Progress" |
| `preparing` | "Preparing" | **In Progress** | "In Progress" |
| `ready` | "Almost there" | **Ready to Serve** | "Ready for Pickup" |
| `served` | "Served" | **Dispatched** | "Served" |
| `closed` | (session ends) | — | "Order Collected" |


### 2: Split "table status" into two independent fields

You were describing two different real-world things with one word. Separate them:

```
tables.booking_status  → available | occupied | reserved
tables.housekeeping    → clean | needs_cleaning
```

A table can be `occupied` + `clean`, or `available` + `needs_cleaning` (just vacated, not reset yet) — that combination was impossible to express in your original single-field version, and it's the exact state a table is in for a few minutes after every party leaves.

### 3: Move party-size/name capture to the start of the session, not the end

New flow: **Customer scans QR → prompted for name + party size (two-field prompt, not a registration form) → session opens → this session record is what Staff, Kitchen, and the Review form all read from.** The review form no longer *asks* for name/phone/party size — it *pre-fills* them from the session and only collects what's genuinely new: ratings and suggestions. This also fills gap #5 from before (reviews had nowhere to attach) — reviews now attach to a `session_id`, so Admin can display them.

Note: Reception's role shifts from being the entry gate to monitoring/management of active sessions. For phone/walk-in bookings, Reception still opens sessions directly via the Reservations screen — the QR prompt and Reception are two parallel entry points to the same `sessions` table.

### 4 (scope decision, not a schema change): AI features run on order velocity, not real stock levels

Be explicit in your README: **"Demand prediction, restock lists, and surge pricing are computed from order-history velocity and prep-time data, not live ingredient stock (out of scope for a 3-day build)."** This is a truthful, judge-friendly framing that matches the PS's own permission to use "historical trend simulation" — and it removes the need to build a real inventory-tracking system you don't have time for.

### 5: Reviews get an Admin home
Add "Today's Reviews" to the Admin Overview — average food★/staff★ across today's sessions, plus a scrollable list of suggestions. Already wired into the prototype's Admin tab.

### 6: Billing aggregates the whole session, not the last order
`bills` table keys off `session_id`, not `order_id` — pulls every order placed by that table since check-in. Split-bill (even or by-dish) operates over that full combined item list.

### 7: Chatbot gets a defined home and scope
Floating widget, bottom-right, on the Customer Menu screen. Scope: **menu Q&A only** (dietary filters, prep-time questions, recommendations) — explicitly *not* order modification via chat, which is unrealistic for 3 days and would need its own confirmation/safety flow.

### 8: Session close logic
Table returns to `available` automatically when the bill is marked paid; `housekeeping` flips to `needs_cleaning` at the same moment, and Reception/Staff clears it to `clean` manually once reset. One rule, no ambiguity.

### 9: Stockout handling (minor, but worth one sentence)
If Kitchen marks an item unavailable mid-shift, `menu_items.is_available` flips to false — Staff gets a toast notification for any *pending* order containing that item, and the item disappears from the live customer menu immediately (this already works in the prototype's admin toggle; just needs a notification hook added).

---

## PART 2 — Corrected End-to-End Data Flow

```
Customer scans QR ──→ prompted for name + party size ──→ session opens
                                                               ↓
Reception monitors     →  Kitchen              →  Staff                →  Admin
active sessions           accept order            pickup + serve          sees it all,
                           → prepare               → mark served            live, via the
                           → mark ready                                      same status
       ↓                                                                       field
    Customer orders (any number of times within the session) ─────────────────┘
       ↓
    Customer bills the full session (single or split) → pays → session closes
       ↓
    Review (pre-filled name/party size) → attached to session_id → visible on Admin
```

Every arrow in this diagram is now backed by one shared field (`status`, `session_id`, `booking_status`) instead of three parallel, disconnected ones.

Two parallel session entry points: **QR scan** (primary, customer-initiated) and **Reception** (walk-in/phone bookings). Both write to the same `sessions` table with the same fields.

---

## PART 3 — Platinum Feature Map

The ranking system requires User Stories 1–5 for Platinum. Below, every feature in your plan is placed against the specific story it satisfies, with a one-line reason it belongs (not just that it's included).

### Bronze — User Story 1: Modern, intuitive interface for both customer and management
| Feature | Justification |
|---|---|
| Clean menu grid with availability/prep-time tags | Directly answers the PS's #1 listed pain point: *"customers waiting to know whether dishes are available."* Not a nice-to-have — it's the literal first bullet of the Challenge Overview. |
| Role-specific dashboards (not one generic UI reused) | The PS explicitly separates customer vs. management interfaces as its own user story — a single shared screen would under-deliver on Story 1 even if functional. |

### Silver — User Stories 2 & 3: Auth + digitized workflows
| Feature | Justification |
|---|---|
| Email/password + OTP, Google OAuth, role-based access | Explicitly named as required auth methods in User Story 2 — not optional. |
| Digital menu, live availability, order management, billing, customer notifications | These are the PS's own example list for Story 3. Each one also independently answers a named Challenge Overview problem: live availability → "customers waiting to know," order management → "manual order... management," notifications → "delayed communication between customers, staff, and kitchen." |
| Smart reservations (table allocation with time + party size) | Named example in Story 3, and — per 3 above — this is now also load-bearing infrastructure: it's where party size/name get captured for every downstream role to use. |

### Gold — User Story 4: Management dashboard (orders, tables, inventory, staff, customers, sales, analytics)
| Feature | Justification |
|---|---|
| 4 KPI panels (revenue, occupancy/turnaround, kitchen completion time, wastage risk) | Directly named in your plan and maps 1:1 onto Story 4's "sales" and "analytics" categories — these are the numbers a real hotel admin checks every day. |
| Menu management (prices, availability, preference tags) | Story 4's "orders" and general management category — also the control surface for 9's stockout handling. |
| Staff list + attendance | Story 4's "staff" category, named explicitly. |
| Revenue trend, peak-hours heatmap, top-5 dishes | Story 4's "analytics," and directly answers the Challenge Overview's *"lack of operational insights and business analytics."* |
| Today's Reviews panel | Story 4's "customers" category — andes the dead-end from Part 1, 5. |

### Platinum — User Story 5: Intelligent features improving decision-making and customer experience
| Feature | Justification |
|---|---|
| AI chatbot (menu Q&A, scoped per 7) | Named explicitly in Story 5 as "AI-powered assistance," and it's your own plan's headline feature — this just gives it an actual home instead of leaving it undefined. |
| AI Demand & Inventory Prediction (restock list) | Named explicitly in Story 5 ("demand forecasting," "inventory prediction"), and the PS explicitly sanctions "historical trend simulation" as the acceptable method — meaning a full ML pipeline isn't expected, which makes this achievable in 3 days. |
| AI Surge Pricing & Waste Reduction Engine | Not in the PS's example list verbatim, but it's real "operational insights" (Story 5) applied to a Challenge Overview problem the PS never explicitly names but clearly implies — food waste is an operational inefficiency. This is the kind of "innovative capability beyond the listed examples" the PS explicitly invites in Platinum's closing line. |
| AI Food Wastage Risk Score | Same justification as above — it's the diagnostic that the Surge Pricing Engine acts on, so the two features are a matched pair, not two separate asks. |

### Bonus — additional innovative features
| Feature | Justification |
|---|---|
| Smart Split-Bill Calculator (evenly / by-dish, with slider and dish selection) | Solves a real, common dining friction point that the PS's Challenge Overview doesn't name but that "improves the overall dining experience" — the PS's own stated Objective. Splitting a bill is normally manual/social friction; this digitizes it, matching the Objective's spirit even outside the literal user stories. |
| Eco-Impact Score badge | Genuinely novel differentiator — very unlikely another team builds this — and it's low-cost to implement (a static-ish calculation) for high visual/pitch impact. Directly serves the "Innovation" judging criterion. |
| Dynamic Table QR Code Generator | Named explicitly in your plan; it's also the literal on-ramp for the entire customer flow (QR → session), so it's not decorative — Reception can't function without it once you've gone paperless-menu. |

---

## PART 4 — Schema 

```
sessions          (id, table_id, guest_name, phone, party_size, status[active|closed], started_at, closed_at)
users             (id, email, name, role[reception|staff|kitchen|admin], department, invite_token, is_shared, invited_by)
tables            (id, table_number, capacity, booking_status[available|occupied|reserved], housekeeping[clean|needs_cleaning], qr_code_url, qr_token)
reservations      (id, table_id, guest_name, phone, party_size, start_time, status)
menu_items        (id, name, description, price, category, is_available, prep_time_minutes, image_url)
orders            (id, session_id, status[placed|accepted|preparing|ready|served|closed], created_at)
order_items       (id, order_id, menu_item_id, quantity, notes)
bills             (id, session_id, split_mode[even|by_dish], total, breakdown JSON, eco_score, payment_status)
reviews           (id, session_id, food_rating, staff_rating, food_suggestion, staff_suggestion)
staff_attendance  (id, staff_id, date, check_in, check_out)
kpi_snapshots     (id, date, revenue, occupancy_rate, avg_turnaround, avg_kitchen_time)
ai_predictions    (id, date, predicted_high_demand_items JSON, restock_list JSON, wastage_risk_score, surge_pricing_suggestions JSON)
```

### Schema notes — Access control fields

**`users`** — `role` drops `customer`. Customers are session-scoped, not account holders (see Part 6). Three new columns:
- `invite_token` — set when Admin creates a staff invite; cleared to NULL once the staff member accepts. Prevents open self-registration.
- `is_shared` — TRUE for the single Kitchen Station account; FALSE for individual staff. Determines whether shift-switching UI is shown.
- `invited_by` — FK to `users(id)`, the Admin who created the invite. Audit trail.

**`tables`** — `qr_token` is a UUID generated per table (not sequential, not the table number). This is the slug in `tableside.app/t/{qr_token}` — the only thing standing between "this is table 7's order" and "this is anyone's order" in the zero-auth customer flow.

**`sessions`** — no new column needed. On QR scan, the backend looks up `tables.qr_token`, finds the table, checks for an active session on that `table_id`, and either joins it or creates a new one. The session's `table_id` already links back to the table.

**`reservations`** — still exists for walk-in/phone bookings that Reception manages, but the primary customer entry point is now QR, not reservation.

---

## PART 5 — Updated 3-Day Build Plan

**Day 1**
- Schema (above) in Supabase, RLS policies
- Auth setup: seed Admin account (one-time, no public registration), Supabase auth (email/OTP + Google OAuth), role-based middleware (Admin, Staff, Kitchen only — customers have no accounts)
- QR token generation on `tables` (UUID per table, seeded with schema)
- Customer: scan QR → name+party-size prompt → session opens → menu (availability/prep tags), cart, place order → writes to session's order list
- Staff: invite-gated registration flow (Admin → Staff → invite email → password set)
- Deploy skeleton immediately

**Day 2**
- Unified status flow live across Kitchen (kanban), Staff (status buttons), Customer (tracker) — all reading/writing the same `orders.status` enum
- Table `booking_status` + `housekeeping` toggles for Reception/Staff
- Reception: floor plan + reservations (monitors active sessions, manages walk-in/phone bookings)
- Billing: aggregate all orders under `session_id`, single + split-bill (even/by-dish)
- Review form pre-filled from session, writes to `reviews`, session closes on payment
- Admin: KPIs, menu mgmt, staff/attendance, Today's Reviews panel, QR code download (now the customer entry point)

**Day 3**
- AI: chatbot widget (menu Q&A, scoped), demand prediction + restock list, wastage risk score, surge pricing panel — all labeled as "trend simulation" in-app and in README
- Eco-Impact badge, charts (revenue trend, heatmap, top 5)
- Stockout notification hook 
- README, public repo, submission PPT → PDF, full end-to-end run-through of the corrected flow

---

## PART 6 — Navigation & Access Control

Ties to Silver User Story 2 ("Implement secure authentication... Support appropriate role-based access where required"). Defines how each role enters the system and what they see once inside.

### 6.1: Entry point — Root URL

The root domain (`tableside.app` or Vercel URL) shows a single login screen with a role selector:

**[ Management ] [ Staff ] [ Kitchen ]**

No "Customer" tab, no public sign-up button. Customers enter exclusively via QR codes at physical tables.

### 6.2: Admin — Login only, no registration

- **Provisioning:** single admin account seeded at deployment (one-time setup script or wizard that locks after first use). No public "create admin account" form — that's a privilege-escalation hole.
- **Login:** Email + Password with OTP, or Google OAuth.
- **Landing page:** full Admin Dashboard — Overview (KPIs), Menu, Staff, Charts, AI Insights, QR Codes. Admin is the only role that sees all six sections (Story 4: management dashboard spanning orders/tables/inventory/staff/customers/sales/analytics).

### 6.3: Staff (Reception + Serving) — Invite-gated individual registration

The one role where "registration" genuinely means something: multiple staff, individual accountability.

**Registration flow:**
1. Admin adds staff from **Admin → Staff**: name, email, department (`reception` or `floor`).
2. System sends invite email with one-time token.
3. Staff member opens link, sets password, verifies via OTP (or Google OAuth to complete invite).
4. From that point on, they log in independently.

**Landing page — department-based:**
- `department = reception` → **Reception**: Floor Plan (table grid, click-to-cycle booking + housekeeping status), Reservations. Does not see Kitchen kanban, Admin KPIs, or Menu management.
- `department = floor` → **My Tables**: assigned tables, live orders per table, status buttons, pickup notifications. Does not see Admin analytics or Reception screens.

Enforced both in navigation (no link to other screens) and at route level (floor staff hitting `/reception` get redirected to `/staff/floor`).

### 6.4: Kitchen team — One shared login

The kitchen is one shared station (tablet mounted by the pass), not individual workers checking in from personal devices.

- **Provisioning:** created once by Admin from **Admin → Staff** as a "Kitchen Station" account (`is_shared = true`). No self-registration.
- **Login:** Email/Password + OTP or Google OAuth (Story 2 requires this uniformly — no exception for shared accounts).
- **Landing page:** Kitchen Kanban only (Pending Acceptance → In Progress → Ready → Dispatched). No sub-navigation, no other screens.

### 6.5: Customer — No login, no registration, QR-only access

The one role carved out from Story 2's auth requirement. None of the PS's customer workflows (digital menu, live availability, order management, billing, notifications) require a persistent account. A diner uses the app for the length of one meal.

**QR generation (Admin side):**
- Each table has a unique QR encoding `tableside.app/t/{qr_token}` — UUID-based, not sequential (`t/8` from `t/7` is not guessable).

**Customer scan flow:**
1. Link resolves to `/t/{qr_token}`.
2. Backend checks: active session for this table? If yes, customer joins it (covers multiple people scanning, or refreshing). If no, shows the lightweight name + party-size prompt (two fields, not a registration form) which creates the session.
3. Customer lands on: **Menu → Track Order → Bill & Split → Review** — nothing else. No admin links, no staff links.

**Session lifecycle (per Part 1, 8):**
- QR-derived session stays live for the whole visit. Customer can order multiple times; everything aggregates into one bill.
- Session closes on payment. Table flips to `available` + `needs_cleaning`.
- New QR scan after closure opens a fresh session (old one archived, not reusable).

### 6.6: Summary

| Role | Registration | Login | Landing page | Visible screens |
|---|---|---|---|---|
| Hotel Admin | Provisioned once, no public sign-up | Email+OTP or Google OAuth | Admin Dashboard | Overview, Menu, Staff, Charts, AI, QR — all |
| Reception | Invite-gated, individual | Email+OTP or Google OAuth | Reception | Floor Plan, Reservations only |
| Serving staff | Invite-gated, individual | Email+OTP or Google OAuth | My Tables | Assigned tables/orders only |
| Kitchen team | Provisioned once (shared) | Email+OTP or Google OAuth | Kitchen Kanban | Kanban only |
| Customer | None | None | `/t/{qr_token}` via QR | Menu, Track, Bill, Review only |

### 6.7: PS alignment

- Story 2 requires Email/Password+OTP and Google OAuth for the roles that need accounts — Admin, Staff, Kitchen all get exactly that, uniformly.
- Story 2 says RBAC "where required" — customers are the one role that legitimately doesn't need an account. No unnecessary login bolted onto a workflow the PS never asks to be authenticated.
- Dynamic Table QR Code Generator (Part 3, Bonus) is now the customer's only entry point — not a standalone admin tool with no consumer of its output.