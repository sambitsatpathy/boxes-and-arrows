/* Phase 1 scaffold. ADR-0001: static export stays; production CSP remains in
   vercel.json (Phase 3). Only `next dev` gets the relaxed CSP below. */
const DEV_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' ws: wss:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const isDev = process.env.NODE_ENV === "development";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  reactStrictMode: true,
  /* Next 16 otherwise writes an AGENTS.md into the repo on `next dev`. */
  agentRules: false,
  ...(isDev
    ? {
        async headers() {
          return [
            {
              source: "/:path*",
              headers: [{ key: "Content-Security-Policy", value: DEV_CSP }],
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
