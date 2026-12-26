/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    cpus: 1,
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
