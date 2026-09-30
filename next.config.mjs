/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  async redirects() {
    return [
      {
        // Root `/` points to the public company profile landing page.
        source: "/",
        destination: "/company-profile",
        permanent: false,
      },
      {
        // Alias `/admin` → ERP login (middleware enforces 404 for unauth).
        source: "/admin",
        destination: "/erp-barber",
        permanent: false,
      },
      {
        // Legacy `/login` → ERP login.
        source: "/login",
        destination: "/erp-barber",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
