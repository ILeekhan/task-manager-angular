import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info' | 'code';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  actionLabel?: string;
  action?: () => void;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  show(
    message: string,
    kind: ToastKind = 'info',
    opts: { duration?: number; actionLabel?: string; action?: () => void } = {},
  ): number {
    const id = ++this.seq;
    this.toasts.update((list) => [...list.slice(-3), { id, kind, message, ...opts }]);
    const duration = opts.duration ?? (kind === 'code' ? 12000 : 4500);
    if (duration > 0) setTimeout(() => this.dismiss(id), duration);
    return id;
  }

  success(msg: string) {
    return this.show(msg, 'success');
  }
  error(msg: string) {
    return this.show(msg, 'error');
  }
  info(msg: string) {
    return this.show(msg, 'info');
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
