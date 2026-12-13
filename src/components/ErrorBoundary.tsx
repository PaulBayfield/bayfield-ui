// A page that throws shows what went wrong, with Retry, instead of blanking the whole app.
// AppShell wraps each page in one (a new one per location).

import { Component, type ReactNode } from "react";

export class ErrorBoundary extends Component<{ children: ReactNode; message: string; retry: string }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page">
        <div className="card">
          <p className="error-text">{this.props.message}</p>
          <p className="small muted">{this.state.error.message}</p>
          <button className="text-button" style={{ alignSelf: "flex-start" }} onClick={() => this.setState({ error: null })}>
            {this.props.retry}
          </button>
        </div>
      </div>
    );
  }
}
