/** @type {import('next').NextConfig} */
const configuredOrigins = process.env.NEXT_ALLOWED_DEV_ORIGINS;
const allowedDevOrigins = configuredOrigins
  ? configuredOrigins.split(',').map((value) => value.trim()).filter(Boolean)
  : ['localhost', '127.0.0.1', '192.168.0.6'];

const nextConfig = {
  poweredByHeader: false,
  allowedDevOrigins,
  images: { remotePatterns: [] },
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
    ] }];
  },
};
export default nextConfig;
