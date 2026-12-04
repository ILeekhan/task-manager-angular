import { TestBed } from '@angular/core/testing';
import { AuthService, MAX_LOGIN_ATTEMPTS, RegisterInput } from './auth.service';

const adultBirth = `${new Date().getFullYear() - 30}-05-10`;
const minorBirth = `${new Date().getFullYear() - 16}-05-10`;

const base: RegisterInput = {
  name: 'Maria da Silva',
  cpf: '529.982.247-25',
  birthDate: adultBirth,
  phone: '(11) 91234-5678',
  photo: null,
  email: 'Maria@Email.com',
  password: 'Senha@Forte1',
  twoFactor: true,
  twoFactorChannel: 'email',
};

describe('AuthService', () => {
  let auth: AuthService;
  const code = () => auth.demoMessage()!.code;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.resetTestingModule();
    auth = TestBed.inject(AuthService);
  });

  async function registerAndVerify(input = base) {
    expect((await auth.register(input)).status).toBe('challenge');
    expect((await auth.verifyCode(code())).status).toBe('ok');
  }

  it('cadastra, exige confirmação por código e inicia sessão', async () => {
    const r = await auth.register(base);
    expect(r).toEqual({ status: 'challenge', channel: 'email', destination: 'ma***@email.com' });
    expect(auth.isLoggedIn()).toBe(false);
    expect((await auth.verifyCode(code())).status).toBe('ok');
    expect(auth.currentUser()?.email).toBe('maria@email.com');
    expect(auth.currentUser()?.cpf).toBe('52998224725');
    expect(auth.currentUser()?.verified).toBe(true);
    expect(JSON.stringify(auth.currentUser())).not.toContain('passwordHash');
  });

  it('bloqueia menores de 18, CPF inválido e duplicados', async () => {
    expect(await auth.register({ ...base, birthDate: minorBirth })).toMatchObject({
      status: 'error',
    });
    expect(await auth.register({ ...base, cpf: '123.456.789-00' })).toMatchObject({
      message: 'CPF inválido.',
    });
    expect(await auth.register({ ...base, password: 'fraca' })).toMatchObject({ status: 'error' });
    await auth.register(base);
    expect(await auth.register(base)).toMatchObject({
      message: 'Já existe uma conta com este e-mail.',
    });
    expect(await auth.register({ ...base, email: 'outra@email.com' })).toMatchObject({
      message: 'Este CPF já está cadastrado.',
    });
  });

  it('não salva a senha em texto puro', async () => {
    await auth.register(base);
    expect(localStorage.getItem('tm.users')).not.toContain('Senha@Forte1');
  });

  it('login com 2 etapas pede código', async () => {
    await registerAndVerify();
    auth.logout();
    expect(await auth.login('maria@email.com', 'Senha@Forte1', false)).toMatchObject({
      status: 'challenge',
    });
    expect(auth.isLoggedIn()).toBe(false);
    expect((await auth.verifyCode(code())).status).toBe('ok');
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('login sem 2 etapas entra direto', async () => {
    await registerAndVerify({ ...base, twoFactor: false });
    auth.logout();
    expect(await auth.login('MARIA@email.com ', 'Senha@Forte1', true)).toEqual({ status: 'ok' });
  });

  it('rejeita código errado e esgota tentativas', async () => {
    await auth.register(base);
    const wrong = code() === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i++) {
      expect(await auth.verifyCode(wrong)).toMatchObject({ status: 'error' });
    }
    expect(await auth.verifyCode(wrong)).toMatchObject({
      message: 'Tentativas esgotadas. Recomece o processo.',
    });
    expect(auth.challenge()).toBeNull();
  });

  it('código expira', async () => {
    await auth.register(base);
    const c = code();
    vi.useFakeTimers({ now: Date.now() + 6 * 60_000 });
    try {
      expect(await auth.verifyCode(c)).toMatchObject({
        message: 'Código expirado. Peça um novo código.',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('bloqueia após várias senhas erradas', async () => {
    await registerAndVerify();
    auth.logout();
    for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i++) await auth.login(base.email, 'errada', false);
    expect(await auth.login(base.email, base.password, false)).toMatchObject({ status: 'error' });
  });

  it('login social: primeiro acesso pede perfil, valida domínio', async () => {
    expect(await auth.socialSignIn('google', 'ana@hotmail.com')).toMatchObject({ status: 'error' });
    expect(await auth.socialSignIn('google', 'ana@gmail.com')).toEqual({
      status: 'needs-profile',
      provider: 'google',
      email: 'ana@gmail.com',
    });
    const r = await auth.completeSocialProfile('google', 'ana@gmail.com', {
      name: 'Ana Souza',
      cpf: '529.982.247-25',
      birthDate: adultBirth,
      phone: '(21) 99876-5432',
      photo: null,
    });
    expect(r).toMatchObject({ status: 'challenge', channel: 'sms' });
    expect((await auth.verifyCode(code())).status).toBe('ok');
    expect(auth.currentUser()?.provider).toBe('google');
    auth.logout();
    expect(await auth.login('ana@gmail.com', 'qualquer', false)).toMatchObject({
      message: 'Esta conta usa login com Google.',
    });
  });

  it('recupera a senha com código', async () => {
    await registerAndVerify();
    auth.logout();
    await auth.requestPasswordReset('maria@email.com');
    expect(await auth.resetPassword('Nova@Senha123')).toMatchObject({ status: 'error' });
    await auth.verifyCode(code());
    expect(await auth.resetPassword('Nova@Senha123')).toEqual({ status: 'ok' });
    expect(await auth.login(base.email, 'Nova@Senha123', false)).toMatchObject({
      status: 'challenge',
    });
  });

  it('exclui conta e tarefas', async () => {
    await registerAndVerify();
    const id = auth.currentUser()!.id;
    localStorage.setItem(`tm.tasks.${id}`, '[]');
    expect(await auth.deleteAccount('errada')).toMatchObject({ status: 'error' });
    expect(await auth.deleteAccount(base.password)).toEqual({ status: 'ok' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem(`tm.tasks.${id}`)).toBeNull();
  });
});
