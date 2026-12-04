import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Toast, ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div
          class="toast toast--{{ t.kind }}"
          [attr.role]="t.kind === 'error' ? 'alert' : 'status'"
        >
          <span class="toast__msg">{{ t.message }}</span>
          @if (t.actionLabel) {
            <button type="button" class="toast__action" (click)="run(t)">
              {{ t.actionLabel }}
            </button>
          }
          <button
            type="button"
            class="toast__close"
            (click)="toast.dismiss(t.id)"
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainer {
  protected readonly toast = inject(ToastService);

  protected run(t: Toast): void {
    t.action?.();
    this.toast.dismiss(t.id);
  }
}
