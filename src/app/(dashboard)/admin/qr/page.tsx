"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Table } from "@/lib/types";
import { Download, RefreshCw } from "lucide-react";
import QRCode from "qrcode";

export default function AdminQrPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});
  const supabase = createClient();

  const fetchTables = useCallback(async () => {
    const { data } = await supabase.from("tables").select("*").order("table_number");
    setTables(data ?? []);
    setLoading(false);
    if (data && data.length > 0) {
      await generateQrCodes(data);
    }
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTables();
  }, [fetchTables]);

  async function generateQrCodes(tableData: Table[]) {
    const images: Record<string, string> = {};
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    for (const table of tableData) {
      const url = `${baseUrl}/t/${table.qr_token}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 256,
        margin: 2,
        color: { dark: "#1a1a2e", light: "#ffffff" },
      });
      images[table.id] = dataUrl;
    }
    setQrImages(images);
  }

  function downloadQr(tableId: string, tableNumber: number) {
    const link = document.createElement("a");
    link.download = `table-${tableNumber}-qr.png`;
    link.href = qrImages[tableId];
    link.click();
  }

  function downloadAll() {
    tables.forEach((table) => {
      setTimeout(() => downloadQr(table.id, table.table_number), 100);
    });
  }

  async function regenerateTable(table: Table) {
    const qrToken = crypto.randomUUID();
    await supabase.from("tables").update({ qr_token: qrToken }).eq("id", table.id);
    const updated = tables.map((row) => (row.id === table.id ? { ...row, qr_token: qrToken } : row));
    setTables(updated);
    await generateQrCodes(updated);
  }

  async function regenerateAll() {
    for (const table of tables) {
      await regenerateTable(table);
    }
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading QR codes...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">QR Codes</h2>
          <p className="text-muted-foreground">
            Download table-specific QR codes for customer ordering.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={regenerateAll}
            className="flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            <RefreshCw className="h-4 w-4" />
            Regenerate
          </button>
          <button
            onClick={downloadAll}
            className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Download className="h-4 w-4" />
            Download All
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => (
          <div
            key={table.id}
            className="rounded-lg border bg-card p-4 shadow-sm flex flex-col items-center"
          >
            {qrImages[table.id] ? (
              <img
                src={qrImages[table.id]}
                alt={`QR code for Table ${table.table_number}`}
                className="w-48 h-48"
              />
            ) : (
              <div className="w-48 h-48 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
                Generating...
              </div>
            )}
            <p className="mt-3 font-semibold">Table {table.table_number}</p>
            <p className="text-xs text-muted-foreground">
              Capacity: {table.capacity}
            </p>
            <button
              onClick={() => downloadQr(table.id, table.table_number)}
              className="mt-3 flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent"
            >
              <Download className="h-3 w-3" /> Download
            </button>
            <button
              onClick={() => regenerateTable(table)}
              className="mt-2 flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent"
            >
              <RefreshCw className="h-3 w-3" /> New Token
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
