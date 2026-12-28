import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface StudioErrorBoundaryProps {
  resetKey?: string;
  children: React.ReactNode;
}

interface StudioErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class StudioErrorBoundary extends React.Component<
  StudioErrorBoundaryProps,
  StudioErrorBoundaryState
> {
  constructor(props: StudioErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): StudioErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidUpdate(prevProps: StudioErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="studio-deck lux-card rounded-island p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#4D2A24] border-2 border-red-500/45 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-red-300" />
          </div>
          <div className="space-y-1">
            <h2 className="text-[1.125rem] font-bold text-ink">This View Hit a Quick Snag</h2>
            <p className="text-[0.84375rem] text-ink-secondary max-w-md mx-auto leading-relaxed">
              Your progress is completely safe. Reload this view to keep going.
            </p>
            {this.state.message && (
              <p className="font-mono text-[0.71875rem] text-red-200 max-w-lg mx-auto">
                {this.state.message}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="champagne-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[0.8125rem] font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reload View</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
