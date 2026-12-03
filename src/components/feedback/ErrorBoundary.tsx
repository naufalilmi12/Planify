import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Terjadi kesalahan pada aplikasi.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.error) {
        readable = `Operasi database (${parsed.operationType ?? 'akses'}) mengalami kendala: ${parsed.error}`;
      }
    } catch {
      // Non-JSON error message
    }
    return {
      hasError: true,
      message: readable,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Planify ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#F7F3EF] dark:bg-[#29242A] text-[#29242A] dark:text-[#F7F3EF] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-[#29242A]/15 dark:border-[#F7F3EF]/16 bg-white dark:bg-[#322C33] p-7 space-y-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#783B4B]/10 dark:bg-[#783B4B]/35 text-[#783B4B] dark:text-[#F7F3EF]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-semibold tracking-tight">
                Terjadi Gangguan Sementara
              </h1>
              <p className="text-sm leading-relaxed text-[#29242A]/72 dark:text-[#F7F3EF]/75">
                {this.state.message}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#783B4B] px-5 py-2.5 text-sm font-medium text-[#F7F3EF] hover:bg-[#66313F] transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Muat Ulang Planify
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
