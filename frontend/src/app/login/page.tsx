import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-linear-to-b from-amber-50 via-orange-50 to-sky-100 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-white/60 bg-white/80 p-8 shadow-xl backdrop-blur">
        <div className="mb-6 space-y-1">
          <p className="text-xs font-semibold tracking-widest text-amber-600 uppercase">
            Levitax office
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-slate-600">
            Sign in and your AI tax team will be waiting at their desks.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
