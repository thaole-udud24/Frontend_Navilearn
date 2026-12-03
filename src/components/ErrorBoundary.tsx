import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('Render error caught by ErrorBoundary', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="tw-scope flex min-h-screen items-center justify-center bg-background p-4">
          <div className="flex max-w-md flex-col items-center gap-3 rounded-card border border-border bg-card p-6 text-center shadow-card">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle className="h-6 w-6" />
            </span>
            <h1 className="text-lg font-bold text-foreground">Đã có lỗi xảy ra</h1>
            <p className="text-sm text-muted-foreground">
              Giao diện gặp sự cố ngoài ý muốn. Vui lòng tải lại trang để tiếp tục.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-1 inline-flex h-10 items-center gap-2 rounded-control bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
            >
              <RotateCw className="h-4 w-4" /> Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
