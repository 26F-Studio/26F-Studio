function configuredBase(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const url = new URL(value, window.location.origin);
  if (url.username || url.password || url.search || url.hash) throw new Error('Invalid service URL configuration');
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) {
    throw new Error('Service URLs must use HTTPS (or local development HTTP)');
  }
  return url.href.replace(/\/$/, '');
}

export const tesseraBase = configuredBase(process.env.TESSERA_ORIGIN, window.location.origin);
export const cadenceBase = configuredBase(process.env.CADENCE_ORIGIN, `${window.location.origin}/cadence`);
export const tesseraIssuer = configuredBase(process.env.TESSERA_ISSUER, window.location.origin);
if (new URL(tesseraIssuer).origin !== tesseraIssuer) throw new Error('Tessera issuer must be an exact origin');
export const accountUrl = (path: string) => `${window.location.origin}${path}`;
export const avatarUrl = (path: string | null | undefined) => path ? new URL(path, `${tesseraBase}/`).href : undefined;
