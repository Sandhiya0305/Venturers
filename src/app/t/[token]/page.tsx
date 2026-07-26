"use client";

import { useState, useEffect, useCallback, use } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Table, Session } from "@/lib/types";
import { useRouter } from "next/navigation";
import { QrCode } from "lucide-react";

export default function TableEntryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [table, setTable] = useState<Table | null>(null);
  const [existingSession, setExistingSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [partySize, setPartySize] = useState("2");
  const [joining, setJoining] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const resolveTable = useCallback(async () => {
    const { data: tableData, error: tableError } = await supabase
      .from("tables")
      .select("*")
      .eq("qr_token", token)
      .maybeSingle();

    if (tableError || !tableData) {
      setError("Invalid QR code. Please scan again.");
      setLoading(false);
      return;
    }

    setTable(tableData);

    // Check for active session on this table
    const { data: sessionData } = await supabase
      .from("sessions")
      .select("*")
      .eq("table_id", tableData.id)
      .eq("status", "active")
      .maybeSingle();

    if (sessionData) {
      setExistingSession(sessionData);
    }

    setLoading(false);
  }, [supabase, token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    resolveTable();
  }, [resolveTable]);

  async function joinSession(e: React.FormEvent) {
    e.preventDefault();
    if (!table) return;
    const partyCount = parseInt(partySize, 10);
    if (Number.isNaN(partyCount) || partyCount < 1 || partyCount > table.capacity) {
      setError(`Party size must be between 1 and ${table.capacity}.`);
      return;
    }
    setJoining(true);
    setError("");

    let sessionId: string;

    if (existingSession) {
      if (phone && phone !== existingSession.phone) {
        await supabase.from("sessions").update({ phone }).eq("id", existingSession.id);
      }
      sessionId = existingSession.id;
    } else {
      // Create new session
      const { data: newSession, error: sessionError } = await supabase
        .from("sessions")
        .insert({
          table_id: table.id,
          guest_name: name,
          phone: phone || null,
          party_size: partyCount,
          status: "active",
        })
        .select()
        .single();

      if (sessionError || !newSession) {
        setError("Failed to create session. Please try again.");
        setJoining(false);
        return;
      }

      // Mark table as occupied
      await supabase
        .from("tables")
        .update({ booking_status: "occupied" })
        .eq("id", table.id);

      sessionId = newSession.id;
    }

    await fetch("/api/customer-session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
      sessionId,
      tableId: table.id,
      tableNumber: table.table_number,
      qrToken: token,
      }),
    });

    router.push(`/t/${token}/menu`);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (error && !table) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <QrCode className="h-16 w-16 mx-auto text-muted-foreground" />
          <p className="text-lg font-medium">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <QrCode className="h-12 w-12 mx-auto text-primary mb-3" />
          <h1 className="text-2xl font-bold">Tableside</h1>
          {table && (
            <p className="text-muted-foreground mt-1">
              Table {table.table_number} · {table.capacity} seats
            </p>
          )}
        </div>

        {existingSession ? (
          <div className="rounded-lg border bg-card p-6 shadow-sm text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              Welcome back to Table {table?.table_number}!
            </p>
            <p className="font-medium">{existingSession.guest_name}&apos;s table</p>
            <button
              onClick={async () => {
                await fetch("/api/customer-session", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({
                    sessionId: existingSession.id,
                    tableId: table?.id,
                    tableNumber: table?.table_number,
                    qrToken: token,
                  }),
                });
                router.push(`/t/${token}/menu`);
              }}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Join Table
            </button>
          </div>
        ) : (
          <form
            onSubmit={joinSession}
            className="rounded-lg border bg-card p-6 shadow-sm space-y-4"
          >
            <p className="text-sm text-muted-foreground text-center">
              Enter your details to start ordering.
            </p>
            <div>
              <label className="block text-sm font-medium mb-1">Your Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="e.g. Alex"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Optional contact number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Party Size</label>
              <input
                type="number"
                min="1"
                max={table?.capacity ?? 10}
                value={partySize}
                onChange={(e) => setPartySize(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={joining}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {joining ? "Starting..." : "Start Ordering"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
