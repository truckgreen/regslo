import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0c0a0b] px-6 text-center text-[#f7f1eb]">
          <h1 className="font-display text-3xl font-semibold">Algo salió mal</h1>
          <p className="mt-3 max-w-md text-sm text-[#b9a9a4]">
            No te preocupes: tus recuerdos siguen seguros. Recarga la página para volver a
            intentarlo.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 min-h-[44px] rounded-full bg-[#e14d6a] px-6 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
          >
            Recargar página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
