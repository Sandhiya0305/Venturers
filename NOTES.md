# RestoServe — Full-Stack Smart Restaurant Dining & Management SaaS

RestoServe is an enterprise-grade, real-time dining and restaurant management system designed for modern culinary venues, gastro-pubs, fine dining, and fast-casual establishments. It seamlessly bridges customer self-ordering, kitchen operations, floor waiter management, administrator oversight, and business analytics.

---

## 🌟 Key Application Features

### 1. 🍽️ Customer Dining Portal (`CustomerPortal.tsx`)
- **Interactive QR Code Table Ordering**: Guests can browse categorized menus (Starters, Mains, Artisanal Beverages, Desserts) with instant search and dietary filters (Vegetarian, Non-Vegetarian, Vegan).
- **Full Dish Detail Modal**: Detailed descriptions, ingredients, allergen information, prep times, and high-resolution visuals.
- **Live Kitchen & Delivery Tracker**:
  - Real-time order progress timeline (**Received ➔ Preparing ➔ Ready ➔ Delivered**).
  - Itemized order breakdown and live status badges.
- **Instant Digital PDF Receipt Download**:
  - Download itemized PDF receipt with tax calculations, GST details, order timestamp, table number, and payment status directly from the Live Tracker card.
- **Service Request Buttons**:
  - One-tap buttons for **Water Request**, **Call Staff**, **Request Bill**, and **Rate Experience**.
- **Google Pay & UPI Payment Modal (`MastercardPaymentModal.tsx`)**:
  - Dynamic UPI URI and real-time QR code generation for instant scan & pay.
  - Flexibility for **Full Payment**, **Equal Split by Guests**, **Itemized Split**, or **Custom Split**.
  - Custom Merchant VPA configuration and deep link to Google Pay app.
- **AI Sommelier & Food Pairing Modal (`AIPairingModal.tsx`)**:
  - Powered by **Gemini 2.5 Flash** to analyze cart items and recommend personalized beverage or dessert pairings with culinary reasoning.

---

### 2. 🍳 Kitchen Display Station (`KitchenKDS.tsx`)
- **Real-Time Kanban Order Board**:
  - **New Tickets**: Alerts with time elapsed; one-tap "Start Preparation".
  - **In Preparation**: Elapsed timer; "Mark Ready for Pickup" with chime sound notifications.
  - **Ready & Served**: Live dispatch column.
- **Menu Availability & Stock Management**:
  - Kitchen staff can instantly toggle items **In Stock / Out of Stock** to update customer menus across all tables in real time.

---

### 3. 🛎️ Waiter & Floor Station (`WaiterDashboard.tsx`)
- **High-Priority Dispatch Alerts**:
  - Visual notification banner when kitchen marks dishes ready for dispatch.
- **Floor Service Requests**:
  - Real-time queue for table calls (Water, Bill Request, Clean Table, Staff Request) with "Mark Complete" action.
- **Interactive Floor Map**:
  - Visual grid of tables with status indicators (**Available**, **Occupied**, **Needs Cleaning**).
  - Quick action to mark tables cleaned and ready for new guests.

---

### 4. 📊 Administrator & Business Analytics (`AdminDashboard.tsx` & `AnalyticsDashboard.tsx`)
- **Menu & Inventory Control**:
  - Add, edit, or delete menu items with custom categories, pricing, prep time, and image URLs.
  - Track ingredient stock levels, unit costs, and reorder alerts.
- **Staff Management & Registration Approval**:
  - Eleanor Vance (General Manager) can review pending waiter registration requests, approve/reject accounts, and assign staff roles.
- **Printable Table QR Code Generator**:
  - Generate and download PDF sheets containing official QR codes for every dining table.
- **Executive Analytics**:
  - Live revenue analytics, daily order counts, average order values, top-selling dishes, and customer rating breakdown (Service Quality, Ambience, Staff Hospitality, Food Taste).

---

## 🏗️ Technical Architecture

### Full-Stack Architecture
```
┌─────────────────────────────────────────────────────────┐
│                    Vite + React 18                      │
│   Tailwind CSS • Lucide Icons • Motion • jsPDF • QR    │
└──────────────────────────┬──────────────────────────────┘
                           │ API Requests (/api/*)
┌──────────────────────────▼──────────────────────────────┐
│                  Express.js Backend                     │
│    Session Store • In-Memory DB • Google Gemini API     │
└─────────────────────────────────────────────────────────┘
```

1. **Frontend**: React 18 + Vite, Tailwind CSS utility-first styling, Lucide React icons, Framer Motion transitions, and `jspdf` for receipt and QR code generation.
2. **Backend**: Node.js Express server handling authentication, OTP session management, real-time order states, inventory, menu availability, and Gemini API proxy routes.
3. **AI Layer**: Server-side Google Gemini 2.5 Flash integration via `@google/genai` SDK for intelligent menu pairing recommendations.

---

## 🔄 Complete Application Workflow

1. **Customer Arrives at Table**:
   - Customer scans table QR code or accesses the app, selecting their Table Number (e.g., Table T01).
2. **Browsing & Ordering**:
   - Customer filters dishes by dietary preference, views detailed dish modals, and adds items to cart.
   - Customer opens cart, reviews tax & total, and submits order to kitchen.
3. **Kitchen Preparation**:
   - Ticket appears in **New Tickets** on the Kitchen KDS.
   - Chef clicks **Start Preparation** ➔ Moves to **In Preparation**.
   - When cooked, Chef clicks **Mark Ready for Pickup** ➔ Triggers audio/visual alert on Waiter Floor Station.
4. **Waiter Dispatch & Service**:
   - Waiter receives dispatch alert, delivers food to table, and marks order served.
   - Waiter responds to guest requests (water, table cleaning, staff call) in real-time.
5. **Bill Settlement & PDF Download**:
   - Customer checks live status on Customer Portal, clicks **Pay / Split Bill**.
   - Selects Google Pay option (Full, Equal Split, or Custom) and scans UPI QR or opens Google Pay App.
   - Download itemized **PDF Receipt** anytime from the Live Kitchen & Delivery Tracker card.
6. **Manager & Analytics Oversight**:
   - Manager reviews live sales revenue, waiter approvals, inventory levels, and customer ratings in Admin/Analytics dashboards.
