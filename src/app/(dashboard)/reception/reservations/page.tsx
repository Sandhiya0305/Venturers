"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Reservation, Table } from "@/lib/types";

export default function ReceptionReservationsPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [form, setForm] = useState({ table_id: "", guest_name: "", phone: "", party_size: "2", start_time: "" });
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    const [tablesRes, reservationsRes] = await Promise.all([
      supabase.from("tables").select("*").order("table_number"),
      supabase.from("reservations").select("*").order("start_time", { ascending: true }),
    ]);
    setTables(tablesRes.data ?? []);
    setReservations(reservationsRes.data ?? []);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  async function createReservation(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from("reservations").insert({
      table_id: form.table_id,
      guest_name: form.guest_name,
      phone: form.phone,
      party_size: Number(form.party_size),
      start_time: new Date(form.start_time).toISOString(),
      status: "pending",
    });
    setForm({ table_id: "", guest_name: "", phone: "", party_size: "2", start_time: "" });
    fetchData();
  }

  async function updateStatus(id: string, status: Reservation["status"]) {
    await supabase.from("reservations").update({ status }).eq("id", id);
    fetchData();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Reservations</h2>
        <p className="text-muted-foreground">Create, confirm, and complete table bookings.</p>
      </div>

      <form onSubmit={createReservation} className="rounded-lg border bg-card p-4 shadow-sm space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <select value={form.table_id} onChange={(e) => setForm({ ...form, table_id: e.target.value })} className="rounded-md border bg-background px-3 py-2 text-sm" required>
            <option value="">Select table</option>
            {tables.map((table) => <option key={table.id} value={table.id}>Table {table.table_number}</option>)}
          </select>
          <input value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} placeholder="Guest name" className="rounded-md border bg-background px-3 py-2 text-sm" required />
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="rounded-md border bg-background px-3 py-2 text-sm" required />
          <input value={form.party_size} onChange={(e) => setForm({ ...form, party_size: e.target.value })} type="number" min="1" className="rounded-md border bg-background px-3 py-2 text-sm" required />
          <input value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} type="datetime-local" className="rounded-md border bg-background px-3 py-2 text-sm md:col-span-2" required />
        </div>
        <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Add Reservation</button>
      </form>

      <div className="grid gap-3">
        {reservations.map((reservation) => (
          <div key={reservation.id} className="rounded-lg border bg-card p-4 shadow-sm flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-medium">{reservation.guest_name}</p>
              <p className="text-xs text-muted-foreground">Party {reservation.party_size} · {new Date(reservation.start_time).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => updateStatus(reservation.id, "confirmed")} className="rounded-md border px-3 py-1.5 text-xs hover:bg-accent">Confirm</button>
              <button onClick={() => updateStatus(reservation.id, "completed")} className="rounded-md border px-3 py-1.5 text-xs hover:bg-accent">Complete</button>
              <button onClick={() => updateStatus(reservation.id, "cancelled")} className="rounded-md border px-3 py-1.5 text-xs hover:bg-accent">Cancel</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
