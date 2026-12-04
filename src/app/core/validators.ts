import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { ageFrom, EMAIL_RE, isValidCpf, isValidPhone, passwordChecks } from './br';

export const MIN_AGE = 18;

export const cpfValidator: ValidatorFn = (c) =>
  !c.value || isValidCpf(c.value) ? null : { cpf: true };

export const phoneValidator: ValidatorFn = (c) =>
  !c.value || isValidPhone(c.value) ? null : { phone: true };

export const emailValidator: ValidatorFn = (c) =>
  !c.value || EMAIL_RE.test(String(c.value).trim()) ? null : { email: true };

export const adultValidator: ValidatorFn = (c) => {
  if (!c.value) return null;
  const age = ageFrom(c.value);
  if (age === null || age > 120) return { birthDate: true };
  return age >= MIN_AGE ? null : { underage: { age } };
};

export const strongPasswordValidator: ValidatorFn = (c) =>
  !c.value || passwordChecks(c.value).every((p) => p.ok) ? null : { weakPassword: true };

export function matchValidator(field: string, confirm: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(field)?.value;
    const b = group.get(confirm)?.value;
    return a && b && a !== b ? { mismatch: true } : null;
  };
}

/** Mensagem de erro amigável para o primeiro erro do controle. */
export function errorMessage(c: AbstractControl | null): string {
  if (!c || !c.errors || !(c.touched || c.dirty)) return '';
  const e = c.errors;
  if (e['required']) return 'Campo obrigatório.';
  if (e['requiredTrue']) return 'Você precisa aceitar para continuar.';
  if (e['email']) return 'E-mail inválido.';
  if (e['cpf']) return 'CPF inválido.';
  if (e['phone']) return 'Celular inválido. Use DDD + 9 dígitos.';
  if (e['birthDate']) return 'Data de nascimento inválida.';
  if (e['underage']) return `Cadastro permitido somente para maiores de ${MIN_AGE} anos.`;
  if (e['weakPassword']) return 'A senha não atende aos requisitos.';
  if (e['minlength']) return `Mínimo de ${e['minlength'].requiredLength} caracteres.`;
  if (e['maxlength']) return `Máximo de ${e['maxlength'].requiredLength} caracteres.`;
  if (e['pattern']) return 'Formato inválido.';
  return 'Valor inválido.';
}
