"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Table, Session, Order, OrderItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Clock, CheckCircle, UtensilsCrossed } from "lucide-react";

interface TableWithOrders extends Table {
  session?: Session;
  orders?: (Order & { order_items?: OrderItem[] })[];
}

export default function StaffFloorPage() {
  const [tables, setTables] = useState<TableWithOrders[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    fetchData();
    const channel = supabase
      .channel("staff-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData())
      .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  async function fetchData() {
    const { data: tablesData } = await supabase
      .from("tables")
      .select("*")
      .eq("booking_status", "occupied")
      .order("table_number");

    if (!tablesData) {
      setLoading(false);
      return;
    }

    const tablesWithDetails = await Promise.all(
      tablesData.map(async (table) => {
        const { data: session } = await supabase
          .from("sessions")
          .select("*")
          .eq("table_id", table.id)
          .eq("status", "active")
          .single();

        let orders: (Order & { order_items?: OrderItem[] })[] = [];
        if (session) {
          const { data: ordersData } = await supabase
            .from("orders")
            .select("*, order_items(*, menu_items(*))")
            .eq("session_id", session.id)
            .order("created_at", { ascending: false });
          orders = ordersData ?? [];
        }

        return { ...table, session, orders };
      })
    );

    setTables(tablesWithDetails);
    setLoading(false);
  }

  async function markServed(orderId: string) {
    await supabase
      .from("orders")
      .update({ status: "served" })
      .eq("id", orderId);
    fetchData();
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading tables...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">My Tables</h2>
        <p className="text-muted-foreground">
          Active tables with live orders.
        </p>
      </div>

      {tables.length === 0 ? (
        <div className="rounded-lg border bg-card p-12 text-center shadow-sm">
          <UtensilsCrossed className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No active tables right now.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tables.map((table) => (
            <div
              key={table.id}
              className="rounded-lg border bg-card p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-lg font-bold">Table {table.table_number}</p>
                  {table.session && (
                    <p className="text-sm text-muted-foreground">
                      {table.session.guest_name} · Party of {table.session.party_size} · Since{" "}
                      {new Date(table.session.started_at).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>

              {table.orders && table.orders.length > 0 ? (
                <div className="space-y-2">
                  {table.orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-md bg-muted p-3"
                    >
                      <div className="flex items-center justify-between mb-2">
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
                        {order.status === "ready" && (
                          <button
                            onClick={() => markServed(order.id)}
                            className="rounded-md bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700"
                          >
                            Mark Served
                          </button>
                        )}
                      </div>
                      {order.order_items && (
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
                <p className="text-sm text-muted-foreground">No orders yet.</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
