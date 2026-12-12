import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./tailwind.css";
import App from "./App.tsx";
import { AuthPage } from "./AuthPage";
import { DashboardErrorBoundary } from "./components/dashboard/DashboardErrorBoundary";
// Entry-only route boundary; the dashboard component itself keeps its own refresh boundary.
// eslint-disable-next-line react-refresh/only-export-components
const DashboardPage = lazy(() =>
  import("./DashboardPage").then((module) => ({ default: module.DashboardPage })),
);
import { isDashboardPath } from "./components/dashboard/navigation";
import { AppToaster } from "./components/AppToaster";
import { BrandLoader } from "./components/ui/brand-loader";

if (window.location.pathname.replace(/\/+$/, "") === "/account") {
  window.history.replaceState(window.history.state, "", "/dashboard");
}
const path = window.location.pathname.replace(/\/+$/, "");
const page =
  path === "/signup" ? (
    <AuthPage mode="signup" />
  ) : path === "/login" ? (
    <AuthPage mode="login" />
  ) : isDashboardPath(path) ? (
    <DashboardErrorBoundary>
      <Suspense fallback={<BrandLoader variant="page" label="Loading your workspace…" />}>
        <DashboardPage />
      </Suspense>
    </DashboardErrorBoundary>
  ) : (
    <App />
  );

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing application root");
}
createRoot(root).render(
  <StrictMode>
    {page}
    <AppToaster />
  </StrictMode>,
);
