import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Last line of defence against a white screen.
 *
 * React unmounts the whole tree on an uncaught render error, so without this a
 * single bad component blanks the page with no explanation. Must be a class:
 * `componentDidCatch` has no hook equivalent.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // A real deployment would forward this to Sentry or similar; the console is
    // where a developer will look in this project.
    console.error('Unhandled render error:', error, info.componentStack);
  }

  override render(): ReactNode {
    const { error } = this.state;

    if (!error) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="max-w-md space-y-4 text-center">
          <div className="bg-destructive/10 text-destructive mx-auto grid size-12 place-items-center rounded-full">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold">Something broke on this page</h1>
            <p className="text-muted-foreground text-sm">
              This is a bug on our side, not something you did. Reloading usually clears it.
            </p>
          </div>

          {/* The message is developer-facing detail, so it is available but not
              shouted; it is what makes a bug report actionable. */}
          <details className="bg-muted/50 rounded-lg border p-3 text-left">
            <summary className="cursor-pointer text-xs font-medium">Technical details</summary>
            <pre className="text-muted-foreground mt-2 overflow-x-auto text-xs">
              {error.message}
            </pre>
          </details>

          <Button onClick={() => window.location.reload()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Reload the page
          </Button>
        </div>
      </div>
    );
  }
}
