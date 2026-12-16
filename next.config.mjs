const apiOrigin = process.env.ONCO_API_URL?.replace(/\/$/, '') ||
  (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:8014' : null)

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  images: { unoptimized: true },
  async rewrites() {
    return apiOrigin ? [{ source: '/api/v1/:path*', destination: `${apiOrigin}/api/v1/:path*` }] : []
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }, { source: '/api/v1/:path*', headers: [{ key: 'Cache-Control', value: 'private, no-store' }] }]
  }
}

export default nextConfig
