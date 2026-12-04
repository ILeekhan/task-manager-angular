import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { safeReturnUrl } from './pages/login/login';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('cria o app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('sem login, /tarefas redireciona para o login', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/tarefas');
    expect(TestBed.inject(Router).url).toBe('/login?voltar=%2Ftarefas');
    const el = harness.routeNativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Bem-vindo');
    expect(el.textContent).toContain('Gmail');
    expect(el.textContent).toContain('Hotmail');
  });

  it('tela de cadastro pede CPF, nascimento, celular e foto', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/cadastro');
    const text = (harness.routeNativeElement as HTMLElement).textContent ?? '';
    for (const s of ['CPF', 'Data de nascimento', 'Celular', 'foto', '18 anos', '2 etapas']) {
      expect(text).toContain(s);
    }
  });

  it('/verificar sem desafio pendente volta para o login', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/verificar');
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('bloqueia redirecionamento externo', () => {
    expect(safeReturnUrl('//evil.com')).toBe('/tarefas');
    expect(safeReturnUrl('https://evil.com')).toBe('/tarefas');
    expect(safeReturnUrl('/perfil')).toBe('/perfil');
  });
});
