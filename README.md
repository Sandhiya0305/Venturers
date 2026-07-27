# Venturers - Vibeathon 6.0

| Detail | Description |
| --- | --- |
| **Team Name** | Venturers |
| **Tech Stack** | Vite + React (TypeScript), Express.js, Supabase (PostgreSQL), Google Gemini 2.5 Flash |
| **User Stories Completed** | project in planning/design phase |
| **AI Usage** | AI Sommelier (food pairing), demand forecasting, culinary Q&A |
| **Hosted Application Link** | _Coming soon_ |

## Application Overview

**RestoServe** is a full-stack, real-time Smart Restaurant Dining & Management SaaS platform that connects four personas:

| Role | View | Responsibilities |
|------|------|-----------------|
| **Customer** | `CustomerPortal.tsx` | Browse menu, order, track kitchen progress, request service, pay/split bills, leave reviews |
| **Kitchen Staff** | `KitchenKDS.tsx` | Kanban order board (New → In Prep → Ready), toggle menu item stock |
| **Wait Staff** | `WaiterDashboard.tsx` | Dispatch ready orders, respond to service calls, manage floor table statuses |
| **Admin/Manager** | `AdminDashboard.tsx` + `AnalyticsDashboard.tsx` | CRUD menu/tables/inventory, approve waiter registrations, view analytics & AI forecasts |

## Complete Flow & Architecture

### System Architecture

```
┌──────────────────────────────────────────────────────────┐
│              Vite + React 19 SPA                         │
│  Tailwind CSS • Lucide Icons • Motion • jsPDF • QR      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │ Customer │ │ Kitchen  │ │  Waiter  │ │  Admin /   │  │
│  │  Portal  │ │   KDS    │ │Dashboard │ │  Analytics │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│                     ┌──────────┐                         │
│                     │  Navbar  │ (RBAC routing)          │
│                     └──────────┘                         │
└──────────────────────────┬───────────────────────────────┘
                           │ Polls /api/* every 2s
┌──────────────────────────▼───────────────────────────────┐
│                Express.js API Server                     │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌────────┐ ┌─────────────┐  │
│  │ Auth │ │Menu/ │ │Orders│ │Waiter  │ │  Gemini AI  │  │
│  │      │ │Tables│ │      │ │Calls   │ │ (pairing,   │  │
│  │      │ │      │ │      │ │+Reviews│ │  forecast,  │  │
│  │      │ │      │ │      │ │        │ │  ask-chef)  │  │
│  └──────┘ └──────┘ └──────┘ └────────┘ └─────────────┘  │
│  Session Store (in-memory Map)                            │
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

### End-to-End Order Flow

1. **Customer arrives** – Scans table QR or selects table number → lands on CustomerPortal
2. **Browses & orders** – Filters by dietary preference, adds items to cart, submits order
3. **Kitchen receives** – Order appears in Kitchen KDS "New Tickets" column with timer
4. **Chef prepares** – Clicks "Start Preparation" → moves to "In Preparation" column
5. **Dispatch** – Chef clicks "Mark Ready for Pickup" → triggers audio/visual alert on Waiter Dashboard
6. **Waiter serves** – Receives dispatch alert, delivers food, marks order served
7. **Service requests** – Customer taps "Water" / "Call Staff" / "Request Bill" → waiter sees in real-time queue
8. **Payment** – Customer opens payment modal → selects split type → scans UPI QR or opens GPay → order marked paid
9. **Review** – Customer rates Service, Ambience, Staff, Food → stored in `customer_reviews`
10. **Cleanup** – Table status → `needs_cleaning` → waiter marks clean → `available`

### Key Technical Decisions

- **Polling over WebSockets**: Frontend polls 7 endpoints every 2 seconds for simplicity; sufficient for restaurant pacing
- **In-memory sessions**: Map-based session store (ephemeral, resets on restart) – suitable for hackathon/demo
- **AI fallback**: All 3 Gemini endpoints return heuristic fallback data when `GEMINI_API_KEY` is unset
- **Dual deployment**: Vercel (serverless via `api/index.ts`) + standalone (Express serves `dist/`)
- **RBAC enforcement**: App.tsx filters available views based on `user.role`; Navbar hides unauthorized routes
