"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User, StaffAttendance } from "@/lib/types";
import { UserPlus, Mail, Trash2, Clock3 } from "lucide-react";

type StaffUser = User;

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [attendance, setAttendance] = useState<StaffAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "floor" as "reception" | "floor",
  });
  const [inviteStatus, setInviteStatus] = useState("");
  const [formError, setFormError] = useState("");
  const supabase = createClient();

  const fetchStaff = useCallback(async () => {
    const [staffRes, attendanceRes] = await Promise.all([
      supabase.from("users").select("*").in("role", ["staff", "reception"]).order("name"),
      supabase.from("staff_attendance").select("*").eq("date", new Date().toISOString().split("T")[0]).order("check_in", { ascending: false }),
    ]);
    setStaff(staffRes.data ?? []);
    setAttendance(attendanceRes.data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStaff();
  }, [fetchStaff]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteStatus("");
    setFormError("");

    if (!form.name.trim() || !form.email.trim()) {
      setFormError("Name and email are required.");
      return;
    }

    // Create user record with invite token
    const token = crypto.randomUUID();
    const { error } = await supabase.from("users").insert({
      name: form.name,
      email: form.email,
      role: form.department === "reception" ? "reception" : "staff",
      department: form.department,
      invite_token: token,
      is_shared: false,
    });

    if (error) {
      setInviteStatus(`Error: ${error.message}`);
      return;
    }

    // In production, send email with invite link
    // For now, show the token
    setInviteStatus(
      `Invite created! Token: ${token}\n\nShare this with ${form.name} to complete registration.`
    );
    setForm({ name: "", email: "", department: "floor" });
    fetchStaff();
  }

  async function removeStaff(id: string) {
    await supabase.from("users").delete().eq("id", id);
    fetchStaff();
  }

  async function checkIn(staffId: string) {
    const today = new Date().toISOString().split("T")[0];
    const { data: existing } = await supabase
      .from("staff_attendance")
      .select("id")
      .eq("staff_id", staffId)
      .eq("date", today)
      .maybeSingle();

    if (existing) {
      await supabase.from("staff_attendance").update({ check_in: new Date().toISOString() }).eq("id", existing.id);
    } else {
      await supabase.from("staff_attendance").insert({ staff_id: staffId, date: today, check_in: new Date().toISOString() });
    }
    fetchStaff();
  }

  async function checkOut(staffId: string) {
    const today = new Date().toISOString().split("T")[0];
    await supabase.from("staff_attendance").update({ check_out: new Date().toISOString() }).eq("staff_id", staffId).eq("date", today);
    fetchStaff();
  }

  if (loading) {
    return <div className="text-muted-foreground">Loading staff...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Staff Management</h2>
          <p className="text-muted-foreground">
            Invite and manage staff members.
          </p>
        </div>
        <button
          onClick={() => setShowInvite(!showInvite)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <UserPlus className="h-4 w-4" />
          Invite Staff
        </button>
      </div>

      {showInvite && (
        <form
          onSubmit={handleInvite}
          className="rounded-lg border bg-card p-4 shadow-sm space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-md border bg-background px-3 py-2 text-sm"
              required
            />
            <input
              placeholder="Email address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-md border bg-background px-3 py-2 text-sm"
              required
            />
            <select
              value={form.department}
              onChange={(e) =>
                setForm({
                  ...form,
                  department: e.target.value as "reception" | "floor",
                })
              }
              className="rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="floor">Serving Staff</option>
              <option value="reception">Reception</option>
            </select>
          </div>
          <button
            type="submit"
            className="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90"
          >
            <Mail className="h-3 w-3" /> Send Invite
          </button>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
          {inviteStatus && (
            <p className="text-sm text-muted-foreground whitespace-pre-wrap bg-muted p-3 rounded-md">
              {inviteStatus}
            </p>
          )}
        </form>
      )}

      <div className="rounded-lg border bg-card shadow-sm divide-y">
        {staff.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            No staff members yet. Invite someone to get started.
          </div>
        ) : (
          staff.map((s) => (
            <div key={s.id} className="flex items-center gap-4 p-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                {s.name?.charAt(0)?.toUpperCase() ?? s.email?.charAt(0)?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">{s.name}</p>
                <p className="text-sm text-muted-foreground">{s.email}</p>
              </div>
              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium capitalize">
                {s.department ?? s.role}
              </span>
              {s.invite_token && (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  Pending
                </span>
              )}
              <button
                onClick={() => removeStaff(s.id)}
                className="rounded-md p-1 text-muted-foreground hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="rounded-lg border bg-card p-4 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4" />
          <h3 className="font-semibold">Today&apos;s Attendance</h3>
        </div>
        <div className="space-y-2">
          {staff.map((member) => {
            const record = attendance.find((row) => row.staff_id === member.id);
            return (
              <div key={member.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm">
                <span>{member.name}</span>
                <div className="flex gap-2 items-center">
                  <button onClick={() => checkIn(member.id)} className="rounded-md border px-2 py-1 text-xs hover:bg-accent">Check In</button>
                  <button onClick={() => checkOut(member.id)} className="rounded-md border px-2 py-1 text-xs hover:bg-accent">Check Out</button>
                  {record && <span className="text-xs text-muted-foreground">Logged</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
