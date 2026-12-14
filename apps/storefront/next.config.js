const checkEnvVariables = require("./check-env-variables")

checkEnvVariables()

/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  reactStrictMode: true,
  agentRules: false,
  htmlLimitedBots: /.*/,
  experimental: {
    serverActions: {
      allowedOrigins: Array.from(
        new Set(
          [
            "localhost:8000",
            "staging.corewave.com.au",
            "origin-staging.corewave.com.au",
            "voltra-new-bikash-yadav-s-projects.vercel.app",
            "voltra-new.vercel.app",
            "*.vercel.app",
            process.env.VERCEL_URL || "",
            process.env.VERCEL_BRANCH_URL || "",
            process.env.VERCEL_PROJECT_PRODUCTION_URL || "",
            "corewave.com.au",
            "www.corewave.com.au",
            "origin.corewave.com.au",
            (() => {
              try {
                return process.env.NEXT_PUBLIC_BASE_URL
                  ? new URL(process.env.NEXT_PUBLIC_BASE_URL).host
                  : null
              } catch {
                return null
              }
            })(),
          ].filter(Boolean)
        )
      ),
    },
  },
  async headers() {
    const isHttpsBase = (process.env.NEXT_PUBLIC_BASE_URL || "").startsWith(
      "https://"
    )
    const backendOrigin = (() => {
      try {
        return process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
          ? new URL(process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL).origin
          : "http://localhost:9000"
      } catch {
        return "http://localhost:9000"
      }
    })()
    const connectOrigins = Array.from(
      new Set([
        "'self'",
        backendOrigin,
        "https://api.corewave.com.au",
        "https://*.cloudfront.net",
        "https://*.supabase.co",
      ])
    ).join(" ")

    const imgOrigins = Array.from(
      new Set([
        "'self'",
        "data:",
        "blob:",
        "http://localhost:9000",
        backendOrigin,
        "https://api.corewave.com.au",
        "https://images.unsplash.com",
        "https://images.pexels.com",
        "https://logo.clearbit.com",
        "https://cdn.simpleicons.org",
        "https://*.supabase.co",
        "https://*.amazonaws.com",
        "https://*.cloudfront.net",
      ])
    ).join(" ")

    const cspDirectives = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.paypal.com",
      "style-src 'self' 'unsafe-inline' https:",
      `img-src ${imgOrigins}`,
      "font-src 'self' data: https:",
      `connect-src ${connectOrigins} https://api.stripe.com`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ")

    const securityHeaders = [
      { key: "Content-Security-Policy", value: cspDirectives },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
      },
      ...(isHttpsBase
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : []),
    ]

    return [
      {
        source: "/:path*",
        headers: [
          ...securityHeaders,
          { key: "Link", value: '</.well-known/ucp>; rel="ucp"' },
        ],
      },
      {
        source: "/:countryCode/products/:handle",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/:countryCode/products/:handle([^/.]+).md",
          destination: "/:countryCode/products/:handle/markdown",
        },
        {
          source: "/:countryCode/products/:handle([^/.]+)",
          has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
          destination: "/:countryCode/products/:handle/markdown",
        },
      ],
    }
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "http",
        hostname: "backend",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
      {
        protocol: "https",
        hostname: "logo.clearbit.com",
      },
      {
        protocol: "https",
        hostname: "cdn.simpleicons.org",
      },
      {
        protocol: "https",
        hostname: "medusa-public-images.s3.eu-west-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "medusa-server-testing.s3.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "medusa-server-testing.s3.us-east-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "github.com",
      },
      {
        protocol: "https",
        hostname: "*.s3.*.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.s3.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "*.corewave.com.au",
      },
    ],
  },
}

module.exports = nextConfig
