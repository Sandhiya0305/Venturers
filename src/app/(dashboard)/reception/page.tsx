"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Table, Session } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ReceptionPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    const [tablesRes, sessionsRes] = await Promise.all([
      supabase.from("tables").select("*").order("table_number"),
      supabase.from("sessions").select("*").eq("status", "active"),
    ]);
    setTables(tablesRes.data ?? []);
    setSessions(sessionsRes.data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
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
        ? "occupied"
        : table.booking_status === "occupied"
        ? "reserved"
        : "available";
    await supabase
      .from("tables")
      .update({ booking_status: next })
      .eq("id", table.id);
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
    </div>
  );
}
