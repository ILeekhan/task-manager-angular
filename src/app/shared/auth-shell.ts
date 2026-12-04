import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggle } from './theme-toggle';

@Component({
  selector: 'app-auth-shell',
  imports: [ThemeToggle, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth">
      <header class="auth__top">
        <a routerLink="/" class="brand" aria-label="Task Manager — início">
          <span class="brand__logo" aria-hidden="true">✓</span>
          <span class="brand__name">Task Manager</span>
        </a>
        <app-theme-toggle />
      </header>
      <main class="auth__main">
        <section class="card auth__card" [class.auth__card--wide]="wide()">
          <h1 class="title">{{ heading() }}</h1>
          @if (subtitle()) {
            <p class="subtitle">{{ subtitle() }}</p>
          }
          <ng-content />
        </section>
      </main>
    </div>
  `,
})
export class AuthShell {
  readonly heading = input.required<string>();
  readonly subtitle = input('');
  readonly wide = input(false);
}
