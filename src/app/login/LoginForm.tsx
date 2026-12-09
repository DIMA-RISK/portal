"use client";

import { useActionState, useState } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";
import { authenticate } from "./actions";

export default function LoginForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [state, formAction, pending] = useActionState(
    authenticate.bind(null, mode),
    undefined,
  );

  return (
    <div className="w-full max-w-sm rounded-card border border-brand/20 bg-card p-8 shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-ctrl bg-brand/12 text-brand-2">
          <ShieldCheck size={18} strokeWidth={2} />
        </div>
        <div>
          <p className="text-[0.95rem] font-semibold text-text">DIMA Internal Portal</p>
          <p className="text-[0.72rem] text-text/40">File upload &amp; sharing</p>
        </div>
      </div>

      <div className="mb-6 flex gap-1 border-b border-brand/14">
        {(["login", "signup"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setMode(option)}
            className={`px-4 pb-2 text-[0.82rem] font-semibold transition-colors ${
              mode === option
                ? "border-b-2 border-brand text-brand-3"
                : "border-b-2 border-transparent text-text/50 hover:text-text"
            }`}
          >
            {option === "login" ? "Log in" : "Sign up"}
          </button>
        ))}
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@dima.com"
            className="rounded-ctrl border border-brand/22 bg-canvas/55 px-3.5 py-2.5 text-[0.85rem] text-text placeholder:text-text/30 focus:border-brand focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="••••••••"
            className="rounded-ctrl border border-brand/22 bg-canvas/55 px-3.5 py-2.5 text-[0.85rem] text-text placeholder:text-text/30 focus:border-brand focus:outline-none"
          />
        </div>

        {mode === "signup" && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="full_name" className="text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
                Full Name
              </label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                required
                placeholder="Jane Doe"
                className="rounded-ctrl border border-brand/22 bg-canvas/55 px-3.5 py-2.5 text-[0.85rem] text-text placeholder:text-text/30 focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="role" className="text-[0.68rem] font-semibold uppercase tracking-wider text-text/40">
                Role
              </label>
              <select
                id="role"
                name="role"
                defaultValue="Employee"
                className="rounded-ctrl border border-brand/22 bg-canvas/55 px-3.5 py-2.5 text-[0.85rem] text-text focus:border-brand focus:outline-none"
              >
                <option value="Employee">Employee</option>
                <option value="Manager">Manager</option>
                <option value="CTO">CTO</option>
                <option value="CEO">CEO</option>
              </select>
            </div>
          </>
        )}

        {state?.error && (
          <p className="rounded-ctrl border border-crit/22 bg-crit/14 px-3 py-2 text-[0.78rem] text-crit-text">
            {state.error}
          </p>
        )}
        {state?.message && (
          <p className="rounded-ctrl border border-low/22 bg-low/14 px-3 py-2 text-[0.78rem] text-low-text">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-1 flex items-center justify-center gap-2 rounded-ctrl bg-brand px-4 py-2.5 text-[0.85rem] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {pending && <Loader2 size={15} className="animate-spin" />}
          {mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
    </div>
  );
}
