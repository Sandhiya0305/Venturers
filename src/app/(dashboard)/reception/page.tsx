"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Table, Session } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ReceptionPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [closedSessions, setClosedSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    const [tablesRes, sessionsRes, closedRes] = await Promise.all([
      supabase.from("tables").select("*").order("table_number"),
      supabase.from("sessions").select("*").eq("status", "active"),
      supabase.from("sessions").select("*").eq("status", "closed").order("closed_at", { ascending: false }).limit(12),
    ]);
    setTables(tablesRes.data ?? []);
    setSessions(sessionsRes.data ?? []);
    setClosedSessions(closedRes.data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
    const channel = supabase
      .channel("reception-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "tables" }, () => fetchData())
      .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchData, supabase]);

  async function cycleBookingStatus(table: Table) {
    const next =
      table.booking_status === "available"
        ? "reserved"
        : table.booking_status === "reserved"
        ? "occupied"
        : "available";
    await supabase
      .from("tables")
      .update({ booking_status: next })
      .eq("id", table.id);
    fetchData();
  }

  async function reopenSession(session: Session) {
    await supabase.from("sessions").update({ status: "active", closed_at: null }).eq("id", session.id);
    await supabase.from("tables").update({ booking_status: "occupied" }).eq("id", session.table_id);
    fetchData();
  }

  async function cycleHousekeeping(table: Table) {
    const next =
      table.housekeeping === "clean" ? "needs_cleaning" : "clean";
    await supabase
      .from("tables")
      .update({ housekeeping: next })
      .eq("id", table.id);
    fetchData();
  }

  function getSessionForTable(tableId: string) {
    return sessions.find((s) => s.table_id === tableId);
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading floor plan...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Floor Plan</h2>
        <p className="text-muted-foreground">
          Click tables to cycle status. Active sessions shown inline.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => {
          const session = getSessionForTable(table.id);
          return (
            <div
              key={table.id}
              className={cn(
                "rounded-lg border p-4 shadow-sm transition-colors",
                table.booking_status === "available" && "bg-green-50 border-green-200",
                table.booking_status === "occupied" && "bg-blue-50 border-blue-200",
                table.booking_status === "reserved" && "bg-amber-50 border-amber-200"
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-lg font-bold">Table {table.table_number}</p>
                <span className="text-xs text-muted-foreground">
                  {table.capacity} seats
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <button
                  onClick={() => cycleBookingStatus(table)}
                  className={cn(
                    "w-full rounded-md px-3 py-1.5 font-medium text-left",
                    table.booking_status === "available" && "bg-green-100 text-green-800",
                    table.booking_status === "occupied" && "bg-blue-100 text-blue-800",
                    table.booking_status === "reserved" && "bg-amber-100 text-amber-800"
                  )}
                >
                  {table.booking_status.charAt(0).toUpperCase() + table.booking_status.slice(1)}
                </button>

                <button
                  onClick={() => cycleHousekeeping(table)}
                  className={cn(
                    "w-full rounded-md px-3 py-1.5 font-medium text-left",
                    table.housekeeping === "clean"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  )}
                >
                  {table.housekeeping === "clean" ? "Clean" : "Needs Cleaning"}
                </button>

                {session && (
                  <div className="mt-2 rounded-md bg-white/60 p-2 text-xs space-y-1">
                    <p><strong>Guest:</strong> {session.guest_name}</p>
                    <p><strong>Party:</strong> {session.party_size}</p>
                    <p>
                      <strong>Since:</strong>{" "}
                      {new Date(session.started_at).toLocaleTimeString()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {closedSessions.length > 0 && (
        <div className="rounded-lg border bg-card p-4 shadow-sm space-y-3">
          <h3 className="font-semibold">Closed Sessions</h3>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {closedSessions.map((session) => (
              <div key={session.id} className="rounded-md border p-3">
                <p className="font-medium">{session.guest_name}</p>
                <p className="text-xs text-muted-foreground">Table {session.table_id}</p>
                <button
                  onClick={() => reopenSession(session)}
                  className="mt-3 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  Reopen Session
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
