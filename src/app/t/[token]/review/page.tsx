"use client";

import { useState, use } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Star, CheckCircle } from "lucide-react";

interface SessionData {
  sessionId: string;
  tableId: string;
  tableNumber: number;
  qrToken: string;
}

export default function CustomerReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [foodRating, setFoodRating] = useState(0);
  const [staffRating, setStaffRating] = useState(0);
  const [foodSuggestion, setFoodSuggestion] = useState("");
  const [staffSuggestion, setStaffSuggestion] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    const response = await fetch("/api/customer-session");
    const payload = await response.json();
    if (!payload.session) {
      setSubmitting(false);
      return;
    }

    const sessionData: SessionData = payload.session;

    await supabase.from("reviews").insert({
      session_id: sessionData.sessionId,
      food_rating: foodRating,
      staff_rating: staffRating,
      food_suggestion: foodSuggestion || null,
      staff_suggestion: staffSuggestion || null,
    });

    await fetch("/api/customer-session", { method: "DELETE" });

    setSubmitted(true);
    setSubmitting(false);
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <CheckCircle className="h-16 w-16 mx-auto text-green-600" />
          <h1 className="text-2xl font-bold">Thank You!</h1>
          <p className="text-muted-foreground">
            Your feedback helps us serve you better.
          </p>
          <button
            onClick={() => router.push(`/t/${token}/menu`)}
            className="mt-4 text-sm font-medium text-primary hover:underline"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3">
          <h1 className="font-bold">Table Review</h1>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="sticky top-[57px] z-10 bg-white border-b">
        <div className="max-w-lg mx-auto px-4 flex gap-4 overflow-x-auto py-2">
          <button
            onClick={() => router.push(`/t/${token}/menu`)}
            className="text-sm font-medium text-muted-foreground pb-1 whitespace-nowrap"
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
            onClick={() => {}}
            className="text-sm font-medium text-primary border-b-2 border-primary pb-1 whitespace-nowrap"
          >
            Review
          </button>
        </div>
      </div>

      <form
        onSubmit={submitReview}
        className="max-w-lg mx-auto px-4 py-6 space-y-6"
      >
        {/* Food rating */}
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="font-semibold mb-3">Food Quality</h2>
          <div className="flex gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setFoodRating(star)}
                className="p-0.5"
              >
                <Star
                  className={`h-8 w-8 ${
                    star <= foodRating
                      ? "fill-amber-400 text-amber-400"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            value={foodSuggestion}
            onChange={(e) => setFoodSuggestion(e.target.value)}
            placeholder="Any suggestions for our kitchen? (optional)"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
            rows={2}
          />
        </div>

        {/* Staff rating */}
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <h2 className="font-semibold mb-3">Staff Service</h2>
          <div className="flex gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setStaffRating(star)}
                className="p-0.5"
              >
                <Star
                  className={`h-8 w-8 ${
                    star <= staffRating
                      ? "fill-amber-400 text-amber-400"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            value={staffSuggestion}
            onChange={(e) => setStaffSuggestion(e.target.value)}
            placeholder="Any suggestions for our team? (optional)"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
            rows={2}
          />
        </div>

        <button
          type="submit"
          disabled={submitting || foodRating === 0 || staffRating === 0}
          className="w-full rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
}
