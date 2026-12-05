import { computed, inject, Injectable, signal } from '@angular/core';
import {
  ageFrom,
  EMAIL_RE,
  emailMatchesProvider,
  isValidCpf,
  isValidPhone,
  maskEmail,
  maskPhone,
  onlyDigits,
  passwordChecks,
  SocialProvider,
} from './br';
import { hashPassword, randomDigits, randomHex, randomId, safeEqual, sha256 } from './crypto';
import { readJson, removeKey, writeJson } from './storage';
import { ToastService } from './toast.service';
import { MIN_AGE } from './validators';

export type Provider = 'local' | SocialProvider;
export type Channel = 'email' | 'sms';
export type Purpose = 'login' | 'register' | 'reset';

export interface User {
  id: string;
  name: string;
  email: string;
  cpf: string; // apenas dígitos
  birthDate: string; // AAAA-MM-DD
  phone: string; // apenas dígitos
  photo: string | null; // data URL
  provider: Provider;
  passwordHash: string | null;
  salt: string | null;
  verified: boolean;
  twoFactor: boolean;
  twoFactorChannel: Channel;
  createdAt: string;
}

export type PublicUser = Omit<User, 'passwordHash' | 'salt'>;

export interface ProfileInput {
  name: string;
  cpf: string;
  birthDate: string;
  phone: string;
  photo: string | null;
}

export interface RegisterInput extends ProfileInput {
  email: string;
  password: string;
  twoFactor: boolean;
  twoFactorChannel: Channel;
}

export interface Challenge {
  id: string;
  userId: string;
  purpose: Purpose;
  channel: Channel;
  destination: string; // mascarado
  codeHash: string;
  expiresAt: number;
  resendAt: number;
  attempts: number;
  remember: boolean;
  verified?: boolean;
}

export interface DemoMessage {
  channel: Channel;
  destination: string;
  code: string;
  sentAt: number;
}

export type AuthResult =
  | { status: 'ok' }
  | { status: 'challenge'; channel: Channel; destination: string }
  | { status: 'needs-profile'; provider: SocialProvider; email: string }
  | { status: 'error'; message: string };

interface Session {
  userId: string;
  expiresAt: number;
}

interface Attempts {
  count: number;
  lockedUntil: number;
}

export const CODE_TTL_MS = 5 * 60_000;
export const RESEND_COOLDOWN_MS = 30_000;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_MS = 5 * 60_000;
const SESSION_SHORT_MS = 12 * 3600_000;
const SESSION_LONG_MS = 30 * 24 * 3600_000;

const K = {
  users: 'tm.users',
  session: 'tm.session',
  attempts: 'tm.loginAttempts',
  challenge: 'tm.challenge',
} as const;

const GENERIC_LOGIN_ERROR = 'E-mail ou senha incorretos.';

