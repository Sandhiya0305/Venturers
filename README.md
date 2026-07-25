# Tableside — Smart Restaurant Management System

| Detail | Description |
| --- | --- |
| **Team Name** | Venturers |
| **Tech Stack** | Next.js, Supabase, Tailwind CSS |
| **User Stories Completed** | 1–5 (Bronze → Platinum) |
| **AI Usage** | AI Chatbot (menu Q&A), Demand Prediction, Surge Pricing, Wastage Risk Scoring |
| **Hosted Application Link** | _Coming soon_ |

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# Run database migration
# Copy supabase/migrations/001_initial_schema.sql into Supabase SQL Editor and run
# Then run supabase/seed.sql for sample data

# Start development server
npm run dev
```

## Architecture

- **Roles**: Admin, Reception, Staff (floor), Kitchen, Customer (QR-only)
- **Auth**: Email/Password + OTP, Google OAuth (staff accounts only)
- **Customer flow**: QR scan → name/party-size prompt → session → menu → order → bill → review
- **Database**: Supabase (PostgreSQL) with Row Level Security

## Project Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page with role selector
│   ├── (dashboard)/
│   │   ├── admin/             # Full management dashboard
│   │   ├── reception/         # Floor plan + reservations
│   │   ├── staff/floor/       # My Tables (serving staff)
│   │   └── kitchen/           # Order kanban
│   ├── t/[token]/             # Customer QR entry + menu/tracking/bill/review
│   └── auth/                  # OAuth callback + signout
├── lib/
│   ├── supabase/              # Client, server, middleware helpers
│   ├── types.ts               # Database type definitions
│   └── utils.ts               # Utility functions
└── middleware.ts               # Auth + role-based route protection
```
