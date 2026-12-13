import React from "react";

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return <div className="m-6 rounded-lg border bg-card p-6">Something went wrong. Refresh and try again.</div>;
    return this.props.children;
  }
}
