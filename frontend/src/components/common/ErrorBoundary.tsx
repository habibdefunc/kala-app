import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan yang tidak terduga.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--kala-bg)] px-6 text-center text-[var(--kala-text)]">
          <div className="max-w-md rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-6">
            <h1 className="text-lg font-bold text-[var(--kala-text)]">
              Terjadi kendala saat menampilkan halaman
            </h1>
            <p className="mt-2 text-sm text-[var(--kala-text-muted)]">{this.state.message}</p>
            <div className="mt-5 flex justify-center gap-2">
              <Button variant="primary" onClick={() => window.location.reload()}>
                Muat ulang
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.assign('/');
                }}
              >
                Ke Beranda
              </Button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
