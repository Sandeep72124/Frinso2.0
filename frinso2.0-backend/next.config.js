/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable instrumentation hook for MQTT listener startup
  experimental: {
    instrumentationHook: true,
  },
  
  // Ensure Node.js runtime for API routes (not Edge)
  serverExternalPackages: ['mqtt'],
  
  // Disable strict mode for development (helps with MQTT singleton)
  reactStrictMode: false,
  
  // API timeout settings
  api: {
    responseLimit: '8mb',
    bodyParser: {
      sizeLimit: '4mb',
    },
  },
  
  // CORS headers for API routes
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,DELETE,PATCH,POST,PUT,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization' },
        ],
      },
    ]
  },
}

module.exports = nextConfig