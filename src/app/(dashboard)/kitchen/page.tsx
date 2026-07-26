"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Order, OrderItem, Table, Session } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChefHat, Clock, CheckCircle, ArrowRight } from "lucide-react";

interface OrderWithDetails extends Order {
  order_items?: (OrderItem & {
    menu_items?: { name: string; prep_time_minutes: number };
    menu_item?: { name: string; prep_time_minutes: number };
  })[];
  session?: Session & { tables?: Table; table?: Table };
}

type KanbanColumn = {
  title: string;
  status: Order["status"][];
  color: string;
  icon: React.ReactNode;
};

const columns: KanbanColumn[] = [
  {
    title: "Pending Acceptance",
    status: ["placed"],
    color: "border-yellow-200 bg-yellow-50",
    icon: <Clock className="h-4 w-4 text-yellow-600" />,
  },
  {
    title: "In Progress",
    status: ["accepted", "preparing"],
    color: "border-blue-200 bg-blue-50",
    icon: <ChefHat className="h-4 w-4 text-blue-600" />,
  },
  {
    title: "Ready to Serve",
    status: ["ready"],
    color: "border-green-200 bg-green-50",
    icon: <CheckCircle className="h-4 w-4 text-green-600" />,
  },
];

export default function KitchenPage() {
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    const [ordersRes, sessionsRes] = await Promise.all([
      supabase.from("orders").select("*, order_items(*, menu_items(*))").in("status", ["placed", "accepted", "preparing", "ready"]).order("created_at"),
      supabase.from("sessions").select("*, tables(*)").eq("status", "active"),
    ]);

    if (!ordersRes.data) {
      setOrders([]);
      setLoading(false);
      return;
    }

    const sessionsById = new Map<string, Session & { tables?: Table }>();
    (sessionsRes.data ?? []).forEach((session: any) => {
      sessionsById.set(session.id, session);
    });

    const ordersWithDetails = ordersRes.data.map((order: any) => ({
      ...order,
      order_items: order.order_items?.map((item: any) => ({
        ...item,
        menu_item: item.menu_items ?? item.menu_item,
      })),
      session: sessionsById.get(order.session_id) ?? undefined,
    }));

    setOrders(ordersWithDetails);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
    const channel = supabase
      .channel("kitchen-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData, supabase]);

  async function acceptOrder(orderId: string) {
    await supabase
      .from("orders")
      .update({ status: "accepted" })
      .eq("id", orderId);
    fetchData();
  }

  async function markReady(orderId: string) {
    await supabase
      .from("orders")
      .update({ status: "ready" })
      .eq("id", orderId);
    fetchData();
  }

  function getTableNumber(order: OrderWithDetails): string {
    const table = order.session?.tables ?? order.session?.table;
    if (Array.isArray(table)) return `T${table[0]?.table_number ?? "?"}`;
    if (table && "table_number" in table) return `T${(table as Table).table_number}`;
    return "T?";
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading kitchen kanban...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Kitchen Kanban</h2>
        <p className="text-muted-foreground">
          Orders flow left to right: Pending → In Progress → Ready
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {columns.map((col) => {
          const colOrders = orders.filter((o) =>
            col.status.includes(o.status)
          );
          return (
            <div key={col.title} className={cn("rounded-lg border-2 p-4", col.color)}>
              <div className="flex items-center gap-2 mb-4">
                {col.icon}
                <h3 className="font-semibold text-sm">{col.title}</h3>
                <span className="ml-auto rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium">
                  {colOrders.length}
                </span>
              </div>

              <div className="space-y-3">
                {colOrders.length === 0 ? (
                  <p className="text-center text-xs text-muted-foreground py-8">
                    No orders
                  </p>
                ) : (
                  colOrders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-md bg-white p-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-sm">
                          {getTableNumber(order)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleTimeString()}
                        </span>
                      </div>

                      {order.order_items && (
                        <div className="space-y-1 mb-3">
                          {order.order_items.map((item) => (
                            <p key={item.id} className="text-sm">
                              {item.quantity}x {item.menu_item?.name}
                              {item.notes && (
                                <span className="text-muted-foreground text-xs block">
                                  {item.notes}
                                </span>
                              )}
                            </p>
                          ))}
                        </div>
                      )}

                      {order.status === "placed" && (
                        <button
                          onClick={() => acceptOrder(order.id)}
                          className="w-full flex items-center justify-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                        >
                          Accept Order <ArrowRight className="h-3 w-3" />
                        </button>
                      )}

                      {(order.status === "accepted" || order.status === "preparing") && (
                        <button
                          onClick={() => markReady(order.id)}
                          className="w-full flex items-center justify-center gap-1 rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                        >
                          Mark Ready <CheckCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
