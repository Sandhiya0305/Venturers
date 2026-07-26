"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Table, Session, Order, OrderItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Clock, CheckCircle, UtensilsCrossed } from "lucide-react";

interface TableWithOrders extends Table {
  session?: Session | null;
  orders?: (Order & { order_items?: (OrderItem & { menu_item?: { name: string } })[] })[];
}

export default function StaffFloorPage() {
  const [tables, setTables] = useState<TableWithOrders[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    const [tablesRes, sessionsRes] = await Promise.all([
      supabase.from("tables").select("*").eq("booking_status", "occupied").order("table_number"),
      supabase.from("sessions").select("*, orders(*, order_items(*, menu_items(*)))").eq("status", "active"),
    ]);

    const sessionsByTable = new Map<string, any>();
    (sessionsRes.data ?? []).forEach((session: any) => {
      sessionsByTable.set(session.table_id, {
        ...session,
        orders: (session.orders ?? []).map((ord: any) => ({
          ...ord,
          order_items: ord.order_items?.map((item: any) => ({
            ...item,
            menu_item: item.menu_items ?? item.menu_item,
          })),
        })),
      });
    });

    const tablesWithDetails = (tablesRes.data ?? []).map((table) => ({
      ...table,
      session: sessionsByTable.get(table.id) ?? null,
      orders: sessionsByTable.get(table.id)?.orders ?? [],
    }));

    setTables(tablesWithDetails);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
    const channel = supabase
      .channel("staff-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData())
      .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => fetchData())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData, supabase]);

  async function markServed(orderId: string) {
    await supabase
      .from("orders")
      .update({ status: "served" })
      .eq("id", orderId);
    fetchData();
  }

  async function markPreparing(orderId: string) {
    await supabase
      .from("orders")
      .update({ status: "preparing" })
      .eq("id", orderId);
    fetchData();
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading floor status...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Floor Overview</h2>
        <p className="text-muted-foreground">
          Monitor occupied tables and deliver ready orders.
        </p>
      </div>

      {tables.length === 0 ? (
        <div className="rounded-lg border bg-card p-12 text-center text-muted-foreground">
          <UtensilsCrossed className="h-12 w-12 mx-auto mb-3 text-muted-foreground/50" />
          <p className="font-medium text-foreground">No active tables</p>
          <p className="text-sm mt-1">Occupied tables will appear here once guests start sessions.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => (
            <div key={table.id} className="rounded-lg border bg-card p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="font-bold text-lg">Table {table.table_number}</h3>
                  {table.session && (
                    <p className="text-xs text-muted-foreground">
                      {table.session.guest_name} ({table.session.party_size} guests)
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                  Occupied
                </span>
              </div>

              {table.orders && table.orders.length > 0 ? (
                <div className="space-y-2">
                  {table.orders.map((order) => (
                    <div key={order.id} className="rounded-md bg-muted p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                              order.status === "placed" && "bg-yellow-100 text-yellow-800",
                              order.status === "accepted" && "bg-blue-100 text-blue-800",
                              order.status === "preparing" && "bg-blue-100 text-blue-800",
                              order.status === "ready" && "bg-green-100 text-green-800",
                              order.status === "served" && "bg-gray-100 text-gray-800"
                            )}
                          >
                            {order.status === "ready" && <CheckCircle className="h-3 w-3" />}
                            {order.status === "preparing" && <Clock className="h-3 w-3" />}
                            {order.status}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(order.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                        {order.status === "accepted" && (
                          <button
                            onClick={() => markPreparing(order.id)}
                            className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                          >
                            Mark Preparing
                          </button>
                        )}
                        {order.status === "ready" && (
                          <button
                            onClick={() => markServed(order.id)}
                            className="rounded-md bg-green-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700 transition-colors"
                          >
                            Mark Served
                          </button>
                        )}
                      </div>

                      {order.order_items && order.order_items.length > 0 && (
                        <div className="text-sm space-y-1">
                          {order.order_items.map((item) => (
                            <p key={item.id}>
                              {item.quantity}x {item.menu_item?.name}
                              {item.notes && (
                                <span className="text-muted-foreground"> — {item.notes}</span>
                              )}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No orders placed yet.</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
