"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MenuItem } from "@/lib/types";
import { Plus, Trash2, Check, X } from "lucide-react";

export default function AdminMenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    prep_time_minutes: "",
  });
  const [error, setError] = useState("");
  const supabase = createClient();

  const fetchItems = useCallback(async () => {
    const { data } = await supabase
      .from("menu_items")
      .select("*")
      .order("category")
      .order("name");
    setItems(data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchItems();
  }, [fetchItems]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    const prepTime = Number(form.prep_time_minutes);
    if (!form.name.trim() || !form.category.trim() || Number.isNaN(price) || price < 0 || Number.isNaN(prepTime) || prepTime < 1) {
      setError("Enter a name, category, non-negative price, and prep time of at least 1 minute.");
      return;
    }
    setError("");
    await supabase.from("menu_items").insert({
      name: form.name,
      description: form.description,
      price,
      category: form.category,
      prep_time_minutes: prepTime,
      is_available: true,
    });
    setForm({ name: "", description: "", price: "", category: "", prep_time_minutes: "" });
    setShowAdd(false);
    fetchItems();
  }

  async function toggleAvailability(id: string, current: boolean) {
    await supabase
      .from("menu_items")
      .update({ is_available: !current })
      .eq("id", id);
    fetchItems();
  }

  async function deleteItem(id: string) {
    await supabase.from("menu_items").delete().eq("id", id);
    fetchItems();
  }

  const categories = [...new Set(items.map((i) => i.category))];

  if (loading) {
    return <div className="text-muted-foreground">Loading menu...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Menu Management</h2>
          <p className="text-muted-foreground">
            Manage menu items, prices, and availability.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-lg border bg-card p-4 shadow-sm space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              placeholder="Item name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-md border bg-background px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-md border bg-background px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="Price"
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="rounded-md border bg-background px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="Prep time (min)"
              type="number"
              value={form.prep_time_minutes}
              onChange={(e) =>
                setForm({ ...form, prep_time_minutes: e.target.value })
              }
              className="rounded-md border bg-background px-3 py-2 text-sm"
              required
            />
          </div>
          <input
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90"
            >
              <Check className="h-3 w-3" /> Save
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
            >
              <X className="h-3 w-3" /> Cancel
            </button>
          </div>
        </form>
      )}

      {categories.map((cat) => (
        <div key={cat}>
          <h3 className="text-lg font-semibold mb-3 capitalize">{cat}</h3>
          <div className="rounded-lg border bg-card shadow-sm divide-y">
            {items
              .filter((i) => i.category === cat)
              .map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{item.name}</p>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                          item.is_available
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {item.is_available ? "Available" : "Unavailable"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {item.description}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span>${item.price.toFixed(2)}</span>
                      <span>{item.prep_time_minutes} min prep</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        toggleAvailability(item.id, item.is_available)
                      }
                      className={`rounded-md px-2 py-1 text-xs font-medium ${
                        item.is_available
                          ? "bg-red-50 text-red-700 hover:bg-red-100"
                          : "bg-green-50 text-green-700 hover:bg-green-100"
                      }`}
                    >
                      {item.is_available ? "Mark Unavailable" : "Mark Available"}
                    </button>
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
