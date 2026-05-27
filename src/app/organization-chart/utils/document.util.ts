/**
 * Utilitários de CPF/CNPJ: detecção, formatação e validação.
 *
 * Suporta o **CNPJ alfanumérico** (Receita Federal, vigente a partir de 2026):
 * as 12 primeiras posições podem conter letras (A–Z) e dígitos (0–9), e os 2
 * dígitos verificadores finais permanecem numéricos.
 * Ex.: `5C.6M3.KB7/0001-44`.
 */

export type DocumentKind = 'cpf' | 'cnpj' | 'unknown';

/** Remove tudo que não for dígito. */
export function onlyDigits(value: string | undefined | null): string {
  return (value ?? '').replace(/\D/g, '');
}

/** Remove os separadores da máscara, mantendo alfanuméricos em maiúsculas. */
export function stripDocument(value: string | undefined | null): string {
  return (value ?? '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();
}

/** Detecta o tipo do documento (CPF numérico ou CNPJ alfanumérico). */
export function documentKind(value: string | undefined | null): DocumentKind {
  const s = stripDocument(value);
  if (s.length === 11 && /^\d{11}$/.test(s)) return 'cpf';
  // 12 posições alfanuméricas + 2 dígitos verificadores numéricos.
  if (s.length === 14 && /^[0-9A-Z]{12}\d{2}$/.test(s)) return 'cnpj';
  return 'unknown';
}

/** Formata como CPF (000.000.000-00). */
export function formatCpf(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length !== 11) return value;
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

/** Formata como CNPJ (00.000.000/0000-00), aceitando caracteres alfanuméricos. */
export function formatCnpj(value: string): string {
  const s = stripDocument(value).slice(0, 14);
  if (s.length !== 14) return value;
  return s.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
}

/** Formata automaticamente conforme o tipo detectado. */
export function formatDocument(value: string | undefined | null): string {
  if (!value) return '';
  switch (documentKind(value)) {
    case 'cpf':
      return formatCpf(value);
    case 'cnpj':
      return formatCnpj(value);
    default:
      return value;
  }
}

/** Rótulo legível do tipo de documento. */
export function documentLabel(value: string | undefined | null): string {
  switch (documentKind(value)) {
    case 'cpf':
      return 'CPF';
    case 'cnpj':
      return 'CNPJ';
    default:
      return 'Documento';
  }
}

/**
 * Valor numérico de um caractere do CNPJ alfanumérico: ASCII − 48.
 * '0'–'9' → 0–9; 'A'–'Z' → 17–42 (conforme algoritmo da Receita Federal).
 */
function charValue(ch: string): number {
  return ch.charCodeAt(0) - 48;
}

/** Calcula um dígito verificador (módulo 11) sobre os valores e pesos dados. */
function checkDigit(values: number[], weights: number[]): number {
  const sum = values.reduce((acc, v, i) => acc + v * weights[i], 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

/** Valida CPF (11 dígitos) pelos dígitos verificadores. */
export function isValidCpf(value: string | undefined | null): boolean {
  const d = onlyDigits(value);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const nums = d.split('').map(Number);
  const dv1 = checkDigit(nums.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const dv2 = checkDigit(nums.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return dv1 === nums[9] && dv2 === nums[10];
}

/** Valida CNPJ alfanumérico (12 alfanuméricos + 2 DV numéricos). */
export function isValidCnpj(value: string | undefined | null): boolean {
  const s = stripDocument(value);
  if (s.length !== 14 || !/^[0-9A-Z]{12}\d{2}$/.test(s)) return false;
  // Rejeita repetição total (ex.: AAAAAAAAAAAA00).
  if (/^(.)\1{11}\d{2}$/.test(s)) return false;

  const base = s.slice(0, 12).split('').map(charValue);
  const dvInformados = s.slice(12).split('').map(Number);

  const dv1 = checkDigit(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const dv2 = checkDigit(
    [...base, dv1],
    [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  );
  return dv1 === dvInformados[0] && dv2 === dvInformados[1];
}

/** Valida o documento conforme o tipo detectado. */
export function isValidDocument(value: string | undefined | null): boolean {
  switch (documentKind(value)) {
    case 'cpf':
      return isValidCpf(value);
    case 'cnpj':
      return isValidCnpj(value);
    default:
      return false;
  }
}
