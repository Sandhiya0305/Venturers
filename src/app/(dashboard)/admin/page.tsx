import { createClient } from "@/lib/supabase/server";
import { DollarSign, Users, Clock, AlertTriangle } from "lucide-react";
import { differenceInMinutes, parseISO } from "date-fns";

async function getKpis(supabase: Awaited<ReturnType<typeof createClient>>) {
  const today = new Date().toISOString().split("T")[0];

  const [ordersRes, sessionsRes, menuRes] = await Promise.all([
    supabase
      .from("orders")
      .select("id, session_id, status, created_at")
      .gte("created_at", `${today}T00:00:00`),
    supabase
      .from("sessions")
      .select("id, status, party_size, started_at, closed_at")
      .gte("started_at", `${today}T00:00:00`),
    supabase
      .from("menu_items")
      .select("id, is_available"),
  ]);

  const orders = ordersRes.data ?? [];
  const sessions = sessionsRes.data ?? [];
  const menu = menuRes.data ?? [];

  const activeSessions = sessions.filter((s) => s.status === "active").length;
  const totalOrders = orders.length;
  const itemsOut = menu.filter((m) => !m.is_available).length;
  const closedSessions = sessions.filter((s) => s.status === "closed" && s.closed_at);
  const avgTurnaround = closedSessions.length
    ? closedSessions.reduce(
        (sum, session) => sum + differenceInMinutes(parseISO(session.closed_at!), parseISO(session.started_at)),
        0
      ) / closedSessions.length
    : 0;

  return {
    activeSessions,
    totalOrders,
    itemsOut,
    totalMenuItems: menu.length,
    avgTurnaround: Math.round(avgTurnaround),
  };
}

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const kpis = await getKpis(supabase);
  const [recentOrdersRes, reviewsRes] = await Promise.all([
    supabase.from("orders").select("id, created_at, status, session_id, sessions(guest_name, table_id, tables(table_number))").order("created_at", { ascending: false }).limit(5),
    supabase.from("reviews").select("id, food_rating, staff_rating, created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  const kpiCards = [
    {
      label: "Active Tables",
      value: kpis.activeSessions,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Orders Today",
      value: kpis.totalOrders,
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Avg Turnaround",
      value: `${kpis.avgTurnaround}m`,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Items Unavailable",
      value: `${kpis.itemsOut}/${kpis.totalMenuItems}`,
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Overview</h2>
        <p className="text-muted-foreground">Today&apos;s restaurant at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border bg-card p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">
                {kpi.label}
              </p>
              <div className={`rounded-full p-2 ${kpi.bg}`}>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
            </div>
            <p className="mt-2 text-3xl font-bold">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4">Recent Orders</h3>
        <div className="space-y-3 text-sm">
          {(recentOrdersRes.data ?? []).map((order: any) => (
            <div key={order.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2">
              <span>{order.sessions?.guest_name ?? order.session_id}</span>
              <span className="text-muted-foreground">{order.status}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4">Today&apos;s Reviews</h3>
        <div className="space-y-3 text-sm">
          {(reviewsRes.data ?? []).map((review: any) => (
            <div key={review.id} className="rounded-md bg-muted px-3 py-2">
              <p>Food {review.food_rating}/5, Staff {review.staff_rating}/5</p>
              <p className="text-xs text-muted-foreground">{new Date(review.created_at).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
