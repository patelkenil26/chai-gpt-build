import React from "react";
import { HistoryIcon, ShieldCheckIcon, SparklesIcon, ZapIcon } from "lucide-react";

import { AuthThemeToggle } from "@/features/auth/components/auth-theme-toggle";

const HIGHLIGHTS = [
  {
    icon: ZapIcon,
    title: "Real-time Streaming",
    description: "Instant token-by-token responses with Markdown & code highlighting.",
  },
  {
    icon: HistoryIcon,
    title: "Persistent Threads",
    description: "Auto-titled chats saved in PostgreSQL—pin, rename, or revisit anytime.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Private Workspace",
    description: "Every conversation is scoped securely to your authenticated account.",
  },
] as const;

/**
 * Split-screen layout for authentication pages featuring ChaiGPT branding and preview.
 */
const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <section className="grid min-h-dvh w-full bg-background lg:grid-cols-2">
      {/* Left showcase panel (desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r bg-muted/30 p-10 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_55%),radial-gradient(circle_at_bottom_right,color-mix(in_oklch,var(--primary)_10%,transparent),transparent_50%)]"
        />

        {/* Brand mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <SparklesIcon className="size-4" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight">ChaiGPT</p>
            <p className="text-xs text-muted-foreground">AI Workspace</p>
          </div>
        </div>

        {/* Hero + mini preview */}
        <div className="relative z-10 my-auto max-w-lg space-y-8 py-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-2xs backdrop-blur-sm">
              <SparklesIcon className="size-3 text-primary" />
              Fast · Streaming · Persistent
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground xl:text-4xl">
              Your focused workspace for everyday AI conversations.
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Brainstorm ideas, debug code, and organize every conversation in one clean interface built for speed.
            </p>
          </div>

          {/* Mini chat preview card */}
          <div className="space-y-3 rounded-2xl border bg-card/90 p-5 shadow-sm backdrop-blur-sm">
            <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-secondary px-3.5 py-2 text-xs text-secondary-foreground">
              Explain Next.js Server Actions in one line.
            </div>
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <SparklesIcon className="size-3.5" />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Server Actions are async functions that run securely on the server and can be called directly from React components without writing separate REST endpoints.
              </p>
            </div>
          </div>

          {/* Feature list */}
          <div className="grid gap-4">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border bg-background text-primary">
                  <Icon className="size-3.5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{title}</p>
                  <p className="text-xs text-muted-foreground">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-muted-foreground">
          ChaiGPT · Real-time AI Assistant
        </p>
      </aside>

      {/* Right sign-in panel */}
      <div className="flex min-h-dvh flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <SparklesIcon className="size-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">ChaiGPT</span>
          </div>
          <AuthThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="w-full max-w-[420px] space-y-6">
            <div className="space-y-1.5 text-center">
              <h2 className="text-2xl font-semibold tracking-tight">
                Welcome back
              </h2>
              <p className="text-sm text-muted-foreground">
                Sign in to continue to your ChaiGPT workspace
              </p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AuthLayout;
