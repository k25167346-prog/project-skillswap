import React from 'react';

interface CanvasBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface CanvasBoundaryState {
  hasError: boolean;
}

export class CanvasBoundary extends React.Component<CanvasBoundaryProps, CanvasBoundaryState> {
  constructor(props: CanvasBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): CanvasBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
