import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application error caught by ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#090E1A] p-6 text-slate-100">
          <div className="max-w-md w-full rounded-xl border border-slate-800 bg-slate-900/90 p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-semibold text-slate-50">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-400">
              StudyLab ran into an unexpected error while syncing your data. Reloading usually resolves this right away.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
            >
              Reload StudyLab
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
