import type { NextConfig } from "next";

if (
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
) {
  throw new Error(
    "[next.config] NEXT_PUBLIC_API_BASE_URL is required for production builds. " +
      "Point it at your Django API; the app will not fall back to http://127.0.0.1:8000."
  );
}

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
