# Tableside — Smart Restaurant Management System

## Issues & Fixes Checklist

#### 1. **Database Seed Broken**
- **File**: `supabase/seed.sql:43-44`
- **Issue**: `auth.identities` INSERT with malformed JSON and invalid columns
- **Fix**: Rewrite seed to properly insert auth users and identities with required fields
- **Impact**: Cannot run initial setup/test data setup

#### 2. **Role-Based Auth Insecure**
- **Files**: `src/lib/supabase/middleware.ts:55`, `src/app/auth/callback/route.ts:14`
- **Issue**: Middleware and OAuth redirect based on `user_metadata.role` (client-controllable)
- **Fix**: Use database `users.role` field for auth verification
- **Impact**: Privilege escalation vulnerability

#### 3. **Customer Session Management**
- **Files**: `src/app/t/[token]/page.tsx:93`
- **Issue**: Session stored in localStorage only (insecure, tamperable)
- **Fix**: Implement server-side session using HttpOnly cookies or server-side state
- **Impact**: Security risk for customer flow

#### 4. **No Payment Processing**
- **Files**: `src/app/t/[token]/bill/page.tsx:95-116`
- **Issue**: "Mark as Paid" only updates DB status, no actual payment integration
- **Fix**: Integrate payment gateway (Stripe/PayPal) or implement mock payment flow
- **Impact**: Revenue reporting impossible

#### 5. **N+1 Query Performance**
- **Files**: 
  - `src/app/(dashboard)/staff/floor/page.tsx:32-59`
  - `src/app/(dashboard)/kitchen/page.tsx:63-77`
- **Issue**: Fetches session+orders separately per table/order
- **Fix**: Use `with` queries or batch loading
- **Impact**: Poor performance with many tables

#### 6. **RLS Policies Too Permissive**
- **File**: `supabase/migrations/001_initial_schema.sql:194-214`
- **Issue**: Public can read ALL sessions/orders regardless of table ownership
- **Fix**: Add session-scoped access policies based on customer QR token
- **Impact**: Data leakage risk

#### 7. **Order Status Flow Inconsistency**
- **Files**: 
  - `src/app/(dashboard)/staff/floor/page.tsx:78-84`
  - `src/app/(dashboard)/kitchen/page.tsx:95-109`
- **Issue**: No way to transition order from "accepted" to "preparing"
- **Fix**: Add "Mark Preparing" button to staff floor
- **Impact**: Incomplete order workflow

#### 8. **Reception Booking Status Cycle Bug**
- **Files**: `src/app/(dashboard)/reception/page.tsx:34-45`
- **Issue**: available→occupied→reserved→available (should be available→reserved→occupied→available)
- **Fix**: Correct order of booking status cycle
- **Impact**: Tables can't be properly managed

#### 9. **Admin KPI Calculations Incomplete**
- **File**: `src/app/(dashboard)/admin/page.tsx:57-61`
- **Issue**: "Avg Turnaround" shows "—" placeholder
- **Fix**: Implement actual turnover time calculation
- **Impact**: Incomplete dashboard

#### 10. **Component Structure Issues**
- **Files**: `src/app/(auth)/login/page.tsx`, `src/app/auth/callback/route.ts`
- **Issue**: Login page has role tabs but no Reception tab; callback uses inconsistent role mapping
- **Fix**: Add Reception to login tabs, standardize role handling
- **Impact**: Poor UX, broken flows

#### 11. **Input Validation Missing**
- **Files**: 
  - `src/app/(dashboard)/admin/menu/page.tsx:35-48`
  - `src/app/(dashboard)/admin/staff/page.tsx:36-62`
- **Issue**: No validation on form inputs (negative prices, prep times)
- **Fix**: Add form validation with Zod or similar
- **Impact**: Invalid data can be stored

#### 12. **Missing Key Features**
- **Features**: No party size validation, no "call waiter", no email confirmations
- **Files**: Spread across customer menu/order/review flows
- **Impact**: Incomplete feature set

#### 13. **Charts & AI Pages are Placeholders**
- **Files**: `src/app/(dashboard)/admin/charts/page.tsx`, `src/app/(dashboard)/admin/ai/page.tsx`
- **Issue**: All show placeholder content
- **Fix**: Implement actual chart/JSON processing
- **Impact**: Demo project shows no real value

#### 14. **Reservations System Unfinished**
- **Files**: `src/app/(dashboard)/reception/reservations/page.tsx`
- **Issue**: Just a placeholder
- **Fix**: Implement reservations UI with calendar/schedule
- **Impact**: Incomplete reception feature set

#### 15. **Customer Experience Issues**
- **Files**: Various customer pages
- **Issues**:
  - Session phone not collected (`src/app/t/[token]/page.tsx`)
  - Order item notes not shown in kitchen (`src/app/(dashboard)/kitchen/page.tsx`)
  - No way to review before paying
- **Impact**: Poor UX

#### 16. **Code Quality**
- **Files**: Various TypeScript files
- **Issues**: Multiple `any` types, duplicate QR generation logic, invalid env var usage
- **Fix**: Clean up code, add proper typing, refactor duplicates
- **Impact**: Harder to maintain

#### 17. **Database Tables Without UIs**
- **Tables**: `staff_attendance`, `kpi_snapshots`, `ai_predictions`
- **Issue**: Created in schema but no admin interfaces
- **Fix**: Add admin pages to manage these tables
- **Impact**: Dead code/mismatched scope

#### 18. **QR Code Regeneration**
- **Files**: `src/app/(dashboard)/admin/qr/page.tsx`
- **Issue**: Cannot regenerate QR tokens if compromised
- **Fix**: Add token regeneration functionality
- **Impact**: Security risk

#### 19. **Session Lifecycle**
- **Issue**: No way to reopen closed sessions
- **Impact**: Dead bookings