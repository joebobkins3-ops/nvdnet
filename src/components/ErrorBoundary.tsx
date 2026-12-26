import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error): void {
    console.error('NVD Hub ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-[#0D1016] text-slate-100 p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-700 bg-[#141824] p-6 space-y-3">
            <h1 className="text-lg font-bold">Connection issue</h1>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              Reload NVD Hub
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
