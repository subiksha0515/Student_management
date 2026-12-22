import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred while rendering this view.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Ready for centralized error telemetry once backend integration is connected.
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-lg border border-border bg-card p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-lg font-semibold text-foreground">
                Something went wrong
              </h1>
              <p className="text-sm text-muted-foreground">{this.state.message}</p>
            </div>
            <Button onClick={this.handleReload} className="bg-[#0F2544] text-white hover:bg-[#173663]">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Return to portal
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
