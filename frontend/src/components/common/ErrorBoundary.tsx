import { Component, type ReactNode } from 'react';
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="empty-state min-h-screen justify-center"><p className="eyebrow">A small interruption</p><h1 className="text-3xl">Let’s reopen your workspace.</h1><p>Something prevented this page from loading. Your saved records are still on the server.</p><a className="text-link" href="/">Reload your workspace →</a></div>;
    return this.props.children;
  }
}
