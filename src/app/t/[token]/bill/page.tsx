"use client";

import { useState, useEffect, use, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderItem, MenuItem, Bill } from "@/lib/types";
import { useRouter } from "next/navigation";
import { Receipt, Users, CreditCard, Leaf } from "lucide-react";

interface SessionData {
  sessionId: string;
  tableId: string;
  tableNumber: number;
  qrToken: string;
}

interface OrderWithItems extends Order {
  order_items?: (OrderItem & { menu_item?: MenuItem })[];
}

export default function CustomerBillPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [splitMode, setSplitMode] = useState<"even" | "by_dish">("even");
  const [splitCount, setSplitCount] = useState(2);
  const [selectedDishes, setSelectedDishes] = useState<string[]>([]);
  const [paying, setPaying] = useState(false);
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const router = useRouter();
  const supabase = createClient();

  const fetchData = useCallback(async (sessionId: string) => {
    const [ordersRes, billRes] = await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(*, menu_items(*))")
        .eq("session_id", sessionId)
        .order("created_at"),
      supabase
        .from("bills")
        .select("*")
        .eq("session_id", sessionId)
        .maybeSingle(),
    ]);

    const normalizedOrders = (ordersRes.data ?? []).map((ord: any) => ({
      ...ord,
      order_items: ord.order_items?.map((item: any) => ({
        ...item,
        menu_item: item.menu_items ?? item.menu_item,
      })),
    }));

    setOrders(normalizedOrders);
    setBill(billRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetch("/api/customer-session")
      .then((res) => res.json())
      .then((payload) => {
        const data = payload.session ?? null;
        setSessionData(data);
        if (data) {
          fetchData(data.sessionId);
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, [fetchData]);

  const allItems = orders.flatMap((o) => o.order_items ?? []);
  const total = allItems.reduce(
    (sum, item) => sum + (item.menu_item?.price ?? 0) * item.quantity,
    0
  );

  const splitTotal =
    splitMode === "even"
      ? total / Math.max(1, splitCount)
      : allItems
          .filter((item) => selectedDishes.includes(item.id))
          .reduce(
            (sum, item) => sum + (item.menu_item?.price ?? 0) * item.quantity,
            0
          );

  function toggleDish(itemId: string) {
    setSelectedDishes((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  }

  async function payBill() {
    if (!sessionData) return;
    if (!cardName || !cardNumber || !expiry || !cvv) return;
    setPaying(true);

    // Create bill if doesn't exist
    if (!bill) {
      await supabase.from("bills").insert({
        session_id: sessionData.sessionId,
        split_mode: splitMode,
        total,
        breakdown: splitMode === "even"
          ? { even: splitCount, per_person: total / splitCount }
          : { selected: selectedDishes, subtotal: splitTotal },
        eco_score: 0.5,
        payment_status: "paid",
      });
    } else {
      await supabase
        .from("bills")
        .update({ payment_status: "paid" })
        .eq("id", bill.id);
    }

    // Close all orders
    await supabase
      .from("orders")
      .update({ status: "closed" })
      .eq("session_id", sessionData.sessionId)
      .in("status", ["served", "ready"]);

    // Close session
    await supabase
      .from("sessions")
      .update({ status: "closed", closed_at: new Date().toISOString() })
      .eq("id", sessionData.sessionId);

    // Update table
    await supabase
      .from("tables")
      .update({ booking_status: "available", housekeeping: "needs_cleaning" })
      .eq("id", sessionData.tableId);

    await fetch("/api/customer-session", { method: "DELETE" });
    setPaying(false);
    router.push(`/t/${token}/review`);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading bill...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3">
          <h1 className="font-bold">Table {sessionData?.tableNumber ?? "?"}</h1>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="sticky top-[57px] z-10 bg-white border-b">
        <div className="max-w-lg mx-auto px-4 flex gap-4 overflow-x-auto py-2">
          <button
            onClick={() => router.push(`/t/${token}/menu`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
          >
            Menu
          </button>
          <button
            onClick={() => router.push(`/t/${token}/track`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
          >
            Track Order
          </button>
          <button
            onClick={() => {}}
            className="text-sm font-medium text-primary border-b-2 border-primary pb-1 whitespace-nowrap"
          >
            Bill & Split
          </button>
          <button
            onClick={() => router.push(`/t/${token}/review`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
          >
            Review
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-6">
        {/* Itemized bill */}
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Receipt className="h-4 w-4" />
            <h2 className="font-semibold">Your Bill</h2>
          </div>

          {allItems.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No items ordered yet.
            </p>
          ) : (
            <div className="space-y-2">
              {allItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm"
                >
                  <span>
                    {item.quantity}x {item.menu_item?.name}
                  </span>
                  <span>
                    ${((item.menu_item?.price ?? 0) * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="border-t pt-2 mt-2 flex items-center justify-between font-semibold">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Split bill */}
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Users className="h-4 w-4" />
            <h2 className="font-semibold">Split Bill</h2>
          </div>

          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setSplitMode("even")}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                splitMode === "even"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              Evenly
            </button>
            <button
              onClick={() => setSplitMode("by_dish")}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                splitMode === "by_dish"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              By Dish
            </button>
          </div>

          {splitMode === "even" ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSplitCount(Math.max(2, splitCount - 1))}
                  className="h-8 w-8 rounded-full border flex items-center justify-center"
                >
                  -
                </button>
                <span className="text-sm font-medium">{splitCount} people</span>
                <button
                  onClick={() => setSplitCount(splitCount + 1)}
                  className="h-8 w-8 rounded-full border flex items-center justify-center"
                >
                  +
                </button>
              </div>
              <div className="flex items-center justify-between bg-muted rounded-md p-3">
                <span className="text-sm">Each person pays</span>
                <span className="font-bold">${(total / splitCount).toFixed(2)}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Tap items to include in your share:
              </p>
              {allItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleDish(item.id)}
                  className={`w-full flex items-center justify-between rounded-md p-2 text-sm ${
                    selectedDishes.includes(item.id)
                      ? "bg-primary/10 border border-primary"
                      : "bg-muted"
                  }`}
                >
                  <span>
                    {item.quantity}x {item.menu_item?.name}
                  </span>
                  <span>
                    ${((item.menu_item?.price ?? 0) * item.quantity).toFixed(2)}
                  </span>
                </button>
              ))}
              <div className="flex items-center justify-between bg-muted rounded-md p-3 mt-2">
                <span className="text-sm">Your share</span>
                <span className="font-bold">${splitTotal.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Eco score */}
        <div className="rounded-lg border bg-green-50 p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-800">
              Eco-Impact Score
            </span>
          </div>
          <p className="text-xs text-green-700 mt-1">
            Your estimated carbon footprint saving: 0.5 kg CO₂
          </p>
        </div>

        <div className="rounded-lg border bg-white p-4 shadow-sm space-y-3">
          <h2 className="font-semibold">Mock Payment</h2>
          <p className="text-xs text-muted-foreground">
            Review your bill, then complete the simulated card payment below.
          </p>
          <input value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="Name on card" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
          <input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="Card number" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="MM/YY" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
            <input value={cvv} onChange={(e) => setCvv(e.target.value)} placeholder="CVV" className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
          </div>
        </div>

        {/* Pay button */}
        <button
          onClick={payBill}
          disabled={paying || allItems.length === 0}
          className="w-full flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <CreditCard className="h-4 w-4" />
          {paying ? "Processing..." : "Pay Now"}
        </button>
      </div>
    </div>
  );
}
