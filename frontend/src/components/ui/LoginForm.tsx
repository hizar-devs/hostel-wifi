"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorBox } from "@/components/ui/kit";
import { ApiError } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";

export function LoginForm() {
  const { user, loading, signIn } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [audience, setAudience] = useState<"student" | "staff">("staff");

  useEffect(() => {
    if (!loading && user) router.replace(homeFor(user.role));
  }, [loading, user, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const signedIn = await signIn(username.trim(), password);
      router.replace(homeFor(signedIn.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in.");
      setPassword("");
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full rounded-lg border border-slate-700 bg-[#060d1b] px-3 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#060d1b] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b1528] p-8 shadow-2xl">
        <h1 className="text-2xl font-semibold text-white">HostelNet</h1>
        <p className="mt-1 text-sm text-slate-400">Sign in to manage or view your hostel account.</p>
        <div role="tablist" aria-label="Sign in as" className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-slate-700 bg-[#060d1b] p-1">
          {([["staff", "Warden / Admin"], ["student", "Student"]] as const).map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={audience === value}
              onClick={() => { setAudience(value); setError(null); setUsername(""); setPassword(""); }}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${audience === value ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"}`}>
              {label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {error && <ErrorBox message={error} />}
          <div>
            <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-slate-200">{audience === "student" ? "Student ID or email" : "Username"}</label>
            <input id="username" className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-200">Password</label>
            <input id="password" type="password" className={input} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:bg-blue-900">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        {process.env.NEXT_PUBLIC_DEMO === "1" && (
          <div className="mt-5 rounded-lg border border-slate-700 bg-[#060d1b] p-3">
            <p className="mb-2 text-xs font-medium text-slate-300">Try the demo — pick a role:</p>
            <div className="flex flex-wrap gap-2">
              {([["Administrator", "demo-admin", "staff"], ["Warden", "demo-warden", "staff"], ["Student", "HN-2026-001", "student"]] as const).map(([label, user, tab]) => (
                <button key={label} type="button" onClick={() => { setAudience(tab); setUsername(user); setPassword("demo-password-2026"); setError(null); }}
                  className="rounded-md border border-slate-600 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800">{label}</button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">Password for all demo accounts: demo-password-2026</p>
          </div>
        )}
        <p className="mt-5 text-xs text-slate-500">{audience === "student" ? "Forgot your password? Ask the hostel office to reset it." : "Forgot your password? Ask a hostel administrator to reset it."}</p>
      </div>
    </main>
  );
}
