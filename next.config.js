
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  output: 'export',

  basePath: '/NOMENA',

  trailingSlash: true,

  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;

