"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { getDashboardPath as getRoleDashboardPath } from "@/lib/auth";
import { debugError } from "@/lib/debug";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

type DemoRole = "admin" | "reception" | "staff" | "kitchen";

interface DemoAccount {
  role: DemoRole;
  email: string;
  password: string;
  description: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "admin",
    email: "admin@test.com",
    password: "testpass123",
    description: "Management Dashboard",
  },
  {
    role: "reception",
    email: "reception@test.com",
    password: "testpass123",
    description: "Reservations & Check-in",
  },
  {
    role: "staff",
    email: "staff@test.com",
    password: "testpass123",
    description: "Floor Operations",
  },
  {
    role: "kitchen",
    email: "kitchen@test.com",
    password: "testpass123",
    description: "Kitchen Orders",
  },
];

// Sanitize error messages to hide API details and provide user-friendly messages
function sanitizeErrorMessage(error: any): string {
  let errorMessage = "";

  if (!error) {
    errorMessage = "An error occurred during authentication. Please try again.";
  } else if (typeof error === "string") {
    errorMessage = error;
  } else if (error.message && typeof error.message === "string") {
    errorMessage = error.message;
  } else if (error.msg && typeof error.msg === "string") {
    errorMessage = error.msg;
  } else if (error.status === 500) {
    errorMessage = "Authentication service error";
  } else {
    errorMessage = JSON.stringify(error);
  }

  // Check for common auth error patterns
  if (
    errorMessage.includes("Invalid login credentials") ||
    errorMessage.includes("invalid login credentials")
  ) {
    return "Invalid email or password";
  }
  if (errorMessage.includes("Email not confirmed")) {
    return "Please confirm your email before signing in";
  }
  if (errorMessage.includes("User not found")) {
    return "Invalid email or password";
  }
  if (errorMessage.includes("500")) {
    return "Authentication service is temporarily unavailable. Please try again.";
  }
  if (errorMessage.includes("Network")) {
    return "Network error. Please check your connection and try again.";
  }
  if (errorMessage.includes("OTP")) {
    return "Invalid or expired authentication code";
  }
  if (errorMessage.includes("CORS") || errorMessage.includes("Origin")) {
    return "Authentication service configuration error. Please contact support.";
  }

  return "An error occurred during authentication. Please try again.";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        debugError("Login Error - signInWithPassword", authError);
        setError(sanitizeErrorMessage(authError));
        setLoading(false);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = user
        ? await supabase
            .from("users")
            .select("role")
            .eq("id", user.id)
            .maybeSingle()
        : { data: null };

      router.push(getRoleDashboardPath(profile?.role));
      router.refresh();
    } catch (err) {
      debugError("Login Error - catch", err);
      setError(sanitizeErrorMessage(err));
      setLoading(false);
    }
  }

  async function quickLogin(account: DemoAccount) {
    setLoading(true);
    setError("");
    setEmail(account.email);
    setPassword(account.password);

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      });

      if (authError) {
        debugError("Quick Login Error", authError);
        setError(sanitizeErrorMessage(authError));
        setLoading(false);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = user
        ? await supabase
            .from("users")
            .select("role")
            .eq("id", user.id)
            .maybeSingle()
        : { data: null };

      router.push(getRoleDashboardPath(profile?.role));
      router.refresh();
    } catch (err) {
      debugError("Quick Login Error - catch", err);
      setError(sanitizeErrorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full mb-6 shadow-lg">
            <LogIn className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Tableside</h1>
          <p className="text-lg text-slate-400">Smart Restaurant Management</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Demo Accounts */}
          <div className="md:col-span-2">
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 shadow-2xl">
              <h2 className="text-xl font-semibold text-white mb-6">Demo Accounts</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.role}
                    onClick={() => quickLogin(account)}
                    disabled={loading}
                    className="group relative overflow-hidden bg-gradient-to-br from-slate-700/50 to-slate-600/50 hover:from-slate-600/70 hover:to-slate-500/70 border border-slate-600/50 hover:border-slate-500/70 rounded-xl p-6 transition-all duration-300 text-left disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/0 to-blue-500/0 group-hover:from-blue-500/10 group-hover:via-blue-500/5 group-hover:to-transparent transition-all duration-300" />
                    <div className="relative">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-white capitalize">
                          {account.role}
                        </h3>
                        {loading ? (
                          <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                        ) : (
                          <span className="text-2xl">→</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-400 mb-3">{account.description}</p>
                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-slate-500">Email:</span>
                          <code className="text-xs text-blue-300 font-mono bg-slate-900/50 px-2 py-1 rounded">
                            {account.email}
                          </code>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-slate-500">Pass:</span>
                          <code className="text-xs text-blue-300 font-mono bg-slate-900/50 px-2 py-1 rounded">
                            {account.password}
                          </code>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Manual Login */}
          <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-8 shadow-2xl h-fit">
            <h2 className="text-xl font-semibold text-white mb-6">Manual Login</h2>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@test.com"
                  className="w-full px-4 py-2.5 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-sm text-red-300">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Sign In
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <p className="text-xs text-blue-300">
                <span className="font-semibold">Demo Mode:</span> All credentials are for testing only.
              </p>
              <p className="text-xs text-blue-300 mt-2">
                <span className="font-semibold">Setup Required:</span> See SETUP_GUIDE.md to configure Supabase and create test users.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-slate-500 text-sm">
          <p>Customers: scan the QR code at your table to access the menu</p>
        </div>
      </div>
    </div>
  );
}
