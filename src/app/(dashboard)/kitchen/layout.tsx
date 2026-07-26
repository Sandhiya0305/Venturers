import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChefHat, LogOut } from "lucide-react";

export default async function KitchenLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase
        .from("users")
        .select("role, email")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  if (!user || profile?.role !== "kitchen") {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r bg-card p-4 flex flex-col">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Tableside</h1>
          <p className="text-xs text-muted-foreground">Kitchen Station</p>
        </div>

        <nav className="flex-1 space-y-1">
          <Link
            href="/kitchen"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <ChefHat className="h-4 w-4" />
            Order Kanban
          </Link>
        </nav>

        <div className="border-t pt-4">
          <div className="flex items-center gap-3 px-3 py-2">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                <ChefHat className="h-4 w-4" />
              </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">Kitchen Station</p>
              <p className="text-xs text-muted-foreground">Shared</p>
            </div>
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-6">{children}</main>
    </div>
  );
}
