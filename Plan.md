# Tableside — Corrected Plan for Platinum + Bonus
**VibeAthon 6.0 — Smart Restaurant Management System**

This supersedes the original plan's structure only where the logical flaws required it. Every feature you originally listed is kept — nothing was cut, only reconciled into one consistent data flow, and mapped explicitly to why it earns Platinum + Bonus.

---

## PART 1 — The Fixes

### Fix 1: One canonical order status (replaces 3 conflicting vocabularies)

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

This is the single most important fix — it's a one-line schema decision (`status ENUM`) that prevents three teams (or three of your Day 2 components) from building incompatible logic against the same order.

### Fix 2: Split "table status" into two independent fields

You were describing two different real-world things with one word. Separate them:

```
tables.booking_status  → available | occupied | reserved
tables.housekeeping    → clean | needs_cleaning
```

A table can be `occupied` + `clean`, or `available` + `needs_cleaning` (just vacated, not reset yet) — that combination was impossible to express in your original single-field version, and it's the exact state a table is in for a few minutes after every party leaves.

### Fix 3: Move party-size/name capture to the start of the session, not the end

New flow: **Reception allocates the table → captures name + party size at that moment → this session record is what Staff, Kitchen, and the Review form all read from.** The review form no longer *asks* for name/phone/party size — it *pre-fills* them from the session and only collects what's genuinely new: ratings and suggestions. This also fixes gap #5 from before (reviews had nowhere to attach) — reviews now attach to a `session_id`, so Admin can display them.

### Fix 4 (scope decision, not a schema change): AI features run on order velocity, not real stock levels

Be explicit in your README: **"Demand prediction, restock lists, and surge pricing are computed from order-history velocity and prep-time data, not live ingredient stock (out of scope for a 3-day build)."** This is a truthful, judge-friendly framing that matches the PS's own permission to use "historical trend simulation" — and it removes the need to build a real inventory-tracking system you don't have time for.

### Fix 5: Reviews get an Admin home
Add "Today's Reviews" to the Admin Overview — average food★/staff★ across today's sessions, plus a scrollable list of suggestions. Already wired into the prototype's Admin tab.

### Fix 6: Billing aggregates the whole session, not the last order
`bills` table keys off `session_id`, not `order_id` — pulls every order placed by that table since check-in. Split-bill (even or by-dish) operates over that full combined item list.

### Fix 7: Chatbot gets a defined home and scope
Floating widget, bottom-right, on the Customer Menu screen. Scope: **menu Q&A only** (dietary filters, prep-time questions, recommendations) — explicitly *not* order modification via chat, which is unrealistic for 3 days and would need its own confirmation/safety flow.

### Fix 8: Session close logic
Table returns to `available` automatically when the bill is marked paid; `housekeeping` flips to `needs_cleaning` at the same moment, and Reception/Staff clears it to `clean` manually once reset. One rule, no ambiguity.

### Fix 9: Stockout handling (minor, but worth one sentence)
If Kitchen marks an item unavailable mid-shift, `menu_items.is_available` flips to false — Staff gets a toast notification for any *pending* order containing that item, and the item disappears from the live customer menu immediately (this already works in the prototype's admin toggle; just needs a notification hook added).

---

## PART 2 — Corrected End-to-End Data Flow

```
Reception          →  Kitchen              →  Staff                →  Admin
allocate table         accept order            pickup + serve          sees it all,
+ party size            → prepare               → mark served            live, via the
→ session opens        → mark ready                                      same status
                                                                            field
      ↓                                                                       ↑
   Customer orders (any number of times within the session) ─────────────────┘
      ↓
   Customer bills the full session (single or split) → pays → session closes
      ↓
   Review (pre-filled name/party size) → attached to session_id → visible on Admin
```

Every arrow in this diagram is now backed by one shared field (`status`, `session_id`, `booking_status`) instead of three parallel, disconnected ones.

---

## PART 3 — Platinum + Bonus Feature Map, With Justification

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
| Smart reservations (table allocation with time + party size) | Named example in Story 3, and — per Fix 3 above — this is now also load-bearing infrastructure: it's where party size/name get captured for every downstream role to use. |

### Gold — User Story 4: Management dashboard (orders, tables, inventory, staff, customers, sales, analytics)
| Feature | Justification |
|---|---|
| 4 KPI panels (revenue, occupancy/turnaround, kitchen completion time, wastage risk) | Directly named in your plan and maps 1:1 onto Story 4's "sales" and "analytics" categories — these are the numbers a real hotel admin checks every day. |
| Menu management (prices, availability, preference tags) | Story 4's "orders" and general management category — also the control surface for Fix 9's stockout handling. |
| Staff list + attendance | Story 4's "staff" category, named explicitly. |
| Revenue trend, peak-hours heatmap, top-5 dishes | Story 4's "analytics," and directly answers the Challenge Overview's *"lack of operational insights and business analytics."* |
| Today's Reviews panel | Story 4's "customers" category — and fixes the dead-end from Part 1, Fix 5. |

### Platinum — User Story 5: Intelligent features improving decision-making and customer experience
| Feature | Justification |
|---|---|
| AI chatbot (menu Q&A, scoped per Fix 7) | Named explicitly in Story 5 as "AI-powered assistance," and it's your own plan's headline feature — this fix just gives it an actual home instead of leaving it undefined. |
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

## PART 4 — Revised Schema (incorporating all fixes)

```
sessions          (id, table_id, guest_name, phone, party_size, status[active|closed], started_at, closed_at)
users             (id, email, name, role[customer|reception|staff|kitchen|admin], department)
tables            (id, table_number, capacity, booking_status[available|occupied|reserved], housekeeping[clean|needs_cleaning], qr_code_url)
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

Key changes from the original schema: `sessions` is new and is now the hub every other table hangs off (`orders`, `bills`, `reviews` all key off `session_id` instead of `table_id`/`order_id` directly). `tables.status` became two fields. `orders.status` is now the single six-value enum from Fix 1.

---

## PART 5 — Updated 3-Day Build Plan

**Day 1**
- Schema (above) in Supabase, RLS policies, auth (email/OTP + Google)
- Reception: table allocation → opens session (name + party size captured *here*)
- Customer: menu (availability/prep tags), cart, place order → writes to session's order list
- Deploy skeleton immediately

**Day 2**
- Unified status flow live across Kitchen (kanban), Staff (status buttons), Customer (tracker) — all reading/writing the same `orders.status` enum
- Table `booking_status` + `housekeeping` toggles for Reception/Staff
- Billing: aggregate all orders under `session_id`, single + split-bill (even/by-dish)
- Review form pre-filled from session, writes to `reviews`, session closes on payment
- Admin: KPIs, menu mgmt, staff/attendance, Today's Reviews panel

**Day 3**
- AI: chatbot widget (menu Q&A, scoped), demand prediction + restock list, wastage risk score, surge pricing panel — all labeled as "trend simulation" in-app and in README
- Eco-Impact badge, QR generator, charts (revenue trend, heatmap, top 5)
- Stockout notification hook (Fix 9)
- README, public repo, submission PPT → PDF, full end-to-end run-through of the corrected flow

---

## Bottom line

Nothing from your original feature list got cut to reach this — every item still ships. The fixes are entirely about making the *same* features consistent with each other so a real backend can be built without contradictions, and the justification table above is there so your README's "User Stories Completed" section can point judges straight at *why* each AI/bonus feature counts toward Platinum rather than just listing it.
