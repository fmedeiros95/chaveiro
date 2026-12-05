export const EXPIRY_WARNING_DAYS = 7;

export function daysLeft(expiresAt: string, now: number): number {
  return Math.ceil((Date.parse(expiresAt) - now) / 86_400_000);
}

export function tokenWarning(expiresAt: string | null, now: number): string | null {
  if (!expiresAt) return null;
  const days = daysLeft(expiresAt, now);
  if (days > EXPIRY_WARNING_DAYS) return null;
  if (days <= 0) return "O token expirou. Gere outro e adicione a conta de novo.";
  return `O token expira em ${days} dia(s).`;
}
