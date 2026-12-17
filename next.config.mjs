/** @type {import("next").NextConfig} */
const nextConfig = {
  // Callback arguments contain contact details.
  logging: { serverFunctions: false },
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
