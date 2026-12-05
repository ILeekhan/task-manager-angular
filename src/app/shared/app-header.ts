import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Avatar } from './avatar';
import { ThemeToggle } from './theme-toggle';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Avatar, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="topbar">
      <a routerLink="/tarefas" class="brand">
        <span class="brand__logo" aria-hidden="true">✓</span>
        <span class="brand__name">Task Manager</span>
      </a>
      <nav class="topbar__nav" aria-label="Principal">
        <a routerLink="/tarefas" routerLinkActive="active" class="topbar__link">Tarefas</a>
        <a routerLink="/perfil" routerLinkActive="active" class="topbar__link">Perfil</a>
      </nav>
      <div class="topbar__right">
        <app-theme-toggle />
        @if (auth.currentUser(); as u) {
          <a routerLink="/perfil" class="topbar__user" [title]="u.name">
            <app-avatar [name]="u.name" [photo]="u.photo" [size]="36" />
            <span class="topbar__name">{{ u.name.split(' ')[0] }}</span>
          </a>
        }
        <button type="button" class="btn btn--ghost btn--sm" (click)="logout()">Sair</button>
      </div>
    </header>
  `,
})
export class AppHeader {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
