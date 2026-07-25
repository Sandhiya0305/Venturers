"use client";

import { useState, useEffect, use } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MenuItem, OrderItem } from "@/lib/types";
import { useRouter } from "next/navigation";
import { ShoppingCart, Plus, Minus, Send, MessageCircle } from "lucide-react";

interface CartItem {
  menu_item: MenuItem;
  quantity: number;
  notes: string;
}

interface SessionData {
  sessionId: string;
  tableId: string;
  tableNumber: number;
  qrToken: string;
}

export default function CustomerMenuPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [showChat, setShowChat] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const stored = localStorage.getItem("tableside_session");
    if (stored) {
      setSessionData(JSON.parse(stored));
    }
    fetchItems();
  }, []);

  async function fetchItems() {
    const { data } = await supabase
      .from("menu_items")
      .select("*")
      .eq("is_available", true)
      .order("category")
      .order("name");
    setItems(data ?? []);
    setLoading(false);
  }

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menu_item.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menu_item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menu_item: item, quantity: 1, notes: "" }];
    });
  }

  function removeFromCart(itemId: string) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menu_item.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map((c) =>
          c.menu_item.id === itemId ? { ...c, quantity: c.quantity - 1 } : c
        );
      }
      return prev.filter((c) => c.menu_item.id !== itemId);
    });
  }

  function getCartQuantity(itemId: string) {
    return cart.find((c) => c.menu_item.id === itemId)?.quantity ?? 0;
  }

  async function placeOrder() {
    if (!sessionData || cart.length === 0) return;
    setOrdering(true);

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        session_id: sessionData.sessionId,
        status: "placed",
      })
      .select()
      .single();

    if (orderError || !order) {
      setOrdering(false);
      return;
    }

    const orderItems = cart.map((c) => ({
      order_id: order.id,
      menu_item_id: c.menu_item.id,
      quantity: c.quantity,
      notes: c.notes || null,
    }));

    await supabase.from("order_items").insert(orderItems);

    setCart([]);
    setShowCart(false);
    setOrdering(false);
  }

  const cartTotal = cart.reduce(
    (sum, c) => sum + c.menu_item.price * c.quantity,
    0
  );
  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const categories = [...new Set(items.map((i) => i.category))];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Loading menu...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-bold">Table {sessionData?.tableNumber ?? "?"}</h1>
            <p className="text-xs text-muted-foreground">Menu</p>
          </div>
          <button
            onClick={() => setShowCart(true)}
            className="relative rounded-full p-2 hover:bg-accent"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-medium">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="sticky top-[57px] z-10 bg-white border-b">
        <div className="max-w-lg mx-auto px-4 flex gap-4 overflow-x-auto py-2">
          <button
            onClick={() => {}}
            className="text-sm font-medium text-primary border-b-2 border-primary pb-1 whitespace-nowrap"
          >
            Menu
          </button>
          <button
            onClick={() => router.push(`/t/${token}/track`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
          >
            Track Order
          </button>
          <button
            onClick={() => router.push(`/t/${token}/bill`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
          >
            Bill & Split
          </button>
          <button
            onClick={() => router.push(`/t/${token}/review`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
          >
            Review
          </button>
        </div>
      </div>

      {/* Menu items */}
      <div className="max-w-lg mx-auto px-4 py-4 space-y-6">
        {categories.map((cat) => (
          <div key={cat}>
            <h2 className="text-lg font-semibold mb-3 capitalize">{cat}</h2>
            <div className="space-y-3">
              {items
                .filter((i) => i.category === cat)
                .map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {item.description}
                        </p>
                        <div className="flex items-center gap-3 mt-2">
                          <span className="font-semibold">
                            ${item.price.toFixed(2)}
                          </span>
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                            {item.prep_time_minutes} min
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        {getCartQuantity(item.id) > 0 ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-accent"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-sm font-medium">
                              {getCartQuantity(item.id)}
                            </span>
                            <button
                              onClick={() => addToCart(item)}
                              className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-accent"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(item)}
                            className="rounded-full bg-primary h-8 w-8 flex items-center justify-center text-primary-foreground hover:bg-primary/90"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Cart overlay */}
      {showCart && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
          <div className="bg-white rounded-t-2xl w-full max-w-lg max-h-[80vh] overflow-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your Order</h2>
              <button
                onClick={() => setShowCart(false)}
                className="text-sm text-muted-foreground"
              >
                Close
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Your cart is empty.
              </p>
            ) : (
              <>
                <div className="space-y-3">
                  {cart.map((c) => (
                    <div
                      key={c.menu_item.id}
                      className="flex items-center justify-between"
                    >
                      <div>
                        <p className="font-medium text-sm">{c.menu_item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          ${c.menu_item.price.toFixed(2)} × {c.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => removeFromCart(c.menu_item.id)}
                          className="h-6 w-6 rounded-full border flex items-center justify-center"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-sm">{c.quantity}</span>
                        <button
                          onClick={() => addToCart(c.menu_item)}
                          className="h-6 w-6 rounded-full border flex items-center justify-center"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-3 flex items-center justify-between">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-lg">
                    ${cartTotal.toFixed(2)}
                  </span>
                </div>

                <button
                  onClick={placeOrder}
                  disabled={ordering}
                  className="w-full flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {ordering ? "Placing Order..." : "Place Order"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Chatbot widget placeholder */}
      <button
        onClick={() => setShowChat(!showChat)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 z-40"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
      {showChat && (
        <div className="fixed bottom-24 right-6 w-80 rounded-lg border bg-card shadow-xl p-4 z-40">
          <h3 className="font-semibold mb-2">Menu Assistant</h3>
          <p className="text-sm text-muted-foreground">
            Ask me about dietary info, prep times, or recommendations!
          </p>
          <div className="mt-3 h-32 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground">
            Chatbot placeholder
          </div>
        </div>
      )}
    </div>
  );
}
