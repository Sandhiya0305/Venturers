# System Architecture Generation Prompt

You are an expert solutions architect. Your task is to generate a comprehensive system architecture document for **RestoServe**, a full-stack Smart Restaurant Dining & Management SaaS platform. Use the detailed specifications below to produce architecture diagrams and documentation.

---

## Application Overview

RestoServe is a real-time, multi-role restaurant management system connecting four personas:
- **Customer** – Browse menu, order, track kitchen progress, request service, pay/split bills, leave reviews
- **Kitchen Staff** – Kanban board for order fulfillment, toggle menu item stock
- **Wait Staff** – Dispatch ready orders, handle service calls, manage floor table statuses
- **Admin/Manager** – CRUD menu/tables/inventory, approve waiter registrations, view analytics & AI forecasts

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript, Vite 6, Tailwind CSS v4, Lucide React, Motion (Framer Motion successor), jsPDF, qrcode |
| Backend | Express.js 4 (Node.js), TypeScript |
| Database | Supabase (PostgreSQL) |
| AI / LLM | Google Gemini 2.5 Flash via `@google/genai` SDK |
| Auth | Custom session-based (in-memory Map on server) |
| Runtime | Bun (lockfile: `bun.lock`) |
| Deployment | Vercel (serverless via `api/index.ts`), Render, Docker, Cloud Run |
| CSS Architecture | Mastercard-inspired design system (DESIGN.md) |

---

## Directory Structure

```
/
├── api/index.ts              # Vercel serverless entry point
├── server.ts                 # Express server (760 lines) – all API routes
├── src/
│   ├── main.tsx              # React entry point
│   ├── App.tsx               # Root component – role routing, state, polling
│   ├── types.ts              # All TypeScript interfaces (147 lines)
│   ├── index.css             # Tailwind v4 + design system CSS
│   ├── components/
│   │   ├── CustomerPortal.tsx       # Dining portal (1024 lines)
│   │   ├── KitchenKDS.tsx           # Kitchen display (264 lines)
│   │   ├── WaiterDashboard.tsx      # Waiter station (404 lines)
│   │   ├── AdminDashboard.tsx       # Admin panel (845 lines)
│   │   ├── AnalyticsDashboard.tsx   # Analytics (319 lines)
│   │   ├── AuthModal.tsx            # Login/register (328 lines)
│   │   ├── MastercardPaymentModal.tsx # UPI/GPay payment (519 lines)
│   │   ├── AIPairingModal.tsx       # Gemini pairing suggestions (147 lines)
│   │   └── Navbar.tsx               # App navigation (158 lines)
│   ├── db/
│   │   ├── index.ts          # Supabase query functions (651 lines)
│   │   ├── schema.sql        # PostgreSQL schema + seeds (213 lines)
│   │   └── supabase.ts       # Supabase client init
│   ├── data/
│   │   └── mockData.ts       # Seed data for all entities
│   └── utils/
│       └── sound.ts          # Web Audio API notification sounds
├── index.html                # SPA entry point
├── vite.config.ts            # Vite config
├── vercel.json               # Vercel deploy config
├── package.json
├── tsconfig.json
└── .env.example
```

---

## Database Schema (9 Tables)

| Table | Key Columns | Relationships |
|-------|------------|---------------|
| `users` | id, name, email, password_hash, role (admin/manager/kitchen/waiter/customer), status (active/pending_approval/rejected) | – |
| `tables` | id, table_number, capacity, section, status (available/occupied/reserved/needs_cleaning) | Referenced by orders, waiter_calls |
| `menu_items` | id, name, category, price, dietary (veg/non-veg/vegan), is_available, prep_time_minutes, popular | Referenced by order_items |
| `orders` | id, table_id (FK), table_number, subtotal, tax_amount, total_amount, status (pending/cooking/ready/served/paid), is_paid | Has many order_items |
| `order_items` | id, order_id (FK), menu_item_id (FK), item_name, unit_price, quantity, status | Belongs to orders |
| `staff` | id, name, role, email, shift, status, orders_handled_today, efficiency_rating | – |
| `inventory` | id, name, category, quantity, unit, min_threshold, cost_per_unit | – |
| `customer_reviews` | id, table_number, order_id, service/ambience/staff/food_rating, overall_rating | – |
| `waiter_calls` | id, table_id (FK), table_number, type (call_waiter/request_water/request_bill/clean_table), status | Belongs to tables |

