export function normalizeSmtpUser(user: string): string {
  return user.trim();
}

export function normalizeSmtpPass(pass: string): string {
  return pass.replace(/\s/g, '');
}

export function isSmtpConfigured(user: string, pass: string): boolean {
  return Boolean(user && user.includes('@') && pass);
}
