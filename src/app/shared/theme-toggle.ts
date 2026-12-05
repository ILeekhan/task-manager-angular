import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="theme-toggle"
      [class.is-dark]="isDark()"
      (click)="theme.toggle()"
      [attr.aria-label]="isDark() ? 'Ativar modo Dia' : 'Ativar modo Noite'"
      [attr.aria-pressed]="isDark()"
      [title]="isDark() ? 'Modo Dia' : 'Modo Noite'"
    >
      <span class="theme-toggle__track" aria-hidden="true">
        <span class="theme-toggle__icon">☀️</span>
        <span class="theme-toggle__icon">🌙</span>
        <span class="theme-toggle__thumb"></span>
      </span>
      <span class="theme-toggle__label">{{ isDark() ? 'Noite' : 'Dia' }}</span>
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);
  protected readonly isDark = computed(() => this.theme.theme() === 'dark');
}
