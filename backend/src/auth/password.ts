import argon2 from "argon2";

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

// Baseline strength check; real complexity scoring (zxcvbn etc.) can be
// swapped in later without touching callers.
export function isPasswordStrongEnough(password: string): boolean {
  return password.length >= 10;
}
