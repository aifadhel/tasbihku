import { Component, type ComponentChildren, Fragment, type VNode } from 'preact';
import { t } from '../shared/i18n.js';

interface BoundaryProps {
  featureSlot: string;
  children?: ComponentChildren;
}

interface BoundaryState {
  hasError: boolean;
  resetKey: number;
}

/**
 * Isolates feature slot rendering failures with an accessible retry control.
 */
export class FeatureErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { hasError: false, resetKey: 0 };

  static getDerivedStateFromError(): Partial<BoundaryState> {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown): void {
    console.error(`Slot "${this.props.featureSlot}" crashed:`, error);
  }

  private handleReset = (): void => {
    this.setState((prev) => ({ hasError: false, resetKey: prev.resetKey + 1 }));
  };

  override render(): VNode | ComponentChildren {
    if (this.state.hasError) {
      return (
        <div class="card" role="alert" data-part="slot-error">
          <p class="body-medium">{`${t('modal_backup_error_title')}: ${this.props.featureSlot}`}</p>
          <button type="button" class="btn btn-text" onClick={this.handleReset}>
            {t('btn_reset')}
          </button>
        </div>
      );
    }
    return <Fragment key={this.state.resetKey}>{this.props.children}</Fragment>;
  }
}
