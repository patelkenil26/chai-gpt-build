"use client";

import { ClerkLoaded, ClerkLoading, SignIn } from "@clerk/nextjs";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Styled Clerk sign-in card with a loading skeleton and theme-aware CSS variables.
 */
export function SignInCard() {
  return (
    <div className="flex w-full flex-col items-center">
      <ClerkLoading>
        <div className="w-full rounded-2xl border bg-card p-6 shadow-sm">
          <div className="space-y-2 text-center">
            <Skeleton className="mx-auto h-6 w-40" />
            <Skeleton className="mx-auto h-4 w-56" />
          </div>
          <div className="mt-6 space-y-3">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </ClerkLoading>

      <ClerkLoaded>
        <SignIn
          forceRedirectUrl="/"
          appearance={{
            variables: {
              colorPrimary: "var(--primary)",
              colorBackground: "var(--card)",
              colorForeground: "var(--card-foreground)",
              colorMutedForeground: "var(--muted-foreground)",
              colorInput: "var(--background)",
              colorInputForeground: "var(--foreground)",
              borderRadius: "0.75rem",
            },
            elements: {
              rootBox: "w-full",
              cardBox: "w-full shadow-sm border border-border rounded-2xl overflow-hidden",
              card: "w-full bg-card text-card-foreground shadow-none",
              headerTitle: "text-foreground font-semibold tracking-tight",
              headerSubtitle: "text-muted-foreground",
              socialButtonsBlockButton:
                "border border-border bg-background text-foreground hover:bg-muted transition-colors",
              dividerLine: "bg-border",
              dividerText: "text-muted-foreground",
              formFieldLabel: "text-foreground font-medium",
              formFieldInput:
                "bg-background border-border text-foreground focus:ring-2 focus:ring-ring",
              formButtonPrimary:
                "bg-primary text-primary-foreground hover:opacity-90 shadow-xs",
              footerActionLink: "text-primary hover:underline font-medium",
              footer: "bg-muted/30 border-t border-border",
            },
          }}
        />
      </ClerkLoaded>
    </div>
  );
}
