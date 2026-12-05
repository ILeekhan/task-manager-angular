/** Regras brasileiras: CPF, telefone, idade e provedores de e-mail. */

export const onlyDigits = (v: string | null | undefined): string => (v ?? '').replace(/\D/g, '');

export function isValidCpf(value: string): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function formatCpf(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

export function maskCpf(value: string): string {
  const d = onlyDigits(value);
  return d.length === 11 ? `***.${d.slice(3, 6)}.***-${d.slice(9)}` : '';
}

/** Celular BR: DDD válido (11–99) + 9 dígitos começando em 9. */
export function isValidPhone(value: string): boolean {
  const d = onlyDigits(value);
  return /^[1-9][1-9]9\d{8}$/.test(d);
}

export function formatPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function maskPhone(value: string): string {
  const d = onlyDigits(value);
  return d.length === 11 ? `(${d.slice(0, 2)}) *****-${d.slice(7)}` : '';
}

/** Idade completa em anos a partir de AAAA-MM-DD. Retorna null se a data for inválida. */
export function ageFrom(isoDate: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const birth = new Date(y, mo - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== mo - 1 || birth.getDate() !== d)
    return null;
  if (birth > today) return null;
  let age = today.getFullYear() - y;
  const beforeBirthday =
    today.getMonth() < mo - 1 || (today.getMonth() === mo - 1 && today.getDate() < d);
  if (beforeBirthday) age--;
  return age;
}

export const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export type SocialProvider = 'google' | 'microsoft';

export const PROVIDER_DOMAINS: Record<SocialProvider, string[]> = {
  google: ['gmail.com', 'googlemail.com'],
  microsoft: [
    'hotmail.com',
    'hotmail.com.br',
    'outlook.com',
    'outlook.com.br',
    'live.com',
    'msn.com',
  ],
};

export function emailMatchesProvider(email: string, provider: SocialProvider): boolean {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  return EMAIL_RE.test(email.trim()) && PROVIDER_DOMAINS[provider].includes(domain);
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return email;
  const visible = user.slice(0, Math.min(2, user.length));
  return `${visible}${'*'.repeat(Math.max(1, user.length - visible.length))}@${domain}`;
}

export interface PasswordCheck {
  label: string;
  ok: boolean;
}

export function passwordChecks(pw: string): PasswordCheck[] {
  return [
    { label: 'Mínimo de 8 caracteres', ok: pw.length >= 8 },
    { label: 'Letra maiúscula', ok: /[A-Z]/.test(pw) },
    { label: 'Letra minúscula', ok: /[a-z]/.test(pw) },
    { label: 'Número', ok: /\d/.test(pw) },
    { label: 'Símbolo (!@#$…)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

/** Força da senha de 0 (vazia) a 4 (muito forte). */
export function passwordScore(pw: string): number {
  if (!pw) return 0;
  const passed = passwordChecks(pw).filter((c) => c.ok).length;
  if (passed === 5) return pw.length >= 12 ? 4 : 3;
  return passed === 4 ? 2 : 1;
}
