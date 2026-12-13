import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { getAccount } from "../lib/auth-client";
import { BrandLoader } from "./ui/brand-loader";
import { Button } from "./ui/button";

export function GuestRoute({
  children,
  redirectGuests = false,
}: {
  children: ReactNode;
  redirectGuests?: boolean;
}) {
  const [status, setStatus] = useState<"checking" | "guest" | "error">("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAccount(controller.signal)
      .then((account) => {
        if (controller.signal.aborted) {
          return;
        }
        if (account || redirectGuests) {
          window.location.replace(account ? "/dashboard" : "/login");
        } else {
          setStatus("guest");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      });
    return () => controller.abort();
  }, [attempt, redirectGuests]);

  useEffect(() => {
    const recheckRestoredPage = (event: PageTransitionEvent) => {
      if (!event.persisted) {
        return;
      }
      setStatus("checking");
      setAttempt((value) => value + 1);
    };
    window.addEventListener("pageshow", recheckRestoredPage);
    return () => window.removeEventListener("pageshow", recheckRestoredPage);
  }, []);

  if (status === "guest") {
    return children;
  }
  if (status === "checking") {
    return <BrandLoader variant="page" label="Checking your session…" />;
  }

  return (
    <main className="grid min-h-dvh place-content-center gap-4 text-center">
      <p role="alert">Could not check your session. Please try again.</p>
      <Button onClick={() => {
        setStatus("checking");
        setAttempt((value) => value + 1);
      }}>
        Retry
      </Button>
    </main>
  );
}
