export type PiiType = "email" | "upi" | "card" | "aadhaar" | "pan" | "phone";

export interface PiiHit {
  type: PiiType;
  value: string;
  start: number;
  end: number;
}

export interface MaskOptions {
  char?: string;
  only?: PiiType[];
}

export function findPii(text: string, options?: { only?: PiiType[] }): PiiHit[];
export function maskText(text: string, options?: MaskOptions): string;
export function maskObject<T>(
  value: T,
  options?: MaskOptions & { secretKeys?: RegExp; redacted?: string }
): T;

export const SECRET_KEYS: RegExp;
export function verhoeff(digits: string): boolean;
export function luhn(digits: string): boolean;
