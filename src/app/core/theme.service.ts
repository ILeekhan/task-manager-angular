import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { readJson, writeJson } from './storage';

export type Theme = 'light' | 'dark';
const KEY = 'tm.theme';

/** Modo Dia/Noite: respeita a preferência do sistema e lembra a escolha do usuário. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  readonly theme = signal<Theme>(this.initial());

  constructor() {
    effect(() => {
      const t = this.theme();
      const root = this.doc.documentElement;
      root.dataset['theme'] = t;
      root.style.colorScheme = t;
      this.doc
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', t === 'dark' ? '#0f1020' : '#ffd6e8');
    });
  }

  toggle(): void {
    this.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  set(theme: Theme): void {
    this.theme.set(theme);
    writeJson(KEY, theme);
  }

  private initial(): Theme {
    const saved = readJson<Theme | null>(KEY, null);
    if (saved === 'light' || saved === 'dark') return saved;
    const prefersDark = this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
}
