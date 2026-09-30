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
        // `/hrm` has no index screen of its own. Declaring this here rather
        // than calling redirect() inside a page matters: a prerendered page
        // redirect is served as a 307 with the target only inside the RSC
        // payload, which a plain browser navigation cannot follow.
        source: "/hrm",
        destination: "/hrm/attendances",
        permanent: false,
      },
      {
        // Alias `/admin` → `/dashboard` (auth enforced by middleware).
        source: "/admin",
        destination: "/dashboard",
        permanent: false,
      },
      {
        // Alias `/erp-barber` → `/dashboard` (auth enforced by middleware).
        source: "/erp-barber",
        destination: "/dashboard",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
