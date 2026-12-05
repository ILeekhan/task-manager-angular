import {
  ageFrom,
  emailMatchesProvider,
  formatCpf,
  formatPhone,
  isValidCpf,
  isValidPhone,
  maskCpf,
  maskEmail,
  passwordScore,
} from './br';

describe('regras BR', () => {
  it('valida CPF com dígitos verificadores', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCpf('529.982.247-24')).toBe(false);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('123')).toBe(false);
  });

  it('formata e mascara CPF', () => {
    expect(formatCpf('52998224725')).toBe('529.982.247-25');
    expect(formatCpf('5299')).toBe('529.9');
    expect(maskCpf('52998224725')).toBe('***.982.***-25');
  });

  it('valida e formata celular', () => {
    expect(isValidPhone('(11) 91234-5678')).toBe(true);
    expect(isValidPhone('(11) 81234-5678')).toBe(false);
    expect(isValidPhone('(01) 91234-5678')).toBe(false);
    expect(formatPhone('11912345678')).toBe('(11) 91234-5678');
    expect(formatPhone('119')).toBe('(11) 9');
  });

  it('calcula idade considerando o aniversário', () => {
    const today = new Date(2026, 11, 4);
    expect(ageFrom('2008-12-04', today)).toBe(18);
    expect(ageFrom('2008-12-05', today)).toBe(17);
    expect(ageFrom('2030-01-01', today)).toBeNull();
    expect(ageFrom('2001-02-30', today)).toBeNull();
    expect(ageFrom('lixo', today)).toBeNull();
  });

  it('confere domínio do provedor social', () => {
    expect(emailMatchesProvider('ana@gmail.com', 'google')).toBe(true);
    expect(emailMatchesProvider('ana@hotmail.com', 'google')).toBe(false);
    expect(emailMatchesProvider('ana@outlook.com.br', 'microsoft')).toBe(true);
    expect(emailMatchesProvider('ana@gmail.com', 'microsoft')).toBe(false);
  });

  it('mascara e-mail e mede força da senha', () => {
    expect(maskEmail('maria@gmail.com')).toBe('ma***@gmail.com');
    expect(passwordScore('')).toBe(0);
    expect(passwordScore('abc')).toBe(1);
    expect(passwordScore('Abcdefg1')).toBe(2);
    expect(passwordScore('Abcdef1!')).toBe(3);
    expect(passwordScore('Abcdefgh123!')).toBe(4);
  });
});
