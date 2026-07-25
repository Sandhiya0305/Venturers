export default function AdminChartsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Charts</h2>
        <p className="text-muted-foreground">
          Revenue trends, peak hours, and top-selling items.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Revenue Trend</h3>
          <div className="h-64 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            Chart placeholder — revenue over last 7 days
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Peak Hours Heatmap</h3>
          <div className="h-64 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            Chart placeholder — hourly order volume heatmap
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Top 5 Dishes</h3>
          <div className="h-48 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            Chart placeholder — best-selling items this week
          </div>
        </div>
      </div>
    </div>
  );
}