---

## API Routes

### Auth
- `POST /api/auth/login` – Email/password login, returns session token
- `POST /api/auth/register` – Waiter registration (pending_approval)
- `GET /api/auth/pending-waiters` – Admin: list pending registrations
- `POST /api/auth/approve-waiter` – Admin: approve/reject waiter
- `GET /api/auth/me` – Validate session token

### Menu
- `GET /api/menu` – List all menu items
- `POST /api/menu` – Create menu item
- `PUT /api/menu/:id` – Update menu item
- `DELETE /api/menu/:id` – Delete menu item

### Tables
- `GET /api/tables` – List all tables
- `POST /api/tables` – Create table
- `PUT /api/tables/:id` – Update table status/details
- `DELETE /api/tables/:id` – Delete table

### Orders
- `GET /api/orders` – List all orders (with items)
- `POST /api/orders` – Create order (triggers table -> occupied)
- `PUT /api/orders/:id` – Update order status (paid triggers table -> needs_cleaning)

### Waiter Calls
- `GET /api/waiter-calls` – List all calls
- `POST /api/waiter-calls` – Create service request
- `PUT /api/waiter-calls/:id` – Mark call attended

### Inventory
- `GET /api/inventory` – List inventory
- `PUT /api/inventory/:id` – Update stock levels

### Staff & Reviews
- `GET /api/staff` – List staff
- `GET /api/reviews` – List reviews
- `POST /api/reviews` – Submit review (auto-calculates overall rating)

### AI / Gemini
- `POST /api/ai/recommendations` – Food pairing suggestions based on cart items
- `POST /api/ai/forecast` – 3-hour demand prediction per dish with stock alerts
- `POST /api/ai/ask-chef` – Natural-language culinary/operations Q&A

All AI endpoints have heuristic fallback when `GEMINI_API_KEY` is not configured.

---

## Data Flow & Key Behaviors

1. **Polling Architecture**: Frontend polls `/api/orders`, `/api/tables`, `/api/waiter-calls`, `/api/menu`, `/api/inventory`, `/api/staff` every 2 seconds for real-time state sync
2. **Authentication**: Email/password credentials -> server validates against Supabase `users.password_hash` -> creates in-memory session (Map<sessionToken, {user, createdAt}>)
3. **Order Lifecycle**: pending -> cooking -> ready -> served -> paid (with table status cascading: available -> occupied -> needs_cleaning -> available)
4. **Item Lifecycle**: pending -> cooking -> ready -> served (per line item in Kitchen KDS Kanban)
5. **Waiter Calls**: Customer submits -> waiter dashboard receives -> waiter marks attended
6. **Payment**: UPI dynamic QR generation based on order total; supports full, equal split, itemized split, and custom split
7. **RBAC**: Navbar and App.tsx enforce role-based visibility (kitchen sees customer+kitchen; waiter sees customer+waiter; admin sees all)

---

## Deployment Architecture

- **Vercel (primary)**: `api/index.ts` exports the Express app as a serverless function; `vercel.json` rewrites `/api/*` to the function and `/*` to `index.html`
- **Render/Docker/Cloud Run**: Express serves its own static files from `dist/` in production mode (`NODE_ENV=production`)
- **Database**: Supabase PostgreSQL instance (external, not bundled)

---

## Deliverables

Produce the following architecture artifacts:

1. **System Context Diagram** (C4 Level 1) – showing the system boundary, users (Customer, Kitchen, Waiter, Admin), and external systems (Supabase, Google Gemini API)
2. **Container Diagram** (C4 Level 2) – showing the React SPA, Express API server, Supabase database, and Gemini AI service as containers with communication protocols
3. **Component Diagram** (C4 Level 3) – showing React components hierarchy, Express route handlers, Supabase query modules, and AI service modules
4. **Deployment Diagram** – showing Vercel serverless function, static assets on CDN, Supabase cloud database
5. **Data Flow Diagram** – showing the end-to-end order lifecycle from customer scan -> order creation -> kitchen prep -> waiter dispatch -> payment -> review
6. **Sequence Diagram** – for the critical "Place Order -> Prepare -> Serve -> Pay" flow across all four personas
