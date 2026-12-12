import { Component } from "react";
import type { ReactNode } from "react";

export class DashboardErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }

    return (
      <main className="grid min-h-dvh place-items-center bg-muted/30 px-6 py-12">
        <div className="max-w-sm text-center">
          <h1 className="text-xl font-semibold">Couldn’t load your workspace</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Reload the page to try again.
          </p>
          <button
            type="button"
            className="mt-5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </div>
      </main>
    );
  }
}
