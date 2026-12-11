import createNextIntlPlugin from "next-intl/plugin";
const withNextIntl = createNextIntlPlugin();

/** @type {import('next').NextConfig} */

const nextConfig = {
  env: {
    NEXT_API_URL: process.env.NEXT_API_URL || "http://localhost:2020/api",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "media.koribeauty.win",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "tailwindui.com",
      },
      {
        protocol: "https",
        hostname: "tailwindui.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "solutions3r.s3.ca-central-1.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "solutions3r.s3.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "kori-app.s3.amazonaws.com",
        pathname: "/**",
      },
      {
        // Cloudflare R2 (stockage média depuis le blocage du compte AWS, décembre 2026)
        protocol: "https",
        hostname: "media.koribeauty.win",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "example.com",
        pathname: "/**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
