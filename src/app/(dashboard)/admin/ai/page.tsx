import { createClient } from "@/lib/supabase/server";

export default async function AdminAiPage() {
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("id, created_at, status, order_items(quantity, menu_items(name, price, prep_time_minutes))")
    .order("created_at", { ascending: false });

  const demandScores = new Map<string, { count: number; prep: number }>();

  (orders ?? []).forEach((order: any) => {
    (order.order_items ?? []).forEach((item: any) => {
      const name = item.menu_items?.name ?? "Unknown";
      const entry = demandScores.get(name) ?? { count: 0, prep: 0 };
      entry.count += Number(item.quantity ?? 0);
      entry.prep = Number(item.menu_items?.prep_time_minutes ?? 0);
      demandScores.set(name, entry);
    });
  });

  const predictions = [...demandScores.entries()]
    .map(([name, entry]) => ({
      name,
      score: entry.count * Math.max(1, 20 - entry.prep),
      count: entry.count,
      prep: entry.prep,
    }))
    .sort((a, b) => b.score - a.score);

  const restock = predictions.slice(0, 5).map((item) => `${item.name} (${item.count} recent orders)`);
  const wasteRisk = predictions.slice(-5).map((item) => `${item.name} - lower demand, watch prep volume`);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">AI Insights</h2>
        <p className="text-muted-foreground">Heuristic demand, restock, and waste signals based on live order history.</p>
      </div>

      <div className="rounded-lg border bg-amber-50 p-4 text-sm text-amber-800">
        <strong>Note:</strong> These are trend simulations derived from order velocity and prep time, not a trained model.
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Demand Forecast</h3>
          <div className="space-y-2 text-sm">
            {predictions.slice(0, 5).map((item) => (
              <div key={item.name} className="rounded-md bg-muted px-3 py-2">
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground">{item.count} recent orders, prep {item.prep} min</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Restock List</h3>
          <div className="space-y-2 text-sm">
            {restock.length === 0 ? <p className="text-muted-foreground">No restock items yet.</p> : restock.map((item) => <p key={item}>{item}</p>)}
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Wastage Risk Score</h3>
          <div className="space-y-2 text-sm">
            {wasteRisk.length === 0 ? <p className="text-muted-foreground">No waste-risk items yet.</p> : wasteRisk.map((item) => <p key={item}>{item}</p>)}
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Surge Pricing Suggestions</h3>
          <p className="text-sm text-muted-foreground mb-4">Use this to discount slow-moving items during low-demand windows.</p>
          <div className="space-y-2 text-sm">
            {predictions.slice(-3).map((item) => (
              <div key={item.name} className="rounded-md bg-muted px-3 py-2">
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground">Suggested limited-time discount during quiet periods.</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
