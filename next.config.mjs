/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  webpack: (config) => {
    // Yerel veritabanı (data/) değişince dev sunucusu gereksiz yere tetiklenmesin
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ["**/node_modules/**", "**/.git/**", "**/data/**"],
    };
    return config;
  },
};

export default nextConfig;