/**
 * Autenticação 100% no navegador (demonstração, sem back-end).
 * Senhas com PBKDF2 + sal, códigos de verificação com hash, expiração e limite de tentativas,
 * bloqueio temporário contra força bruta e sessão com validade.
 * Para produção, mova estas regras para um servidor (veja README).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly toast = inject(ToastService);

  private readonly users = signal<User[]>(readJson<User[]>(K.users, []));
  private readonly session = signal<Session | null>(this.loadSession());
  readonly challenge = signal<Challenge | null>(
    readJson<Challenge | null>(K.challenge, null, 'session'),
  );
  /** "Caixa de entrada" simulada com o último código enviado. */
  readonly demoMessage = signal<DemoMessage | null>(null);

  readonly currentUser = computed<PublicUser | null>(() => {
    const s = this.session();
    if (!s || s.expiresAt < Date.now()) return null;
    const u = this.users().find((x) => x.id === s.userId);
    return u ? this.toPublic(u) : null;
  });
  readonly isLoggedIn = computed(() => this.currentUser() !== null);

  // ---------- Cadastro ----------

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return this.fail('E-mail inválido.');
    if (!passwordChecks(input.password).every((c) => c.ok)) return this.fail('Senha fraca.');
    const profileError = this.validateProfile(input);
    if (profileError) return this.fail(profileError);
    if (this.findByEmail(email)) return this.fail('Já existe uma conta com este e-mail.');
    if (this.findByCpf(input.cpf)) return this.fail('Este CPF já está cadastrado.');

    const salt = randomHex(16);
    const user: User = {
      ...this.normalizeProfile(input),
      id: randomId(),
      email,
      provider: 'local',
      passwordHash: await hashPassword(input.password, salt),
      salt,
      verified: false,
      twoFactor: input.twoFactor,
      twoFactorChannel: input.twoFactorChannel,
      createdAt: new Date().toISOString(),
    };
    this.saveUsers([...this.users(), user]);
    // Etapa 2: confirmar o e-mail com código.
    return this.startChallenge(user, 'register', 'email', false);
  }

  // ---------- Login com e-mail e senha ----------

  async login(emailRaw: string, password: string, remember: boolean): Promise<AuthResult> {
    const email = emailRaw.trim().toLowerCase();
    const lock = this.lockRemaining(email);
    if (lock > 0)
      return this.fail(`Muitas tentativas. Tente novamente em ${Math.ceil(lock / 60000)} min.`);

    const user = this.findByEmail(email);
    if (!user || !user.passwordHash || !user.salt) {
      // Mesmo custo de tempo para não revelar se o e-mail existe.
      await hashPassword(password, 'timing-pad');
      this.registerFailure(email);
      return this.fail(
        user && user.provider !== 'local'
          ? `Esta conta usa login com ${this.providerName(user.provider)}.`
          : GENERIC_LOGIN_ERROR,
      );
    }
    const hash = await hashPassword(password, user.salt);
    if (!safeEqual(hash, user.passwordHash)) {
      const left = this.registerFailure(email);
      return this.fail(
        left > 0
          ? `${GENERIC_LOGIN_ERROR} ${left} tentativa(s) restante(s).`
          : 'Conta bloqueada por 5 minutos.',
      );
    }
    this.clearFailures(email);
    return this.afterPrimaryAuth(user, remember);
  }

  // ---------- Login social (Google / Microsoft) ----------

  async socialSignIn(
    provider: SocialProvider,
    emailRaw: string,
    remember = true,
  ): Promise<AuthResult> {
    const email = emailRaw.trim().toLowerCase();
    if (!emailMatchesProvider(email, provider)) {
      return this.fail(
        provider === 'google'
          ? 'Use um endereço @gmail.com.'
          : 'Use um endereço @hotmail, @outlook ou @live.',
      );
    }
    const user = this.findByEmail(email);
    if (!user) return { status: 'needs-profile', provider, email };
    return this.afterPrimaryAuth(user, remember);
  }

  async completeSocialProfile(
    provider: SocialProvider,
    emailRaw: string,
    profile: ProfileInput,
  ): Promise<AuthResult> {
    const email = emailRaw.trim().toLowerCase();
    if (!emailMatchesProvider(email, provider))
      return this.fail('E-mail não corresponde ao provedor.');
    if (this.findByEmail(email)) return this.fail('Já existe uma conta com este e-mail.');
    const err = this.validateProfile(profile);
    if (err) return this.fail(err);
    if (this.findByCpf(profile.cpf)) return this.fail('Este CPF já está cadastrado.');

    const user: User = {
      ...this.normalizeProfile(profile),
      id: randomId(),
      email,
      provider,
      passwordHash: null,
      salt: null,
      verified: false,
      twoFactor: true,
      twoFactorChannel: 'sms',
      createdAt: new Date().toISOString(),
    };
    this.saveUsers([...this.users(), user]);
    // O e-mail já é confirmado pelo provedor; confirmamos o celular.
    return this.startChallenge(user, 'register', 'sms', true);
  }

  // ---------- Códigos de verificação ----------

  async verifyCode(code: string): Promise<AuthResult> {
    const ch = this.challenge();
    if (!ch) return this.fail('Nenhuma verificação pendente. Faça login novamente.');
    if (Date.now() > ch.expiresAt) return this.fail('Código expirado. Peça um novo código.');
    if (ch.attempts >= MAX_CODE_ATTEMPTS) {
      this.clearChallenge();
      return this.fail('Tentativas esgotadas. Recomece o processo.');
    }
    const ok = safeEqual(await sha256(`${ch.id}:${code.trim()}`), ch.codeHash);
    if (!ok) {
      const updated = { ...ch, attempts: ch.attempts + 1 };
      this.setChallenge(updated);
      const left = MAX_CODE_ATTEMPTS - updated.attempts;
      if (left <= 0) this.clearChallenge();
      return this.fail(
        left > 0
          ? `Código incorreto. ${left} tentativa(s) restante(s).`
          : 'Tentativas esgotadas. Recomece o processo.',
      );
    }

    const user = this.users().find((u) => u.id === ch.userId);
    if (!user) {
      this.clearChallenge();
      return this.fail('Conta não encontrada.');
    }
    if (ch.purpose === 'reset') {
      this.setChallenge({ ...ch, verified: true });
      return { status: 'ok' };
    }
    if (ch.purpose === 'register' && !user.verified) this.patchUser(user.id, { verified: true });
    this.clearChallenge();
    this.startSession(user.id, ch.remember);
    return { status: 'ok' };
  }

  async resendCode(): Promise<AuthResult> {
    const ch = this.challenge();
    if (!ch) return this.fail('Nenhuma verificação pendente.');
    if (Date.now() < ch.resendAt) {
      return this.fail(`Aguarde ${Math.ceil((ch.resendAt - Date.now()) / 1000)}s para reenviar.`);
    }
    const user = this.users().find((u) => u.id === ch.userId);
    if (!user) return this.fail('Conta não encontrada.');
    return this.startChallenge(user, ch.purpose, ch.channel, ch.remember);
  }

  cancelChallenge(): void {
    this.clearChallenge();
  }

  // ---------- Recuperação de senha ----------

  async requestPasswordReset(emailRaw: string): Promise<AuthResult> {
    const user = this.findByEmail(emailRaw.trim().toLowerCase());
    if (user && user.provider === 'local')
      return this.startChallenge(user, 'reset', 'email', false);
    // Resposta neutra para não revelar contas existentes.
    return { status: 'challenge', channel: 'email', destination: maskEmail(emailRaw.trim()) };
  }

  async resetPassword(newPassword: string): Promise<AuthResult> {
    const ch = this.challenge();
    if (!ch || ch.purpose !== 'reset' || !ch.verified) return this.fail('Verificação necessária.');
    if (!passwordChecks(newPassword).every((c) => c.ok)) return this.fail('Senha fraca.');
    const salt = randomHex(16);
    this.patchUser(ch.userId, {
      salt,
      passwordHash: await hashPassword(newPassword, salt),
      verified: true,
    });
    const email = this.users().find((u) => u.id === ch.userId)?.email;
    if (email) this.clearFailures(email);
    this.clearChallenge();
    return { status: 'ok' };
  }

  // ---------- Perfil ----------

  updateProfile(patch: { name: string; phone: string; photo: string | null }): AuthResult {
    const u = this.currentUser();
    if (!u) return this.fail('Sessão expirada.');
    if (patch.name.trim().length < 3) return this.fail('Nome muito curto.');
    if (!isValidPhone(patch.phone)) return this.fail('Celular inválido.');
    this.patchUser(u.id, {
      name: patch.name.trim(),
      phone: onlyDigits(patch.phone),
      photo: patch.photo,
    });
    return { status: 'ok' };
  }

  setTwoFactor(enabled: boolean, channel: Channel): AuthResult {
    const u = this.currentUser();
    if (!u) return this.fail('Sessão expirada.');
    this.patchUser(u.id, { twoFactor: enabled, twoFactorChannel: channel });
    return { status: 'ok' };
  }

  async changePassword(current: string, next: string): Promise<AuthResult> {
    const u = this.rawCurrent();
    if (!u) return this.fail('Sessão expirada.');
    if (u.passwordHash && u.salt) {
      const hash = await hashPassword(current, u.salt);
      if (!safeEqual(hash, u.passwordHash)) return this.fail('Senha atual incorreta.');
    }
    if (!passwordChecks(next).every((c) => c.ok)) return this.fail('Senha fraca.');
    const salt = randomHex(16);
    this.patchUser(u.id, { salt, passwordHash: await hashPassword(next, salt) });
    return { status: 'ok' };
  }

  async deleteAccount(password: string): Promise<AuthResult> {
    const u = this.rawCurrent();
    if (!u) return this.fail('Sessão expirada.');
    if (u.passwordHash && u.salt) {
      const hash = await hashPassword(password, u.salt);
      if (!safeEqual(hash, u.passwordHash)) return this.fail('Senha incorreta.');
    }
    this.saveUsers(this.users().filter((x) => x.id !== u.id));
    removeKey(`tm.tasks.${u.id}`);
    this.logout();
    return { status: 'ok' };
  }

  logout(): void {
    this.session.set(null);
    removeKey(K.session);
    removeKey(K.session, 'session');
  }

  hasPassword(): boolean {
    return !!this.rawCurrent()?.passwordHash;
  }

  providerName(p: Provider): string {
    return p === 'google' ? 'Google' : p === 'microsoft' ? 'Microsoft' : 'e-mail e senha';
  }

  // ---------- Internos ----------

  private async afterPrimaryAuth(user: User, remember: boolean): Promise<AuthResult> {
    if (!user.verified) {
      const channel: Channel = user.provider === 'local' ? 'email' : 'sms';
      return this.startChallenge(user, 'register', channel, remember);
    }
    if (user.twoFactor) return this.startChallenge(user, 'login', user.twoFactorChannel, remember);
    this.startSession(user.id, remember);
    return { status: 'ok' };
  }

  private async startChallenge(
    user: User,
    purpose: Purpose,
    channel: Channel,
    remember: boolean,
  ): Promise<AuthResult> {
    const id = randomId();
    const code = randomDigits(6);
    const destination = channel === 'email' ? maskEmail(user.email) : maskPhone(user.phone);
    const now = Date.now();
    const pending: Challenge = {
      id,
      userId: user.id,
      purpose,
      channel,
      destination,
      codeHash: await sha256(`${id}:${code}`),
      expiresAt: now + CODE_TTL_MS,
      resendAt: now + RESEND_COOLDOWN_MS,
      attempts: 0,
      remember,
    };
    this.setChallenge(pending);
    this.deliver(channel, destination, code);
    return { status: 'challenge', channel, destination };
  }

  /** Simula o envio (e-mail/SMS). Em produção, o servidor enviaria o código. */
  private deliver(channel: Channel, destination: string, code: string): void {
    this.demoMessage.set({ channel, destination, code, sentAt: Date.now() });
    const via = channel === 'email' ? '📧 E-mail' : '📱 SMS';
    this.toast.show(`${via} (demonstração) para ${destination}: código ${code}`, 'code');
  }

  private startSession(userId: string, remember: boolean): void {
    const s: Session = {
      userId,
      expiresAt: Date.now() + (remember ? SESSION_LONG_MS : SESSION_SHORT_MS),
    };
    this.session.set(s);
    removeKey(K.session);
    removeKey(K.session, 'session');
    writeJson(K.session, s, remember ? 'local' : 'session');
  }

  private loadSession(): Session | null {
    const s =
      readJson<Session | null>(K.session, null, 'local') ??
      readJson<Session | null>(K.session, null, 'session');
    return s && s.expiresAt > Date.now() ? s : null;
  }

  private setChallenge(ch: Challenge): void {
    this.challenge.set(ch);
    writeJson(K.challenge, ch, 'session');
  }

  private clearChallenge(): void {
    this.challenge.set(null);
    this.demoMessage.set(null);
    removeKey(K.challenge, 'session');
  }

  private validateProfile(p: ProfileInput): string | null {
    if (!p.name || p.name.trim().length < 3) return 'Informe seu nome completo.';
    if (!isValidCpf(p.cpf)) return 'CPF inválido.';
    if (!isValidPhone(p.phone)) return 'Celular inválido.';
    const age = ageFrom(p.birthDate);
    if (age === null || age > 120) return 'Data de nascimento inválida.';
    if (age < MIN_AGE) return `Cadastro permitido somente para maiores de ${MIN_AGE} anos.`;
    return null;
  }

  private normalizeProfile(p: ProfileInput) {
    return {
      name: p.name.trim().replace(/\s+/g, ' '),
      cpf: onlyDigits(p.cpf),
      birthDate: p.birthDate,
      phone: onlyDigits(p.phone),
      photo: p.photo,
    };
  }

  private findByEmail(email: string): User | undefined {
    return this.users().find((u) => u.email === email);
  }

  private findByCpf(cpf: string): User | undefined {
    const d = onlyDigits(cpf);
    return this.users().find((u) => u.cpf === d);
  }

  private rawCurrent(): User | undefined {
    const id = this.currentUser()?.id;
    return id ? this.users().find((u) => u.id === id) : undefined;
  }

  private patchUser(id: string, patch: Partial<User>): void {
    this.saveUsers(this.users().map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }

  private saveUsers(list: User[]): void {
    this.users.set(list);
    writeJson(K.users, list);
  }

  private toPublic(u: User): PublicUser {
    const { passwordHash: _h, salt: _s, ...pub } = u;
    return pub;
  }

  private attempts(): Record<string, Attempts> {
    return readJson<Record<string, Attempts>>(K.attempts, {});
  }

  private lockRemaining(email: string): number {
    const a = this.attempts()[email];
    return a ? Math.max(0, a.lockedUntil - Date.now()) : 0;
  }

  /** Retorna quantas tentativas restam antes do bloqueio. */
  private registerFailure(email: string): number {
    const all = this.attempts();
    const a = all[email] ?? { count: 0, lockedUntil: 0 };
    a.count++;
    if (a.count >= MAX_LOGIN_ATTEMPTS) {
      a.lockedUntil = Date.now() + LOCK_MS;
      a.count = 0;
      all[email] = a;
      writeJson(K.attempts, all);
      return 0;
    }
    all[email] = a;
    writeJson(K.attempts, all);
    return MAX_LOGIN_ATTEMPTS - a.count;
  }

  private clearFailures(email: string): void {
    const all = this.attempts();
    delete all[email];
    writeJson(K.attempts, all);
  }

  private fail(message: string): AuthResult {
    return { status: 'error', message };
  }
}
