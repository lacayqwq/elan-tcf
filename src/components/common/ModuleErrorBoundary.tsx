import React from 'react';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { isChunkLoadError } from '../../utils/lazyWithRetry';

interface ModuleErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  onBack?: () => void;
  moduleName?: string;
}

interface ModuleErrorBoundaryState {
  hasError: boolean;
  error: unknown;
  reloading: boolean;
}

export class ModuleErrorBoundary extends React.Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  state: ModuleErrorBoundaryState = {
    hasError: false,
    error: null,
    reloading: false,
  };

  static getDerivedStateFromError(error: unknown): Partial<ModuleErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidUpdate(prevProps: ModuleErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null, reloading: false });
    }
  }

  private handleReloadPage = async () => {
    this.setState({ reloading: true });
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.update().catch(() => {})));
      }
    } catch {
      // ignore cache cleanup failures
    } finally {
      window.location.reload();
    }
  };

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, reloading: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const chunkError = isChunkLoadError(this.state.error);
    const title = chunkError
      ? '检测到版本已更新，需要刷新模块'
      : `${this.props.moduleName || '该模块'}加载遇到异常`;
    const errText =
      this.state.error instanceof Error
        ? this.state.error.message
        : typeof this.state.error === 'string'
          ? this.state.error
          : '';

    return (
      <div className="py-14 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl bg-card border border-border p-6 md:p-7 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-terracotta-soft text-terracotta mx-auto flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {chunkError
                ? '应用刚发布新版本，旧缓存分片已失效。你的所有学习进度均安全保存在本地浏览器中，不会丢失。'
                : '请刷新页面或重新尝试。你的本地学习进度不会受到影响。'}
            </p>
            {!chunkError && errText && (
              <p className="text-xs font-mono text-ink-muted bg-paper border border-border rounded-xl px-3 py-2 break-words mt-2">
                {errText}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              disabled={this.state.reloading}
              onClick={this.handleReloadPage}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-cobalt text-white px-4 py-3 text-sm font-semibold hover:bg-cobalt-dark disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${this.state.reloading ? 'animate-spin' : ''}`} />
              <span>{this.state.reloading ? '正在刷新…' : '立即刷新页面'}</span>
            </button>

            <button
              type="button"
              onClick={this.handleRetry}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-ink px-4 py-3 text-sm font-medium hover:bg-paper cursor-pointer"
            >
              <span>重新尝试</span>
            </button>
          </div>

          {this.props.onBack && (
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null, reloading: false });
                this.props.onBack?.();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink pt-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>返回</span>
            </button>
          )}
        </div>
      </div>
    );
  }
}
