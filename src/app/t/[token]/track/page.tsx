"use client";

import { useState, useEffect, useCallback, use } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderItem, MenuItem } from "@/lib/types";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface SessionData {
  sessionId: string;
  tableId: string;
  tableNumber: number;
  qrToken: string;
}

interface OrderWithItems extends Order {
  order_items?: (OrderItem & { menu_item?: MenuItem })[];
}

const statusLabels: Record<string, string> = {
  placed: "Order Received",
  accepted: "Preparing",
  preparing: "Preparing",
  ready: "Almost there",
  served: "Served",
  closed: "Completed",
};

const statusColors: Record<string, string> = {
  placed: "bg-yellow-100 text-yellow-800",
  accepted: "bg-blue-100 text-blue-800",
  preparing: "bg-blue-100 text-blue-800",
  ready: "bg-green-100 text-green-800",
  served: "bg-gray-100 text-gray-800",
  closed: "bg-gray-100 text-gray-600",
};

export default function CustomerTrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [waiterRequested, setWaiterRequested] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const fetchOrders = useCallback(async (sessionId: string) => {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*, menu_items(*))")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false });

    const normalized = (data ?? []).map((ord: any) => ({
      ...ord,
      order_items: ord.order_items?.map((item: any) => ({
        ...item,
        menu_item: item.menu_items ?? item.menu_item,
      })),
    }));

    setOrders(normalized);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetch("/api/customer-session")
      .then((res) => res.json())
      .then((payload) => {
        const data = payload.session ?? null;
        setSessionData(data);
        if (data) {
          fetchOrders(data.sessionId);
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, [fetchOrders, supabase]);

  useEffect(() => {
    if (!sessionData) return;
    const channel = supabase
      .channel("customer-track")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `session_id=eq.${sessionData.sessionId}` },
        () => fetchOrders(sessionData.sessionId)
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [sessionData, fetchOrders]);

  async function callWaiter() {
    if (!sessionData) return;
    setWaiterRequested(true);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading orders...</div>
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
            onClick={() => {}}
            className="text-sm font-medium text-primary border-b-2 border-primary pb-1 whitespace-nowrap"
          >
            Track Order
          </button>
          <button
            onClick={() => router.push(`/t/${token}/bill`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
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

      {/* Orders list */}
      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        <button
          onClick={callWaiter}
          disabled={waiterRequested}
          className="w-full rounded-md border bg-white px-4 py-3 text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          {waiterRequested ? "Waiter Notified" : "Call Waiter"}
        </button>
        {orders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No orders yet.</p>
            <button
              onClick={() => router.push(`/t/${token}/menu`)}
              className="mt-4 text-sm font-medium text-primary hover:underline"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className="rounded-lg border bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted-foreground">
                  {new Date(order.created_at).toLocaleTimeString()}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                    statusColors[order.status]
                  )}
                >
                  {statusLabels[order.status] ?? order.status}
                </span>
              </div>

              {order.order_items && (
                <div className="space-y-2">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-sm">
                      <span>
                        {item.quantity}x {item.menu_item?.name}
                      </span>
                      <span className="text-muted-foreground">
                        ${((item.menu_item?.price ?? 0) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Progress bar */}
              <div className="mt-3 flex gap-1">
                {["placed", "accepted", "preparing", "ready", "served"].map(
                  (stage, i) => {
                    const stageOrder = ["placed", "accepted", "preparing", "ready", "served"];
                    const currentIdx = stageOrder.indexOf(order.status);
                    const isActive = i <= currentIdx;
                    return (
                      <div
                        key={stage}
                        className={cn(
                          "h-1.5 flex-1 rounded-full",
                          isActive ? "bg-primary" : "bg-muted"
                        )}
                      />
                    );
                  }
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
