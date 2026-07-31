# Venturers - Vibeathon 6.0

| Detail | Description |
| --- | --- |
| **Team Name** | Venturers |
| **Tech Stack** | Vite + React 19 (TypeScript), Express.js (TypeScript), Supabase (PostgreSQL), JWT + bcrypt auth, Google Gemini 2.5 Flash |
| **User Stories Completed** | Platinum — User Stories 1–5 (Bronze UX, Silver Auth & Digital Ops, Gold Management Dashboard, Platinum Intelligent Ops) + bonus features |
| **AI Usage** | AI Sommelier (food pairing), AI demand forecasting, AI culinary Q&A (Ask the Chef) |
| **Hosted Application Link** | _Coming soon_ |

## Application Overview

**RestoServe** is a full-stack, real-time Smart Restaurant Dining & Management SaaS platform that connects four personas:

| Role | View | Responsibilities |
|------|------|-----------------|
| **Customer** | `CustomerPortal.tsx` | Browse menu, order, track kitchen progress, request service, pay/split bills, leave reviews |
| **Kitchen Staff** | `KitchenKDS.tsx` | Kanban order board (New → In Prep → Ready), toggle menu item stock |
| **Wait Staff** | `WaiterDashboard.tsx` | Dispatch ready orders, respond to service calls, manage floor table statuses |
| **Admin/Manager** | `AdminDashboard.tsx` + `AnalyticsDashboard.tsx` | CRUD menu/tables/inventory, approve waiter registrations, view analytics & AI forecasts |

## Features

### Customer Dining Portal
- QR-code table ordering with categorized menus (Starters, Mains, Artisanal Beverages, Desserts), instant search, and dietary filters (Vegetarian, Non-Vegetarian, Vegan)
- Full dish detail modal (description, ingredients, allergens, prep time, image)
- Live kitchen & delivery tracker (Received → Preparing → Ready → Delivered)
- Itemized **PDF receipt** download (tax/GST breakdown, timestamp, table, payment status)
- One-tap service requests (Water, Call Staff, Request Bill, Rate Experience)
- UPI payment modal with **Full Payment, Equal Split, Itemized Split, or Custom Split** and a static merchant VPA (not customer-editable)
- **AI Sommelier** pairing recommendations powered by Gemini 2.5 Flash

### Kitchen Display Station (`KitchenKDS.tsx`)
- Real-time Kanban board: **New Tickets** (elapsed time, one-tap Start Preparation) → **In Preparation** (elapsed timer, Mark Ready for Pickup with chime) → **Ready & Served**
- One-tap **In Stock / Out of Stock** toggling that updates customer menus in real time

### Waiter & Floor Station (`WaiterDashboard.tsx`)
- High-priority dispatch alerts when the kitchen marks dishes ready
- Real-time service-request queue (Water, Bill Request, Clean Table, Staff Request) with Mark Complete
- Interactive floor map with table statuses (**Available / Occupied / Needs Cleaning**) and quick-clean action

### Admin & Business Analytics (`AdminDashboard.tsx` + `AnalyticsDashboard.tsx`)
- Menu & inventory CRUD with ingredient stock levels, unit costs, and reorder alerts
- Staff management and **pending waiter registration approval** flow
- Printable **table QR-code generator** (PDF)
- Executive analytics: live revenue, order counts, average order value, top-selling dishes, customer rating breakdown
- **AI demand forecast** with honest fallback when the Gemini key is unset

## Security & Architecture

- **JWT authentication** (`jsonwebtoken` + `bcryptjs`): role-based access control across admin / manager / kitchen / waiter, with waiter registration gated behind admin approval
- **Server-verified pricing**: order totals are recomputed from the database on the server — client-sent prices are ignored
- **No secrets to the browser**: password hashes and unit costs are stripped from every API response; kitchen views never see payment details
- **Honest AI fallback**: all Gemini endpoints return a clear "AI service unavailable" message (never fabricated data) when the key is missing or the call fails
- **CORS** support for separate frontend/backend deployments

### System Architecture

```
┌──────────────────────────────────────────────────────────┐
│              Vite + React 19 SPA                          │
│  Tailwind CSS • Lucide Icons • Motion • jsPDF • QR       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐   │
│  │ Customer │ │ Kitchen  │ │  Waiter  │ │  Admin /   │   │
│  │  Portal  │ │   KDS    │ │Dashboard │ │  Analytics │   │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘   │
│              Floating pill Navbar (RBAC routing)          │
└──────────────────────────┬───────────────────────────────┘
                           │ Role-based targeted polling
                           │ (customer 3s / kitchen+waiter 2s / admin 5s)
┌──────────────────────────▼───────────────────────────────┐
│                  Express.js API Server                    │
│   server/middleware (auth, errorHandler, validate)        │
│   server/routes (auth, menu, orders, tables, inventory,   │
│     staff, ai, waiter-calls, reviews)                     │
│   server/services (payment, inventory)                    │
└──────────┬────────────────────────────────────┬──────────┘
           │                                    │
┌──────────▼──────────┐        ┌────────────────▼──────────┐
│   Supabase (PG)     │        │  Google Gemini 2.5 Flash  │
│   9 tables:         │        │  @google/genai SDK        │
│   users, tables,    │        └───────────────────────────┘
│   menu_items,       │
│   orders,           │
│   order_items,      │
│   staff, inventory, │
│   reviews, calls    │
└─────────────────────┘
```

### Key Technical Decisions

- **Targeted polling over WebSockets**: role-aware intervals (customer 3s, kitchen/waiter 2s, admin 5s) keep it simple and real-time enough for restaurant pacing
- **JWT sessions over in-memory maps**: stateless auth persists across restarts and works serverless
- **Server-side security**: prices, totals, and split amounts are validated on the server; role gates enforced in both App.tsx and the API
- **Honest AI fallback**: Gemini endpoints return an explicit unavailable message when the key is unset
- **Dual deployment**: Vercel serverless (`api/index.ts`) or standalone (`server/index.ts` serving `dist/`), or fully separate frontend + backend with CORS

## Getting Started

```bash
npm install        # or: bun install
npm run dev        # starts Express + Vite dev server on http://localhost:3000
npm run lint       # typecheck
npm run build      # production build (dist/ + dist/server.cjs)
npm start          # serve production build
```

Copy `.env.example` to `.env` and fill in `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `JWT_SECRET`, `GEMINI_API_KEY`, `MERCHANT_VPA`.

### Demo Staff Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@restoserve.com` | `restoserve123` |
| Manager | `manager@restoserve.com` | `restoserve123` |
| Kitchen | `kitchen@restoserve.com` | `restoserve123` |
| Waiter | `waiter@restoserve.com` | `restoserve123` |

## End-to-End Order Flow

1. **Customer arrives** – scans table QR or selects table number → lands on CustomerPortal
2. **Browses & orders** – filters by dietary preference, adds items to cart, submits order
3. **Kitchen receives** – order appears in Kitchen KDS "New Tickets" column with timer
4. **Chef prepares** – "Start Preparation" → "In Preparation" column
5. **Dispatch** – "Mark Ready for Pickup" → audio/visual alert on Waiter Dashboard
6. **Waiter serves** – delivers food, marks order served
7. **Service requests** – customer taps Water / Call Staff / Request Bill → real-time waiter queue
8. **Payment** – customer opens payment modal → picks split type → scans UPI QR or opens GPay → order marked paid (table → needs cleaning)
9. **Review** – customer rates Service, Ambience, Staff, Food → stored in `customer_reviews`
10. **Cleanup** – waiter marks table clean → `available`
