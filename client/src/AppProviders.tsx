import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { queryClient } from "@/lib/queryClient";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useInitAuth } from "@/features/auth/hooks";

function AuthBootstrap({ children }: { children: ReactNode }) {
  useInitAuth();
  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TooltipProvider delayDuration={200}>
          <AuthBootstrap>{children}</AuthBootstrap>
          <Toaster
            position="top-right"
            toastOptions={{
              className: "glass-strong !text-foreground",
              style: { background: "var(--popover)", color: "var(--body)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "var(--shadow-elevated)" },
              success: { iconTheme: { primary: "var(--success)", secondary: "var(--surface)" } },
              error: { iconTheme: { primary: "var(--danger)", secondary: "var(--surface)" } },
            }}
          />
        </TooltipProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
