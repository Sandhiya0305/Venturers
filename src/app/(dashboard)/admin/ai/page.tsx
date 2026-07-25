export default function AdminAiPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">AI Insights</h2>
        <p className="text-muted-foreground">
          Demand prediction, restock suggestions, and surge pricing recommendations.
        </p>
      </div>

      <div className="rounded-lg border bg-amber-50 p-4 text-sm text-amber-800">
        <strong>Note:</strong> All AI predictions are computed from historical
        order-velocity and prep-time data, not live ingredient stock (out of scope
        for this build). Labeled as &quot;trend simulation&quot; in-app.
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Demand Forecast</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Predicted high-demand items for the next service period.
          </p>
          <div className="h-48 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            No prediction data yet — requires order history.
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Restock List</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Auto-generated purchasing suggestions based on consumption trends.
          </p>
          <div className="h-48 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            No restock data yet — requires order history.
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Wastage Risk Score</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Probability of food waste per item based on prep vs. order patterns.
          </p>
          <div className="h-48 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            No wastage data yet — requires order history.
          </div>
        </div>

        <div className="rounded-lg border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Surge Pricing Suggestions</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Dynamic discount recommendations on perishable items near end-of-day.
          </p>
          <div className="h-48 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
            No pricing data yet — requires order history.
          </div>
        </div>
      </div>
    </div>
  );
}
