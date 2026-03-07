type VerifySession = {
  zaloUserId: string;
  customerId: string;
  otp: string;
  expiresAt: number;
  attempts: number;
  verified: boolean;
};

const sessions = new Map<string, VerifySession>();

function key(zaloUserId: string): string {
  return `zv:${zaloUserId}`;
}

export function startVerification(zaloUserId: string, customerId: string): { otpHint: string; expiresInSec: number } {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + 5 * 60 * 1000;
  sessions.set(key(zaloUserId), { zaloUserId, customerId, otp, expiresAt, attempts: 0, verified: false });
  return { otpHint: `***${otp.slice(-3)}`, expiresInSec: 300 };
}

export function confirmVerification(zaloUserId: string, otp: string): { ok: boolean; reason?: string } {
  const s = sessions.get(key(zaloUserId));
  if (!s) return { ok: false, reason: 'SESSION_NOT_FOUND' };
  if (Date.now() > s.expiresAt) return { ok: false, reason: 'SESSION_EXPIRED' };
  if (s.attempts >= 5) return { ok: false, reason: 'TOO_MANY_ATTEMPTS' };
  s.attempts += 1;
  if (s.otp !== otp) return { ok: false, reason: 'INVALID_OTP' };
  s.verified = true;
  return { ok: true };
}

export function getVerifiedCustomer(zaloUserId: string): string | null {
  const s = sessions.get(key(zaloUserId));
  if (!s) return null;
  if (!s.verified) return null;
  if (Date.now() > s.expiresAt) return null;
  return s.customerId;
}
