# Tableside - Setup Guide

## Prerequisites

- Node.js 18+ with npm
- A Supabase project (free tier is sufficient)
- Git

## Local Development Setup

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign in or create an account
3. Create a new project
4. Note your project URL and anonymous key

### 2. Configure Environment Variables

Update `.env.local` with your Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anonymous_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Set Up Database Schema

You have two options:

#### Option A: Use Supabase CLI (Recommended)

```bash
# Link to your Supabase project
npx supabase link --project-ref YOUR_PROJECT_ID

# Push migrations to your project
npm run db:push
```

#### Option B: Manual Setup

1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
4. Paste and run in the SQL Editor

### 4. Create Test Users

In your Supabase project's Authentication section:

1. Go to **Auth** > **Users**
2. Click **Add User**
3. Create users with these credentials:

| Email | Password | Role |
|-------|----------|------|
| admin@test.com | testpass123 | admin |
| reception@test.com | testpass123 | reception |
| staff@test.com | testpass123 | staff |
| kitchen@test.com | testpass123 | kitchen |

### 5. Create User Profiles

After creating auth users, you must create corresponding profiles in the `users` table.

Run this SQL in your Supabase SQL Editor (replace UUIDs with actual user IDs from auth.users):

```sql
-- Get your user IDs first:
SELECT id, email FROM auth.users;

-- Then insert profiles (update UUIDs accordingly):
INSERT INTO public.users (id, email, name, role, department) VALUES
('USER_ID_1', 'admin@test.com', 'Admin User', 'admin', NULL),
('USER_ID_2', 'reception@test.com', 'Reception Staff', 'reception', 'reception'),
('USER_ID_3', 'staff@test.com', 'Floor Staff', 'staff', 'floor'),
('USER_ID_4', 'kitchen@test.com', 'Kitchen Staff', 'kitchen', 'kitchen');
```

### 6. Start Development Server

```bash
npm run dev
```

Visit http://localhost:3000/login

## Troubleshooting

### "An error occurred during authentication. Please try again."

**Cause**: User doesn't exist in the `users` table

**Solution**: 
1. Create the auth user in Supabase
2. Insert a corresponding profile row in the `users` table with the same ID

### Server won't start

**Solution**:
```bash
# Clear cache and reinstall
rm -r .next node_modules
npm install
npm run dev
```

### Can't connect to Supabase

**Solution**:
- Verify your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`
- Check that your Supabase project is active in the dashboard

## Development

### Key Files

- `src/app/(auth)/login/page.tsx` - Login page with demo accounts
- `src/lib/supabase/client.ts` - Browser client configuration
- `src/lib/supabase/server.ts` - Server-side client
- `src/lib/supabase/middleware.ts` - Authentication middleware
- `supabase/migrations/001_initial_schema.sql` - Database schema

### Architecture

- **Frontend**: Next.js 16 with React 19
- **Auth**: Supabase Auth (email/password, Google OAuth)
- **Database**: PostgreSQL via Supabase
- **Styling**: Tailwind CSS

### Security

- API URLs are hidden from users in error messages
- Sensitive errors logged only in development
- Row-level security (RLS) policies on all tables
- Role-based access control in middleware

## Production Deployment

When deploying to production:

1. Use production Supabase credentials
2. Set `NODE_ENV=production`
3. Disable debug logging
4. Enable RLS policies
5. Use strong passwords for test accounts or remove them
6. Set up proper email verification

## Support

Check the following for more details:
- `DESIGN.md` - System architecture
- `Plan.md` - Feature roadmap
- `Execute.md` - Implementation notes
