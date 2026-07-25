export default function ReceptionReservationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Reservations</h2>
        <p className="text-muted-foreground">
          Manage phone and walk-in bookings.
        </p>
      </div>
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <p className="text-sm text-muted-foreground">
          Reservation management will appear here. Walk-in and phone bookings
          create sessions directly, visible on the Floor Plan.
        </p>
      </div>
    </div>
  );
}
