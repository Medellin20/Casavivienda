export function getSiteUrl() {
  const production = process.env.NODE_ENV === 'production';
  const candidates = [process.env.NEXT_PUBLIC_SITE_URL, process.env.URL, process.env.DEPLOY_PRIME_URL];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
      if (production && ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(url.hostname)) continue;
      return url.origin;
    } catch {
      continue;
    }
  }

  return production ? 'https://casavivienda.space' : 'http://localhost:3000';
}
