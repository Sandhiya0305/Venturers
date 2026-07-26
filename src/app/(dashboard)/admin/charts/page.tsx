import { createClient } from "@/lib/supabase/server";

export default async function AdminChartsPage() {
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("id, created_at, order_items(quantity, menu_items(name, price))")
    .order("created_at", { ascending: false });

  const dailyRevenue = new Map<string, number>();
  const hourlyVolume = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  const itemCounts = new Map<string, number>();

  (orders ?? []).forEach((order: any) => {
    const day = new Date(order.created_at).toLocaleDateString();
    const hour = new Date(order.created_at).getHours();
    const total = (order.order_items ?? []).reduce(
      (sum: number, item: any) => sum + Number(item.quantity ?? 0) * Number(item.menu_items?.price ?? 0),
      0
    );
    dailyRevenue.set(day, (dailyRevenue.get(day) ?? 0) + total);
    hourlyVolume[hour].count += 1;
    (order.order_items ?? []).forEach((item: any) => {
      const name = item.menu_items?.name ?? "Unknown";
      itemCounts.set(name, (itemCounts.get(name) ?? 0) + Number(item.quantity ?? 0));
    });
  });

  const revenueSeries = [...dailyRevenue.entries()].slice(-7);
  const topItems = [...itemCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const peakHours = hourlyVolume.sort((a, b) => b.count - a.count).slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Charts</h2>
        <p className="text-muted-foreground">Actual order volume, revenue, and menu demand.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Revenue Trend</h3>
          <div className="space-y-2">
            {revenueSeries.length === 0 ? (
              <p className="text-sm text-muted-foreground">No revenue data yet.</p>
            ) : revenueSeries.map(([day, total]) => (
              <div key={day} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 text-muted-foreground">{day}</span>
                <div className="h-3 flex-1 rounded-full bg-muted">
                  <div className="h-3 rounded-full bg-primary" style={{ width: `${Math.min(100, (total / Math.max(...revenueSeries.map(([, v]) => v), 1)) * 100)}%` }} />
                </div>
                <span className="w-16 text-right font-medium">${total.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Peak Hours Heatmap</h3>
          <div className="space-y-2">
            {peakHours.map((slot) => (
              <div key={slot.hour} className="flex items-center gap-3 text-sm">
                <span className="w-20 shrink-0 text-muted-foreground">{slot.hour}:00</span>
                <div className="h-3 flex-1 rounded-full bg-muted">
                  <div className="h-3 rounded-full bg-amber-500" style={{ width: `${Math.min(100, (slot.count / Math.max(...peakHours.map((v) => v.count), 1)) * 100)}%` }} />
                </div>
                <span className="w-10 text-right font-medium">{slot.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Top 5 Dishes</h3>
          <div className="space-y-2">
            {topItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No item data yet.</p>
            ) : topItems.map(([name, count]) => (
              <div key={name} className="flex items-center gap-3 text-sm">
                <span className="w-40 shrink-0 text-muted-foreground">{name}</span>
                <div className="h-3 flex-1 rounded-full bg-muted">
                  <div className="h-3 rounded-full bg-green-500" style={{ width: `${Math.min(100, (count / Math.max(...topItems.map(([, v]) => v), 1)) * 100)}%` }} />
                </div>
                <span className="w-10 text-right font-medium">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
