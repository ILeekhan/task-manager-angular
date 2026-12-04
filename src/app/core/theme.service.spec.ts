import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('alterna Dia/Noite, aplica no <html> e lembra a escolha', () => {
    localStorage.setItem('tm.theme', '"light"');
    const t = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('light');
    t.toggle();
    TestBed.tick();
    expect(t.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('tm.theme')).toBe('"dark"');
  });
});
