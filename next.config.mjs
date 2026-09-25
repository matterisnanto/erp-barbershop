/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  async redirects() {
    return [
      {
        // `/hrm` has no index screen of its own. Declaring this here rather
        // than calling redirect() inside a page matters: a prerendered page
        // redirect is served as a 307 with the target only inside the RSC
        // payload, which a plain browser navigation cannot follow.
        source: "/hrm",
        destination: "/hrm/attendances",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
